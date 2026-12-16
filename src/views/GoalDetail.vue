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

      <!-- Live progress, recomputed by the API from current activity data -->
      <div v-if="progress" class="border-top pt-3 mt-3">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <strong>Progress</strong>
          <span :class="progress.onTrack ? 'badge bg-success' : 'badge bg-warning text-dark'">
            {{ progress.onTrack ? "On track"
               : (progress.period === "EXPIRED" ? "Period ended" : "Behind") }}
          </span>
        </div>
        <div class="progress mb-2" role="progressbar"
             :aria-valuenow="Math.round(progress.percentComplete)" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar" :style="{ width: barWidth(progress.percentComplete) }"></div>
        </div>
        <div class="row small text-muted">
          <div class="col">
            <div><strong>{{ round(progress.percentComplete) }}%</strong> complete</div>
            <div>{{ round(progress.achieved) }} of {{ round(progress.target) }} achieved</div>
            <div>{{ round(progress.remaining) }} remaining</div>
          </div>
          <div class="col">
            <div><strong>{{ round(progress.currentRatePerDay) }}</strong> per day so far</div>
            <div v-if="progress.requiredRatePerDay !== null">
              <strong>{{ round(progress.requiredRatePerDay) }}</strong> per day needed
            </div>
            <div v-if="progress.predictedCompletion">
              Predicted completion: {{ formatDate(progress.predictedCompletion) }}
            </div>
            <div v-else-if="progress.remaining === 0">Target reached</div>
          </div>
        </div>
      </div>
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
    progress: null,
    progressSeq: 0,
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
      this.progress = null;
      this.notFound = false;
      this.error = "";
      const goalId = this.$route.params.id;
      const sessionToken = this.auth.token;
      api.get(`/api/goals/${goalId}`)
          .then(res => {
            if (this.auth.token === sessionToken && this.$route.params.id === goalId) {
              this.goal = res.data;
              this.fetchProgress(goalId, sessionToken);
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
    fetchProgress: function (goalId, sessionToken) {
      // generation guard: a slow, older response must not overwrite a
      // progress fetched after a later save
      const seq = ++this.progressSeq;
      api.get(`/api/goals/${goalId}/progress`)
          .then(res => {
            if (this.auth.token === sessionToken &&
                this.$route.params.id === goalId &&
                seq === this.progressSeq) {
              this.progress = res.data;
            }
          })
          .catch(error => {
            console.log("Could not fetch progress", error);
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
              // refresh only the progress: refetching the whole goal would
              // replace the draft and discard edits made during the save
              this.fetchProgress(goalId, sessionToken);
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
    barWidth: function (percent) {
      return Math.min(100, Math.max(0, percent)).toFixed(1) + "%";
    },
    round: function (value) {
      return Math.round(value * 10) / 10;
    },
    formatDate: function (iso) {
      return new Date(iso).toLocaleDateString();
    },
  },
  watch: {
    // refetch when the route changes to a different goal
    "$route.params.id"() {
      this.fetchGoal();
    },
    "auth.token"(token) {
      this.goal = null;
      this.progress = null;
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
