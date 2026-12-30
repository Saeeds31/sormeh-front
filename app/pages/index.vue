<template>
  <main class="space-y-10">
    <h1 class="sr-only">سرمه آنلاین | خرید لوازم آرایشی، بهداشتی، مراقبت پوست و عطر اورجینال</h1>

    <div
      v-if="pending"
      class="min-h-screen flex flex-col items-center justify-center"
    >
      <div class="w-full max-w-7xl mx-auto px-4 space-y-12 animate-pulse">
        <div class="h-96 bg-gray-200 rounded-inner" />
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div v-for="n in 4" :key="n" class="h-64 bg-gray-200 rounded-inner" />
        </div>
        <div class="h-48 bg-gray-200 rounded-inner" />
      </div>
    </div>

    <div
      v-else-if="error"
      class="min-h-screen flex items-center justify-center text-center py-20"
    >
      <div>
        <p class="text-red-500 text-xl mb-6">خطایی در بارگذاری صفحه رخ داد</p>
        <button @click="refresh" class="btn">دوباره تلاش کن</button>
      </div>
    </div>

    <div v-else-if="home" class="flex flex-col gap-12 md:gap-18">
      <HomeSlider :slides="home.sliders" />
      <HomeCategories :categories="home.selected_categories" />
      <HomeOffersSection
        v-if="topDiscountedProducts?.length"
        :new_products="topDiscountedProducts"
        title="شگفت‌انگیزهای با بیشترین تخفیف"
        banner-src="/images/discount_banner.svg"
        :trending-ids="trendingProductIds"
      />
      <HomeBanners
        v-if="home.banners?.after_discount?.length"
        :banners="home.banners.after_discount"
      />
      <HomeBannerTriple :items="banners" />
      <HomeTrendProducts :trends="home?.is_trends || []" />
      <HomeInstagramBanner
        instagram-link="https://instagram.com/sormeh"
        banner-image="/images/banner-instagram.png"
      />
      <HomeNewProducts
        :selectedCategoryList="home.selectedCategoryList"
        v-if="home && home.selectedCategoryList"
      />
      <HomeClubBanner />
      <HomeVotedRestockSection
        v-if="home && home.is_rechargeables && home.is_rechargeables.length"
        :products="home.is_rechargeables"
      />

      <HomeFeatures />
      <HomeBanners
        v-if="home.banners?.after_new_product?.length"
        :banners="home.banners.after_new_product"
      />
      <HomeBanners
        v-if="home.banners?.before_blog?.length"
        :banners="home.banners.before_blog"
      />

      <HomeBannerTriple
        v-if="bannersBeforeAbout.length"
        :items="bannersBeforeAbout"
      />
      <AboutHomeStor />
      <HomeTestimonials />

      <AboutFAQSection />

      <HomeArticles :list="home.blogs" />
    </div>

    <div
      v-else
      class="min-h-screen flex items-center justify-center text-center py-20 text-muted text-xl"
    >
      محتوای صفحه اصلی در دسترس نیست.
    </div>
  </main>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from "vue";
import { useHomeStore } from "~/store/home";
import { useApi } from "@/composables/api/useApi";
import { usePageLoading } from "@/composables/usePageLoading";

useSeoMeta({
  title: "سرمه آنلاین | خرید لوازم آرایشی، بهداشتی و عطر اورجینال",
  description:
    "سرمه آنلاین؛ خرید اینترنتی لوازم آرایشی، مراقبت پوست و مو، بهداشتی، لوازم برقی و عطر و ادکلن اورجینال با تضمین اصالت و ارسال سریع. شعبه اصلی: گرگان، نبش گلشهر ۲.",
  ogTitle: "سرمه آنلاین | خرید لوازم آرایشی، بهداشتی و عطر اورجینال",
  ogDescription:
    "مرجع تخصصی خرید لوازم آرایشی، مراقبت پوست و مو و عطر و ادکلن اورجینال در سرمه آنلاین. شعبه اصلی: گرگان، نبش گلشهر ۲.",
  ogUrl: "https://sormeh-online.com/",
  ogType: "website",
});

useHead({
  link: [
    { rel: "canonical", href: "https://sormeh-online.com/" },
  ],
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            name: "سرمه آنلاین",
            url: "https://sormeh-online.com/",
            sameAs: ["https://instagram.com/sormeh"],
            address: {
              "@type": "PostalAddress",
              streetAddress: "نبش گلشهر ۲",
              addressLocality: "گرگان",
              addressRegion: "گلستان",
              addressCountry: "IR",
            },
          },
          {
            "@type": "Store",
            name: "سرمه آنلاین",
            url: "https://sormeh-online.com/",
            description:
              "سرمه آنلاین، مرجع فروش لوازم آرایشی، بهداشتی، مراقبت پوست و مو و عطر و ادکلن اورجینال. شعبه اصلی: گرگان، نبش گلشهر ۲.",
            address: {
              "@type": "PostalAddress",
              streetAddress: "نبش گلشهر ۲",
              addressLocality: "گرگان",
              addressRegion: "گلستان",
              addressCountry: "IR",
            },
          },
          {
            "@type": "WebSite",
            name: "سرمه آنلاین",
            url: "https://sormeh-online.com/",
            potentialAction: {
              "@type": "SearchAction",
              target: "https://sormeh-online.com/products?search={search_term_string}",
              "query-input": "required name=search_term_string",
            },
          },
        ],
      }),
    },
  ],
});

