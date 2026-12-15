<template>
  <div>
    <div class="card bg-light mb-3">
      <div class="card-header">
        <div class="row">
          <div class="col-6">Your Goals</div>
          <div class="col text-end">
            <button class="btn btn-info btn-simple btn-link" @click="showForm = !showForm">
              <i class="fa fa-plus" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>
      <div class="card-body" :class="{ 'd-none': !showForm }">
        <form @submit.prevent="addGoal">
          <div class="row mb-3">
            <div class="col">
              <label class="form-label">Measure</label>
              <select class="form-select" v-model="formData.measure" required>
                <option value="DURATION">Duration (minutes)</option>
                <option value="CALORIES">Calories</option>
                <option value="COUNT">Activity count</option>
              </select>
            </div>
            <div class="col">
              <label class="form-label">Target</label>
              <input type="number" class="form-control" v-model.number="formData.target"
                     min="0.1" step="any" required placeholder="e.g. 300" />
            </div>
          </div>
          <div class="row mb-3">
            <div class="col">
              <label class="form-label">Start</label>
              <input type="datetime-local" class="form-control" v-model="formData.started" required />
            </div>
            <div class="col">
              <label class="form-label">End</label>
              <input type="datetime-local" class="form-control" v-model="formData.ended" required />
            </div>
          </div>
          <p v-if="error" class="text-danger mb-2">{{ error }}</p>
          <button type="submit" class="btn btn-primary" :disabled="busy">
            {{ busy ? "Adding..." : "Add Goal" }}
          </button>
        </form>
      </div>
    </div>

    <div v-if="goals.length === 0" class="text-muted">
      <p>No goals yet - add one to start tracking your progress.</p>
    </div>

    <div class="list-group list-group-flush">
      <div class="list-group-item d-flex align-items-start" v-for="goal in goals" :key="goal.id">
        <div class="mr-auto p-2">
          <router-link :to="`/goals/${goal.id}`">
            <strong>{{ measureLabel(goal.measure) }}</strong> {{ goal.target }}
          </router-link>
          <span :class="statusClass(goal.status)" class="badge ms-2">{{ goal.status }}</span>
          <br />
          <small class="text-muted">{{ formatDate(goal.started) }} — {{ formatDate(goal.ended) }}</small>
        </div>
        <div class="p-2">
          <router-link :to="`/goals/${goal.id}`">
            <button class="btn btn-info btn-simple btn-link" title="Edit">
              <i class="fa fa-pencil" aria-hidden="true"></i>
            </button>
          </router-link>
          <button class="btn btn-info btn-simple btn-link" title="Delete" @click="deleteGoal(goal)">
            <i class="fas fa-trash" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api from "../api";
import { useAuthStore } from "../stores/auth";

export default {
  name: "GoalOverview",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    goals: [],
    showForm: false,
    busy: false,
    error: "",
    formData: {
      measure: "DURATION",
      target: null,
      started: "",
      ended: "",
    },
  }),
  created() {
    this.fetchGoals();
  },
  methods: {
    fetchGoals: function () {
      const sessionToken = this.auth.token;
      api.get("/api/goals")
          .then(res => {
            if (this.auth.token === sessionToken) {
              this.goals = res.data;
            }
          })
          .catch(error => {
            if (this.auth.token !== sessionToken) return;
            if (error.response && error.response.status !== 404) {
              alert("Error while fetching goals");
            }
          });
    },
    addGoal: async function () {
      this.busy = true;
      this.error = "";
      try {
        await api.post("/api/goals", {
          measure: this.formData.measure,
          target: this.formData.target,
          started: this.formData.started,
          ended: this.formData.ended,
        });
        this.showForm = false;
        this.formData = { measure: "DURATION", target: null, started: "", ended: "" };
        this.fetchGoals();
      } catch (err) {
        this.error = (err.response && err.response.data && err.response.data.message) || "Could not add goal";
      } finally {
        this.busy = false;
      }
    },
    deleteGoal: function (goal) {
      if (!confirm("Delete this goal?")) return;
      const sessionToken = this.auth.token;
      api.delete(`/api/goals/${goal.id}`)
          .then(() => {
            if (this.auth.token === sessionToken) {
              this.goals = this.goals.filter(g => g.id !== goal.id);
            }
          })
          .catch(err => console.log(err));
    },
    measureLabel: function (measure) {
      const labels = { DURATION: "Duration", CALORIES: "Calories", COUNT: "Count" };
      return labels[measure] || measure;
    },
    statusClass: function (status) {
      return { ACTIVE: "bg-success", UPCOMING: "bg-info", EXPIRED: "bg-secondary" }[status] || "bg-secondary";
    },
    formatDate: function (iso) {
      return new Date(iso).toLocaleDateString();
    },
  },
  watch: {
    "auth.token"(token) {
      this.goals = [];
      if (!token) {
        this.$router.push("/login");
      } else {
        this.fetchGoals();
      }
    },
  },
};
</script>
