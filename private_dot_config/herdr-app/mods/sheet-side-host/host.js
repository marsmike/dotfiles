// Name shown for this computer instead of "This computer", with the home network domain (mbp14.home).
// A Mac's `hostname` follows the network: "mbair-wifi.home" on Wi-Fi, plain "Mac" when the app starts
// offline. Its LocalHostName (MacBook-Air-13-M5) stays put, so that comes first; Ubuntu has only `hostname`.
// Read once at load; until it answers, or if it fails, the old label stays.
import { exec } from "herdr"

export let localName = "This computer"

const read = (cmd, args) => exec(cmd, args, { timeout: 5000 })
  .then(r => r.code === 0 ? r.stdout.trim() : "").catch(() => "")

async function findName() {
  const mac = (await read("scutil", ["--get", "LocalHostName"])).match(/^MacBook-(?:(Air)|Pro-(14|16))\b/)
  if (mac) return mac[1] ? "mbair.home" : `mbp${mac[2]}.home`
  return (await read("hostname", [])).replace(/^([^.]+?)(-wifi)?(\.home)?$/, "$1.home")
}

// Views redraw once it is known: `cx.spawn(async (cx) => { await hostReady; cx.notify(); })`.
export const hostReady = findName().then(n => { if (n) localName = n })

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
