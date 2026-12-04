import Image from "next/image"
import { discountPercent } from "@/lib/utils/network"
import { productForm, type ProductForm } from "@/lib/utils/product-form"
import { cn } from "@/lib/utils/cn"

/** O desenho ocupa quase todo o quadro, como o produto no Sprout */
const DRAWING = {
  lg: "h-auto w-4/5",
  md: "h-32 w-auto",
  sm: "size-full p-0.5",
  xs: "size-full p-0.5",
  row: "size-full p-0.5",
}

const SIZE = {
  lg: "aspect-square w-full",
  md: "h-36 w-full",
  sm: "size-14 shrink-0",
  xs: "size-11 shrink-0",
  /** a linha da tabela do estoque (issue 084): a altura mínima da linha */
  row: "size-10 shrink-0",
}

/** Quanto a imagem ocupa na tela, para o Next não mandar a foto grande numa miniatura */
const SIZES = {
  lg: "(min-width: 1024px) 40vw, 100vw",
  md: "(min-width: 1024px) 20vw, 50vw",
  sm: "56px",
  xs: "44px",
  row: "40px",
}

/**
 * A imagem do produto na loja da rede (issue 080). Com foto (v34), a foto;
 * sem foto, um desenho neutro da forma do produto, como o produto sobre fundo
 * claro do Medibazar e do Sprout (Behance). Cores do tema, nunca de status.
 *
 * Desde a issue 084 é também a miniatura do produto fora da rede: estoque,
 * Início, calendário, entrada, saída e Lide.
 */
export function ProductArt({
  name,
  photoUrl,
  size = "md",
  className,
  children,
}: {
  name: string
  photoUrl?: string | null
  size?: keyof typeof SIZE
  className?: string
  /** o que vai por cima, no canto (o selo de desconto) */
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "relative grid place-items-center overflow-hidden rounded-md",
        // Foto de loja vem com fundo branco: o quadro também é branco, nos dois temas
        photoUrl ? "bg-photo" : "bg-sunken",
        SIZE[size],
        className,
      )}
    >
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt=""
          fill
          sizes={SIZES[size]}
          className={cn("object-contain", size === "lg" || size === "md" ? "p-2" : "p-0.5")}
        />
      ) : (
        <FormDrawing form={productForm(name)} className={DRAWING[size]} />
      )}
      {children}
    </div>
  )
}

/** "−50%" sobre a imagem, na cor da marca: verde é No prazo */
export function DiscountBadge({
  unitPrice,
  referencePrice,
  className,
}: {
  unitPrice: number
  referencePrice: number
  className?: string
}) {
  const off = discountPercent(unitPrice, referencePrice)
  if (off <= 0) return null
  return (
    <span
      className={cn(
        "absolute top-2.5 left-2.5 rounded-pill bg-primary px-2 py-0.5 text-label font-bold text-primary-fg tnum",
        className,
      )}
    >
      <span className="sr-only">Desconto de </span>−{off}%
    </span>
  )
}

const BODY = "fill-surface stroke-line-strong"
const LABEL = "fill-primary-soft"
const CAP = "fill-primary"

function FormDrawing({ form, className }: { form: ProductForm; className?: string }) {
  return (
    <svg viewBox="0 0 120 90" aria-hidden className={className} strokeWidth={1.5}>
      {form === "pills" ? (
        <>
          <rect x="26" y="14" width="70" height="56" rx="8" className={BODY} transform="rotate(-6 61 42)" />
          <g transform="rotate(-6 61 42)">
            {[0, 1, 2, 3].map((i) =>
              [30, 52].map((y) => (
                <ellipse
                  key={`${i}-${y}`}
                  cx={38 + i * 15}
                  cy={y}
                  rx="5.5"
                  ry="7"
                  className={cn(LABEL, "stroke-line-strong")}
                />
              )),
            )}
          </g>
        </>
      ) : form === "drops" ? (
        <>
          <rect x="45" y="38" width="30" height="40" rx="6" className={BODY} />
          <rect x="45" y="52" width="30" height="14" className={LABEL} />
          <rect x="52" y="29" width="16" height="10" rx="2" className={BODY} />
          <rect x="55" y="10" width="10" height="20" rx="5" className={CAP} />
        </>
      ) : form === "bottle" ? (
        <>
          <rect x="40" y="30" width="40" height="50" rx="9" className={BODY} />
          <rect x="40" y="46" width="40" height="18" className={LABEL} />
          <rect x="51" y="14" width="18" height="17" rx="3" className={CAP} />
        </>
      ) : form === "tube" ? (
        <>
          <path d="M20 31 L84 34 L84 56 L20 59 Z" className={BODY} strokeLinejoin="round" />
          <rect x="15" y="29" width="7" height="32" rx="1.5" className="fill-line-strong" />
          <rect x="40" y="35" width="26" height="20" className={LABEL} />
          <rect x="84" y="37" width="18" height="16" rx="3" className={CAP} />
        </>
      ) : form === "powder" ? (
        <>
          <rect x="36" y="26" width="48" height="52" rx="7" className={BODY} />
          <rect x="36" y="42" width="48" height="20" className={LABEL} />
          <rect x="33" y="18" width="54" height="11" rx="4" className={CAP} />
        </>
      ) : (
        <>
          <path
            d="M32 28 L44 18 L92 18 L80 28 Z"
            className={cn(LABEL, "stroke-line-strong")}
            strokeLinejoin="round"
          />
          <path
            d="M80 28 L92 18 L92 62 L80 72 Z"
            className="fill-sunken stroke-line-strong"
            strokeLinejoin="round"
          />
          <rect x="32" y="28" width="48" height="44" className={BODY} />
          <rect x="32" y="42" width="48" height="12" className={CAP} />
        </>
      )}
    </svg>
  )
}
