<script setup lang="ts">
import { useElementSize } from '@vueuse/core'

const props = defineProps<{
  // What the preview shows: a post or a static page, as it is being edited.
  content: PreviewContent
  // Width in which the preview renders the page (in pixels).
  width: number
}>()

const { t } = useI18n()

// This is how long the preview waits after the last input.
const UPDATE_DELAY_MS = 250

const stage = ref<HTMLElement>()
const frame = ref<HTMLIFrameElement>()
const frameReady = ref(false)

// The breakpoints of the theme depend on the window width. The iframe
// therefore always gets the full target width and, if the column is narrower,
// is scaled down as a whole: that way "Desktop" shows the desktop layout even
// in half a column, and not the one for the phone.
const { width: stageWidth, height: stageHeight } = useElementSize(stage)
const scale = computed(() => stageWidth.value ? Math.min(1, stageWidth.value / props.width) : 1)
const frameStyle = computed(() => ({
  width: `${props.width}px`,
  height: `${stageHeight.value / scale.value}px`,
  transform: `scale(${scale.value})`,
  left: `${Math.max(0, (stageWidth.value - props.width * scale.value) / 2)}px`
}))

function send() {
  if (!frameReady.value) return
  // The draft is reactive; only a plain copy can go as a message.
  const content: PreviewContent = JSON.parse(JSON.stringify(props.content))
  const message: PreviewUpdateMessage = { type: PREVIEW_UPDATE, ...content }
  frame.value?.contentWindow?.postMessage(message, window.location.origin)
}

function onMessage(event: MessageEvent) {
  if (event.origin !== window.location.origin || event.source !== frame.value?.contentWindow) return
  if ((event.data as { type?: unknown } | null)?.type === PREVIEW_READY) {
    frameReady.value = true
    send()
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
watch(() => JSON.stringify(props.content), () => {
  clearTimeout(timer)
  timer = setTimeout(send, UPDATE_DELAY_MS)
})

onMounted(() => window.addEventListener('message', onMessage))
onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  clearTimeout(timer)
})
</script>

<template>
  <div
    ref="stage"
    class="relative size-full overflow-hidden"
  >
    <iframe
      ref="frame"
      src="/admin/preview"
      :title="content.kind === 'post' ? t('editor.preview.frameTitle') : t('editor.preview.pageFrameTitle')"
      class="absolute top-0 origin-top-left border-0 bg-white shadow-lg"
      :style="frameStyle"
    />
  </div>
</template>
