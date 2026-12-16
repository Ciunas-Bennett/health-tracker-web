<template>
  <div class="app-layout">
    <div class="container">
      <!-- Start of navbar -->
      <nav class="navbar navbar-expand-lg navbar-light">
        <router-link class="navbar-brand" to="/">Home</router-link>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
                data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent"
                aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="navbarSupportedContent">
          <ul class="navbar-nav me-auto">
            <li class="nav-item active">
              <router-link class="nav-link" to="/users">Profile</router-link>
            </li>
            <li class="nav-item">
              <router-link class="nav-link" to="/activities">Activities</router-link>
            </li>
            <li class="nav-item">
              <router-link class="nav-link" to="/goals">Goals</router-link>
            </li>
            <li class="nav-item">
              <router-link class="nav-link" to="/badges">Badges</router-link>
            </li>
          </ul>
          <ul class="navbar-nav ms-auto">
            <li v-if="auth.isAuthenticated" class="nav-item">
              <span class="navbar-text me-2">Hi, {{ auth.user && auth.user.name }}</span>
            </li>
            <li v-if="auth.isAuthenticated" class="nav-item">
              <button class="btn btn-link nav-link" @click="logout">Log Out</button>
            </li>
            <li v-else class="nav-item">
              <router-link class="nav-link" to="/login">Log In</router-link>
            </li>
          </ul>
        </div>
      </nav>
      <!--End of nav bar-->
      <!--Start of main content area-->
      <div class="content mt-3">
        <div class="container-fluid">
          <router-view></router-view>
        </div>
      </div>
      <!--End of main content area-->
    </div>
  </div>
</template>

<script>
import { useAuthStore } from "./stores/auth";

export default {
  name: "AppLayout",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  methods: {
    logout() {
      this.auth.logout();
      this.$router.push("/login");
    },
  },
};
</script>

<style>
.navbar {
  background-color: #e3f2fd;
}
</style>
