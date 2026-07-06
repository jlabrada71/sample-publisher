<template>
  <div class="harness">
    <header>
      <h1>Prebid Test Harness</h1>
      <p class="subtitle">
        Prebid.js → <code>prebid-server-ts :8000</code> → <code>tyi-ssp-server :3000</code>
      </p>
    </header>

    <section class="slot-section">
      <h2>Ad Slot (300×250 banner)</h2>
      <div class="ad-wrapper">
        <div id="test-banner-slot" class="ad-slot">
          <iframe
            v-if="bannerAdm"
            :srcdoc="bannerAdm"
            sandbox="allow-scripts allow-same-origin"
            scrolling="no"
            frameborder="0"
            width="300"
            height="250"
          />
          <span v-else class="slot-placeholder">Waiting for bid…</span>
        </div>
      </div>
    </section>

    <section class="controls">
      <button class="btn-run" :disabled="auctionRunning" @click="runAuction">
        {{ auctionRunning ? 'Auction running…' : '▶ Run Auction' }}
      </button>
      <button class="btn-clear" @click="clearAll">Clear Log</button>
    </section>

    <section class="log-section">
      <h2>Auction Log</h2>
      <pre ref="logPanel" class="log-panel">{{ logText }}</pre>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from 'vue'

declare global {
  interface Window {
    pbjs: {
      que: Array<() => void>
      setConfig: (cfg: Record<string, unknown>) => void
      addAdUnits: (units: unknown[]) => void
      requestBids: (opts: { bidsBackHandler: () => void; timeout: number }) => void
      getHighestCpmBids: (code: string) => Array<{ mediaType: string; ad?: string; adm?: string; cpm: number; seat?: string; creativeId?: string }>
      onEvent: (evt: string, handler: (...args: unknown[]) => void) => void
    }
  }
}

const logLines = ref<string[]>([])
const logText = computed(() => logLines.value.join('\n'))
const bannerAdm = ref<string | null>(null)
const auctionRunning = ref(false)
const logPanel = ref<HTMLPreElement | null>(null)

function ts(): string {
  return new Date().toLocaleTimeString('en-US', { hour12: false })
}

function log(line: string) {
  logLines.value.push(`[${ts()}] ${line}`)
  nextTick(() => {
    if (logPanel.value) logPanel.value.scrollTop = logPanel.value.scrollHeight
  })
}

function clearAll() {
  logLines.value = []
  bannerAdm.value = null
}

function renderWinner() {
  const bids = window.pbjs.getHighestCpmBids('test-banner-slot')
  const bannerBid = bids.find((b) => b.mediaType === 'banner')
  const videoBid  = bids.find((b) => b.mediaType === 'video')
  const nativeBid = bids.find((b) => b.mediaType === 'native')

  if (bannerBid) {
    const markup = bannerBid.ad ?? bannerBid.adm ?? ''
    bannerAdm.value = markup || null
    if (markup) {
      log(`banner ad rendered in #test-banner-slot (cpm $${bannerBid.cpm.toFixed(2)})`)
    } else {
      log('banner bid won but ad markup is empty — slot unchanged')
    }
  } else {
    log('no banner bid — slot unchanged')
  }

  if (videoBid) {
    log(`video adm (log only): ${(videoBid.ad ?? videoBid.adm ?? '').slice(0, 120)}`)
  }

  if (nativeBid) {
    log(`native adm (log only): ${(nativeBid.ad ?? nativeBid.adm ?? '').slice(0, 120)}`)
  }

  auctionRunning.value = false
}

function runAuction() {
  if (auctionRunning.value) return

  if (typeof window.pbjs?.requestBids !== 'function') {
    log('ERROR: Prebid.js placeholder is loaded — run "npm run build:prebid" first, then reload the page.')
    return
  }

  auctionRunning.value = true
  bannerAdm.value = null
  log('requestBids() queued…')
  window.pbjs.que.push(() => {
     log('requestBids() fired')
    window.pbjs.requestBids({
      bidsBackHandler: renderWinner,
      timeout: 3000
    })
  })
}

onMounted(() => {
  window.pbjs = window.pbjs || { que: [] as Array<() => void> } as typeof window.pbjs

  window.pbjs.que.push(() => {
    window.pbjs.setConfig({
      s2sConfig: {
        accountId: 'test-account',
        bidders: ['tyiads'],
        enabled: true,
        endpoint: 'http://localhost:8000/openrtb2/auction'
      }
    })

    window.pbjs.addAdUnits([{
      code: 'test-banner-slot',
      mediaTypes: {
        banner: { sizes: [[300, 250]] },
        video: {
          playerSize: [640, 360],
          mimes: ['video/mp4'],
          minduration: 5,
          maxduration: 30,
          protocols: [2, 3]
        },
        native: {
          title: { required: true },
          body: { required: false },
          image: { required: false }
        }
      },
      bids: [{ bidder: 'tyiads' }]
    }])

    window.pbjs.onEvent('auctionInit', () => {
      log('→ POST http://localhost:8000/openrtb2/auction')
    })

    window.pbjs.onEvent('bidResponse', (bid: unknown) => {
      const b = bid as { mediaType: string; cpm: number; bidderCode: string; creativeId?: string }
      log(`← bid  ${b.mediaType.padEnd(7)} $${b.cpm.toFixed(2)}  bidder: ${b.bidderCode}  crid: ${b.creativeId ?? 'n/a'}`)
    })

    window.pbjs.onEvent('noBid', () => {
      log('← no bid returned')
    })

    log('pbjs configured — click "Run Auction" to start')
  })
})
</script>

<style scoped>
.harness {
  font-family: system-ui, sans-serif;
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px;
  color: #212529;
}

header h1 {
  font-size: 20px;
  margin: 0 0 4px;
}

.subtitle {
  font-size: 13px;
  color: #6c757d;
  margin: 0 0 24px;
}

h2 {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 8px;
  color: #495057;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.ad-wrapper {
  display: inline-block;
  border: 2px dashed #adb5bd;
  border-radius: 4px;
}

.ad-slot {
  width: 300px;
  height: 250px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.slot-placeholder {
  font-size: 12px;
  color: #adb5bd;
}

.slot-section {
  margin-bottom: 16px;
}

.controls {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

button {
  padding: 8px 18px;
  font-size: 13px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-run {
  background: #0d6efd;
  color: #fff;
}

.btn-run:disabled {
  background: #6c757d;
  cursor: not-allowed;
}

.btn-clear {
  background: #e9ecef;
  color: #495057;
}

.log-section {
  margin-top: 8px;
}

.log-panel {
  background: #212529;
  color: #adb5bd;
  font-family: 'Cascadia Code', 'Fira Mono', monospace;
  font-size: 12px;
  line-height: 1.6;
  padding: 12px 14px;
  border-radius: 6px;
  min-height: 180px;
  max-height: 400px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
