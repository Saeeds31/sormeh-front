<template>
  <div>
    <SharedLoadingOverlay
      :show="loadingStore.isGlobalLoading"
      :message="loadingStore.loadingMessage"
    />

    <!-- هدر با قابلیت تشخیص صفحه محصول یا صفحات خرید -->
    <SharedHeader
      :product-mode="isProductPage"
      :checkout-mode="isCheckoutPage"
      @mobile-menu-change="isMobileMenuOpen = $event"
    />

    <main>
      <slot />
    </main>

    <CartSidebar
      :show="showCartSidebar"
      :cart-items="cartItems"
      @close="closeSidebar"
      @open="openSidebar"
      @cart-updated="loadCartData"
    />

    <!-- فوتر در موبایلِ صفحات محصول و فرایند خرید مخفی می‌شود -->
    <div
      :class="{
        'hidden md:block': isProductPage || isCheckoutPage || isCategoryPage,
      }"
    >
      <SharedFooter />
    </div>

    <!-- نوبار پایین موبایل در صفحات محصول و فرایند خرید حذف می‌شود -->
    <SharedMobileNavigation
      v-if="
        !isProductPage &&
        !isCheckoutPage &&
        !isCategoryPage &&
        !showCartSidebar &&
        !isMobileMenuOpen &&
        !isProductsDrawerOpen
      "
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import { useLoadingStore } from "~/store/loading";
import { useCategoryStore } from "~/store/menu";
import { useApi } from "@/composables/api/useApi";

const route = useRoute();
const loadingStore = useLoadingStore();
const categoryStore = useCategoryStore();
const isMobileMenuOpen = ref(false);
const isProductsDrawerOpen = useState(
  "products-mobile-drawer-open",
  () => false,
);

// تشخیص صفحه محصول
const isProductPage = computed(() => /^\/product\//.test(route.path));

// تشخیص صفحات سبد خرید و مراحل تسویه‌حساب
const isCheckoutPage = computed(() =>
  ["/cart", "/shipping", "/payment"].some((path) =>
    route.path.startsWith(path),
  ),
);

const isCategoryPage = computed(() => route.path === "/categories");

const showCartSidebar = ref(false);
const cartItems = ref([]);

const openSidebar = () => {
  showCartSidebar.value = true;
};
const closeSidebar = () => {
  showCartSidebar.value = false;
};

const loadCartData = async () => {
  if (!process.client) return;
  const token = localStorage.getItem("auth-token");
  const { getCart } = useApi();
  try {
    if (token) {
      const response = await getCart();
      cartItems.value = response.items || [];
    } else {
      const guestCart = JSON.parse(localStorage.getItem("guest-cart") || "{}");
      cartItems.value = guestCart.items || [];
    }
  } catch (err) {
    cartItems.value = [];
  }
};

onMounted(() => {
  loadCartData();
  window.addEventListener("cart-updated", loadCartData);
  window.addEventListener("open-cart-sidebar", openSidebar);
});

onBeforeUnmount(() => {
  window.removeEventListener("cart-updated", loadCartData);
  window.removeEventListener("open-cart-sidebar", openSidebar);
});

try {
  await categoryStore.fetchMenuData();
} catch (error) {
  console.error("Menu fetch error", error);
}
</script>
