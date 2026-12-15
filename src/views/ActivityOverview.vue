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

export default {
  name: "ActivityOverview",
  data: () => ({
    activities: [],
  }),
  created() {
    this.fetchActivities();
  },
  methods: {
    fetchActivities: function () {
      api.get("/api/activities")
          .then(res => this.activities = res.data)
          .catch(error => {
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
      if (!token) {
        this.$router.push("/login");
      } else {
        this.fetchActivities();
      }
    }
  }
};
</script>
