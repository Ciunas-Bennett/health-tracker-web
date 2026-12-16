<template>
  <div>
    <div class="row">
      <div class="col">
        <div class="card">
          <h5 class="card-header">Welcome</h5>
          <div class="card-body">
            <h5 class="card-title">{{ auth.user && auth.user.name }}</h5>
            <p class="card-text">{{ auth.user && auth.user.email }}</p>
            <router-link to="/users" class="btn btn-primary">Your Profile...</router-link>
          </div>
        </div>
      </div>
      <div class="col">
        <div class="card">
          <h5 class="card-header">Your Activities</h5>
          <div class="card-body">
            <h5 class="card-title">{{ activities.length }} activities</h5>
            <router-link id="activities-more-details" to="/activities" class="btn btn-primary">Log / view activities...</router-link>
          </div>
        </div>
      </div>
    </div>

    <div class="card mt-3">
      <div class="card-header d-flex justify-content-between align-items-center">
        <span>Activity over time</span>
        <select class="form-select form-select-sm w-auto" v-model.number="days"
                @change="fetchActivityTimeline" aria-label="Chart period">
          <option :value="7">Last 7 days</option>
          <option :value="30">Last 30 days</option>
          <option :value="90">Last 90 days</option>
        </select>
      </div>
      <div class="card-body chart-wrapper">
        <canvas ref="activityChart" aria-label="Activity duration per day" role="img"></canvas>
        <p class="visually-hidden">{{ activityChartSummary }}</p>
      </div>
    </div>

    <div class="card mt-3">
      <div class="card-header d-flex justify-content-between align-items-center">
        <span>Goal progress</span>
        <select class="form-select form-select-sm w-auto" v-model.number="selectedGoalId"
                @change="fetchGoalChart" aria-label="Goal selection" v-if="goals.length > 0">
          <option v-for="goal in goals" :key="goal.id" :value="goal.id">
            {{ goal.measure }} &mdash; target {{ goal.target }}
          </option>
        </select>
      </div>
      <div class="card-body">
        <p v-if="goals.length === 0" class="text-muted mb-0">
          No goals yet - <router-link to="/goals">create one</router-link> to see progress here.
        </p>
        <div v-else class="chart-wrapper">
          <canvas ref="goalChart" aria-label="Cumulative progress against the required pace" role="img"></canvas>
          <p class="visually-hidden">{{ goalChartSummary }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Chart, registerables } from "chart.js";
import api from "../api";
import { useAuthStore } from "../stores/auth";

Chart.register(...registerables);

const MAX_PREDICTION_PADDING_DAYS = 365;

