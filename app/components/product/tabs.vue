<template>
  <Section class="flex flex-col gap-4">
    <div class="w-full">
      <ProductTabsSectionTab
        :specifications="props.specifications"
        :description="props.description"
        :comments="commentsData"
        :similar-products="similarProducts"
      />
    </div>
  </Section>
</template>

<script setup>
import { computed } from "vue";
import { useApi } from "@/composables/api/useApi";

const props = defineProps({
  specifications: Array,
  description: {
    type: String,
    default: "",
  },
  productId: {
    type: [String, Number],
    required: true,
  },
});

const commentsData = ref(null);
const { getSimilarProducts } = useApi();

const { data: similarData } = await useAsyncData(
  () => `similar-products-${props.productId}`,
  () => {
    if (!props.productId) return null;
    return getSimilarProducts(props.productId);
  },
  {
    watch: [() => props.productId],
  },
);

const similarProducts = computed(() => {
  return similarData.value?.data?.similar_products || [];
});
</script>
