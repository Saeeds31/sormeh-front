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

    <div v-if="comments.length === 0" class="text-center py-16">
      <p class="text-base text-gray-500 m-0">
        هنوز نظری ثبت نشده است. اولین نفری باشید که نظر می‌دهد!
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import CommentItem from "./CommentItem.vue";
import { useApi } from "@/composables/api/useApi";
const comments = ref([]);
const route = useRoute();
const { getBlogDetail } = useApi();

try {
  const response = await getBlogDetail(route.params.id);
  const articleComments = response?.data?.article?.comments ?? [];

  comments.value = articleComments.map((item) => ({
    ...item, // user.avatar برای CommentItem حفظ می‌شود
    name: item.user?.full_name || "کاربر",
    date: item.created_at
      ? new Date(item.created_at).toLocaleDateString("fa-IR")
      : "",
    likes: item.likes ?? 0,
    dislikes: item.dislikes ?? 0,
  }));
} catch (error) {
  console.error("خطا در دریافت نظرات مقاله:", error);
}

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
