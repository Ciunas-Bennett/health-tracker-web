<template>
  <div class="row">
    <div class="col">
      <div class="card">
        <h5 class="card-header">Registered Users</h5>
        <div class="card-body">
          <h5 class="card-title">{{ users.length }} users</h5>
          <router-link id="users-more-details" to="/users" class="btn btn-primary">More Details...</router-link>
        </div>
      </div>
    </div>
    <div class="col">
      <div class="card">
        <h5 class="card-header">Total Activities</h5>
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

export default {
  name: "HomePage",
  data: () => ({
    users: [],
    activities: []
  }),
  created() {
    api.get("/api/users")
        .then(res => this.users = res.data)
        .catch(() => alert("Error while fetching users"));
    api.get("/api/activities")
        .then(res => this.activities = res.data)
        .catch(() => alert("Error while fetching activities"));
  }
};
</script>
