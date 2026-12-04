"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Copy, MessageCircle } from "lucide-react"
import { Button, LinkButton } from "@/components/ui/button"
import { DialogActions } from "@/components/ui/dialog"
import { FormFailure } from "@/components/ui/form-status"
import { accessMessage, formatPhone, phoneDigits, whatsappHref } from "@/lib/utils/user-contact"

/**
 * A mensagem de acesso pronta (issue 078, item 111). Sem e-mail no banco e sem
 * servidor de envio, quem avisa a pessoa é quem administra, como sempre foi;
 * a tela só deixa a mensagem pronta, como o console do Google Workspace faz
 * depois de redefinir uma senha. O WhatsApp abre a conversa com o texto
 * escrito (clique para conversar); nada passa pelo servidor do Valide.
 *
 * A senha está só na memória desta janela: fechou, sumiu.
 */
export function AccessMessage({
  name,
  login,
  password,
  phone,
  company,
  isNew,
  onDone,
}: {
  name: string
  login: string
  password: string
  phone: string
  company: string
  isNew: boolean
  onDone: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  // A janela troca o formulário por esta parte: o foco vai para a ação, não se perde
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus()
  }, [])
  const [failure, setFailure] = useState<string | null>(null)
  const hasPhone = phoneDigits(phone).length > 0
  const message = accessMessage({
    name,
    login,
    password,
    company,
    loginUrl: `${window.location.origin}/login`,
    isNew,
  })

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setFailure(null)
      setCopied(true)
    } catch {
      setFailure("Não foi possível copiar. Selecione o texto da mensagem e copie à mão.")
    }
  }

  return (
    <div ref={box} className="mt-5 flex flex-col gap-4">
      <p
        aria-label="Mensagem de acesso"
        className="rounded-md border border-line bg-sunken px-4 py-3 text-body whitespace-pre-line text-fg select-all"
      >
        {message}
      </p>
      <p className="text-label text-fg-muted">
        {hasPhone ? (
          <>
            O WhatsApp abre a conversa com{" "}
            <span className="whitespace-nowrap tnum">{formatPhone(phone)}</span> e esta mensagem escrita; você
            confere e envia.
          </>
        ) : (
          "Sem telefone cadastrado: copie a mensagem e passe para a pessoa. Com o telefone, dá para mandar direto pelo WhatsApp."
        )}{" "}
        A senha não fica guardada: fechou esta janela, só dá para definir outra.
      </p>
      {failure ? <FormFailure message={failure} after="" /> : null}
      <p role="status" className={copied ? "text-label text-fg" : "sr-only"}>
        {copied ? (
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-3.5" aria-hidden />
            Mensagem copiada.
          </span>
        ) : null}
      </p>
      <DialogActions>
        <Button variant="secondary" className="sm:mr-auto" onClick={onDone}>
          Concluir
        </Button>
        <Button
          variant={hasPhone ? "secondary" : "primary"}
          onClick={() => void copy()}
          data-autofocus={hasPhone ? undefined : true}
        >
          <Copy className="size-4" aria-hidden />
          Copiar mensagem
        </Button>
        {hasPhone ? (
          <LinkButton
            href={whatsappHref(phone, message)}
            target="_blank"
            rel="noopener noreferrer"
            data-autofocus
          >
            <MessageCircle className="size-4" aria-hidden />
            Enviar pelo WhatsApp
          </LinkButton>
        ) : null}
      </DialogActions>
    </div>
  )
}
