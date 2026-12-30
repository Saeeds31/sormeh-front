// nuxt.config.js
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",

  imports: {
    dirs: ["composables"],
  },

  modules: ["@pinia/nuxt", "@nuxt/ui"],

  plugins: ["~/plugins/axios.js"],

  devtools: { enabled: process.env.NODE_ENV === "development" },

  css: ["~/assets/css/main.css", "~/assets/css/fonts.css"],

  app: {
    head: {
      htmlAttrs: {
        dir: "rtl",
        lang: "fa",
      },
      title: "فروشگاه سرمه | مرجع خرید لوازم آرایشی و مراقبت پوست اورجینال",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        {
          name: "google-site-verification",
          content: "_ijOj3fCrW8pdMGr4vYRintf98AkV2GERoEZXUguJns",
        },
        { property: "og:site_name", content: "فروشگاه سرمه آنلاین" },
        { property: "og:locale", content: "fa_IR" },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      link: [
        {
          rel: "preload",
          href: "/fonts/woff2/Yekanbakh-Regular.woff2",
          as: "font",
          type: "font/woff2",
          crossorigin: "anonymous",
        },
        {
          rel: "preload",
          href: "/fonts/woff2/Yekanbakh-Bold.woff2",
          as: "font",
          type: "font/woff2",
          crossorigin: "anonymous",
        },
      ],
    },
  },

  runtimeConfig: {
    public: {
      apiBase: "https://api.sormeh-online.com",
    },
  },

  nitro: {
    devProxy: {
      "/api-proxy/": {
        target: "https://api.sormeh-online.com/",
        changeOrigin: true,
        prependPath: false,
      },
    },
  },

  routeRules: {
    "/api-proxy/**": {
      proxy: "https://api.sormeh-online.com/**",
    },
    "/panel/**": {
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    },
    "/user-dashboard/**": {
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    },
    "/cart": {
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    },
    "/payment/**": {
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    },
    "/shipping": {
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    },
  },
});
