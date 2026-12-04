"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, KeyRound, Send } from "lucide-react"
import { Button, LinkButton } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { FormFailure, SubmitLabel } from "@/components/ui/form-status"
import { requestPassword } from "@/lib/actions/auth"
import { UNREACHABLE } from "@/lib/actions/result"

/**
 * "Esqueci a senha" (issue 085, item 29), como o "Reset Password" do Maise
 * Dashboard UI Kit (Behance): um campo, um botão e o caminho de volta. Sem
 * e-mail no banco (v6), quem cria a senha nova é quem administra a conta; a
 * confirmação diz isso e não diz se o usuário existe.
 */
export function PasswordRequestForm() {
  const [login, setLogin] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function send() {
    if (sending) return
    setFailure(null)
    if (!login.trim()) {
      setError("Informe o seu usuário, o mesmo que você usa para entrar.")
      document.getElementById("usuario")?.focus()
      return
    }
    setError(null)
    setSending(true)
    const result = await requestPassword(login).catch(() => UNREACHABLE)
    setSending(false)
    if (!result.ok) return setFailure(result.message)
    setSent(true)
  }

  if (sent) {
    return (
      <div role="status">
        <span className="grid size-12 place-items-center rounded-pill bg-primary-soft text-accent">
          <Send className="size-5" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-display-sm font-bold text-fg">Pedido enviado</h1>
        <p className="mt-2 text-body text-fg-muted">
          Se o usuário <strong className="font-semibold text-fg">{login.trim()}</strong> existe, quem
          administra a conta da farmácia já recebeu o aviso no Valide. A senha nova chega por essa pessoa,
          pelo WhatsApp ou como vocês combinarem.
        </p>
        <LinkButton href="/login" size="lg" className="mt-8 w-full">
          Voltar para entrar
        </LinkButton>
      </div>
    )
  }

  return (
    <div>
      <span className="grid size-12 place-items-center rounded-pill bg-primary-soft text-accent">
        <KeyRound className="size-5" aria-hidden />
      </span>
      <h1 className="mt-5 font-display text-display-sm font-bold text-fg">Esqueci a senha</h1>
      <p className="mt-2 text-body text-fg-muted">
        Diga o seu usuário. Avisamos quem administra a conta da farmácia, que cria uma senha nova e passa para
        você.
      </p>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
        className="mt-8 flex flex-col gap-5"
      >
        <Field label="Usuário" htmlFor="usuario" required error={error ?? undefined}>
          <Input
            id="usuario"
            name="usuario"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            placeholder="Ex.: juliana.ferreira"
            invalid={Boolean(error)}
            aria-describedby={error ? "usuario-mensagem" : undefined}
            readOnly={sending}
          />
        </Field>
        {failure ? <FormFailure message={failure} /> : null}
        <Button type="submit" size="lg" className="w-full" aria-busy={sending}>
          <SubmitLabel saving={sending} icon={Send} savingLabel="Enviando…">
            Pedir senha nova
          </SubmitLabel>
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-6 inline-flex min-h-11 items-center gap-1.5 text-label font-semibold text-fg underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar para entrar
      </Link>
    </div>
  )
}
