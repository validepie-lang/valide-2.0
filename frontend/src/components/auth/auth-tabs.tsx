import Link from "next/link"
import { cn } from "@/lib/utils/cn"

/**
 * Entrar ou cadastrar a farmácia, lado a lado, como no exemplo que o Marcus
 * mandou (issue 085), na largura dos campos. São dois links: cada um é uma página.
 */
export function AuthTabs({ current }: { current: "login" | "signup" }) {
  const tab = (active: boolean) =>
    cn(
      "inline-flex min-h-11 items-center md:min-h-10 justify-center rounded-pill px-5 text-label font-semibold transition-colors",
      active ? "bg-primary text-primary-fg" : "text-fg-muted hover:text-fg",
    )
  return (
    <nav
      aria-label="Entrar ou cadastrar"
      className="grid grid-cols-2 rounded-pill border border-line bg-sunken p-1"
    >
      <Link
        href="/login"
        aria-current={current === "login" ? "page" : undefined}
        className={tab(current === "login")}
      >
        Entrar
      </Link>
      <Link
        href="/cadastro-empresa"
        aria-current={current === "signup" ? "page" : undefined}
        className={tab(current === "signup")}
      >
        Cadastrar farmácia
      </Link>
    </nav>
  )
}
