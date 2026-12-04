/**
 * Política de segurança de conteúdo (CSP) do Valide, montada por requisição com
 * um nonce novo (auditoria de 28/11/2026). Fica separada do `proxy.ts` para ser
 * testada: o proxy depende do runtime do Next, e isto é só texto.
 */

/** A origem (https://host:porta) da API, ou null quando ela é do próprio site ou não existe. */
export function apiOriginOf(apiBaseUrl: string): string | null {
  if (!apiBaseUrl) return null
  try {
    const probe = "http://same-origin.invalid"
    const origin = new URL(apiBaseUrl, probe).origin
    return origin === probe ? null : origin
  } catch {
    return null
  }
}

export function contentSecurityPolicy(
  nonce: string,
  { development = false, apiBaseUrl = "" }: { development?: boolean; apiBaseUrl?: string } = {},
): string {
  const api = apiOriginOf(apiBaseUrl)
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Só roda script com o nonce desta resposta (e o que ele carregar). O React em
    // desenvolvimento usa eval para remontar a pilha de erros
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(development ? ["'unsafe-eval'"] : [])],
    // Estilo em linha (atributo style de gráficos e barras) não vira script
    "style-src": ["'self'", "'unsafe-inline'"],
    // Foto do produto (API), miniatura da demonstração (data:), a leitura da
    // câmera (blob:) e a embalagem gerada no serviço de imagem do Trae
    "img-src": ["'self'", "data:", "blob:", "https://coresg-normal.trae.ai", ...(api ? [api] : [])],
    "font-src": ["'self'", "data:"],
    // ViaCEP é a única chamada do navegador para fora da API (services/cep.ts)
    "connect-src": ["'self'", "https://viacep.com.br", ...(api ? [api] : []), ...(development ? ["ws:", "wss:"] : [])],
    "media-src": ["'self'", "blob:"],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  }
  const policy = Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(" ")}`)
  if (!development) policy.push("upgrade-insecure-requests")
  return policy.join("; ")
}
