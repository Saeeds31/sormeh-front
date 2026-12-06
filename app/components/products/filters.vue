<template>
  <div class="p-4 rounded-inner lg:bg-[#F2EFF9]">
    <!-- عنوان فیلتر -->
    <div class="flex justify-between items-center mb-4">
      <h3 class="font-bold">دسته‌بندی</h3>

      <button
        type="button"
        class="p-1"
        :aria-expanded="!collapsed"
        aria-label="باز یا بسته کردن دسته‌بندی‌ها"
        @click="collapsed = !collapsed"
      >
        <!-- <IconArrowTop v-if="collapsed" />
        <IconArrowBottom v-else /> -->
      </button>
    </div>

    <div v-show="!collapsed" class="flex flex-col gap-3">
      <div
        v-for="cat in categories"
        :key="cat.id"
        class="flex flex-col gap-2 border-b last:border-b-0 pb-3"
      >
        <!-- دسته اصلی -->
        <div class="flex justify-between items-center">
          <div class="flex items-center gap-2">
            <input
              type="checkbox"
              :value="cat.id"
              v-model="localSelectedCategories"
              class="ml-2 accent-green-600"
            />
            <span class="font-bold text-sm text-gray-800">
              {{ cat.title }}
            </span>
          </div>

          <!-- فلش باز و بسته کردن اگر فرزند دارد -->
          <button
            v-if="hasChildren(cat)"
            type="button"
            class="p-1"
            :aria-expanded="isSubOpen(cat.id)"
            :aria-label="
              isSubOpen(cat.id)
                ? `بستن زیرمجموعه‌های ${cat.title}`
                : `باز کردن زیرمجموعه‌های ${cat.title}`
            "
            @click="toggleSub(cat.id)"
          >
            <IconArrowTop v-if="isSubOpen(cat.id)" />
            <IconArrowBottom v-else />
          </button>
        </div>

        <!-- زیرمجموعه‌های سطح اول -->
        <div
          v-if="hasChildren(cat) && isSubOpen(cat.id)"
          class="pr-3 flex flex-col gap-2 mt-1"
        >
          <div
            v-for="sub in getChildren(cat)"
            :key="sub.id"
            class="flex flex-col gap-2"
          >
            <!-- زیرمجموعه سطح اول -->
            <div class="flex justify-between items-center">
              <div class="flex items-center">
                <input
                  type="checkbox"
                  :value="sub.id"
                  v-model="localSelectedCategories"
                  class="ml-3 accent-green-600"
                />
                <span class="text-sm font-medium text-gray-700">
                  {{ sub.title }}
                </span>
              </div>

              <button
                v-if="hasChildren(sub)"
                type="button"
                class="p-3"
                :aria-expanded="isSubOpen(sub.id)"
                :aria-label="
                  isSubOpen(sub.id)
                    ? `بستن زیرمجموعه‌های ${sub.title}`
                    : `باز کردن زیرمجموعه‌های ${sub.title}`
                "
                @click="toggleSub(sub.id)"
              >
                <IconArrowTop v-if="isSubOpen(sub.id)" />
                <IconArrowBottom v-else />
              </button>
            </div>

            <!-- فرزندان سطح دوم (برگ‌ها) -->
            <div
              v-if="hasChildren(sub) && isSubOpen(sub.id)"
              class="pr-4 flex flex-col !gap-3"
            >
              <label
                v-for="child in getChildren(sub)"
                :key="child.id"
                class="flex justify-start items-center cursor-pointer text-sm text-muted hover:text-primary"
              >
                <input
                  type="checkbox"
                  :value="child.id"
                  v-model="localSelectedCategories"
                  class="ml-6 accent-green-600"
                />
                <span>{{ child.title }}</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";

const props = defineProps({
  selectedCategories: {
    type: Array,
    default: () => [],
  },
  categories: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(["update:selectedCategories"]);

const collapsed = ref(false);
const localSelectedCategories = ref([...props.selectedCategories]);
const openSubs = ref({});

const sameIds = (a, b) =>
  a.length === b.length &&
  a.every((id, index) => String(id) === String(b[index]));

const toggleSub = (id) => {
  openSubs.value[id] = !openSubs.value[id];
};

const isSubOpen = (id) => Boolean(openSubs.value[id]);

const getChildren = (item) => {
  return item?.children || item?.all_children || [];
};

const hasChildren = (item) => {
  const children = getChildren(item);
  return Array.isArray(children) && children.length > 0;
};

/**
 * شناسهٔ همهٔ والدینی که حداقل یک فرزندِ انتخاب‌شده (در هر عمقی) دارند
 * را برمی‌گرداند تا مسیر از ریشه تا برگ انتخاب‌شده باز بماند.
 */
function computeSelectedPath(categories, selectedIds) {
  const selected = new Set(selectedIds.map(String));
  const path = new Set();

  const walk = (nodes, ancestors) => {
    let anySelected = false;
    for (const node of nodes) {
      const isSelected = selected.has(String(node.id));

      let childHasSelected = false;
      const children = getChildren(node);
      if (children.length) {
        childHasSelected = walk(children, [...ancestors, node.id]);
      }

      if (isSelected || childHasSelected) {
        anySelected = true;
        // خود گره اگر فرزند دارد باید باز باشد (تا فرزند انتخاب‌شده دیده شود)
        if (children.length) path.add(node.id);
        // اجدادش هم باز شوند
        ancestors.forEach((a) => path.add(a));
      }
    }
    return anySelected;
  };

  walk(categories, []);
  return path;
}

/**
 * openSubs را طوری تنظیم می‌کند که:
 * - گره‌های مسیر انتخاب‌شده باز باشند
 * - وضعیت دستیِ کاربر برای بقیه حفظ شود
 */
function syncOpenStateFromSelection() {
  const path = computeSelectedPath(
    props.categories,
    localSelectedCategories.value
  );

  for (const id of path) {
    openSubs.value[id] = true;
  }
}

// اولین بار که کامپوننت mount می‌شود
syncOpenStateFromSelection();

// هر بار انتخاب‌ها عوض شدند، مسیر انتخاب‌شده را باز کن
watch(
  localSelectedCategories,
  (value) => {
    if (!sameIds(value, props.selectedCategories)) {
      emit("update:selectedCategories", [...value]);
    }
    syncOpenStateFromSelection();
  },
  { deep: true }
);

// تغییر ناشی از URL یا «حذف همه فیلترها»
watch(
  () => props.selectedCategories,
  (value) => {
    const nextValue = value ?? [];
    if (!sameIds(localSelectedCategories.value, nextValue)) {
      localSelectedCategories.value = [...nextValue];
    }
    syncOpenStateFromSelection();
  },
  { deep: true }
);

// اگر دسته‌ها بعداً async لود شدند، دوباره مسیر را باز کن
watch(
  () => props.categories,
  () => syncOpenStateFromSelection(),
  { deep: true }
);
</script>