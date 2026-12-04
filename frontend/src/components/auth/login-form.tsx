"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LogIn, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { SubmitLabel } from "@/components/ui/form-status"
import { PasswordInput } from "@/components/ui/password-input"
import { signIn } from "@/lib/services/auth"

/**
 * O formulário de Entrar, ligado ao backend do Antônio (valide-2.0, 09/11):
 * entrega usuário e senha ao `POST /auth/login`, que grava a sessão no cookie
 * httpOnly; daqui ninguém lê nem guarda token. Sem a área `auth` ligada, a
 * demonstração entra direto, como antes.
 *
 * O desenho é o da issue 085 ("Esqueci a senha" embaixo da senha, sem
 * "Continuar conectado"). Usuário inexistente e senha errada recebem a mesma
 * mensagem, de propósito: mensagem diferente revela quem está cadastrado.
 */
export function LoginForm() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    setPending(true)
    setError(null)
    try {
      await signIn(String(data.get("login") ?? "").trim(), String(data.get("senha") ?? ""))
      // As telas são Server Component e precisam enxergar o cookie que o backend acabou de gravar
      router.push("/")
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar. Tente de novo.")
      setPending(false)
      document.getElementById("login")?.focus()
    }
  }

  return (
    <>
      {error ? (
        <p
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-md bg-error-bg px-3.5 py-3 text-label text-error-fg"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}

      <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
        <Field label="Usuário" htmlFor="login">
          <Input
            id="login"
            name="login"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Ex.: juliana.ferreira"
            invalid={Boolean(error)}
          />
        </Field>

        <div>
          <Field label="Senha" htmlFor="senha">
            <PasswordInput id="senha" name="senha" autoComplete="current-password" invalid={Boolean(error)} />
          </Field>
          <div className="mt-1 flex justify-end">
            <Link
              href="/esqueci-a-senha"
              className="inline-flex min-h-11 items-center text-label font-semibold text-accent underline-offset-4 hover:underline"
            >
              Esqueci a senha
            </Link>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" aria-busy={pending}>
          <SubmitLabel saving={pending} icon={LogIn} savingLabel="Entrando…">
            Entrar
          </SubmitLabel>
        </Button>
      </form>
    </>
  )
}
