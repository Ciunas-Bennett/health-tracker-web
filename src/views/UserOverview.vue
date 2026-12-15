<template>
  <div class="card bg-light mb-3">
    <div class="card-header">
      <div class="row">
        <div class="col-6">
          Your Profile
        </div>
      </div>
    </div>
    <div class="card-body">
      <p class="mb-0">
        This is your account. Registration of new accounts happens on the
        <router-link to="/register">register page</router-link>.
      </p>
    </div>
  </div>
  <div class="list-group list-group-flush">
    <div class="list-group-item d-flex align-items-start"
         v-for="(user,index) in users" v-bind:key="index">
      <div class="mr-auto p-2">
        <span><router-link :to="`/users/${user.id}`"> {{ user.name }} ({{ user.email }})</router-link></span>
      </div>
      <div class="p2">
        <router-link :to="`/users/${user.id}`">
          <button rel="tooltip" title="Update" class="btn btn-info btn-simple btn-link">
            <i class="fa fa-pencil" aria-hidden="true"></i>
          </button>
        </router-link>
        <button rel="tooltip" title="Delete" class="btn btn-info btn-simple btn-link"
                @click="deleteUser(user, index)">
          <i class="fas fa-trash" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "UserOverview",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    users: [],
  }),
  created() {
    this.fetchUsers();
  },
  methods: {
    fetchUsers: function () {
      // the API returns only the authenticated user
      api.get("/api/users")
          .then(res => this.users = res.data)
          .catch(() => alert("Error while fetching your profile"));
    },
    deleteUser: function (user) {
      if (confirm('Are you sure you want to delete your account? This action cannot be undone.', 'Warning')) {
        const url = `/api/users/${user.id}`;
        // bind the deletion to the session that requested it
        const sessionToken = this.auth.token;
        api.delete(url)
            .then(() => {
              if (this.auth.token === sessionToken) {
                // the deleted account is still the current session - retire it
                this.auth.logout();
                this.$router.push("/login");
              } else {
                // another session took over while the request was in flight
                this.$router.push("/");
              }
            })
            .catch(function (error) {
              console.log(error)
            });
      }
    }
  },
  watch: {
    // react to session changes from other tabs: no session means the guard
    // takes over, a replacement session refetches this view's data
    "auth.token"(token) {
      if (!token) {
        this.$router.push("/login");
      } else {
        this.fetchUsers();
      }
    }
  }
};
</script>
