/**
 * Atributos dos cookies que o próprio Next grava (demonstração, carrinho,
 * rascunho de importação). Antes cada serviço repetia o seu bloco, e nenhum
 * tinha `Secure`: em produção o cookie podia sair por uma conexão sem HTTPS.
 *
 * `httpOnly` impede o JavaScript da página de ler; `sameSite: "lax"` impede o
 * envio em formulário vindo de outro site; `secure` só vale em produção porque
 * em http://localhost o navegador descartaria o cookie.
 */
export function privateCookie(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  }
}

/**
 * Preferência de tela gravada pelo navegador (colunas, linhas por página). Não é
 * dado de sessão, então o JavaScript pode escrever, mas ela também vai `Secure`
 * quando a página é HTTPS.
 */
export function preferenceCookie(name: string, value: string, maxAgeSeconds: number): string {
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; secure" : ""
  return `${name}=${value}; path=/; max-age=${maxAgeSeconds}; samesite=lax${secure}`
}
