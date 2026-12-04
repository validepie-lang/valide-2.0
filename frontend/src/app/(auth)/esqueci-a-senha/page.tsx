import { PasswordRequestForm } from "@/components/auth/password-request-form"

export const metadata = { title: "Esqueci a senha" }

/** Referências e regras em docs/04-issues/085-entrar.md */
export default function EsqueciASenhaPage() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <PasswordRequestForm />
    </div>
  )
}
