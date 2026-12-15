<template>
  <div v-if="notFound">
    <p>Goal not found.</p>
    <router-link to="/goals">Back to your goals</router-link>
  </div>
  <div v-else-if="goal" class="card bg-light mb-3">
    <div class="card-header">
      <div class="row">
        <div class="col-6">
          Goal Details
          <span :class="statusClass(goal.status)" class="badge ms-2">{{ goal.status }}</span>
        </div>
        <div class="col text-end">
          <button class="btn btn-info btn-simple btn-link" title="Save" @click="updateGoal()"
                  :disabled="busy">
            <i class="far fa-save" aria-hidden="true"></i>
          </button>
          <button class="btn btn-info btn-simple btn-link" title="Delete" @click="deleteGoal()">
            <i class="fas fa-trash" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>
    <div class="card-body">
      <form>
        <div class="row mb-3">
          <div class="col">
            <label class="form-label" for="goal-measure">Measure</label>
            <select id="goal-measure" class="form-select" v-model="goal.measure">
              <option value="DURATION">Duration (minutes)</option>
              <option value="CALORIES">Calories</option>
              <option value="COUNT">Activity count</option>
            </select>
          </div>
          <div class="col">
            <label class="form-label" for="goal-target">Target</label>
            <input id="goal-target" type="number" class="form-control" v-model.number="goal.target"
                   min="0.1" step="any" />
          </div>
        </div>
        <div class="row mb-3">
          <div class="col">
            <label class="form-label" for="goal-start">Start</label>
            <input id="goal-start" type="datetime-local" class="form-control" v-model="goal.started" />
          </div>
          <div class="col">
            <label class="form-label" for="goal-end">End</label>
            <input id="goal-end" type="datetime-local" class="form-control" v-model="goal.ended" />
          </div>
        </div>
      </form>
      <p v-if="error" class="text-danger">{{ error }}</p>
    </div>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "GoalDetail",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    goal: null,
    notFound: false,
    error: "",
    busy: false,
  }),
  created() {
    this.fetchGoal();
  },
  methods: {
    fetchGoal: function () {
      this.goal = null;
      this.notFound = false;
      this.error = "";
      const goalId = this.$route.params.id;
      const sessionToken = this.auth.token;
      api.get(`/api/goals/${goalId}`)
          .then(res => {
            if (this.auth.token === sessionToken && this.$route.params.id === goalId) {
              this.goal = res.data;
            }
          })
          .catch(error => {
            if (this.auth.token !== sessionToken) return;
            if (error.response && error.response.status === 404) {
              this.notFound = true;
            } else if (error.response && error.response.status === 403) {
              this.$router.push("/goals");
            } else {
              alert("Error while fetching goal");
            }
          });
    },
    updateGoal: function () {
      if (this.busy) return;
      this.busy = true;
      this.error = "";
      const goalId = this.$route.params.id;
      const sessionToken = this.auth.token;
      const submitted = { ...this.goal };
      api.patch(`/api/goals/${goalId}`, {
        measure: submitted.measure,
        target: submitted.target,
        started: submitted.started,
        ended: submitted.ended,
      })
          .then(() => {
            if (this.auth.token === sessionToken) {
              alert("Goal updated!");
            }
          })
          .catch(error => {
            if (this.auth.token === sessionToken) {
              this.error = (error.response && error.response.data && error.response.data.message) || "Update failed";
            }
          })
          .finally(() => {
            this.busy = false;
          });
    },
    deleteGoal: function () {
      if (!confirm("Delete this goal?")) return;
      const goalId = this.$route.params.id;
      const sessionToken = this.auth.token;
      api.delete(`/api/goals/${goalId}`)
          .then(() => {
            if (this.auth.token === sessionToken) {
              this.$router.push("/goals");
            }
          })
          .catch(err => console.log(err));
    },
    statusClass: function (status) {
      return { ACTIVE: "bg-success", UPCOMING: "bg-info", EXPIRED: "bg-secondary" }[status] || "bg-secondary";
    },
  },
  watch: {
    // refetch when the route changes to a different goal
    "$route.params.id"() {
      this.fetchGoal();
    },
    "auth.token"(token) {
      this.goal = null;
      this.notFound = false;
      this.error = "";
      if (!token) {
        this.$router.push("/login");
      } else {
        this.$router.push("/goals");
      }
    },
  },
};
</script>
