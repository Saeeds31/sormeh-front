<template>
  <main class="container mx-auto" dir="rtl">
    <!-- بردکرامب داینامیک -->
    <sharedBreadCrumb :items="breadcrumbItems" />

    <section class="flex flex-col lg:flex-row gap-6 md:mt-10">
      <!-- سایدبار دسکتاپ -->
      <ProductsAside class="hidden lg:block" v-model:selectedCategories="filters.categories"
        v-model:selectedAttributeValues="filters.attribute_values" v-model:onlyAvailable="filters.inStock"
        v-model:priceRange="filters.priceRange" v-model:query="filters.search" @apply-filter="applyFilters" />

      <div class="flex-1">
        <!-- مرتب‌سازی -->
        <ProductsSort class="hidden lg:block" v-model="sortBy" :total="paginationData?.total ?? 0" />

        <!-- چیپ‌های فیلتر فعال -->
        <div v-if="activeFilters.length" class="flex flex-wrap items-center justify-start gap-3 my-3">
          <button @click="clearAllFilters"
            class="flex items-center gap-2 text-red-500 border-2 !border-red-300 px-3 py-1.5 rounded-md text-xs hover:bg-red-50">
            <IconTrashRed class="w-4 h-4" />
            حذف همه فیلترها
          </button>

          <div class="flex flex-wrap gap-2">
            <div v-for="filter in activeFilters" :key="filter.key + '-' + (filter.id ?? '')"
              class="flex items-center gap-2 border-2 !border-gray-200 bg-white px-3 py-1.5 rounded-md text-xs text-gray-500">
              {{ filter.label }}
              <X class="w-3 h-3 cursor-pointer hover:text-red-500" @click="removeFilter(filter)" />
            </div>
          </div>
        </div>

        <!-- فیلتر موبایل -->
        <ProductsFilterMobile class="lg:hidden" v-model:selectedCategories="filters.categories"
          v-model:selectedAttributeValues="filters.attribute_values" v-model:onlyAvailable="filters.inStock"
          v-model:priceRange="filters.priceRange" v-model:query="filters.search" v-model:sortBy="sortBy"
          @apply-filter="applyFilters" />

        <!-- حالت‌های بارگذاری -->
        <div v-if="pending" class="text-center text-gray-500 mt-6">
          <SharedLoadingSpinner size="lg" />
        </div>

        <div v-else-if="error" class="text-center text-red-500 mt-6">
          خطا در دریافت محصولات
        </div>

        <div v-else-if="!products?.length" class="text-center text-gray-500 mt-6">
          محصولی یافت نشد.
        </div>

        <!-- لیست محصولات -->
        <div v-else id="productList" class="mt-5">
          <div class="flex flex-col gap-3 sm:hidden">
            <ProductCardHorizontal v-for="item in products" :key="item.id" :product="item" />
          </div>

          <div class="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <SharedProductCard v-for="item in products" :key="item.id" :product="item" />
          </div>
        </div>

        <ProductsPagination v-if="!pending && !error && products?.length" v-model="currentPage"
          :total-pages="totalPages" class="mt-6" />
      </div>
    </section>

    <!-- بخش توضیحات دسته‌بندی (فقط وقتی دسته داریم) -->
    <section v-if="!pending && hasCategory && categoryDescription" class="mt-12 border-t border-gray-200 pt-8">
      <h1 class="text-xl font-bold mb-4 text-gray-800">
        {{ categoryHeading }}
      </h1>

      <div class="relative">
        <!-- محتوای نمایشی (با محدودیت ارتفاع) -->
        <div ref="visibleRef" class="category-description overflow-hidden transition-all duration-500 ease-in-out"
          :class="!isExpanded ? 'max-h-[320px]' : 'max-h-none'" v-html="categoryDescription" />

        <!-- گرادیان محو شدن -->
        <div v-if="!isExpanded && isDescriptionLong"
          class="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent pointer-events-none" />

        <!-- المان مخفی برای اندازه‌گیری ارتفاع واقعی متن -->
        <div ref="measureRef"
          class="category-description absolute top-0 left-0 right-0 invisible pointer-events-none opacity-0 -z-10"
          aria-hidden="true" v-html="categoryDescription" />
      </div>

      <div v-if="!isExpanded && isDescriptionLong" class="flex justify-center mt-4">
        <button @click="toggleDescription" type="button"
          class="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-pink-500 border-2 !border-pink-200 rounded-lg hover:bg-pink-50 transition-colors">
          مطالعه بیشتر
          <ChevronDown class="w-4 h-4 transition-transform duration-300" :class="{ 'rotate-180': isExpanded }" />
        </button>
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useApi } from "@/composables/api/useApi";
import { usePageLoading } from "@/composables/usePageLoading";
import { useCategoryStore } from "~/store/menu.js";
import ProductCardHorizontal from "~/components/shared/ProductCardHorizontal.vue";
import { X, ChevronDown } from "lucide-vue-next";

