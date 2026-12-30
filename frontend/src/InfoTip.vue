<script setup>
import { onBeforeUnmount, ref, useId, watch } from 'vue';

defineProps({ text: { type: String, required: true } });

const panelId = useId();
const root = ref(null);
const button = ref(null);
const hovered = ref(false);
const pinned = ref(false);
const open = () => hovered.value || pinned.value;

function onPointerEnter(event) {
  if (event.pointerType === 'mouse') hovered.value = true;
}

function onPointerLeave(event) {
  if (event.pointerType === 'mouse') hovered.value = false;
}

function close(returnFocus = false) {
  hovered.value = false;
  pinned.value = false;
  if (returnFocus) button.value?.focus();
}

function onDocumentPointerDown(event) {
  if (!root.value?.contains(event.target)) close();
}

function onDocumentKeydown(event) {
  if (event.key === 'Escape') close(true);
}

watch(pinned, (isPinned) => {
  const method = isPinned ? 'addEventListener' : 'removeEventListener';
  document[method]('pointerdown', onDocumentPointerDown);
  document[method]('keydown', onDocumentKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  document.removeEventListener('keydown', onDocumentKeydown);
});
</script>

<template>
  <span ref="root" class="info-tip" @pointerenter="onPointerEnter" @pointerleave="onPointerLeave">
    <button ref="button" type="button" class="info-tip-button" aria-label="คำอธิบายหน้านี้"
      :aria-expanded="open()" :aria-controls="panelId" @click="pinned = !pinned">
      <svg class="icon" aria-hidden="true"><use href="#info"/></svg>
    </button>
    <span v-show="open()" :id="panelId" class="info-tip-panel">{{ text }}</span>
  </span>
</template>
