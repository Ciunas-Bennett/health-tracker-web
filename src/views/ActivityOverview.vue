<template>
  <div>
    <h3>Activities list </h3>
    <ul class="activity-overview-list">
      <li v-for="activity in activities">
        <router-link :to="`/activities/${activity.id}`">
          {{ activity.id }}: {{ activity.description }} for {{ activity.duration }} minutes
        </router-link>
        (user {{ activity.userId }})
      </li>
    </ul>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "ActivityOverview",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    activities: [],
  }),
  created() {
    this.fetchActivities();
  },
  methods: {
    fetchActivities: function () {
      // bind the response to the session that requested it: a late reply
      // must not overwrite a replacement session's data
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
            // The API returns 404 when there are no activities, which is not a failure for this page
            if (!error.response || error.response.status !== 404) {
              alert("Error while fetching activities");
            }
          });
    }
  },
  watch: {
    // react to session changes from other tabs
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
