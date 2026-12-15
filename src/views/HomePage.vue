<template>
  <div class="row">
    <div class="col">
      <div class="card">
        <h5 class="card-header">Welcome</h5>
        <div class="card-body">
          <h5 class="card-title">{{ auth.user && auth.user.name }}</h5>
          <p class="card-text">{{ auth.user && auth.user.email }}</p>
          <router-link to="/users" class="btn btn-primary">Your Profile...</router-link>
        </div>
      </div>
    </div>
    <div class="col">
      <div class="card">
        <h5 class="card-header">Your Activities</h5>
        <div class="card-body">
          <h5 class="card-title">{{ activities.length }} activities</h5>
          <router-link id="activities-more-details" to="/activities" class="btn btn-primary">More Details...</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "HomePage",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    activities: []
  }),
  created() {
    this.fetchActivities();
  },
  methods: {
    fetchActivities: function () {
      // bind the response to the session that requested it: a late reply
      // must not overwrite a replacement session's count
      const sessionToken = this.auth.token;
      api.get("/api/activities")
          .then(res => {
            if (this.auth.token === sessionToken) {
              this.activities = res.data;
            }
          })
          .catch(error => {
            if (this.auth.token !== sessionToken) {
              return;
            }
            // the API returns 404 when the user has no activities yet - not an error
            if (error.response && error.response.status === 404) {
              this.activities = [];
            } else {
              alert("Error while fetching activities");
            }
          });
    }
  },
  watch: {
    // react to session changes from other tabs: clear session-bound data
    // immediately, then refetch if still signed in
    "auth.token"(token) {
      this.activities = [];
      if (!token) {
        this.$router.push("/login");
      } else {
        this.fetchActivities();
      }
    }
  }
};
</script>
