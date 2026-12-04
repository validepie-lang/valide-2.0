import { ShoppingCart } from "lucide-react"
import { LinkButton } from "@/components/ui/button"
import { getCart } from "@/lib/services/cart"

/** "Carrinho 3" no cabeçalho da rede (issue 080), como o "Cart: 6" do Sprout */
export async function CartLink() {
  const count = (await getCart()).length
  return (
    <LinkButton href="/rede/carrinho" variant="secondary">
      <ShoppingCart className="size-4" aria-hidden />
      Carrinho
      {count > 0 ? (
        <span className="rounded-pill bg-primary px-1.5 text-primary-fg text-label font-bold tnum">
          <span className="sr-only">com </span>
          {count}
          <span className="sr-only"> {count === 1 ? "lote" : "lotes"}</span>
        </span>
      ) : null}
    </LinkButton>
  )
}