const { getProducts, getBase } = useApi();
const { fetchWishlist } = useWishlist();
const { loadPageWithBase } = usePageLoading();
const route = useRoute();
const router = useRouter();

const config = useRuntimeConfig();
const requestUrl = useRequestURL();
const origin = requestUrl.origin;
const siteImageUrl = config.public.siteImageUrl;

const categoryStore = useCategoryStore();
await categoryStore.fetchMenuData();

/* ------------------------------------------------------------------
   slug ↔ id  (URL با slug کار می‌کند، فیلترها و API با id)
------------------------------------------------------------------ */
const allCategories = computed(() => {
  const list =
    categoryStore.filters?.data?.categories ||
    categoryStore.filters?.categories ||
    [];

  const flat = [];
  const seen = new Set();

  const walk = (items) => {
    (items || []).forEach((cat) => {
      if (!cat || seen.has(cat.id)) return;
      seen.add(cat.id);
      flat.push(cat);
      walk(cat.sub_categories || cat.children || cat.all_children);
    });
  };
  walk(list);
  return flat;
});

const findCategory = (value) =>
  allCategories.value.find(
    (cat) =>
      String(cat.slug) === String(value) || String(cat.id) === String(value),
  );

/* ------------------------------------------------------------------
   slug های مسیر
------------------------------------------------------------------ */
const slugArray = computed(() => {
  const s = route.params.slug;
  if (!s) return [];
  return Array.isArray(s) ? s : [s];
});

const categorySlug = computed(() => {
  const arr = slugArray.value;
  return arr.length ? arr[arr.length - 1] : "";
});

/* ------------------------------------------------------------------
   تشخیص دسته از slug مسیر — باید قبل از filters تعریف شود
------------------------------------------------------------------ */
const pathCategory = computed(() =>
  categorySlug.value ? findCategory(categorySlug.value) : null,
);

const hasPathCategory = computed(() => !!pathCategory.value?.id);

/* ------------------------------------------------------------------
   خواندن دسته‌بندی از کوئری (URL با slug یا category_ids)
------------------------------------------------------------------ */
const readCategories = (query) => {
  if (query.category) {
    return String(query.category)
      .split(",")
      .map((slug) => findCategory(slug)?.id)
      .filter((id) => id !== undefined && id !== null);
  }
  if (query.category_ids) {
    return String(query.category_ids).split(",");
  }
  return [];
};

/* ------------------------------------------------------------------
   افزودن آیدی دسته‌ی مسیر به لیست دسته‌های انتخاب‌شده
   (تا در سایدبار به‌عنوان انتخاب‌شده نمایش داده شود و مسیر باز بماند)
------------------------------------------------------------------ */
function withPathCategory(ids = []) {
  const list = (ids || []).map(String);
  const pathId = pathCategory.value?.id;
  if (pathId != null && !list.includes(String(pathId))) {
    list.push(String(pathId));
  }
  return list;
}

const toNumberArray = (v) =>
  v ? String(v).split(",").filter(Boolean).map(Number) : [];

/* ------------------------------------------------------------------
   State فیلترها
------------------------------------------------------------------ */
const filters = ref({
  search: route.query.search || "",
  categories: withPathCategory(readCategories(route.query)),
  attribute_values: toNumberArray(route.query.attribute_values),
  inStock: route.query.in_stock === "1",
  priceRange: [
    route.query.min_price ? Number(route.query.min_price) : "",
    route.query.max_price ? Number(route.query.max_price) : "",
  ],
});