export default {
  name: "HomePage",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    activities: [],
    goals: [],
    days: 30,
    selectedGoalId: null,
    isUnmounted: false,
    activityChartSummary: "",
    goalChartSummary: "",
  }),
  created() {
    this.fetchActivities();
    this.fetchGoals();
  },
  mounted() {
    this.activityChartInstance = null;
    this.goalChartInstance = null;
    this.fetchActivityTimeline();
  },
  beforeUnmount() {
    this.isUnmounted = true;
    this.destroyCharts();
  },
  methods: {
    fetchActivities: function () {
      // the API returns 404 when the user has no activities yet - not an error
      const sessionToken = this.auth.token;
      api.get("/api/activities")
          .then(res => {
            if (this.isUnmounted || this.auth.token !== sessionToken) return;
            this.activities = res.data;
          })
          .catch(error => {
            if (this.isUnmounted || this.auth.token !== sessionToken) return;
            if (error.response && error.response.status === 404) {
              this.activities = [];
            } else {
              alert("Error while fetching activities");
            }
          });
    },
    fetchGoals: function () {
      const sessionToken = this.auth.token;
      api.get("/api/goals")
          .then(res => {
            if (this.isUnmounted || this.auth.token !== sessionToken) return;
            this.goals = res.data;
            if (this.goals.length > 0) {
              this.selectedGoalId = this.goals[0].id;
              this.fetchGoalChart();
            }
          })
          .catch(() => {
            if (!this.isUnmounted && this.auth.token === sessionToken) {
              this.goals = [];
            }
          });
    },
    fetchActivityTimeline: function () {
      const sessionToken = this.auth.token;
      const days = this.days;
      // clear the old chart so a failed request cannot leave stale data
      // under a newly selected period
      this.destroyActivityChart();
      this.activityChartSummary = "";
      api.get(`/api/timeline/activities?days=${days}`)
          .then(res => {
            if (this.isUnmounted || this.auth.token !== sessionToken || days !== this.days) return;
            this.renderActivityChart(res.data);
          })
          .catch(error => {
            if (!this.isUnmounted && this.auth.token === sessionToken) {
              console.log("Could not fetch the activity timeline", error);
            }
          });
    },
    fetchGoalChart: function () {
      const sessionToken = this.auth.token;
      const goalId = this.selectedGoalId;
      if (!goalId) return;
      // clear the old chart so a failed request cannot leave the previous
      // selection's data visible under the new selection
      this.destroyGoalChart();
      this.goalChartSummary = "";
      Promise.all([
        api.get(`/api/goals/${goalId}/timeline`),
        api.get(`/api/goals/${goalId}/progress`),
      ])
          .then(([timelineResponse, progressResponse]) => {
            if (this.isUnmounted || this.auth.token !== sessionToken || goalId !== this.selectedGoalId) return;
            this.renderGoalChart(timelineResponse.data, progressResponse.data);
          })
          .catch(error => {
            if (!this.isUnmounted && this.auth.token === sessionToken) {
              console.log("Could not fetch the goal chart data", error);
            }
          });
    },
    renderActivityChart: function (dailyActivity) {
      const labels = dailyActivity.map(day => day.date);
      const durations = dailyActivity.map(day => day.duration);
      if (this.activityChartInstance) {
        this.activityChartInstance.data.labels = labels;
        this.activityChartInstance.data.datasets[0].data = durations;
        this.activityChartInstance.update();
        return;
      }
      this.activityChartInstance = new Chart(this.$refs.activityChart, {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Duration (minutes)",
            data: durations,
            backgroundColor: "rgba(13, 110, 253, 0.6)",
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        },
      });
      const total = durations.reduce((sum, value) => sum + value, 0);
      this.activityChartSummary =
        `Bar chart: activity duration per day over the last ${this.days} days, ` +
        `${Math.round(total * 10) / 10} minutes in total.`;
    },
    renderGoalChart: function (timeline, progress) {
      const labels = timeline.points.map(point => point.date);
      const achieved = timeline.points.map(point => point.cumulativeAchieved);
      const required = timeline.points.map(point => point.cumulativeRequired);
      const targetLine = timeline.points.map(() => timeline.target);
      const predicted = this.buildPrediction(labels, achieved, required, progress);

      if (this.goalChartInstance) {
        const chart = this.goalChartInstance;
        chart.data.labels = labels;
        chart.data.datasets[0].data = achieved;
        chart.data.datasets[1].data = required;
        chart.data.datasets[2].data = targetLine;
        chart.data.datasets[3].data = predicted;
        chart.update();
        return;
      }
      this.goalChartInstance = new Chart(this.$refs.goalChart, {
        type: "line",
        data: {
          labels,
          datasets: [
            { label: "Achieved", data: achieved, borderColor: "rgba(25, 135, 84, 1)",
              backgroundColor: "rgba(25, 135, 84, 0.1)", fill: true, tension: 0.2 },
            { label: "Required pace", data: required, borderColor: "rgba(220, 53, 69, 1)",
              borderDash: [6, 4], pointRadius: 0, tension: 0.2 },
            { label: "Target", data: targetLine, borderColor: "rgba(108, 117, 125, 1)",
              pointRadius: 0, borderWidth: 1 },
            { label: "Predicted", data: predicted, borderColor: "rgba(13, 110, 253, 1)",
              borderDash: [3, 3], pointRadius: 0, spanGaps: true },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { y: { beginAtZero: true } },
        },
      });
      const lastPoint = timeline.points[timeline.points.length - 1];
      const completion = progress.predictedCompletion
        ? `predicted completion ${new Date(progress.predictedCompletion).toLocaleDateString()}`
        : "no completion prediction";
      this.goalChartSummary =
        `Line chart: ${timeline.measure} goal, target ${timeline.target}, ` +
        `achieved ${lastPoint.cumulativeAchieved}, required pace ${lastPoint.cumulativeRequired}, ` +
        `${completion}.`;
    },
    /**
     * A dashed segment from today's achieved total to the predicted
     * completion (date, target), if the progress endpoint projected one.
     * The prediction date is appended as an extra label when it falls
     * beyond the goal's period; the aligned series are padded to match.
     */
    buildPrediction: function (labels, achieved, required, progress) {
      const predicted = labels.map(() => null);
      if (!progress || !progress.predictedCompletion) {
        return predicted;
      }
      const today = new Date().toISOString().slice(0, 10);
      let startIndex = labels.indexOf(today);
      if (startIndex === -1) {
        startIndex = achieved.length - 1;
      }
      predicted[startIndex] = achieved[startIndex];
      const predictionDate = new Date(progress.predictedCompletion).toISOString().slice(0, 10);
      const endIndex = labels.indexOf(predictionDate);
      if (endIndex !== -1) {
        predicted[endIndex] = progress.target;
        return predicted;
      }
      // insert the intervening dates so the category axis keeps elapsed-time
      // spacing between the last recorded day and the prediction (capped)
      let cursor = new Date(labels[labels.length - 1] + "T00:00:00Z");
      let padding = 0;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      while (cursor.toISOString().slice(0, 10) < predictionDate &&
             padding < MAX_PREDICTION_PADDING_DAYS) {
        labels.push(cursor.toISOString().slice(0, 10));
        achieved.push(null);
        required.push(null);
        predicted.push(null);
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        padding += 1;
      }
      labels.push(predictionDate);
      achieved.push(null);
      required.push(null);
      predicted.push(progress.target);
      return predicted;
    },
    destroyActivityChart: function () {
      if (this.activityChartInstance) {
        this.activityChartInstance.destroy();
        this.activityChartInstance = null;
      }
    },
    destroyGoalChart: function () {
      if (this.goalChartInstance) {
        this.goalChartInstance.destroy();
        this.goalChartInstance = null;
      }
    },
    destroyCharts: function () {
      this.destroyActivityChart();
      this.destroyGoalChart();
    },
  },
  watch: {
    "auth.token"(token) {
      // clear session-owned data and charts; refetch when a new session is live
      this.destroyCharts();
      this.activities = [];
      this.goals = [];
      this.selectedGoalId = null;
      if (!token) {
        this.$router.push("/login");
      } else {
        this.fetchActivities();
        this.fetchGoals();
        this.fetchActivityTimeline();
      }
    },
  },
};
</script>

<style>
.chart-wrapper {
  position: relative;
  height: 300px;
}
</style>
