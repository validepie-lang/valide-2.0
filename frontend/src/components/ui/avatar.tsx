import { cn } from "@/lib/utils/cn"
import { initials } from "@/lib/utils/format"

/** Sem foto até o upload existir. Iniciais em Ardósia, nunca placeholder cinza mudo. */
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const dim = { sm: "size-8 text-micro", md: "size-10 text-label", lg: "size-16 text-section" }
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