const sortBy = ref(route.query.sort_by || "newest");
const currentPage = ref(Number(route.query.page) || 1);

const effectiveCategoryIds = computed(() => {
  const ids = new Set(filters.value.categories.map(String));
  return [...ids];
});

/* ------------------------------------------------------------------
   پارامترهای API
   - به API همان attribute_value_ids را می‌فرستیم (با id)
------------------------------------------------------------------ */
const apiParams = computed(() => {
  const ids = effectiveCategoryIds.value;
  // اگر دسته‌ی مسیر داریم و فقط همان در لیست است، category_ids را نفرست
  const onlyPathCategory =
    hasPathCategory.value &&
    ids.length === 1 &&
    String(ids[0]) === String(pathCategory.value.id);

  return {
    search: filters.value.search || undefined,
    in_stock: filters.value.inStock ? 1 : undefined,
    min_price: filters.value.priceRange[0] || undefined,
    max_price: filters.value.priceRange[1] || undefined,
    category_slug: categorySlug.value || undefined,
    category_ids:
      !onlyPathCategory && ids.length ? ids.join(",") : undefined,
    attribute_value_ids: filters.value.attribute_values.length
      ? filters.value.attribute_values.join(",")
      : undefined,
    sort_by: sortBy.value || undefined,
    page: currentPage.value || undefined,
  };
});

/* ------------------------------------------------------------------
   بارگذاری اولیه
------------------------------------------------------------------ */
const pending = ref(true);
const error = ref(null);
const data = ref(null);

try {
  await loadPageWithBase(
    [
      async () => {
        const response = await getProducts(apiParams.value);
        data.value = response;
        return response;
      },
      async () => await fetchWishlist(),
    ],
    "در حال بارگذاری محصولات...",
    getBase,
  );
} catch (err) {
  error.value = err;
  console.error("خطا در بارگذاری محصولات:", err);
} finally {
  pending.value = false;
}

const products = computed(() => data.value?.data?.data || []);
const paginationData = computed(() => data.value?.data || {});
const totalPages = computed(() => paginationData.value.last_page || 1);

/* اطلاعات دسته مسیر (اگر از API بیاید یا از استور) */
const category = computed(() => {
  if (data.value?.category?.id) return data.value.category;
  return pathCategory.value || null;
});

const hasCategory = computed(() => !!category.value?.id);

/* ------------------------------------------------------------------
   برچسب دسته‌ها برای چیپ‌ها
------------------------------------------------------------------ */
const findLabelCategory = (cate) => {
  return (
    allCategories.value.find((c) => String(c.id) === String(cate))?.title ||
    `دسته ${cate}`
  );
};

/* ------------------------------------------------------------------
   دیکشنری id → name برای attribute valueها
   (برای نمایش در چیپ‌ها)
------------------------------------------------------------------ */
const attributeValueMap = computed(() => {
  const map = {};
  const attrs =
    categoryStore.filters?.data?.attributes ||
    categoryStore.filters?.attributes ||
    [];
  attrs.forEach((attr) => {
    (attr.values || []).forEach((val) => {
      // value همان name نمایشی است (مثلاً "100 گرم")
      map[val.id] = val.value;
    });
  });
  return map;
});

/* ------------------------------------------------------------------
   چیپ‌های فیلتر فعال
------------------------------------------------------------------ */
const activeFilters = computed(() => {
  const tags = [];

  if (filters.value.search)
    tags.push({ label: `جستجو: ${filters.value.search}`, key: "search" });

  if (filters.value.inStock)
    tags.push({ label: "فقط موجود", key: "inStock" });

  filters.value.categories.forEach((cate) => {
    tags.push({
      label: findLabelCategory(cate),
      id: cate,
      key: "categories",
    });
  });

  // هر attribute value یک چیپ جدا (با name)
  filters.value.attribute_values.forEach((id) => {
    tags.push({
      label: attributeValueMap.value[id] || `#${id}`,
      id,
      key: "attribute_values",
    });
  });

  if (filters.value.priceRange[0] || filters.value.priceRange[1]) {
    tags.push({
      label: `قیمت: ${filters.value.priceRange[0]} تا ${filters.value.priceRange[1]}`,
      key: "price",
    });
  }

  return tags;
});

