<!-- app/components/blog/tabs/comment/Form.vue -->
<template>
  <div class="p-3 mt-6 rounded-inner border shadow-sm pad">
    <h3 class="text-lg font-bold mb-4 m-0">نظر خود را بنویسید</h3>

    <form @submit.prevent="submitComment" class="space-y-4">
      <div class="w-full flex flex-col md:flex-row gap-3">
        <div class="w-full md:w-[30%]">
          <label class="block text-sm font-medium mb-2">
            نام و نام خانوادگی
          </label>
          <input
            v-model="formData.name"
            type="text"
            placeholder="نام خود را وارد کنید"
            required
            class="w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div class="w-full md:w-[30%]">
          <label class="block text-sm font-medium mb-2"> شماره تماس </label>
          <input
            v-model="formData.phone"
            type="tel"
            placeholder="09xxxxxxxxx"
            required
            class="w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
      </div>

      <div>
        <label class="block text-sm font-medium mb-2"> نظر شما </label>
        <textarea
          v-model="formData.text"
          rows="5"
          placeholder="نظر خود را بنویسید..."
          required
          class="w-full px-4 py-3 border rounded-lg text-sm resize-y focus:outline-none focus:ring-2 focus:ring-green-500"
        ></textarea>
      </div>

      <div class="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="submit"
          :disabled="!isFormValid"
          class="btn disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ثبت نظر
        </button>

        <button
          type="button"
          @click="resetForm"
          class="bg-accent px-6 py-2.5 text-sm rounded-inner"
        >
          پاک کردن
        </button>
      </div>
    </form>
  </div>
</template>
<script setup>
import { ref, computed } from "vue";
import { toast } from "vue3-toastify";
import { useApi } from "@/composables/api/useApi";

const props = defineProps({
  articleId: { type: Number, required: true },
});

const emit = defineEmits(["submitted"]);
const { postArticleComment } = useApi();

const emptyForm = () => ({ name: "", phone: "", text: "" });
const formData = ref(emptyForm());
const sending = ref(false);

const isFormValid = computed(() =>
  Boolean(
    formData.value.name.trim() &&
    formData.value.phone.trim() &&
    formData.value.text.trim(),
  ),
);

const resetForm = () => {
  formData.value = emptyForm();
};

const submitComment = async () => {
  if (sending.value || !isFormValid.value) return;

  if (!Number.isInteger(props.articleId) || props.articleId <= 0) {
    toast.error("شناسهٔ مقاله مشخص نیست؛ نظری ارسال نشد.");
    return;
  }

  sending.value = true;

  try {
    const payload = new FormData();
    payload.append("content", formData.value.text.trim());
    // نام این دو فیلد برای API مقاله هنوز تأیید نشده:
    payload.append("name", formData.value.name.trim());
    payload.append("phone", formData.value.phone.trim());

    const result = await postArticleComment(props.articleId, payload);

    if (!result?.comment?.id) {
      toast.warning("ثبت نظر تأیید نشد؛ متن شما حفظ شد.");
      return;
    }

    toast.success(result.message?.trim() || "نظر شما ثبت شد.");
    resetForm();
    emit("submitted");
  } catch (error) {
    const status = error.response?.status;
    const messages = {
      401: "برای ثبت نظر ابتدا وارد حساب کاربری شوید.",
      403: "اجازهٔ ثبت نظر برای این درخواست وجود ندارد.",
      404: "مسیر ثبت دیدگاه یا مقاله پیدا نشد.",
      405: "این مسیر درخواست ثبت نظر را نمی‌پذیرد.",
      422: "اطلاعات فرم با فیلدهای مورد انتظار سرور مطابقت ندارد.",
    };

    toast.error(messages[status] ?? "ثبت نظر تأیید نشد؛ متن شما حفظ شد.");
  } finally {
    sending.value = false;
  }
};
</script>
