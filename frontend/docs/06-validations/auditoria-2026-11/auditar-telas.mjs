// Auditoria de telas do Valide (28/11/2026).
// Abre cada rota em 3 larguras x 2 temas num Chrome headless, roda o axe-core
// (WCAG 2.x A/AA) e confere: rolagem horizontal, alvos de toque < 44px no
// celular, erros de console e violações de CSP.
//
// Uso (servidor de produção já no ar):
//   BASE=http://localhost:3199 AXE=/caminho/axe.min.js OUT=/pasta/saida \
//   [ONLY=/login,/estoque] [VIEWS=360,1440] [THEMES=light] node auditar-telas.mjs
// Gera OUT/resultado.json e um resumo no terminal. Nunca rode sem OUT: o
// perfil do Chrome fica dentro dele.
import { spawn } from "node:child_process"
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { join } from "node:path"

const BASE = process.env.BASE ?? "http://localhost:3199"
const OUT = process.env.OUT
const AXE = process.env.AXE
if (!OUT || !AXE) throw new Error("Defina OUT e AXE")
mkdirSync(OUT, { recursive: true })
const axeSource = readFileSync(AXE, "utf8")

const ROUTES = (process.env.ONLY ? process.env.ONLY.split(",") : [
  "/login", "/cadastro-empresa", "/esqueci-a-senha",
  "/", "/estoque", "/estoque/p1", "/estoque/p1/editar", "/estoque/p1/entrada", "/estoque/p1/baixa",
  "/estoque/novo", "/estoque/importar", "/estoque/pastas", "/estoque/movimentacoes", "/estoque/calendario",
  "/estoque/entrada", "/estoque/saida", "/estoque/retirar-vencidos", "/estoque/validades-pendentes",
  "/perdas", "/avisos", "/ajuda", "/configuracoes", "/configuracoes/empresa", "/configuracoes/usuarios",
  "/configuracoes/notificacoes", "/rede", "/rede/oferta/oferta-3", "/rede/carrinho", "/rede/pedidos",
  "/rede/anuncios", "/rede/compras", "/rota-que-nao-existe",
])
const WIDTHS = (process.env.VIEWS ?? "360,768,1440").split(",").map(Number)
const THEMES = (process.env.THEMES ?? "light,dark").split(",")
const HEIGHT = { 360: 800, 768: 1024, 1440: 900 }

const port = 9300 + Math.floor(Math.random() * 500)
const profile = join(OUT, `profile-${port}`)
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars",
], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let ws, nextId = 1
const pending = new Map(), listeners = []
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()
      ws = new WebSocket(v.webSocketDebuggerUrl)
      await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
      ws.onmessage = (m) => {
        const msg = JSON.parse(m.data)
        if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id) }
        else listeners.forEach((l) => l(msg))
      }
      return
    } catch { await sleep(200) }
  }
  throw new Error("Chrome não abriu")
}
const send = (method, params = {}, sessionId) =>
  new Promise((res, rej) => {
    const id = nextId++
    const t = setTimeout(() => rej(new Error("timeout " + method)), 20000)
    pending.set(id, (m) => { clearTimeout(t); m.error ? rej(new Error(m.error.message)) : res(m.result) })
    ws.send(JSON.stringify({ id, method, params, sessionId }))
  })

