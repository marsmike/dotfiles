// Name shown for this computer instead of "This computer": its hostname with
// the home network domain (mbp14.home). Ubuntu says only "f3a", a Mac on Wi-Fi "mbair-wifi.home".
// Read once at load; until it answers, or if it fails, the old label stays.
import { exec } from "herdr"

export let localName = "This computer"

// Views redraw once it is known: `hostReady.then(() => cx.notify())`.
export const hostReady = exec("hostname", [], { timeout: 5000 })
  .then(r => { const n = r.stdout.trim(); if (r.code === 0 && n) localName = n.replace(/^([^.]+?)(-wifi)?(\.home)?$/, "$1.home") })
  .catch(() => {})
