import { LockKeyhole } from "lucide-react"
import { Logo } from "@/components/layout/logo"
import { cn } from "@/lib/utils/cn"

/**
 * A metade da marca no entrar e no cadastro (issue 085, terceira versão, a
 * partir do exemplo que o Marcus mandou em 15/10): o logo, uma frase grande,
 * uma linha de apoio e um cartão só, simples, com o que o Valide mostra. Cor
 * sólida do painel, sem degradê (design-system.md 14.9).
 *
 * O cartão é a linha do tempo do Início (issue 077) em miniatura: Vencidos,
 * separado por um traço, e as 8 semanas, cada uma num trilho. As 4 primeiras
 * semanas somam os R$ 8.128 a vencer em 30 dias, e a altura de cada barra é o
 * valor dela: os números do cartão fecham entre si.
 */
const EXPIRED = 560
const WEEKS = [1890, 2410, 1530, 2298, 1240, 980, 1420, 760]
// Folga em cima: a barra mais alta não encosta no fim do trilho
const MAX = Math.max(EXPIRED, ...WEEKS) * 1.1

function Figure({ label, value, dot }: { label: string; value: string; dot: string }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-label text-feature-muted">
        <span aria-hidden className={cn("size-2 rounded-pill", dot)} />
        {label}
      </p>
      <p className="mt-1.5 font-display text-metric font-bold text-feature-fg tnum">
        <span className="mr-1 text-section font-semibold text-feature-muted">R$</span>
        {value}
      </p>
    </div>
  )
}

function Bar({ value, tone }: { value: number; tone: string }) {
  return (
    <span className="flex h-24 w-full max-w-4 flex-col-reverse overflow-hidden rounded-sm bg-feature-line/60">
      <span className={cn("rounded-sm", tone)} style={{ height: `${(value / MAX) * 100}%` }} />
    </span>
  )
}

export function AuthBrandPanel() {
  return (
    <section
      aria-label="O que o Valide faz"
      className="flex h-full flex-col bg-feature px-12 py-12 xl:px-20 xl:py-14"
    >
      <Logo tone="onDeep" className="self-start" />

      <div className="my-auto max-w-xl py-12">
        <h2 className="font-display text-[44px] leading-[1.05] font-bold tracking-tight text-feature-fg min-[1400px]:text-hero">
          Saiba o que vence antes de virar <span className="text-signature">perda.</span>
        </h2>
        <p className="mt-6 max-w-md text-section font-normal text-pretty text-feature-muted">
          O Valide mostra, lote por lote, o que vence no estoque da farmácia e o que fazer com cada um.
        </p>

        {/* Ilustração do Início: o texto acima diz o mesmo */}
        <div aria-hidden className="mt-12 max-w-md rounded-md border border-feature-line px-6 py-5">
          <div className="grid grid-cols-2">
            <Figure label="Vencidos" value="560" dot="bg-status-expired" />
            <div className="border-l border-feature-line pl-6">
              <Figure label="A vencer em 30 dias" value="8.128" dot="bg-status-soon" />
            </div>
          </div>

          <div className="mt-5 border-t border-feature-line pt-5">
            <p className="text-label text-feature-muted">Próximas 8 semanas</p>
            <div className="mt-4 grid grid-cols-9 items-end gap-2">
              <span className="flex justify-center border-r border-dashed border-feature-line pr-2">
                <Bar value={EXPIRED} tone="bg-status-expired" />
              </span>
              {WEEKS.map((value, i) => (
                <span key={i} className="flex justify-center">
                  <Bar value={value} tone={i < 4 ? "bg-status-soon" : "bg-feature-muted/50"} />
                </span>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-9 gap-2 text-micro text-feature-muted">
              <span className="col-start-2 text-center">hoje</span>
              {/* Na divisa entre a 4ª e a 5ª semana, onde o âmbar acaba */}
              <span className="col-span-2 col-start-5 text-center whitespace-nowrap">30 dias</span>
              <span className="col-start-9 text-center whitespace-nowrap">8 sem.</span>
            </div>
          </div>
        </div>
      </div>

      <p className="flex items-center gap-2 text-label text-feature-muted">
        <LockKeyhole className="size-4" aria-hidden />
        Os dados de cada farmácia ficam só na conta dela.
      </p>
    </section>
  )
}
