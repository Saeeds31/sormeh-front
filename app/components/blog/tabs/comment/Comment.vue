<template>
  <div>
    <BlogTabsCommentForm
      :article-id="props.articleId"
      @submitted="emit('submitted')"
    />
    <BlogTabsCommentCardcomment :comments="props.comments" />
  </div>
</template>

<script setup>
const props = defineProps({
  articleId: { type: Number, required: true },
  comments: { type: Array, default: () => [] },
});

const emit = defineEmits(["submitted"]);
</script>
