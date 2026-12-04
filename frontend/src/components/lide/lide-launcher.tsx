"use client"

import { useRef, useState } from "react"
import { Logo } from "@/components/layout/logo"
import { LidePanel } from "@/components/lide/lide-panel"

/**
 * O botão do Lide (issue 082), no canto inferior direito, como um botão de
 * suporte. Escuro com o V do logo em lavanda: a assinatura só aparece sobre o
 * escuro (CLAUDE.md, regra 3). No celular fica acima da barra de navegação.
 * Fechado o painel, o foco volta para cá.
 */
export function LideLauncher({ firstName }: { firstName: string }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  function close() {
    setOpen(false)
    requestAnimationFrame(() => button.current?.focus())
  }

  return (
    <>
      {open ? null : (
        <button
          ref={button}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-label="Abrir o Lide, assistente do Valide"
          className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex h-14 items-center gap-2 rounded-pill bg-rail pr-4 pl-2 text-rail-fg shadow-pop transition-colors hover:bg-rail-active md:right-6 md:bottom-6 print:hidden"
        >
          <span className="grid size-10 place-items-center rounded-pill bg-rail-active">
            <Logo tone="onDeep" markOnly className="h-5 w-auto" />
          </span>
          <span className="text-label font-semibold">Lide</span>
        </button>
      )}
      {open ? <LidePanel firstName={firstName} onClose={close} /> : null}
    </>
  )
}
