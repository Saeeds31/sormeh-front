<template>
  <div
    class="flex flex-row sm:flex-row gap-4 p-5 bg-white border border-gray-100 rounded-2xl hover:shadow-lg transition-all duration-300"
  >
    <figure
      class="md:mx-auto m-0 flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-gray-100 sm:mx-0 sm:h-14 sm:w-14"
    >
      <img
        v-if="avatarUrl && !avatarFailed"
        :src="avatarUrl"
        :alt="`عکس ${displayName}`"
        class="h-full w-full object-cover"
        @error="avatarFailed = true"
      />
      <User v-else class="h-6 w-6 text-gray-500" aria-hidden="true" />
    </figure>

    <div class="flex-1">
      <div class="flex items-start gap-3">
        <div class="min-w-0 flex-1">
          <div class="flex flex-col gap-2 mb-2">
            <div
              class="flex flex-wrap sm:flex-row sm:items-center justify-between gap-1 sm:gap-3"
            >
              <h3 class="text-sm sm:text-base font-bold m-0">
                {{ comment.name }}
              </h3>
              <span class="text-xs sm:text-sm text-muted">
                {{ comment.date }}
              </span>
            </div>
          </div>

          <p class="text-sm sm:text-base leading-relaxed mb-5 m-0">
            {{ comment.content ?? comment.text }}
          </p>
        </div>
      </div>

      <div
        class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 flex-wrap"
      >
        <button
          v-if="!isReply"
          @click="toggleReply"
          class="bg-accent py-1.5 px-4 text-sm rounded-inner hover:opacity-80 transition"
        >
          {{ showReplyForm ? "لغو" : "پاسخ دهید" }}
        </button>

        <div class="flex gap-3">
          <button
            @click="$emit('like', comment.id)"
            class="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-secondary-fade transition"
          >
            <IconLike />
            <span class="text-sm font-medium">{{ comment.likes }}</span>
          </button>

          <button
            @click="$emit('dislike', comment.id)"
            class="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-accent transition"
          >
            <IconDislike />
            <span class="text-sm font-medium">{{ comment.dislikes }}</span>
          </button>
        </div>
      </div>

      <div v-if="showReplyForm" class="mt-4 p-4 bg-accent rounded-inner">
        <textarea
          v-model="replyText"
          placeholder="پاسخ خود را بنویسید..."
          rows="3"
          class="w-full p-3 border rounded-lg text-sm resize-y focus:outline-none focus:ring-2 focus:ring-green-500"
        ></textarea>

        <button
          @click="submitReply"
          class="mt-2 btn text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!replyText.trim()"
        >
          ارسال پاسخ
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="comment.replies?.length"
    class="mr-2 sm:mr-10 mt-3 space-y-3 border-r pr-3"
  >
    <CommentItem
      v-for="reply in comment.replies"
      :key="reply.id"
      :comment="reply"
      :is-reply="true"
      @like="$emit('like', $event)"
      @dislike="$emit('dislike', $event)"
      @reply="$emit('reply', $event)"
    />
  </div>
</template>
<script setup>
import { computed, ref, watch } from "vue";
import { User } from "lucide-vue-next";

const props = defineProps({
  comment: {
    type: Object,
    required: true,
  },
  isReply: {
    type: Boolean,
    default: false,
  },
});
const { $getImageUrl } = useNuxtApp();
const avatarFailed = ref(false);

const displayName = computed(
  () => props.comment.user?.full_name || props.comment.name || "کاربر",
);

const avatarUrl = computed(() => {
  const avatar = (
    props.comment.user?.avatar ||
    props.comment.avatar ||
    ""
  ).trim();

  if (!avatar) return "";

  return /^https?:\/\//i.test(avatar) ? avatar : $getImageUrl(avatar);
});

watch(avatarUrl, () => {
  avatarFailed.value = false;
});

const emit = defineEmits(["like", "dislike", "reply"]);

const showReplyForm = ref(false);
const replyText = ref("");

const toggleReply = () => {
  showReplyForm.value = !showReplyForm.value;
  if (!showReplyForm.value) replyText.value = "";
};

const submitReply = () => {
  if (!replyText.value.trim()) return;

  emit("reply", {
    commentId: props.comment.id,
    text: replyText.value,
  });

  replyText.value = "";
  showReplyForm.value = false;
};
</script>
