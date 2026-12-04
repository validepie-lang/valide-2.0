/**
 * A forma do produto, tirada do nome (issue 080): o desenho que a loja da rede
 * mostra quando o produto não tem foto. O nome de farmácia já diz a forma
 * ("20 comprimidos", "Gotas 20ml", "Pó 400g"), e errar só troca o desenho.
 */

export type ProductForm = "pills" | "drops" | "bottle" | "tube" | "powder" | "box"

function plain(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
}

export function productForm(name: string): ProductForm {
  const n = plain(name)
  if (/\bgotas\b/.test(n)) return "drops"
  if (/\bpo\b|\blata\b/.test(n)) return "powder"
  if (/comprimido|capsula|dragea|efervescente|sache|pastilha/.test(n)) return "pills"
  if (/creme|\bgel\b|emulgel|pomada|\bfps\b|\d+ ?g\b/.test(n)) return "tube"
  if (/\d+ ?ml\b|locao|xarope|solucao|spray|shampoo/.test(n)) return "bottle"
  return "box"
}
