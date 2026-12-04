"use client"

import Link from "next/link"
import { ArrowRight, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatusChip } from "@/components/ui/status-chip"
import { ProductArt } from "@/components/network/product-art"
import { downloadCsv } from "@/lib/utils/download"
import { daysUntil } from "@/lib/utils/expiry"
import {
  formatDate,
  formatExpiryDistance,
  formatMoney,
  formatMoneyWhole,
  formatNumber,
  formatQuantity,
} from "@/lib/utils/format"
import type { LideBlock, LideLink } from "@/lib/types"

/**
 * Os cartões dentro da resposta do Lide (issue 082), como o resumo do Sisense
 * AI Assistant (Behance): a conclusão vem no texto do balão, e o cartão traz
 * os números e o botão para a tela certa. Validade só no chip, como no resto.
 */
export function LideBlocks({ blocks, onNavigate }: { blocks: LideBlock[]; onNavigate: () => void }) {
  return (
    <>
      {blocks.map((block, i) => (
        <div key={i} className="mt-2 rounded-md border border-line bg-surface p-3">
          <Block block={block} />
          {"link" in block && block.link ? <Go link={block.link} onNavigate={onNavigate} /> : null}
        </div>
      ))}
    </>
  )
}

function Go({ link, onNavigate }: { link: LideLink; onNavigate: () => void }) {
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      className="mt-3 inline-flex min-h-11 items-center gap-1 text-label font-semibold text-primary underline-offset-4 hover:underline md:min-h-0"
    >
      {link.label}
      <ArrowRight className="size-3.5" aria-hidden />
    </Link>
  )
}

function Block({ block }: { block: LideBlock }) {
  if (block.kind === "lots") {
    return (
      <>
        <ul className="divide-y divide-line">
          {block.lots.map((lot) => (
            <li key={lot.lotId} className="flex items-start justify-between gap-3 py-2 first:pt-0">
              <div className="min-w-0">
                <p className="truncate text-label font-semibold text-fg">{lot.productName}</p>
                <p className="text-micro text-fg-muted">
                  Lote {lot.lotCode} · <span className="tnum">{formatQuantity(lot.quantity, lot.unit)}</span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <StatusChip status={lot.status} size="sm" />
                <p className="mt-0.5 text-micro text-fg-muted tnum">{formatDate(lot.expiresAt)}</p>
              </div>
            </li>
          ))}
        </ul>
        {block.total > block.lots.length ? (
          <p className="mt-1 text-micro text-fg-muted">
            e mais {formatNumber(block.total - block.lots.length)} no calendário
          </p>
        ) : null}
      </>
    )
  }

  if (block.kind === "risk") {
    const part = (v: number) => (block.total > 0 ? `${(v / block.total) * 100}%` : "0%")
    return (
      <>
        <p className="text-micro text-fg-muted">Valor em risco</p>
        <p className="font-display text-metric font-bold text-fg tnum">{formatMoneyWhole(block.total)}</p>
        <div className="mt-2 flex h-2 overflow-hidden rounded-pill bg-sunken" aria-hidden>
          <span className="bg-status-expired" style={{ width: part(block.expired.value) }} />
          <span className="bg-status-soon" style={{ width: part(block.soon.value) }} />
        </div>
        <p className="mt-2 flex flex-wrap gap-x-3 text-micro text-fg-muted">
          <span className="tnum">
            {formatMoneyWhole(block.expired.value)} vencidos ({formatNumber(block.expired.lotCount)} lotes)
          </span>
          <span className="tnum">
            {formatMoneyWhole(block.soon.value)} a vencer ({formatNumber(block.soon.lotCount)} lotes)
          </span>
        </p>
      </>
    )
  }

  if (block.kind === "prices") {
    return (
      <ul className="divide-y divide-line">
        {block.lots.map((lot) => (
          <li key={lot.lotId} className="flex items-center gap-3 py-2 first:pt-0">
            <ProductArt name={lot.productName} photoUrl={lot.photoUrl} size="xs" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-label font-semibold text-fg">{lot.productName}</p>
              <p className="text-micro text-fg-muted">
                {formatExpiryDistance(daysUntil(new Date(lot.expiresAt)))} · custo {formatMoney(lot.cost)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-label font-semibold text-fg tnum">{formatMoney(lot.price)}</p>
              <span className="rounded-pill bg-primary px-1.5 text-micro font-bold text-primary-fg tnum">
                −{lot.discount}%
              </span>
            </div>
          </li>
        ))}
      </ul>
    )
  }

  if (block.kind === "report") {
    return (
      <>
        <p className="text-label font-semibold text-fg">{block.title}</p>
        <dl className="mt-2 flex flex-col gap-1">
          {block.rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3 text-micro">
              <dt className="text-fg-muted">
                {row.label} <span className="tnum">({formatNumber(row.lotCount)})</span>
              </dt>
              <dd className="font-semibold text-fg tnum">{formatMoneyWhole(row.value)}</dd>
            </div>
          ))}
        </dl>
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => downloadCsv(block.csv, block.fileName)}
        >
          <Download className="size-4" aria-hidden />
          Baixar planilha
        </Button>
      </>
    )
  }

  if (block.kind === "points") {
    return (
      <ul className="flex list-disc flex-col gap-1.5 pl-4 text-label text-fg marker:text-fg-muted">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  }

  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-label text-fg marker:font-semibold">
      {block.steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  )
}
