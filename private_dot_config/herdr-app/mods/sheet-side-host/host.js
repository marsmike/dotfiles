// Name shown for this computer instead of "This computer": its short hostname
// (mbp14, mbp16, mbair), the same names the other Macs use for it in hc.
// Read once at load; until it answers, or if it fails, the old label stays.
import { exec } from "herdr"

export let localName = "This computer"

// Views redraw once it is known: `hostReady.then(() => cx.notify())`.
export const hostReady = exec("hostname", ["-s"], { timeout: 5000 })
  .then(r => { const n = r.stdout.trim(); if (r.code === 0 && n) localName = n })
  .catch(() => {})
