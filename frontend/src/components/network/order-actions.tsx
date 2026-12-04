"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, MessageCircle, PackageCheck, X } from "lucide-react"
import { Button, LinkButton } from "@/components/ui/button"
import { FormFailure } from "@/components/ui/form-status"
import { answerOrder, cancelMyOrder } from "@/lib/actions/network"
import { UNREACHABLE, type ActionResult } from "@/lib/actions/result"
import { orderMessage } from "@/lib/utils/network"
import { whatsappHref } from "@/lib/utils/user-contact"
import type { NetworkOrder } from "@/lib/types"

/**
 * O que dá para fazer com o pedido agora (issue 079, business-rules 10).
 * Recebido: aceitar ou recusar; aceito, entregar e conversar. Feito: cancelar
 * enquanto espera; aceito, conversar. A conversa é pelo WhatsApp, com a
 * mensagem pronta (como o acesso na issue 078): pagamento e entrega são
 * combinados fora do Valide.
 */
export function OrderActions({ order, company }: { order: NetworkOrder; company: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  async function run(action: () => Promise<ActionResult<unknown>>) {
    setBusy(true)
    setFailure(null)
    const result = await action().catch(() => UNREACHABLE)
    setBusy(false)
    if (!result.ok) return setFailure(result.message)
    router.refresh()
  }

  const chat =
    order.status === "accepted" ? (
      <LinkButton
        href={whatsappHref(order.pharmacy.phone, orderMessage(order, company))}
        target="_blank"
        rel="noreferrer"
        variant="secondary"
        size="sm"
      >
        <MessageCircle className="size-4" aria-hidden />
        Conversar pelo WhatsApp
      </LinkButton>
    ) : null

  let buttons: React.ReactNode = null
  if (order.side === "received" && order.status === "pending") {
    buttons = (
      <>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => void run(() => answerOrder(order.id, "decline"))}
        >
          <X className="size-4" aria-hidden />
          Recusar
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={busy}
          aria-busy={busy}
          onClick={() => void run(() => answerOrder(order.id, "accept"))}
        >
          <Check className="size-4" aria-hidden />
          Aceitar
        </Button>
      </>
    )
  } else if (order.side === "received" && order.status === "accepted") {
    buttons = (
      <>
        {chat}
        <Button
          variant="secondary"
          size="sm"
          disabled={busy}
          aria-busy={busy}
          onClick={() => void run(() => answerOrder(order.id, "deliver"))}
        >
          <PackageCheck className="size-4" aria-hidden />
          Marcar como entregue
        </Button>
      </>
    )
  } else if (order.side === "placed" && order.status === "pending") {
    buttons = (
      <Button
        variant="ghost"
        size="sm"
        disabled={busy}
        aria-busy={busy}
        onClick={() => void run(() => cancelMyOrder(order.id))}
      >
        <X className="size-4" aria-hidden />
        Cancelar pedido
      </Button>
    )
  } else {
    buttons = chat
  }
  if (!buttons) return null

  return (
    <div>
      <div className="flex flex-wrap gap-2 lg:justify-end">{buttons}</div>
      {failure ? (
        <FormFailure message={failure} after="O pedido continua como estava." className="mt-2" />
      ) : null}
    </div>
  )
}
