<template>
  <div class="row justify-content-center">
    <div class="col-md-6">
      <div class="card bg-light mb-3">
        <div class="card-header">Log In</div>
        <div class="card-body">
          <form @submit.prevent="submit">
            <div class="input-group mb-3">
              <span class="input-group-text" id="login-email">Email</span>
              <input type="email" class="form-control" v-model="email" required placeholder="Email" />
            </div>
            <div class="input-group mb-3">
              <span class="input-group-text" id="login-password">Password</span>
              <input type="password" class="form-control" v-model="password" required placeholder="Password" />
            </div>
            <p v-if="error" class="text-danger">{{ error }}</p>
            <button type="submit" class="btn btn-primary" :disabled="busy">
              {{ busy ? "Logging in..." : "Log In" }}
            </button>
          </form>
        </div>
        <div class="card-footer text-left">
          No account yet? <router-link to="/register">Register</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { useAuthStore } from "../stores/auth";

export default {
  name: "LoginView",
  data: () => ({
    email: "",
    password: "",
    error: "",
    busy: false,
  }),
  methods: {
    async submit() {
      this.busy = true;
      this.error = "";
      try {
        await useAuthStore().login(this.email, this.password);
        this.$router.push("/");
      } catch (err) {
        this.error = (err.response && err.response.data && err.response.data.message) || "Login failed";
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
