export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return;

  if (to.path === "/cart" || /^\/product\/[^/]+\/?$/.test(to.path)) {
    return;
  }

  const token = localStorage.getItem("auth-token");

  if (!token) {
    // باز کردن مودال ورود
    const loginModal = useState("loginModal", () => false);
    loginModal.value = true;

    // متوقف کردن ورود به صفحه و هدایت سریع به صفحه اصلی
    return navigateTo("/", { replace: true });
  }
});
