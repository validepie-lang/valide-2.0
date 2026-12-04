import { AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils/cn"

/**
 * Uma linha de Configurações (issue 086, item 40), como no My Account Page
 * (Behance): a partir de 1024 px, o rótulo e a explicação à esquerda e o campo
 * à direita, com um fio entre as linhas. Abaixo disso, o rótulo volta para
 * cima do campo, o jeito mais rápido de preencher no celular.
 *
 * `htmlFor` liga o rótulo ao campo; sem ele, a linha é só leitura ou um grupo.
 * A mensagem de erro ou de apoio tem o id `<htmlFor>-mensagem`, o mesmo do
 * `Field`, para o campo apontar com `aria-describedby`.
 */
export function SettingRow({
  label,
  htmlFor,
  description,
  required,
  error,
  hint,
  className,
  children,
}: {
  label: string
  htmlFor?: string
  description?: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  const title = (
    <>
      {label}
      {required ? <span className="ml-0.5 text-fg-muted">*</span> : null}
    </>
  )
  return (
    <div
      className={cn(
        "grid gap-x-8 gap-y-2 py-5 first:pt-0 last:pb-0 lg:grid-cols-[13rem_minmax(0,1fr)]",
        className,
      )}
    >
      <div className="lg:pt-2.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-label font-medium text-fg lg:text-body">
            {title}
          </label>
        ) : (
          <p className="text-label font-medium text-fg lg:text-body">{title}</p>
        )}
        {description ? <p className="mt-0.5 text-label text-fg-muted">{description}</p> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        {children}
        {error ? (
          <p id={`${htmlFor}-mensagem`} className="flex items-center gap-1.5 text-label text-error-fg">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden />
            {error}
          </p>
        ) : hint ? (
          <p id={`${htmlFor}-mensagem`} className="text-label text-fg-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** As linhas de uma seção, com o fio entre elas */
export function SettingRows({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("divide-y divide-line", className)}>{children}</div>
}

/** O valor de uma linha só de leitura: texto, não campo travado (campo com borda promete edição) */
export function RowValue({ children }: { children: React.ReactNode }) {
  return <p className="text-body text-fg lg:pt-2.5">{children}</p>
}
