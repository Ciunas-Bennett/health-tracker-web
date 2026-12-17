<template>
  <div>
    <div class="card bg-light mb-3">
      <div class="card-header">Your Badges</div>
      <div class="card-body">
        <p class="text-muted mb-0">
          Log an activity on consecutive days to build a streak. Reaching 3, 5, 7, 10,
          14, 21, 30, 50 or 100 days earns a badge, and each one's artwork is generated
          for the milestone when you reach it.
        </p>
      </div>
    </div>

    <p v-if="error" class="text-danger">{{ error }}</p>

    <div v-if="badges.length === 0" class="text-muted">
      <p>No badges yet - keep a streak going to earn your first one.</p>
    </div>

    <div class="row">
      <div class="col-md-4 mb-3" v-for="badge in badges" :key="badge.id">
        <div class="card h-100" :style="{ borderTop: '4px solid ' + badge.color }">
          <div class="card-body text-center">
            <!-- the markup is sanitised by the API before it is stored
                 (SvgSanitiser keeps an allow-list of elements/attributes) -->
            <div
              class="badge-art"
              role="img"
              :aria-label="'Badge artwork: ' + badge.title"
              v-html="badge.svg"
            ></div>
            <h5 class="card-title mt-2">{{ badge.title }}</h5>
            <p class="card-text">{{ badge.description }}</p>
            <span class="badge bg-secondary">{{ badge.streakDays }}-day streak</span>
            <div>
              <small class="text-muted">Awarded {{ formatDate(badge.awardedAt) }}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "BadgesView",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    badges: [],
    listSeq: 0,
    error: "",
  }),
  created() {
    this.fetchBadges();
  },
  watch: {
    // a session change (login, logout, another tab) invalidates the rows
    "auth.token"() {
      // another account's badges must never sit on screen while the
      // replacement session's request is in flight (or if it fails)
      this.badges = [];
      this.error = "";
      if (this.auth.isAuthenticated) {
        this.fetchBadges();
      }
    },
  },
  methods: {
    fetchBadges: function () {
      // bind the response to the session and generation that asked for it,
      // so a slow answer can neither cross sessions nor overwrite a refresh
      const sessionToken = this.auth.token;
      const user = this.auth.user;
      if (sessionToken === null || !user) return;
      const seq = ++this.listSeq;
      api.get(`/api/users/${user.id}/badges`)
        .then(res => {
          if (this.auth.token === sessionToken && seq === this.listSeq) {
            this.badges = res.data;
            this.error = "";
          }
        })
        .catch(() => {
          if (this.auth.token !== sessionToken || seq !== this.listSeq) return;
          this.error = "Error while fetching badges";
        });
    },
    formatDate: function (value) {
      if (!value) return "";
      return new Date(value).toLocaleDateString();
    },
  },
};
</script>

<style scoped>
.badge-art {
  min-height: 132px;
}
.badge-art :deep(svg) {
  width: 132px;
  height: 132px;
}
</style>
