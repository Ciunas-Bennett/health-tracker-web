<template>
  <div>
    <div v-if="activity" class="card">
      <h5 class="card-header">Activity {{ activity.id }}</h5>
      <div class="card-body">
        <dl class="row mb-0">
          <dt class="col-sm-3">Description</dt>
          <dd class="col-sm-9">{{ activity.description }}</dd>
          <dt class="col-sm-3">Duration</dt>
          <dd class="col-sm-9">{{ activity.duration }} minutes</dd>
          <dt class="col-sm-3">Calories</dt>
          <dd class="col-sm-9">{{ activity.calories }}</dd>
          <dt class="col-sm-3">Started</dt>
          <dd class="col-sm-9">{{ activity.started }}</dd>
          <dt class="col-sm-3">User</dt>
          <dd class="col-sm-9"><router-link :to="`/users/${activity.userId}`">User {{ activity.userId }}</router-link></dd>
        </dl>
      </div>
    </div>
    <p v-if="notFound">Activity not found.</p>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "ActivityDetail",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    activity: null,
    notFound: false
  }),
  created() {
    this.fetchActivity();
  },
  methods: {
    fetchActivity: function () {
      const activityId = this.$route.params.id;
      const sessionToken = this.auth.token;
      api.get(`/api/activities/${activityId}`)
          .then(res => {
            if (this.auth.token === sessionToken) {
              this.activity = res.data;
            }
          })
          .catch(error => {
            if (this.auth.token !== sessionToken) {
              return;
            }
            if (error.response && error.response.status === 404) {
              this.notFound = true;
            } else {
              alert("Error while fetching activity " + activityId);
            }
          });
    }
  },
  watch: {
    // react to session changes from other tabs: this detail belongs to the
    // previous session's data, so a replacement returns to the list
    "auth.token"(token) {
      this.activity = null;
      this.notFound = false;
      if (!token) {
        this.$router.push("/login");
      } else {
        this.$router.push("/activities");
      }
    }
  }
};
</script>
