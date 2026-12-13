<template>
  <div class="relative w-full h-full newProductHome">
    <Swiper
      dir="rtl"
      :modules="[Navigation, Pagination, Autoplay]"
      slides-per-view="auto"
      :space-between="12"
      :loop="true"
      :autoplay="{
        delay: 3000,
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
      }"
      :navigation="{
        nextEl: nextButtonClass,
        prevEl: prevButtonClass,
      }"
      class="hero-swiper py-2"
    >
      <SwiperSlide v-for="item in products" :key="item.id">
        <SharedProductCard
          :product="item"
          :trending-ids="trendingIds"
          :new-ids="newIds"
        />
      </SwiperSlide>
    </Swiper>
  </div>
</template>

<script setup>
import { Swiper, SwiperSlide } from "swiper/vue";
import { Navigation, Pagination, Autoplay } from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

defineProps({
  products: {
    type: Array,
    default: () => [],
  },
  title: {
    type: String,
    default: "",
  },
  prevButtonClass: {
    type: String,
    default: ".offer-prev",
  },
  nextButtonClass: {
    type: String,
    default: ".offer-next",
  },
  trendingIds: {
    type: Array,
    default: () => [],
  },
  newIds: {
    type: Array,
    default: () => [],
  },
});
</script>
<style>
/* فقط در اسلایدر شارژ مجدد و پیشنهادهای شگفت‌انگیز */
.hero-swiper .swiper-slide {
  width: clamp(220px, 24vw, 290px);
}
</style>
