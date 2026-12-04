import { KeyRound, Lock } from "lucide-react"
import { formatEventTime } from "@/lib/utils/format"
import { cn } from "@/lib/utils/cn"
import { ROLE_LABEL, type User } from "@/lib/types"

/** Selo neutro: cargo é informação, não destaque. Até 08/10 usava fundo de acento */
export function AccessBadge({ user, className }: { user: User; className?: string }) {
  if (!user.active) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-pill border border-line px-3 py-1 text-label font-medium whitespace-nowrap text-fg-muted",
          className,
        )}
      >
        <Lock className="size-3.5" aria-hidden />
        Acesso bloqueado
      </span>
    )
  }
  return (
    <span
      className={cn(
        "inline-flex rounded-pill bg-sunken px-3 py-1 text-label font-medium whitespace-nowrap text-fg",
        className,
      )}
    >
      {ROLE_LABEL[user.role]}
    </span>
  )
}

/**
 * "Pediu senha nova" na linha da pessoa (issue 085): veio do "Esqueci a
 * senha". Some quando quem administra grava uma senha nova para ela. Cor da
 * marca: não é situação de validade.
 */
export function PasswordRequestBadge({ at }: { at: string | null | undefined }) {
  if (!at) return null
  return (
    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-pill bg-primary-soft px-2.5 py-0.5 text-label font-medium text-accent-strong">
      <KeyRound className="size-3.5" aria-hidden />
      Pediu senha nova · {formatEventTime(at)}
    </p>
  )
}
