<template>
  <div v-if="noUserFound">
    <p> We're sorry, we were not able to retrieve this user.</p>
    <p> View <router-link to="/users">your profile</router-link>.</p>
  </div>
  <div class="card bg-light mb-3" v-if="!noUserFound">
    <div class="card-header">
      <div class="row">
        <div class="col-6"> User Profile </div>
        <div class="col text-end">
          <button rel="tooltip" title="Update"
              class="btn btn-info btn-simple btn-link"
              @click="updateUser()">
              <i class="far fa-save" aria-hidden="true"></i>
          </button>
          <button rel="tooltip" title="Delete"
              class="btn btn-info btn-simple btn-link"
              @click="deleteUser()">
              <i class="fas fa-trash" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>
    <div class="card-body">
      <form>
        <div class="input-group mb-3">
          <div class="input-group-prepend">
            <span class="input-group-text" id="input-user-id">User ID</span>
          </div>
          <input type="number" class="form-control" v-model="user.id" name="id" readonly placeholder="Id"/>
        </div>
        <div class="input-group mb-3">
          <div class="input-group-prepend">
            <span class="input-group-text" id="input-user-name">Name</span>
          </div>
          <input type="text" class="form-control" v-model="user.name" name="name" placeholder="Name"/>
        </div>
        <div class="input-group mb-3">
          <div class="input-group-prepend">
            <span class="input-group-text" id="input-user-email">Email</span>
          </div>
          <input type="email" class="form-control" v-model="user.email" name="email" placeholder="Email"/>
        </div>
      </form>
    </div>
    <div class="card-footer text-left">
      <p v-if="activities.length === 0"> No activities yet...</p>
      <p v-if="activities.length > 0"> Activities so far...</p>
      <ul>
        <li v-for="activity in activities">
          {{ activity.description }} for {{ activity.duration }} minutes
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "UserProfile",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    user: null,
    noUserFound: false,
    activities: [],
  }),
  created: function () {
    const userId = this.$route.params.id;
    const url = `/api/users/${userId}`;
    api.get(url)
        .then(res => this.user = res.data)
        .catch(error => {
          console.log("No user found for id passed in the path parameter: " + error)
          this.noUserFound = true
        })
    api.get(url + `/activities`)
        .then(res => this.activities = res.data)
        .catch(error => {
          console.log("No activities added yet (this is ok): " + error)
        })
  },
  methods: {
    updateUser: function () {
      const userId = this.$route.params.id;
      const url = `/api/users/${userId}`;
      // capture the session and the submitted values: the form may change
      // (or the session may be replaced) while the request is in flight
      const sessionToken = this.auth.token;
      const submitted = { id: this.user.id, name: this.user.name, email: this.user.email };
      api.patch(url,
          {
            name: submitted.name,
            email: submitted.email
          })
          .then(() => {
            // only the session that submitted the edit may update the
            // shared identity - never write A's profile under B's session
            if (this.auth.token === sessionToken) {
              this.auth.updateUser(submitted);
            }
            alert("User updated!")
          })
          .catch(error => {
            console.log(error)
          })
    },
    deleteUser: function () {
      if (confirm("Do you really want to delete?")) {
        const userId = this.$route.params.id;
        const url = `/api/users/${userId}`;
        // bind the deletion to the session that requested it
        const sessionToken = this.auth.token;
        api.delete(url)
            .then(() => {
              alert("User deleted")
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
    // react to session changes from other tabs: this route belongs to the
    // previous session's account, so a replacement returns to the profile
    "auth.token"(token) {
      if (!token) {
        this.$router.push("/login");
      } else {
        this.$router.push("/users");
      }
    }
  }
};
</script>
