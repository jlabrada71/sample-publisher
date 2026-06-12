export default defineNuxtConfig({
  devServer: {
    port: 4000
  },
  app: {
    head: {
      title: 'Sample Publisher — Prebid Test Harness',
      script: [
        { src: '/vendor/prebid.js' }
      ]
    }
  }
})