const CHECKS = `(() => {
  const vw = innerWidth
  const overflow = document.documentElement.scrollWidth - vw
  const small = []
  if (vw <= 800) {
    for (const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=switch],summary')) {
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none') continue
      // sr-only (1px): campo de arquivo oculto e link "Pular para o conteúdo", que aparece ao receber foco
      if (r.width <= 2 || r.height <= 2) continue
      // botão ou campo dentro de um contêiner de 44px (stepper de quantidade): o toque cai no contêiner
      if (el.parentElement && el.parentElement.getBoundingClientRect().height >= 44 && r.height >= el.parentElement.getBoundingClientRect().height - 3 && el.tagName !== 'A') continue
      if (el.closest('[inert],[hidden]')) continue
      // texto corrido não conta (WCAG 2.5.8 abre exceção para link em frase)
      if (el.tagName === 'A' && cs.display === 'inline' && el.closest('p,li')) continue
      if (el.type === 'checkbox' || el.type === 'radio') { const l = el.closest('label'); if (l) { const lr = l.getBoundingClientRect(); if (lr.height >= 44) continue } }
      if (r.height < 44 || r.width < 44) small.push({ tag: el.tagName.toLowerCase(), text: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) })
    }
  }
  const offscreen = []
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.right > vw + 2 && !el.closest('[data-scroll],table,pre,.overflow-x-auto,.overflow-auto')) { offscreen.push(el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 50)); if (offscreen.length > 3) break }
  }
  return { overflow, small, offscreen, title: document.title, h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang }
})()`

const results = []
try {
  await connect()
  for (const theme of THEMES) for (const width of WIDTHS) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" })
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })
    const S = (m, p) => send(m, p, sessionId)
    const logs = []
    listeners.push((msg) => {
      if (msg.sessionId !== sessionId) return
      if (msg.method === "Runtime.exceptionThrown") logs.push({ kind: "exception", text: msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text })
      if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) logs.push({ kind: msg.params.type, text: msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300) })
      if (msg.method === "Log.entryAdded" && ["error", "warning"].includes(msg.params.entry.level)) logs.push({ kind: "log-" + msg.params.entry.level, text: msg.params.entry.text.slice(0, 300) + " " + (msg.params.entry.url ?? "") })
    })
    await S("Page.enable"); await S("Runtime.enable"); await S("Log.enable")
    await S("Emulation.setDeviceMetricsOverride", { width, height: HEIGHT[width] ?? 900, deviceScaleFactor: width < 500 ? 2 : 1, mobile: width < 500 })
    await S("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem('valide-theme','${theme}')}catch(e){}` })
    for (const route of ROUTES) {
      logs.length = 0
      const t0 = Date.now()
      let status = null
      try {
        const nav = await S("Page.navigate", { url: BASE + route })
        if (nav.errorText) throw new Error(nav.errorText)
        await sleep(1400)
        const fix = await S("Runtime.evaluate", { expression: "document.readyState", returnByValue: true })
        const checks = (await S("Runtime.evaluate", { expression: CHECKS, returnByValue: true })).result.value
        await S("Runtime.evaluate", { expression: axeSource })
        const axe = (await S("Runtime.evaluate", {
          expression: `axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] }, resultTypes: ['violations'] }).then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0,3).map(n => n.target.join(' ') + ' :: ' + (n.any[0]?.message || n.all[0]?.message || n.none[0]?.message || '').slice(0,120)) })))`,
          awaitPromise: true, returnByValue: true,
        })).result.value ?? []
        const shot = await S("Page.captureScreenshot", { format: "png" })
        const file = `${theme}-${width}-${route.replace(/[^a-z0-9]+/gi, "_") || "home"}.png`
        writeFileSync(join(OUT, file), Buffer.from(shot.data, "base64"))
        results.push({ route, width, theme, ms: Date.now() - t0, checks, axe, logs: [...logs], file })
      } catch (e) {
        results.push({ route, width, theme, error: String(e.message) })
      }
    }
    await send("Target.closeTarget", { targetId })
  }
} finally {
  writeFileSync(join(OUT, "resultado.json"), JSON.stringify(results, null, 1))
  chrome.kill()
  await sleep(500)
  try { rmSync(profile, { recursive: true, force: true }) } catch {}
}
const bad = results.filter((r) => r.error || r.axe?.length || r.logs?.length || r.checks?.overflow > 0 || r.checks?.small?.length)
console.log(`${results.length} combinações, ${bad.length} com achados`)
