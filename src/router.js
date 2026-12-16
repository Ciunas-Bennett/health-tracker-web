import { createRouter, createWebHistory } from "vue-router";
import { readPersistedSession } from "./session";
import HomePage from "./views/HomePage.vue";
import LoginView from "./views/LoginView.vue";
import RegisterView from "./views/RegisterView.vue";
import UserOverview from "./views/UserOverview.vue";
import UserProfile from "./views/UserProfile.vue";
import ActivityOverview from "./views/ActivityOverview.vue";
import ActivityDetail from "./views/ActivityDetail.vue";

import GoalOverview from "./views/GoalOverview.vue";
import GoalDetail from "./views/GoalDetail.vue";
import BadgesView from "./views/BadgesView.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", name: "home", component: HomePage },
    { path: "/login", name: "login", component: LoginView },
    { path: "/register", name: "register", component: RegisterView },
    { path: "/users", name: "users", component: UserOverview },
    { path: "/users/:id", name: "user-profile", component: UserProfile },
    { path: "/activities", name: "activities", component: ActivityOverview },
    { path: "/activities/:id", name: "activity-detail", component: ActivityDetail },
    { path: "/goals", name: "goals", component: GoalOverview },
    { path: "/goals/:id", name: "goal-detail", component: GoalDetail },
    { path: "/badges", name: "badges", component: BadgesView },
  ],
});

// auth guard: every page except the login and register pages requires a
// session, and signed-in users are sent away from the auth pages.
// The read is exception-safe: blocked storage reads as no session.
router.beforeEach((to) => {
  const publicPages = ["/login", "/register"];
  const authRequired = !publicPages.includes(to.path);
  const loggedIn = readPersistedSession().token !== null;
  if (authRequired && !loggedIn) {
    return "/login";
  }
  if (!authRequired && loggedIn) {
    return "/";
  }
});

export default router;