/* ------------------------------------------------------------------
   حذف فیلترها
------------------------------------------------------------------ */
async function removeFilter(filter) {
  if (filter.key === "search") filters.value.search = "";
  if (filter.key === "inStock") filters.value.inStock = false;
  if (filter.key === "categories") {
    if (
      pathCategory.value?.id != null &&
      String(filter.id) === String(pathCategory.value.id)
    ) {
      removedPathCategory = true;
    }
    filters.value.categories = filters.value.categories.filter(
      (id) => String(id) !== String(filter.id),
    );
  }
  if (filter.key === "attribute_values") {
    if (filter.id !== undefined) {
      filters.value.attribute_values = filters.value.attribute_values.filter(
        (id) => String(id) !== String(filter.id),
      );
    } else {
      filters.value.attribute_values = [];
    }
  }
  if (filter.key === "price") filters.value.priceRange = ["", ""];

  await applyFilters();
}

function clearAllFilters() {
  filters.value.search = "";
  filters.value.inStock = false;
  filters.value.categories = [];
  filters.value.attribute_values = [];
  filters.value.priceRange = ["", ""];
  removedPathCategory = true;
  applyFilters();
}

/* ------------------------------------------------------------------
   رفرش
------------------------------------------------------------------ */
const refresh = async () => {
  pending.value = true;
  error.value = null;
  try {
    await loadPageWithBase(
      [
        async () => {
          const response = await getProducts(apiParams.value);
          data.value = response;
          return response;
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

/* ------------------------------------------------------------------
   اعمال فیلترها → URL
------------------------------------------------------------------ */
let skipPageWatch = false;

async function applyFilters() {
  const query = {};

  if (apiParams.value.search) query.search = apiParams.value.search;
  if (apiParams.value.in_stock) query.in_stock = apiParams.value.in_stock;
  if (apiParams.value.min_price) query.min_price = apiParams.value.min_price;
  if (apiParams.value.max_price) query.max_price = apiParams.value.max_price;
  if (filters.value.attribute_values.length)
    query.attribute_values = filters.value.attribute_values.join(",");
  if (sortBy.value && sortBy.value !== "newest") query.sort_by = sortBy.value;

  const ids = filters.value.categories || [];

  if (
    hasPathCategory.value &&
    ids.length === 1 &&
    String(ids[0]) === String(category.value.id)
  ) {
    skipPageWatch = true;
    currentPage.value = 1;
    await nextTick();
    skipPageWatch = false;
    await router.push({ query });
    return;
  }

  if (hasPathCategory.value && ids.length === 0) {
    skipPageWatch = true;
    currentPage.value = 1;
    await nextTick();
    skipPageWatch = false;
    await router.push({ path: "/products", query });
    return;
  }
  const slugs = ids.map((id) => findCategory(id)?.slug).filter(Boolean);

  skipPageWatch = true;
  currentPage.value = 1;
  await nextTick();
  skipPageWatch = false;

  if (slugs.length > 0) {
    if (slugs.length === 1) {
      await router.push({ path: `/products/${slugs[0]}`, query });
    } else {
      query.category = slugs.join(",");
      await router.push({ path: "/products", query });
    }
  } else if (ids.length > 0) {
    query.category_ids = ids.join(",");
    await router.push({ path: "/products", query });
  } else {
    await router.push({ path: "/products", query });
  }
}

/* ------------------------------------------------------------------
   Watchers
------------------------------------------------------------------ */
let syncingFromRoute = false;
let removedPathCategory = false;

watch(sortBy, () => {
  if (syncingFromRoute) return;
  applyFilters();
});

watch(currentPage, async (newPage) => {
  if (skipPageWatch) return;

  const query = { ...route.query };
  if (newPage > 1) {
    query.page = newPage;
  } else {
    delete query.page;
  }
  await router.push({ query });
});

watch(categorySlug, (newSlug) => {
  filters.value.search = "";
  filters.value.categories = withPathCategory([]);
  filters.value.attribute_values = [];
  filters.value.inStock = false;
  filters.value.priceRange = ["", ""];
  sortBy.value = "newest";
  currentPage.value = 1;
});

watch(
  () => route.query,
  (newQuery) => {
    syncingFromRoute = true;

    filters.value.search = newQuery.search || "";
    filters.value.inStock = newQuery.in_stock === "1";
    filters.value.attribute_values = newQuery.attribute_values
      ? String(newQuery.attribute_values).split(",").map(Number)
      : [];
    filters.value.priceRange = [
      newQuery.min_price ? Number(newQuery.min_price) : "",
      newQuery.max_price ? Number(newQuery.max_price) : "",
    ];
    sortBy.value = newQuery.sort_by || "newest";
    currentPage.value = Number(newQuery.page) || 1;

    const fromQuery = readCategories(newQuery);
    // اگر کاربر دسته‌ی مسیر را حذف کرده، دوباره اضافه نکن
    filters.value.categories = removedPathCategory
      ? fromQuery
      : withPathCategory(fromQuery);

    nextTick(() => {
      syncingFromRoute = false;
      removedPathCategory = false;
    });

    refresh();
  },
);

/* ------------------------------------------------------------------
   SEO
------------------------------------------------------------------ */
const pageTitle = computed(() =>
  hasCategory.value
    ? category.value.meta_title || `${category.value.title} | سیمون جاوید`
    : "همه محصولات | سیمون جاوید",
);

const pageDescription = computed(() =>
  hasCategory.value
    ? category.value.meta_description ||
    (category.value.description
      ? category.value.description
        .replace(/<[^>]*>/g, "")
        .slice(0, 160)
        .trim()
      : `خرید ${category.value.title} از سیمون جاوید با ارسال سریع.`)
    : "مشاهده‌ی همه‌ی محصولات فروشگاه سیمون جاوید با امکان فیلتر بر اساس دسته‌بندی، قیمت و موجودی.",
);

const canonicalUrl = computed(() => {
  const path = route.path.replace(/\/$/, "");
  return `${origin}${path}`;
});

const breadcrumbItems = computed(() => {
  const items = [{ label: "محصولات", href: "/products" }];
  if (!hasPathCategory.value) return items;
  const slugParts = slugArray.value;
  let accumulated = "/products";
  slugParts.forEach((part, i) => {
    accumulated += `/${part}`;
    const isLast = i === slugParts.length - 1;
    const cat = findCategory(part);
    const label =
      isLast && cat?.title
        ? cat.title
        : decodeURIComponent(part).replace(/-/g, " ");
    items.push({ label, href: accumulated });
  });
  return items;
});

const categoryHeading = computed(() =>
  hasCategory.value ? `درباره‌ی ${category.value.title}` : "درباره‌ی محصولات",
);

const categoryDescription = computed(() => {
  if (!hasCategory.value) return "";
  const desc = category.value.description;
  if (!desc || desc === "null") return "";
  return desc;
});

/* ------------------------------------------------------------------
   مطالعه بیشتر / کمتر
------------------------------------------------------------------ */
const isExpanded = ref(false);
const isDescriptionLong = ref(false);
const visibleRef = ref(null);
const measureRef = ref(null);

const DESCRIPTION_MAX_HEIGHT = 320;

const measureDescription = () => {
  if (typeof window === "undefined") return;
  if (!measureRef.value) {
    isDescriptionLong.value = false;
    return;
  }
  const realHeight = measureRef.value.scrollHeight;
  isDescriptionLong.value = realHeight > DESCRIPTION_MAX_HEIGHT + 10;
};

const checkDescriptionLength = async () => {
  if (typeof window === "undefined") return;

  isExpanded.value = false;
  await nextTick();
  measureDescription();

  if (typeof requestAnimationFrame !== "undefined") {
    requestAnimationFrame(() => measureDescription());
  }
};
function toggleDescription() {
  isExpanded.value = !isExpanded.value;
  if (!isExpanded.value) {
    visibleRef.value?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }
}

watch(
  () => categoryDescription.value,
  () => checkDescriptionLength(),
  { immediate: true, flush: "post" },
);

watch(
  () => category.value?.id,
  () => checkDescriptionLength(),
  { flush: "post" },
);

onMounted(() => {
  if (typeof window === "undefined") return;
  const handler = () => {
    if (!isExpanded.value) measureDescription();
  };
  window.addEventListener("resize", handler);
  onBeforeUnmount(() => window.removeEventListener("resize", handler));
});

/* ------------------------------------------------------------------
   SEO Meta
------------------------------------------------------------------ */
const hasFilterOrSearchParams = computed(() => {
  const q = route.query;
  return Boolean(
    q.search ||
      q.in_stock ||
      q.min_price ||
      q.max_price ||
      q.attribute_values ||
      q.category ||
      q.category_ids ||
      (q.sort_by && q.sort_by !== "newest"),
  );
});

const effectiveCanonicalUrl = computed(() =>
  !hasFilterOrSearchParams.value && currentPage.value > 1
    ? `${canonicalUrl.value}?page=${currentPage.value}`
    : canonicalUrl.value,
);

useSeoMeta({
  title: () => pageTitle.value,
  description: () => pageDescription.value,
  ogTitle: () => pageTitle.value,
  ogDescription: () => pageDescription.value,
  ogType: "website",
  ogUrl: () => effectiveCanonicalUrl.value,
  ogImage: () =>
    hasCategory.value && category.value.main_image
      ? `${siteImageUrl}/${category.value.main_image.replace(/^\/+/, "")}`
      : `${siteImageUrl}/og-default.jpg`,
  twitterCard: "summary_large_image",
  robots: () =>
    hasFilterOrSearchParams.value ? "noindex, follow" : "index, follow",
});

useHead(() => ({
  link: [
    {
      rel: "canonical",
      href: effectiveCanonicalUrl.value,
    },
  ],
  script: [
    {
      key: "category-breadcrumb-jsonld",
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems.value.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.label,
          item: item.href ? `${origin}${item.href}` : undefined,
        })),
      }),
    },
  ],
}));
</script>

