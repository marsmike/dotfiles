#!/usr/bin/env python3
"""Build a personal tab bar from the installed Herdr version. Keep upstream files untouched."""
from pathlib import Path
import sys

original = Path.home() / ".config/herdr-app/mods/sheet-tabs/main.js"
previous = sys.stdin.read()
if not original.is_file():
    sys.stdout.write(previous)
    sys.exit()

text = original.read_text()
# Shipped releases differ in init signature and overflow menu support.
def replace_once(before, after):
    global text
    if text.count(before) != 1:
        sys.exit(f"Review the new Herdr sheet-tabs before updating: expected one {before!r}")
    text = text.replace(before, after)


text = 'import { hostBadge, hostReady } from "./host.js";\n' + text
init = "  init() {" if "  init() {" in text else "  init(_props, cx) {"
replace_once(init, "  init(_props, cx) {\n    cx.spawn(async (cx) => { await hostReady; cx.notify(); });")
icon = "        .when(Boolean(program?.icon), el =>"
replace_once(icon, "        .child(hostBadge(space?.machine, squeeze))\n" + icon)
if "renderMenu(t)" in text:
    # Shipped SVGs are still read from their original paths.
    replace_once('mod: "sheet-tabs"', 'mod: "sheet-tabs-host"')
    line = "          .on_click(() => pick(tab))"
    replace_once(line, line + "\n          .child(hostBadge(spaces().find(s => s.active)?.machine))")
sys.stdout.write(text)
