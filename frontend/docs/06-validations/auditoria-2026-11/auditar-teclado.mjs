// Teste de teclado (28/11/2026): aperta Tab em cada tela, e confere que cada
// parada tem foco VISÍVEL (contorno ou sombra), que o primeiro Tab é o link
// "Pular para o conteúdo" e que nenhuma parada cai em elemento invisível.
// Uso: BASE=http://localhost:3199 OUT=/pasta node auditar-teclado.mjs
import { spawn } from "node:child_process"
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
const BASE = process.env.BASE ?? "http://localhost:3199"
const OUT = process.env.OUT
if (!OUT) throw new Error("Defina OUT")
mkdirSync(OUT, { recursive: true })
const ROUTES = (process.env.ONLY ?? "/login,/,/estoque,/estoque/p1,/estoque/p1/baixa,/estoque/novo,/configuracoes,/avisos").split(",")
const port = 9700 + Math.floor(Math.random() * 100)
const profile = mkdtempSync(join(OUT, "kp-"))
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--disable-gpu"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 1; const pend = new Map()
for (let i = 0; i < 50; i++) { try { const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b }); break } catch { await sleep(200) } }
ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id && pend.has(j.id)) { pend.get(j.id)(j); pend.delete(j.id) } }
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = id++; pend.set(i, (m) => res(m.result)); ws.send(JSON.stringify({ id: i, method, params, sessionId })) })
const { targetId } = await send("Target.createTarget", { url: "about:blank" })
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })
const S = (m, p) => send(m, p, sessionId)
await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
const ev = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true })).result.value
const tab = (shift = false) => S("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 }).then(() => S("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }))
const results = []
for (const route of ROUTES) {
  await S("Page.navigate", { url: BASE + route }); await sleep(2200)
  const stops = []
  for (let i = 0; i < 45; i++) {
    await tab(); await sleep(60)
    const info = await ev(`(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const bs = cs.boxShadow; const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (bs && bs !== 'none'); return { tag: e.tagName.toLowerCase(), name: (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 36), ring, w: Math.round(r.width), h: Math.round(r.height), vis: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' } })()`)
    if (!info) break
    stops.push(info)
  }
  const semFoco = stops.filter((s) => !s.ring)
  const invisiveis = stops.filter((s) => !s.vis)
  results.push({ route, paradas: stops.length, primeiro: stops[0]?.name, semFocoVisivel: semFoco.map((s) => `${s.tag}:${s.name}`), invisiveis: invisiveis.map((s) => `${s.tag}:${s.name}`) })
}
writeFileSync(join(OUT, "teclado.json"), JSON.stringify(results, null, 1))
console.log(JSON.stringify(results, null, 1))
chrome.kill(); await sleep(300); rmSync(profile, { recursive: true, force: true }); process.exit(0)
