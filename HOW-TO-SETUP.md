# sample-publisher — Setup Guide

A NuxtJS test page that fires a Prebid.js header-bidding auction through
`prebid-server-ts` → `tyi-ssp-server` and renders the winning ad.

---

## Prerequisites

### One-time: configure prebid-server-ts to call tyi-ssp-server locally

`prebid-server-ts` routes `tyiads` bids using the endpoint in its bidder-info YAML.
For local development this must point at `tyi-ssp-server`. Edit
`prebid-server/prebid-server-ts/static/bidder-info/tyiads.yaml` and set:

```yaml
endpoint: "http://localhost:3000/openrtb2/auction"
```

Then (re)start `prebid-server-ts`.

### All three services must be running before you open the page

| Service | Default port | Start command |
|---|---|---|
| tyi-ssp-server | 3000 | `cd tyi-ssp-server && npm run dev` |
| prebid-server-ts | 8000 | `cd prebid-server/prebid-server-ts && npm run dev` |
| sample-publisher | 4000 | `cd sample-publisher && npm run dev` |

---

## 1. Build the Prebid.js Bundle (first time only)

The page loads Prebid.js from `public/vendor/prebid.js`.
A placeholder file ships with the repo; replace it with a real build:

**Requirement:** the [Prebid.js](https://github.com/prebid/Prebid.js) repo must be
cloned as a sibling directory at `../Prebid.js`.

```bash
# Clone if you haven't already
git clone https://github.com/prebid/Prebid.js.git ../Prebid.js
cd ../Prebid.js && npm install

# Build (from sample-publisher/)
cd sample-publisher
npm run build:prebid
```

This runs `gulp build --modules=prebidServerBidAdapter` and copies the output to
`public/vendor/prebid.js`. Only `prebidServerBidAdapter` is bundled — `tyiads` is
a server-side adapter in `prebid-server-ts` and needs no client-side module.

---

## 2. Install Dependencies

```bash
cd sample-publisher
npm install
```

---

## 3. Run the Dev Server

```bash
npm run dev
```

The page is at **http://localhost:4000**.

---

## 4. Run an Auction

1. Make sure `tyi-ssp-server` (:3000) and `prebid-server-ts` (:8000) are running.
2. Open http://localhost:4000.
3. Click **Run Auction**.
4. Watch the log panel — you should see:
   - `→ POST http://localhost:8000/openrtb2/auction`
   - One or more `← bid` lines with CPM and bidder info
   - `banner adm injected into #test-banner-slot`
5. The 300×250 slot renders the winning banner ad markup.

### Expected log output

```
[12:00:01] pbjs configured — click "Run Auction" to start
[12:00:05] requestBids() fired
[12:00:05] → POST http://localhost:8000/openrtb2/auction
[12:00:05] ← bid  banner  $2.34  bidder: tyiads  crid: creative-001
[12:00:05] ← bid  video   $3.01  bidder: tyiads  crid: creative-001
[12:00:05] ← bid  native  $1.87  bidder: tyiads  crid: creative-001
[12:00:05] banner adm injected into #test-banner-slot (cpm $2.34)
[12:00:05] video adm (log only): <VAST/>
[12:00:05] native adm (log only): {"ver":"1.1"}
```

### No bids?

- Verify tyi-ssp-server is running: `curl http://localhost:3000/health`
- Verify prebid-server-ts is running: `curl http://localhost:8000/health`
- Check the browser console for CORS or network errors.
- Ensure `public/vendor/prebid.js` is the real build, not the placeholder.

---

## Project Structure

```
sample-publisher/
├── nuxt.config.ts          # port 4000, loads /vendor/prebid.js
├── pages/
│   └── index.vue           # test harness (ad slot + log panel)
├── public/
│   └── vendor/
│       └── prebid.js       # pre-built Prebid.js (replace via npm run build:prebid)
├── package.json
└── HOW-TO-SETUP.md         # this file
```
