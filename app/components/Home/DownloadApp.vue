<script setup lang="ts">
import { type OS, stores } from '~/site'

withDefaults(defineProps<{
  downloadButton?: string
}>(), {
  downloadButton: 'Download',
})

const platforms = {
  android: { label: 'Android', icon: 'bi:android2' },
  darwin: { label: 'iOS / macOS', icon: 'bi:apple' },
  windows: { label: 'Windows', icon: 'bi:windows' },
  linux: { label: 'Linux', icon: 'bi:tux' },
} satisfies Record<OS, { label: string, icon: string }>

const currentOs = ref<OS | null>(null)

onMounted(() => {
  const clientStrings: Record<OS, RegExp> = {
    windows: /(Windows 10.0|Windows NT 10.0|Windows 8.1|Windows NT 6.3|Windows 8|Windows NT 6.2|Windows 7|Windows NT 6.1|Windows Vista|Windows NT 6.0|Windows Server 2003|Windows NT 5.2|Windows NT 5.1|Windows XP|Windows NT 5.0|Windows 2000|Win 9x 4.90|Windows ME|Windows 98|Win98|Windows 95|Win95|Windows_95|Windows NT 4.0|WinNT4.0|WinNT|Windows CE|Win16|OS\/2)/,
    android: /Android/,
    darwin: /(iPhone|iPad|iPod|Macintosh|Mac OS X|Mac OS|MacPPC|MacIntel|Mac_PowerPC)/,
    linux: /(Linux|X11(?!.*CrOS)|OpenBSD|SunOS|CrOS|QNX|UNIX|BeOS)/,
  }
  for (const os of Object.keys(clientStrings) as OS[]) {
    if (clientStrings[os].test(navigator.userAgent)) {
      currentOs.value = os
      break
    }
  }
})
</script>

<template>
  <b-row>
    <b-col
      sm="12"
      md="7"
    >
      <slot />
      <div
        v-if="currentOs"
        class="d-flex flex-wrap gap-2"
      >
        <b-button
          v-for="store in stores[currentOs]"
          :key="`button-${store.id}`"
          variant="primary"
          :href="store.url"
          :disabled="!store.url"
        >
          <icon
            name="heroicons:arrow-down-tray"
            class="h-6 w-6"
          /> {{ store.name }}
        </b-button>
      </div>
      <div v-else>
        <b-button
          variant="primary"
          disabled
        >
          <icon
            name="heroicons:arrow-down-tray"
            class="h-6 w-6"
          /> {{ downloadButton }}
        </b-button>
      </div>
    </b-col>
    <b-col
      sm="12"
      md="5"
      class="mt-3 mt-lg-0 d-flex flex-column justify-content-center gap-2"
    >
      <b-button
        v-for="(platform, os) in platforms"
        :key="os"
        :variant="os === currentOs ? 'primary' : 'secondary'"
        :aria-pressed="os === currentOs"
        class="border w-100 d-flex align-items-center justify-content-center gap-2"
        @click="currentOs = os"
      >
        <icon
          :name="platform.icon"
          size="1.25em"
          aria-hidden="true"
        />
        {{ platform.label }}
      </b-button>
    </b-col>
  </b-row>
</template>
