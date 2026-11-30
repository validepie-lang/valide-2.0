import { spawn } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
const [url, width] = [process.argv[2], Number(process.argv[3] ?? 768)]
const port = 9800 + Math.floor(Math.random() * 100)
const profile = mkdtempSync(join(process.env.PROF_DIR, "p-"))
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--disable-gpu"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 1; const pend = new Map()
for (let i = 0; i < 50; i++) { try { const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b }); break } catch { await sleep(200) } }
ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id && pend.has(j.id)) { pend.get(j.id)(j); pend.delete(j.id) } }
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = id++; pend.set(i, (m) => res(m.result)); ws.send(JSON.stringify({ id: i, method, params, sessionId })) })
const { targetId } = await send("Target.createTarget", { url: "about:blank" })
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })
const S = (m, p) => send(m, p, sessionId)
await S("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 })
await S("Page.navigate", { url }); await sleep(2000)
const r = await S("Runtime.evaluate", { returnByValue: true, expression: `(() => {
  const vw = innerWidth, out = []
  const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true } return false }
  for (const el of document.querySelectorAll('body *')) { const b = el.getBoundingClientRect(); if (b.right > vw + 1 && b.width > 0 && !clipped(el)) out.push({ path: (function p(e){ const a=[]; for (; e && e !== document.body && a.length<5; e = e.parentElement) a.push(e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).slice(0,3).join('.') : '')); return a.join(' < ') })(el), right: Math.round(b.right), w: Math.round(b.width) }) }
  return { sw: document.documentElement.scrollWidth, vw, out: out.slice(0, 8) } })()` })
console.log(JSON.stringify(r.result.value, null, 1))
chrome.kill(); await sleep(300); rmSync(profile, { recursive: true, force: true }); process.exit(0)
