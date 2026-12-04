import { cookies } from "next/headers"
import { demoImage } from "@/lib/utils/demo-image"
import { privateCookie } from "@/lib/utils/cookie-options"

/**
 * A foto da pessoa e o logotipo da farmácia na demonstração (issue 086, item
 * 28): a miniatura feita no navegador, um cookie para cada. Só os serviços
 * chamam daqui, e só no ramo simulado; gravar só dentro de server action.
 */
export const DEMO_IMAGE_COOKIES = { photo: "valide_foto", logo: "valide_logo" } as const
export type DemoImageKind = keyof typeof DEMO_IMAGE_COOKIES

const THIRTY_DAYS = 60 * 60 * 24 * 30

export async function readDemoImages(): Promise<Record<DemoImageKind, string | null>> {
  const jar = await cookies()
  return {
    photo: demoImage(jar.get(DEMO_IMAGE_COOKIES.photo)?.value),
    logo: demoImage(jar.get(DEMO_IMAGE_COOKIES.logo)?.value),
  }
}

/** Guarda a miniatura, ou apaga com null. Miniatura que não confere não é guardada */
export async function writeDemoImage(kind: DemoImageKind, value: string | null): Promise<string | null> {
  const jar = await cookies()
  const image = demoImage(value)
  if (!image) {
    jar.delete(DEMO_IMAGE_COOKIES[kind])
    return null
  }
  jar.set(DEMO_IMAGE_COOKIES[kind], image, privateCookie(THIRTY_DAYS))
  return image
}
