<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-5">
    <div
      class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 my-6 pb-4 border-b-2 border-gray-200"
    >
      <h2 class="text-lg sm:text-base">نظرات کاربران</h2>
      <span class="text-sm sm:text-base text-gray-500"
        >({{ comments.length }} نظر)</span
      >
    </div>

    <div class="space-y-6">
      <CommentItem
        v-for="comment in comments"
        :key="comment.id"
        :comment="comment"
        class=""
        @like="handleLike"
        @dislike="handleDislike"
        @reply="handleReply"
      />
    </div>

    <p v-if="!productId || loading" class="text-center py-8">
      در حال دریافت نظرات محصول…
    </p>
    <p v-else-if="loadError" class="text-center py-8" role="alert">
      {{ loadError }}
    </p>
    <div v-else-if="comments.length === 0" class="text-center py-16">
      <p class="text-base text-gray-500 m-0">
        هنوز نظری ثبت نشده است. اولین نفری باشید که نظر می‌دهد!
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import CommentItem from "./CommentItem.vue";
import { useApi } from "@/composables/api/useApi";
import { useProductStore } from "~/store/product.js";

const route = useRoute();
const productStore = useProductStore();
const { getProductComments } = useApi();

const comments = ref([]);
const loading = ref(false);
const loadError = ref("");

// دقیقاً همان شناسه‌ای که Form.vue برای ثبت نظر استفاده می‌کند
const productId = computed(
  () => productStore.product?.[route.params.id]?.product?.id,
);

function extractComments(response) {
  // useApi قبلاً res.data را برگردانده است.
  const body = response?.data ?? response;
  const list = body?.comments ?? body;
  const items = Array.isArray(list) ? list : list?.data;

  if (!Array.isArray(items)) {
    throw new Error("آرایهٔ نظرات در پاسخ API محصول پیدا نشد.");
  }
  return items;
}

function normalizeComments(items) {
  return items
    .filter((item) => item && Number(item.status) === 1)
    .map((item) => ({
      ...item,
      name: item.user?.full_name || item.name || "کاربر",
      avatar: item.user?.avatar || item.avatar || "",
      text: item.content ?? item.text ?? "",
      date: item.created_at
        ? new Date(item.created_at).toLocaleDateString("fa-IR")
        : "",
      likes: item.likes ?? 0,
      dislikes: item.dislikes ?? 0,
      replies: Array.isArray(item.replies)
        ? normalizeComments(item.replies)
        : [],
    }));
}

watch(
  productId,
  async (id, _, onCleanup) => {
    let active = true;
    onCleanup(() => {
      active = false;
    });

    comments.value = [];
    loadError.value = "";
    loading.value = Boolean(id);
    if (!id) return;

    try {
      const response = await getProductComments(id);
      if (active) {
        comments.value = normalizeComments(extractComments(response));
      }
    } catch (error) {
      if (active) {
        loadError.value = "دریافت نظرات محصول انجام نشد.";
        console.error("خطا در دریافت نظرات محصول:", error);
      }
    } finally {
      if (active) loading.value = false;
    }
  },
  { immediate: true },
);

const findComment = (commentId) => {
  for (const comment of comments.value) {
    if (comment.id === commentId) return comment;

    if (comment.replies) {
      const reply = comment.replies.find((r) => r.id === commentId);
      if (reply) return reply;
    }
  }
  return null;
};

const handleLike = (commentId) => {
  const comment = findComment(commentId);
  if (comment) {
    comment.likes++;
  }
};

const handleDislike = (commentId) => {
  const comment = findComment(commentId);
  if (comment) {
    comment.dislikes++;
  }
};

const handleReply = ({ commentId, text }) => {
  const comment = comments.value.find((c) => c.id === commentId);
  if (comment) {
    if (!comment.replies) {
      comment.replies = [];
    }
    comment.replies.push({
      id: Date.now(),
      name: "شما",
      avatar: "https://i.pravatar.cc/150?img=20",
      date: "الان",
      text,
      likes: 0,
      dislikes: 0,
    });
  }
};
</script>
