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
      api.patch(url,
          {
            name: this.user.name,
            email: this.user.email
          })
          .then(() => {
            // keep the shared session (navbar greeting, home page) in sync
            this.auth.updateUser({ id: this.user.id, name: this.user.name, email: this.user.email })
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
        api.delete(url)
            .then(() => {
              alert("User deleted")
              // the account no longer exists - retire its session and
              // return to the login page
              this.auth.logout()
              this.$router.push("/login")
            })
            .catch(function (error) {
              console.log(error)
            });
      }
    }
  }
};
</script>
