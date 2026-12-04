/**
 * De onde a pessoa veio, quando não é o caminho de costume. "Registrar saída"
 * e "Adicionar produto" ficam no Início (issue 063), mas as telas moram no
 * Estoque: sem marcar a origem, Voltar e Cancelar levavam ao Estoque, e quem
 * saiu do Início não voltava para ele (pedido do Marcus, 16/10).
 */
export const FROM_HOME = "inicio"

export function isFromHome(origem: string | null | undefined): boolean {
  return origem === FROM_HOME
}

/** O endereço com `origem=inicio`, quando a pessoa veio do Início */
export function keepOrigin(href: string, fromHome: boolean): string {
  if (!fromHome) return href
  const [path, hash] = href.split("#")
  const joined = `${path}${path.includes("?") ? "&" : "?"}origem=${FROM_HOME}`
  return hash === undefined ? joined : `${joined}#${hash}`
}

export const HOME_BACK = { href: "/", label: "Voltar ao início" }
