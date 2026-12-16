<template>
  <div>
    <div class="card bg-light mb-3">
      <div class="card-header">
        <div class="row">
          <div class="col-6">Your Activities</div>
          <div class="col text-end">
            <button class="btn btn-info btn-simple btn-link" aria-label="Log activity"
                    @click="showForm = !showForm">
              <i class="fa fa-plus" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>
      <div class="card-body" :class="{ 'd-none': !showForm }">
        <form @submit.prevent="addActivity">
          <div class="row mb-3">
            <div class="col">
              <label class="form-label" for="new-activity-description">Description</label>
              <input id="new-activity-description" type="text" class="form-control"
                     v-model="formData.description" required placeholder="e.g. Running" />
            </div>
            <div class="col">
              <label class="form-label" for="new-activity-started">Started</label>
              <input id="new-activity-started" type="datetime-local" class="form-control"
                     v-model="formData.started" required />
            </div>
          </div>
          <div class="row mb-3">
            <div class="col">
              <label class="form-label" for="new-activity-duration">Duration (minutes)</label>
              <input id="new-activity-duration" type="number" class="form-control"
                     v-model.number="formData.duration" min="0.1" step="any" required />
            </div>
            <div class="col">
              <label class="form-label" for="new-activity-calories">Calories</label>
              <input id="new-activity-calories" type="number" class="form-control"
                     v-model.number="formData.calories" min="0" step="1" required />
            </div>
          </div>
          <p v-if="error" class="text-danger mb-2">{{ error }}</p>
          <button type="submit" class="btn btn-primary" :disabled="busy">
            {{ busy ? "Logging..." : "Log Activity" }}
          </button>
        </form>
      </div>
    </div>

    <div v-if="activities.length === 0" class="text-muted">
      <p>No activities yet - log one to start tracking your progress.</p>
    </div>

    <div class="list-group list-group-flush">
      <div class="list-group-item d-flex align-items-start"
           v-for="activity in activities" :key="activity.id">
        <div class="mr-auto p-2">
          <router-link :to="`/activities/${activity.id}`">
            {{ activity.description }} - {{ activity.duration }} minutes,
            {{ activity.calories }} calories
          </router-link>
          <br />
          <small class="text-muted">{{ formatDate(activity.started) }}</small>
        </div>
        <div class="p-2">
          <button class="btn btn-info btn-simple btn-link" title="Delete"
                  @click="deleteActivity(activity)">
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
  name: "ActivityOverview",
  setup() {
    const auth = useAuthStore();
    return { auth };
  },
  data: () => ({
    activities: [],
    listSeq: 0,
    showForm: false,
    busy: false,
    error: "",
    formData: {
      description: "",
      duration: null,
      calories: null,
      started: "",
    },
  }),
  created() {
    this.fetchActivities();
  },
  methods: {
    fetchActivities: function () {
      // bind the response to the session and refresh generation that
      // requested it: a delayed list can neither cross sessions nor
      // resurrect an activity deleted after the request started
      const sessionToken = this.auth.token;
      const seq = ++this.listSeq;
      api.get("/api/activities")
          .then(res => {
            if (this.auth.token === sessionToken && seq === this.listSeq) {
              this.activities = res.data;
            }
          })
          .catch(error => {
            if (this.auth.token !== sessionToken) return;
            // the API returns 404 when there are no activities - not an error
            if (error.response && error.response.status === 404) {
              this.activities = [];
            } else {
              alert("Error while fetching activities");
            }
          });
    },
    addActivity: async function () {
      if (this.busy) return;
      this.busy = true;
      this.error = "";
      const epochAtSubmit = this.auth.sessionEpoch;
      const draft = { ...this.formData };
      try {
        await api.post("/api/activities", {
          id: 0,
          description: draft.description,
          duration: draft.duration,
          calories: draft.calories,
          started: draft.started,
          userId: 0,
        });
        if (epochAtSubmit !== this.auth.sessionEpoch) return;
        this.showForm = false;
        this.formData = { description: "", duration: null, calories: null, started: "" };
        this.fetchActivities();
      } catch (err) {
        if (epochAtSubmit !== this.auth.sessionEpoch) return;
        this.error = (err.response && err.response.data && err.response.data.message) || "Could not log activity";
      } finally {
        if (epochAtSubmit === this.auth.sessionEpoch) {
          this.busy = false;
        }
      }
    },
    deleteActivity: function (activity) {
      if (!confirm("Delete this activity?")) return;
      const sessionToken = this.auth.token;
      api.delete(`/api/activities/${activity.id}`)
          .then(() => {
            if (this.auth.token === sessionToken) {
              // invalidate any in-flight list fetch so the deleted
              // activity cannot be restored by a stale response
              this.listSeq += 1;
              this.activities = this.activities.filter(a => a.id !== activity.id);
            }
          })
          .catch(err => console.log(err));
    },
    formatDate: function (iso) {
      return new Date(iso).toLocaleString();
    },
  },
  watch: {
    "auth.token"(token) {
      this.activities = [];
      this.formData = { description: "", duration: null, calories: null, started: "" };
      this.showForm = false;
      this.error = "";
      this.busy = false;
      if (!token) {
        this.$router.push("/login");
      } else {
        this.fetchActivities();
      }
    },
  },
};
</script>