<style scoped>
.category-description {
  color: #4b5563;
  line-height: 2;
  font-size: 0.95rem;
}

.category-description :deep(h1),
.category-description :deep(h2),
.category-description :deep(h3) {
  font-weight: 800;
  color: var(--jb-text, #1f2937);
  margin: 1.5rem 0 0.75rem;
  padding-right: 12px;
  border-right: 4px solid var(--jb-pink-400, #f472b6);
}

.category-description :deep(p) {
  margin-bottom: 1rem;
}

.category-description :deep(ul),
.category-description :deep(ol) {
  padding-right: 1.5rem;
  margin-bottom: 1rem;
}

.category-description :deep(li) {
  margin-bottom: 0.5rem;
}

.category-description :deep(table) {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  border: 1.5px solid var(--jb-pink-200, #fbcfe8);
  border-radius: 14px;
  overflow: hidden;
  margin: 1.25rem 0;
}

.category-description :deep(thead) {
  background: linear-gradient(135deg, #ffeaf2, #ffe0eb);
}

.category-description :deep(th) {
  padding: 14px 18px;
  font-weight: 800;
  font-size: 0.85rem;
  color: var(--jb-text, #1f2937);
  text-align: right;
  border-bottom: 2px dashed var(--jb-pink-300, #f9a8d4);
}

.category-description :deep(td) {
  padding: 14px 18px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--jb-text-soft, #6b7280);
  border-bottom: 1px solid var(--jb-pink-100, #fce7f3);
}

.category-description :deep(tr:last-child td) {
  border-bottom: none;
}

.category-description :deep(tbody tr:hover) {
  background: var(--jb-pink-50, #fdf2f8);
}

.category-description {
  will-change: max-height;
}

.category-description[aria-hidden="true"] {
  visibility: hidden;
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: -1;
}

.category-description::-webkit-scrollbar {
  width: 6px;
}

.category-description::-webkit-scrollbar-thumb {
  background: #fbcfe8;
  border-radius: 3px;
}
</style>