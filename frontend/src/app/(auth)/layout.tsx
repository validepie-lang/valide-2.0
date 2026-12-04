import { Logo } from "@/components/layout/logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel"

/**
 * Entrar e cadastrar (issue 085, terceira versão, a partir do exemplo que o
 * Marcus mandou em 15/10): a marca numa metade, inteira, com uma frase grande e
 * um cartão só; o formulário na outra, no centro, com pouca coisa. O rodapé
 * troca o tema e diz de quem é. Abaixo de 1024, só o formulário, com o logo em
 * cima. Sem degradê (design-system.md 14.9).
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-2">
      <aside className="hidden lg:block">
        <div className="sticky top-0 h-dvh">
          <AuthBrandPanel />
        </div>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-col px-4 py-6 sm:px-10 sm:py-8">
        <header className="lg:hidden">
          <Logo />
        </header>
        <main className="flex flex-1 flex-col justify-center py-12">{children}</main>
        <footer className="flex flex-col items-center gap-1 text-micro text-fg-muted">
          <ThemeToggle tone="text" />
          <span>© 2026 Valide · Controle de validade para farmácias</span>
        </footer>
      </div>
    </div>
  )
}
