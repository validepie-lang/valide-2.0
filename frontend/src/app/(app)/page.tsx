import { ArrowDownToLine, Plus } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { StatusSummary } from "@/components/dashboard/status-summary"
import { ValueAtRiskCard } from "@/components/dashboard/value-at-risk-card"
import { StockValueCard } from "@/components/dashboard/stock-value-card"
import { LowStockCard } from "@/components/dashboard/low-stock-card"
import { TopAtRiskCard } from "@/components/dashboard/top-at-risk-card"
import { FolderRiskCard } from "@/components/dashboard/folder-risk-card"
import { ShelfTipCard } from "@/components/dashboard/shelf-tip-card"
import { ExpiryTimeline } from "@/components/dashboard/expiry-timeline"
import { getDashboard } from "@/lib/services/dashboard"
import { getLotsExpiring } from "@/lib/services/lots"
import { getListableLots } from "@/lib/services/network"
import { getSession } from "@/lib/services/session"
import { DEFAULT_TIME_ZONE, calendarToday } from "@/lib/utils/calendar"
import { EXPIRED_KEY, pickColumn, plusDays, timelineColumns } from "@/lib/utils/expiry-timeline"

/**
 * Home reconstruída a partir de painéis bem avaliados do Behance (issue 027):
 * fileira de indicadores com o principal em cartão cheio (Gyle, Pharmly, Vault),
 * gráfico largo com lista estreita ao lado, tabela com "Ver todos". Referências
 * e o que ficou de fora em docs/04-issues/027-home-referencias-behance.md.
 *
 * Direção A, "Painel de controle" (escolhida pelo Marcus em 09/10/2026).
 *
 * O redesign de 08/10 acertou a hierarquia e tirou força demais: tudo cinza,
 * plano e do mesmo tamanho. A direção A devolve contraste entre planos (card
 * com sombra curta sobre o fundo), cor de status com presença e escala
 * tipográfica, sem voltar a vidro, degradê ou recorte.
 *
 *   1. Valor em risco (cartão cheio) | quatro estados               nível 1 e 2
 *   2. Linha do tempo: vencidos e 8 semanas, com a lista da escolhida nível 2 (077)
 *   3. Em risco por pasta (rosca) | foto com dica da Ajuda         nível 3 (067)
 */
const today = () => {
  const text = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: DEFAULT_TIME_ZONE,
  }).format(new Date())
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ prazo?: string }> }) {
  // O endereço resolve na hora (não é chamada de rede). Lendo aqui, a busca dos
  // lotes já sabe qual coluna pedir e parte junto com o resto, em vez de esperar
  // o dashboard inteiro para só então fazer o GET /lots (uma espera a menos).
  const { prazo } = await searchParams
  const hoje = calendarToday().toISOString().slice(0, 10)

  // A coluna pedida pelo endereço, quando é uma semana (aaaa-mm-dd); qualquer
  // outra coisa cai no padrão de `pickColumn`, que é Vencidos. A faixa de datas
  // sai só do calendário (a semana é data..data+6, igual a `timelineColumns`),
  // então dá para pedi-la sem conhecer ainda as contagens do dashboard.
  const pedida = /^\d{4}-\d{2}-\d{2}$/.test(prazo ?? "") ? (prazo as string) : EXPIRED_KEY
  const faixa = pedida === EXPIRED_KEY ? { to: hoje } : { from: pedida, to: plusDays(pedida, 6) }

  const [dashboard, { company }, listable, lotsDaPedida] = await Promise.all([
    getDashboard(),
    getSession(),
    // A prévia da rede no cartão escuro (issue 080)
    getListableLots(),
    // Os lotes da coluna pedida (o caso comum), adiantados junto com o resto
    getLotsExpiring(faixa),
  ])
  const threshold = company.soonThresholdDays

  // A coluna escolhida na linha do tempo (issue 077) vem do endereço; os lotes dela, do GET /lots
  const columns = timelineColumns(dashboard.lotTotals.expired, dashboard.expiryByWeek, hoje)
  const selected = pickColumn(columns, prazo)
  // Já vieram quando a coluna escolhida é a pedida. Só volta ao servidor quando o
  // padrão caiu noutra coluna — quando não há vencido e a escolhida é uma semana.
  const lots = selected.key === pedida ? lotsDaPedida : await getLotsExpiring({ from: selected.from, to: selected.to })

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Título à esquerda, ação à direita, como no Vault ("Add New Product") */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {/* O logotipo da farmácia, quando ela enviou (issue 086, item 28), no fundo branco das fotos */}
          {company.logoUrl ? (
            <span className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-photo p-1.5 md:h-16 md:w-28">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={company.logoUrl} alt="" className="max-h-full max-w-full object-contain" />
            </span>
          ) : null}
          <div className="min-w-0">
            <p className="text-label font-semibold text-fg-muted">{today()}</p>
            <h1 className="mt-1 font-display text-display-sm font-bold text-fg md:text-display">
              {company.tradeName}
            </h1>
          </div>
        </div>
        {/* As duas tarefas mais comuns ao lado do título (issue 063). Secundárias: a ação
            principal da tela continua no cartão de valor em risco */}
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <LinkButton href="/estoque/saida?origem=inicio" variant="secondary" className="w-full sm:w-auto">
            <ArrowDownToLine className="size-4" aria-hidden />
            Registrar saída
          </LinkButton>
          <LinkButton href="/estoque/novo?origem=inicio" variant="secondary" className="w-full sm:w-auto">
            <Plus className="size-4" aria-hidden />
            Adicionar produto
          </LinkButton>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
        <ValueAtRiskCard dashboard={dashboard} threshold={threshold} />

        <StockValueCard
          stockValue={dashboard.stockValue}
          valueAtRisk={dashboard.valueAtRisk}
          className="lg:col-span-4"
        />

        <div className="min-w-0 lg:col-span-4">
          <StatusSummary
            counts={dashboard.counts}
            pendingValue={dashboard.pendingExpiry.valueAtStake}
            soonThresholdDays={threshold}
          />
        </div>
      </div>

      {/* Um cartão só (issue 077): Holo AI, MediLab, Ctrl Panel e Inventra */}
      <ExpiryTimeline
        columns={columns}
        selected={selected}
        lots={lots}
        threshold={threshold}
        hrefFor={(key) => (key === EXPIRED_KEY ? "/?prazo=vencidos" : `/?prazo=${key}`)}
      />

      {/* Prioridade de ação: o que mais custa em risco e o que está abaixo do mínimo */}
      <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
        <TopAtRiskCard items={dashboard.topAtRisk} className="lg:col-span-7" />
        <LowStockCard items={dashboard.lowStock} className="lg:col-span-5" />
      </div>

      {/* Rosca do Gyle (issue 067) e a prévia da rede (080): o que menos pede ação fica por último */}
      <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
        <FolderRiskCard points={dashboard.byFolder} className="lg:col-span-8" />
        <ShelfTipCard lots={listable} className="lg:col-span-4" />
      </div>
    </div>
  )
}
