import { createRouter, createWebHistory } from "vue-router";
import HomePage from "./views/HomePage.vue";
import UserOverview from "./views/UserOverview.vue";
import UserProfile from "./views/UserProfile.vue";
import ActivityOverview from "./views/ActivityOverview.vue";
import ActivityDetail from "./views/ActivityDetail.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", name: "home", component: HomePage },
    { path: "/users", name: "users", component: UserOverview },
    { path: "/users/:id", name: "user-profile", component: UserProfile },
    { path: "/activities", name: "activities", component: ActivityOverview },
    { path: "/activities/:id", name: "activity-detail", component: ActivityDetail },
  ],
});

export default router;
