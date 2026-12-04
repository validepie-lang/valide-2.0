import { DEMO_IMAGE_MAX } from "@/lib/utils/demo-image"

/**
 * Miniatura feita no navegador (issue 086, item 28), só para a demonstração:
 * sem o servidor, a foto e o logotipo ficam num cookie, que cabe 4 KB. Tenta
 * do maior para o menor tamanho e qualidade até caber. A foto é recortada no
 * quadrado do círculo; o logotipo cabe inteiro numa faixa larga. Fundo branco,
 * o mesmo das fotos de produto (`bg-photo`), para o logotipo com transparência
 * não ficar sobre preto no JPEG.
 */
const BOXES = {
  photo: [96, 80, 64, 48].map((n) => [n, n]),
  logo: [
    [240, 96],
    [180, 72],
    [140, 56],
    [100, 40],
  ],
} as const

export async function makeThumbnail(file: File, kind: "photo" | "logo"): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return null
  try {
    for (const [boxW, boxH] of BOXES[kind]) {
      const canvas = document.createElement("canvas")
      const context = canvas.getContext("2d")
      if (!context) return null
      let sx = 0
      let sy = 0
      let sw = bitmap.width
      let sh = bitmap.height
      if (kind === "photo") {
        // Recorte central no quadrado: o círculo mostra o meio da foto
        const side = Math.min(sw, sh)
        sx = (sw - side) / 2
        sy = (sh - side) / 2
        sw = side
        sh = side
        canvas.width = boxW
        canvas.height = boxH
      } else {
        const scale = Math.min(boxW / sw, boxH / sh, 1)
        canvas.width = Math.max(1, Math.round(sw * scale))
        canvas.height = Math.max(1, Math.round(sh * scale))
      }
      context.fillStyle = "white"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.82, 0.65, 0.5]) {
        for (const type of ["image/webp", "image/jpeg"]) {
          const url = canvas.toDataURL(type, quality)
          // O Safari antigo devolve PNG quando não sabe fazer WebP
          if (url.startsWith(`data:${type}`) && url.length <= DEMO_IMAGE_MAX) return url
        }
      }
    }
    return null
  } finally {
    bitmap.close()
  }
}
