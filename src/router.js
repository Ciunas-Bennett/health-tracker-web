import { createRouter, createWebHistory } from "vue-router";
import HomePage from "./views/HomePage.vue";
import LoginView from "./views/LoginView.vue";
import RegisterView from "./views/RegisterView.vue";
import UserOverview from "./views/UserOverview.vue";
import UserProfile from "./views/UserProfile.vue";
import ActivityOverview from "./views/ActivityOverview.vue";
import ActivityDetail from "./views/ActivityDetail.vue";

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
  ],
});

// auth guard: every page except the login and register pages requires a
// token, and signed-in users are sent away from the auth pages
router.beforeEach((to) => {
  const publicPages = ["/login", "/register"];
  const authRequired = !publicPages.includes(to.path);
  const loggedIn = localStorage.getItem("token") !== null;
  if (authRequired && !loggedIn) {
    return "/login";
  }
  if (!authRequired && loggedIn) {
    return "/";
  }
});

export default router;
