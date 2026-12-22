// Name shown for this computer instead of "This computer": its hostname with
// the home network domain (mbp14.home). Ubuntu says only "f3a", a Mac on Wi-Fi "mbair-wifi.home".
// Read once at load; until it answers, or if it fails, the old label stays.
import { exec } from "herdr"

export let localName = "This computer"

// Views redraw once it is known: `hostReady.then(() => cx.notify())`.
export const hostReady = exec("hostname", [], { timeout: 5000 })
  .then(r => { const n = r.stdout.trim(); if (r.code === 0 && n) localName = n.replace(/^([^.]+?)(-wifi)?(\.home)?$/, "$1.home") })
  .catch(() => {})

// Stable across windows: a remote Air and a local Air have the same badge.
// White text stays legible on these fills in light and dark themes.
import { div } from "gpui-kit"

const hosts = {
  mbair: ["AIR", "#007268"],
  mbp14: ["MB14", "#2159BC"],
  mbp16: ["MB16", "#7840B5"],
  f3a: ["F3A", "#AB490A"],
  picard: ["PIC", "#A33565"],
  gw: ["GW", "#515A6B"],
}

export function hostBadge(machine, compact = false) {
  const name = machine || localName
  const key = name.toLowerCase().split(".")[0].replace(/-wifi$/, "")
  const fallback = name === "This computer" ? "LOCAL" : key.toUpperCase().slice(0, 6)
  const [label, fill] = Object.hasOwn(hosts, key) ? hosts[key] : [fallback, "#515A6B"]
  const badge = div().flex_none().bg(fill).text_color("#FFFFFF").rounded(4)
    .flex().items_center().justify_center().accessibility_label(name)
  return compact ? badge.size(10) : badge.h(17).px(5).text_size(10).font_bold().child(label)
}