const homeStore = useHomeStore();
const { getHome } = useApi();
const { loadPageWithBase } = usePageLoading();

const pending = ref(true);
const error = ref(null);

try {
  await loadPageWithBase(
    [
      async () => {
        if (homeStore.home) return homeStore.home;
        const response = await getHome();
        const fetchedData = response?.data?.data || response?.data;
        homeStore.setHome(fetchedData);
        return fetchedData;
      },
    ],
    "در حال بارگذاری صفحه اصلی...",
  );
} catch (err) {
  error.value = err;
  console.error("خطا در بارگذاری صفحه اصلی:", err);
} finally {
  pending.value = false;
}

const home = computed(() => homeStore.home);

const topDiscountedProducts = computed(() => {
  const offers = home.value?.top_discounted_products || [];
  const trends = home.value?.is_trends || [];

  const result = [...offers];
  const seenIds = new Set(offers.map((product) => String(product.id)));

  for (const product of trends) {
    if (product?.id == null) continue;

    const id = String(product.id);
    if (seenIds.has(id)) continue;

    const originalPrice = Number(product.price);
    const finalPrice = Number(
      product.final_price ?? product.sale_price ?? product.price,
    );

    if (originalPrice > finalPrice) {
      result.push(product);
      seenIds.add(id);
    }
  }

  return result;
});

const trendingProductIds = computed(() => {
  return (home.value?.is_trends || []).map((p) => p.id);
});

const refresh = async () => {
  pending.value = true;
  error.value = null;
  try {
    await loadPageWithBase(
      [
        async () => {
          if (homeStore.isLoaded) return homeStore.home;
          const response = await getHome();
          const fetchedData = response?.data?.data || response?.data;
          homeStore.setHome(fetchedData);
          return fetchedData;
        },
      ],
      "در حال بارگذاری مجدد...",
    );
  } catch (err) {
    error.value = err;
  } finally {
    pending.value = false;
  }
};

const bannerAssets = {
  1: {
    image: "/banner/banner-sleep.svg",
    bgFrom: "#0288D1",
    bgTo: "#006FAD",
    button: "مشاهده و خرید",
  },
  2: {
    image: "/banner/banner-men.svg",
    bgFrom: "#009432",
    bgTo: "#006D26",
    button: "مشاهده و خرید",
  },
  3: {
    image: "/banner/banner-fantasy.svg",
    bgFrom: "#00C9A7",
    bgTo: "#00A98F",
    button: "مشاهده و خرید",
  },
  4: {
    image: "/banner/banner-top.svg",
    bgFrom: "#029C83",
    bgTo: "#018A73",
    button: "مشاهده و خرید",
  },
  5: {
    image: "/banner/banner-bra.svg",
    bgFrom: "#8CA61C",
    bgTo: "#6D8C1A",
    button: "مشاهده و خرید",
  },
  6: {
    image: "/banner/banner-socks.svg",
    bgFrom: "#7A0D8C",
    bgTo: "#A030C7",
    button: "مشاهده و خرید",
  },
};

const banners = computed(() => {
  const apiItems = home.value?.banners?.after_products || [];
  return apiItems.map((b) => {
    const asset = bannerAssets[b.id] || {};
    const finalImage = b.image_desktop || asset.image || "";
    return {
      id: b.id,
      title: b.title,
      link: b.link,
      image: finalImage,
      image_desktop: finalImage,
      bgFrom: asset.bgFrom || "#1f2937",
      bgTo: asset.bgTo || "#111827",
      button: asset.button || "مشاهده",
    };
  });
});

const bannersBeforeAbout = computed(() => {
  const apiItems = home.value?.banners?.before_about || [];
  return apiItems.map((b) => {
    const asset = bannerAssets[b.id] || {};
    const finalImage = b.image_desktop || asset.image || "";
    return {
      id: b.id,
      title: b.title,
      link: b.link,
      image: finalImage,
      image_desktop: finalImage,
      bgFrom: asset.bgFrom || "#1f2937",
      bgTo: asset.bgTo || "#111827",
      button: asset.button || "مشاهده",
    };
  });
});

function handlerLastPosition() {
  if (localStorage.getItem("lastPosition")) {
    window.scrollTo({
      top: parseFloat(localStorage.getItem("lastPosition")),
      behavior: "smooth",
    });
    const btn = document.getElementById(
      `buttonHomeCategory${localStorage.getItem("activeTab")}`,
    );
    if (btn) {
      btn.click();
    }
    setTimeout(() => {
      localStorage.removeItem("activeTab");
      localStorage.removeItem("lastPosition");
    }, 500);
  }
}

let timer = null;
onMounted(() => {
  timer = setInterval(() => {
    if (home.value) {
      setTimeout(() => {
        handlerLastPosition();
      }, 2000);
      clearInterval(timer);
      timer = null;
    }
  }, 500);
});

onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
});
</script>

<style scoped>
.animate-pulse {
  animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.5;
  }
}
</style>
