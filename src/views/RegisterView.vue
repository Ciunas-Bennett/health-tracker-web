<template>
  <div class="row justify-content-center">
    <div class="col-md-6">
      <div class="card bg-light mb-3">
        <div class="card-header">Register</div>
        <div class="card-body">
          <form @submit.prevent="submit">
            <div class="input-group mb-3">
              <span class="input-group-text" id="register-name">Name</span>
              <input type="text" class="form-control" v-model="name" required placeholder="Name" />
            </div>
            <div class="input-group mb-3">
              <span class="input-group-text" id="register-email">Email</span>
              <input type="email" class="form-control" v-model="email" required placeholder="Email" />
            </div>
            <div class="input-group mb-3">
              <span class="input-group-text" id="register-password">Password</span>
              <input type="password" class="form-control" v-model="password" required minlength="8"
                     placeholder="At least 8 characters" />
            </div>
            <p v-if="error" class="text-danger">{{ error }}</p>
            <button type="submit" class="btn btn-primary" :disabled="busy">
              {{ busy ? "Registering..." : "Register" }}
            </button>
          </form>
        </div>
        <div class="card-footer text-left">
          Already registered? <router-link to="/login">Log in</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { useAuthStore } from "../stores/auth";

export default {
  name: "RegisterView",
  data: () => ({
    name: "",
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
        await useAuthStore().register(this.name, this.email, this.password);
        this.$router.push("/");
      } catch (err) {
        if (err.response && err.response.status === 401) {
          // the account was created but the automatic login failed -
          // sign in manually instead of retrying the registration
          this.$router.push("/login");
        } else {
          this.error = (err.response && err.response.data && err.response.data.message) || "Registration failed";
        }
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
