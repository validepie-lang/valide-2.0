"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FormFailure, SubmitLabel } from "@/components/ui/form-status"
import { sendCart } from "@/lib/actions/network"
import { UNREACHABLE } from "@/lib/actions/result"
import { formatMoney, formatNumber } from "@/lib/utils/format"

/**
 * O resumo do carrinho (issue 080), à direita como o "Your order" do Sprout:
 * os números e um botão só. Envia um pedido por lote, e cada farmácia recebe
 * os seus. Pagamento e entrega ficam fora do Valide (decisão de 14/10).
 */
export function CartSummary({
  count,
  pharmacies,
  total,
  saved,
}: {
  count: number
  pharmacies: number
  total: number
  saved: number
}) {
  const router = useRouter()
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  async function send() {
    if (sending) return
    setSending(true)
    setFailure(null)
    const result = await sendCart().catch(() => UNREACHABLE)
    setSending(false)
    if (!result.ok) return setFailure(result.message)
    const { sent, failed } = result.data
    if (failed.length > 0) {
      setFailure(
        `${failed.join(", ")} ${failed.length === 1 ? "esgotou" : "esgotaram"} no caminho e ${failed.length === 1 ? "ficou" : "ficaram"} no carrinho.`,
      )
      if (sent === 0) return router.refresh()
    }
    router.push(`/rede/compras?enviados=${sent}`)
  }

  return (
    <section
      aria-labelledby="resumo-carrinho"
      className="rounded-md border border-line bg-surface p-5 shadow-card md:p-6"
    >
      <h2 id="resumo-carrinho" className="font-display text-section font-bold text-fg">
        Resumo
      </h2>
      <dl className="mt-4 flex flex-col gap-2 text-body">
        <div className="flex justify-between gap-4">
          <dt className="text-fg-muted">Lotes</dt>
          <dd className="text-fg tnum">{formatNumber(count)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-fg-muted">Abaixo do custo de quem vende</dt>
          <dd className="text-fg tnum">{formatMoney(saved)}</dd>
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3">
          <dt className="font-semibold text-fg">Total</dt>
          <dd className="font-display text-metric font-bold text-fg tnum">{formatMoney(total)}</dd>
        </div>
      </dl>
      <Button size="lg" className="mt-5 w-full" aria-busy={sending} onClick={() => void send()}>
        <SubmitLabel saving={sending} icon={Send} savingLabel="Enviando…">
          {count === 1 ? "Enviar o pedido" : `Enviar ${count} pedidos`}
        </SubmitLabel>
      </Button>
      <p className="mt-3 text-label text-fg-muted">
        Um pedido por lote.{" "}
        {pharmacies === 1
          ? "A farmácia recebe e responde no Valide."
          : `Cada uma das ${pharmacies} farmácias recebe os seus e responde no Valide.`}{" "}
        Pagamento e entrega vocês combinam pelo WhatsApp depois do aceite.
      </p>
      {failure ? <FormFailure message={failure} after="" className="mt-3" /> : null}
    </section>
  )
}
