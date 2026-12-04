import { Search, X } from "lucide-react"
import Link from "next/link"
import { Chip } from "@/components/products/filter-bar"
import { OFFER_SORTS } from "@/lib/utils/network"
import type { OfferSort } from "@/lib/types"

/** Link da vitrine guardando o resto do endereço */
export function offersHref(query: { busca?: string; ordem?: OfferSort; cargo?: string }): string {
  const params = new URLSearchParams()
  if (query.busca) params.set("busca", query.busca)
  if (query.ordem && query.ordem !== "expiry") params.set("ordem", query.ordem)
  if (query.cargo) params.set("cargo", query.cargo)
  const text = params.toString()
  return text ? `/rede?${text}` : "/rede"
}

/**
 * Busca e ordem da vitrine (issue 079). A busca é um formulário comum e a
 * ordem são links: tudo mora no endereço, como no Estoque.
 */
export function OfferToolbar({ busca, ordem, cargo }: { busca?: string; ordem: OfferSort; cargo?: string }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3 lg:flex-1">
        <form action="/rede" role="search" aria-label="Buscar ofertas" className="relative w-full sm:max-w-md">
          {ordem !== "expiry" ? <input type="hidden" name="ordem" value={ordem} /> : null}
          {cargo ? <input type="hidden" name="cargo" value={cargo} /> : null}
          <label htmlFor="busca-rede" className="sr-only">
            Buscar por produto, marca ou farmácia
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-muted"
            aria-hidden
          />
          <input
            id="busca-rede"
            name="busca"
            type="search"
            defaultValue={busca ?? ""}
            placeholder="Buscar produto, marca ou farmácia"
            className="h-11 w-full rounded-pill border border-line bg-surface pr-4 pl-10 text-body text-fg transition-colors placeholder:text-fg-muted hover:border-line-strong"
          />
        </form>
        {busca ? (
          <Link
            href={offersHref({ ordem, cargo })}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 text-label font-medium text-fg-muted transition-colors hover:text-fg"
          >
            <X className="size-3.5" aria-hidden />
            Limpar
          </Link>
        ) : null}
      </div>
      <nav aria-label="Ordenar a vitrine" className="-mx-4 md:mx-0">
        <ul className="scroll-slim flex gap-2 overflow-x-auto px-4 pb-1 md:px-0 md:pb-0">
          {OFFER_SORTS.map((sort) => (
            <li key={sort.value} className="shrink-0">
              <Chip href={offersHref({ busca, ordem: sort.value, cargo })} active={ordem === sort.value}>
                {sort.label}
              </Chip>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
