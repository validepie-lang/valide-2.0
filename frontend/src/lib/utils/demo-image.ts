/**
 * A miniatura da foto e do logotipo na demonstração (issue 086, item 28).
 * Sem o servidor, a imagem enviada não tem onde ficar: o navegador faz uma
 * miniatura pequena, que cabe num cookie, e o servidor do Next só a aceita se
 * for mesmo uma imagem em base64. Com a API ligada, isto não é usado.
 */

/** Cabe num cookie (4 KB) com folga para o nome e os atributos */
export const DEMO_IMAGE_MAX = 3800

const PATTERN = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/

/** A miniatura, se for uma imagem em base64 do tamanho certo; senão null */
export function demoImage(value: unknown): string | null {
  if (typeof value !== "string" || value.length > DEMO_IMAGE_MAX) return null
  return PATTERN.test(value) ? value : null
}
