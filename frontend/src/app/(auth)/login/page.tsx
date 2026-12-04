import { AuthTabs } from "@/components/auth/auth-tabs"
import { LoginForm } from "@/components/auth/login-form"

export const metadata = { title: "Entrar" }

/**
 * Entrar (issues 034 e 085). Pouca coisa, como no exemplo que o Marcus mandou
 * em 15/10: uma saudação, entrar ou cadastrar lado a lado, os dois campos,
 * "Esqueci a senha" embaixo da senha e o botão. Desde 09/11 o botão entra de
 * verdade no backend do Antônio (`LoginForm`), quando a área `auth` está ligada.
 */
export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-[420px]">
      <h1 className="font-display text-display font-bold text-fg">Que bom te ver</h1>
      <p className="mt-2 text-body text-fg-muted">Entre para ver o que vence na sua farmácia.</p>

      <div className="mt-8">
        <AuthTabs current="login" />
      </div>

      <LoginForm />
    </div>
  )
}
