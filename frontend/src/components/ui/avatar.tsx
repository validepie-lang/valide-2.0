import { cn } from "@/lib/utils/cn"
import { initials } from "@/lib/utils/format"

/**
 * Foto da pessoa, ou as iniciais na cor da marca, nunca um quadro cinza mudo.
 * A foto entrou na issue 078 (item 71). Decorativa: o nome está sempre ao lado.
 */
export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string
  src?: string | null
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const dim = { sm: "size-8 text-micro", md: "size-10 text-label", lg: "size-16 text-section" }
  if (src) {
    return (
      // A foto vem do servidor do Pedro ou do próprio navegador (simulado): o otimizador do Next não alcança
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        aria-hidden
        className={cn("shrink-0 rounded-pill bg-sunken object-cover", dim[size], className)}
      />
    )
  }
  return (
    <span
      aria-hidden
      // As iniciais saem por CSS (data-initials): são só desenho, e como texto da página
      // faziam o botão da conta falhar em "rótulo no nome" (WCAG 2.5.3) com o nome "Conta de ..."
      data-initials={initials(name)}
      className={cn(
        "grid shrink-0 place-items-center rounded-pill bg-primary font-semibold text-primary-fg select-none after:content-[attr(data-initials)]",
        dim[size],
        className,
      )}
    >
    </span>
  )
}
