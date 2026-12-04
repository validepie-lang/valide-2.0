"use client"

import { useEffect, useRef, useState } from "react"
import { RotateCcw, Send, X } from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { LideBlocks } from "@/components/lide/lide-answer"
import { askLide } from "@/lib/actions/lide"
import { formatEventClock } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"
import {
  failed,
  greeting,
  loadConversation,
  message,
  saveConversation,
  type Message,
} from "@/components/lide/lide-conversation"

/** "digitando…" fica pelo menos isso, para a resposta não piscar */
const MIN_TYPING = 600

/**
 * O painel do Lide (issue 082), no padrão do GlowAI (Behance, 2.760
 * curtidas): o dia no topo, balões com a hora, as sugestões logo acima do
 * campo e "Enviar". No celular ocupa a tela; no desktop é um painel no canto.
 */
export function LidePanel({ firstName, onClose }: { firstName: string; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>(() => loadConversation(firstName))
  const [text, setText] = useState("")
  const [typing, setTyping] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => input.current?.focus(), [])
  useEffect(() => {
    saveConversation(messages)
    end.current?.scrollIntoView({ block: "end" })
  }, [messages, typing])

  async function ask(question: string) {
    const q = question.trim()
    if (!q || typing) return
    setText("")
    setMessages((m) => [...m, message("me", q)])
    setTyping(true)
    const [result] = await Promise.all([
      askLide(q).catch(() => null),
      new Promise((r) => setTimeout(r, MIN_TYPING)),
    ])
    setTyping(false)
    const reply = result && result.ok ? message("lide", result.data.text, result.data) : failed(q)
    setMessages((m) => [...m, reply])
  }

  const last = [...messages].reverse().find((m) => m.from === "lide")
  const suggestions = typing ? [] : (last?.answer?.suggestions ?? [])
  // No celular o painel cobre a tela: ao seguir um link, ele fecha
  const navigate = () => {
    if (window.matchMedia("(max-width: 767px)").matches) onClose()
  }

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="lide-titulo"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="fixed inset-0 z-50 flex flex-col bg-page md:inset-auto md:right-6 md:bottom-6 md:h-[min(620px,calc(100dvh-3rem))] md:w-[400px] md:overflow-hidden md:rounded-md md:border md:border-line md:shadow-pop print:hidden"
    >
      <header className="flex items-center gap-3 bg-rail px-4 py-3 text-rail-fg">
        <span className="grid size-10 shrink-0 place-items-center rounded-pill bg-rail-active">
          <Logo tone="onDeep" markOnly className="h-5 w-auto" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="lide-titulo" className="font-display text-body font-bold">
            Lide
          </h2>
          <p className="truncate text-micro text-rail-muted">Respostas com os dados do seu estoque</p>
        </div>
        <button
          type="button"
          onClick={() => setMessages([greeting(firstName)])}
          aria-label="Nova conversa"
          className="grid size-11 place-items-center rounded-pill text-rail-muted transition-colors hover:bg-rail-active hover:text-rail-fg"
        >
          <RotateCcw className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar o Lide"
          className="grid size-11 place-items-center rounded-pill text-rail-muted transition-colors hover:bg-rail-active hover:text-rail-fg"
        >
          <X className="size-5" aria-hidden />
        </button>
      </header>

      <div role="log" aria-live="polite" className="flex-1 overflow-y-auto px-4 py-4">
        <p className="mb-3 text-center text-micro text-fg-muted">Hoje</p>
        <ul className="flex flex-col gap-3">
          {messages.map((m) => (
            <li key={m.id} className={cn("flex flex-col", m.from === "me" ? "items-end" : "items-start")}>
              <div
                className={cn(
                  "max-w-[88%] rounded-md px-3 py-2 text-label",
                  m.from === "me" ? "bg-primary text-primary-fg" : "w-[88%] bg-sunken text-fg",
                )}
              >
                {m.from === "lide" ? <span className="sr-only">Lide: </span> : null}
                <p>{m.text}</p>
                {m.answer?.blocks.length ? (
                  <LideBlocks blocks={m.answer.blocks} onNavigate={navigate} />
                ) : null}
              </div>
              <span className="mt-1 text-micro text-fg-muted tnum">{formatEventClock(m.at)}</span>
            </li>
          ))}
          {typing ? (
            <li className="flex items-center gap-2 text-micro text-fg-muted" role="status">
              <span className="flex gap-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-1.5 rounded-pill bg-fg-muted motion-safe:animate-bounce"
                    style={{ animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </span>
              Lide está digitando…
            </li>
          ) : null}
        </ul>
        <div ref={end} />
      </div>

      {suggestions.length > 0 ? (
        <div className="scroll-slim flex gap-2 overflow-x-auto border-t border-line px-4 pt-3 pb-1">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void ask(s)}
              className="h-11 shrink-0 rounded-pill border md:h-9 border-line bg-surface px-3 text-label font-medium whitespace-nowrap text-fg transition-colors hover:border-line-strong hover:bg-primary-soft"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void ask(text)
        }}
        className="flex items-center gap-2 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <label htmlFor="lide-pergunta" className="sr-only">
          Pergunte ao Lide
        </label>
        <input
          ref={input}
          id="lide-pergunta"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          autoComplete="off"
          placeholder="Pergunte sobre o estoque"
          className="h-11 min-w-0 flex-1 rounded-pill border border-line bg-surface px-4 text-body text-fg placeholder:text-fg-muted hover:border-line-strong"
        />
        <button
          type="submit"
          disabled={!text.trim() || typing}
          className="grid size-11 shrink-0 place-items-center rounded-pill bg-primary text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-40"
          aria-label="Enviar"
        >
          <Send className="size-4" aria-hidden />
        </button>
      </form>
    </section>
  )
}
