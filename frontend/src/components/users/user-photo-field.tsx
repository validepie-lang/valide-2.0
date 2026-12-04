"use client"

import { useRef, useState } from "react"
import { ImageUp, Trash2 } from "lucide-react"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { FormFailure, SavedNote } from "@/components/ui/form-status"
import { deleteUserPhoto, sendUserPhoto } from "@/lib/actions/users"
import { UNREACHABLE } from "@/lib/actions/result"
import { PHOTO_TYPES, photoFileError } from "@/lib/utils/product-extras"

/**
 * Foto da pessoa na janela de editar (issue 078, item 71), como no User Page
 * (Behance): a foto no alto da ficha, com enviar ao lado. Grava na hora, fora
 * do "Salvar alterações", como a foto do produto (issue 070); o tipo e o
 * tamanho são conferidos antes de enviar.
 */
export function UserPhotoField({
  userId,
  name,
  avatarUrl,
  onChange,
}: {
  userId: string
  name: string
  avatarUrl: string | null
  /** a lista atrás da janela mostra a foto nova */
  onChange: (url: string | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState(avatarUrl)
  const [busy, setBusy] = useState<"sending" | "removing" | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  function show(next: string | null, message: string) {
    setUrl(next)
    onChange(next)
    setDone(message)
  }

  async function send(file: File) {
    setDone(null)
    const invalid = photoFileError(file)
    if (invalid) return setFailure(invalid)
    setFailure(null)
    setBusy("sending")
    const form = new FormData()
    form.set("foto", file)
    const result = await sendUserPhoto(userId, form).catch(() => UNREACHABLE)
    setBusy(null)
    if (!result.ok) return setFailure(result.message)
    // O simulado não guarda: mostra a foto escolhida, que já está no navegador
    show(result.data.avatarUrl ?? URL.createObjectURL(file), url ? "Foto trocada." : "Foto enviada.")
  }

  async function remove() {
    setDone(null)
    setFailure(null)
    setBusy("removing")
    const result = await deleteUserPhoto(userId).catch(() => UNREACHABLE)
    setBusy(null)
    if (!result.ok) return setFailure(result.message)
    show(null, "Foto removida. A lista volta a mostrar as iniciais.")
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <Avatar name={name} src={url} size="lg" />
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
              {busy === "sending" ? "Enviando…" : url ? "Trocar foto" : "Enviar foto"}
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
      {failure ? <FormFailure message={failure} after="A foto de antes continua." /> : null}
      <SavedNote message={done} />
    </div>
  )
}
