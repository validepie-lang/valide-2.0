"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ImageUp, Store, Trash2 } from "lucide-react"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { FormFailure, SavedNote } from "@/components/ui/form-status"
import { deleteCompanyLogo, deleteMyPhoto, sendCompanyLogo, sendMyPhoto } from "@/lib/actions/settings"
import { UNREACHABLE } from "@/lib/actions/result"
import { makeThumbnail } from "@/lib/utils/image-thumb"
import { PHOTO_TYPES, photoFileError } from "@/lib/utils/product-extras"

const TEXT = {
  photo: {
    send: "Enviar foto",
    swap: "Trocar foto",
    sent: "Foto enviada. Ela já aparece no alto da tela.",
    swapped: "Foto trocada.",
    removed: "Foto removida. Voltam as suas iniciais.",
  },
  logo: {
    send: "Enviar logotipo",
    swap: "Trocar logotipo",
    sent: "Logotipo enviado. Ele já aparece no Início e na folha de retirada.",
    swapped: "Logotipo trocado.",
    removed: "Logotipo removido. O Início volta a mostrar só o nome.",
  },
}

/**
 * A foto da pessoa e o logotipo da farmácia (issue 086, item 28). Grava na
 * hora, fora do Salvar da seção, como a foto em Pessoas (078) e a do produto
 * (070); o tipo e o tamanho são conferidos antes de enviar. Na demonstração,
 * vai junto uma miniatura feita no navegador, que é o que fica guardado.
 */
export function ImageField({
  kind,
  name,
  url: initial,
}: {
  kind: "photo" | "logo"
  name: string
  url: string | null
}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState(initial)
  const [busy, setBusy] = useState<"sending" | "removing" | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const text = TEXT[kind]

  async function send(file: File) {
    setDone(null)
    const invalid = photoFileError(file)
    if (invalid) {
      // A mensagem é a da foto do produto; para o logotipo, no masculino
      const forLogo = invalid
        .replace("a foto", "o logotipo")
        .replace("A foto", "O logotipo")
        .replace("uma menor", "um menor")
      return setFailure(kind === "logo" ? forLogo : invalid)
    }
    setFailure(null)
    setBusy("sending")
    const form = new FormData()
    form.set("arquivo", file)
    const thumbnail = await makeThumbnail(file, kind).catch(() => null)
    if (thumbnail) form.set("miniatura", thumbnail)
    const result = await (kind === "photo" ? sendMyPhoto(form) : sendCompanyLogo(form)).catch(
      () => UNREACHABLE,
    )
    setBusy(null)
    if (!result.ok) return setFailure(result.message)
    setUrl(result.data ?? thumbnail ?? URL.createObjectURL(file))
    setDone(url ? text.swapped : text.sent)
    router.refresh()
  }

  async function remove() {
    setDone(null)
    setFailure(null)
    setBusy("removing")
    const result = await (kind === "photo" ? deleteMyPhoto() : deleteCompanyLogo()).catch(() => UNREACHABLE)
    setBusy(null)
    if (!result.ok) return setFailure(result.message)
    setUrl(null)
    setDone(text.removed)
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4">
        {kind === "photo" ? (
          <Avatar name={name} src={url} size="lg" />
        ) : (
          <span className="grid h-16 w-36 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-photo p-2">
            {url ? (
              // Do servidor do Pedro ou a miniatura do navegador: o otimizador do Next não alcança
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={`Logotipo de ${name}`} className="max-h-full max-w-full object-contain" />
            ) : (
              <Store className="size-6 text-fg-muted" aria-hidden />
            )}
          </span>
        )}
        <div className="flex flex-col gap-2">
          <input
            ref={input}
            type="file"
            accept={PHOTO_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (file) void send(file)
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              aria-busy={busy === "sending"}
              onClick={() => input.current?.click()}
            >
              <ImageUp className="size-4" aria-hidden />
              {busy === "sending" ? "Enviando…" : url ? text.swap : text.send}
            </Button>
            {url ? (
              <Button variant="ghost" size="sm" aria-busy={busy === "removing"} onClick={() => void remove()}>
                <Trash2 className="size-4" aria-hidden />
                {busy === "removing" ? "Removendo…" : "Remover"}
              </Button>
            ) : null}
          </div>
          <p className="text-label text-fg-muted">JPG, PNG ou WebP, até 2 MB.</p>
        </div>
      </div>
      {failure ? (
        <FormFailure
          message={failure}
          after={kind === "photo" ? "A foto de antes continua." : "O logotipo de antes continua."}
        />
      ) : null}
      <SavedNote message={done} />
    </div>
  )
}
