import { NextResponse, type NextRequest } from "next/server"
import { API_BASE_URL, isLive } from "@/lib/api/config"
import { contentSecurityPolicy } from "@/lib/utils/csp"

/**
 * Porteiro da área logada, antes de qualquer renderização, e dono da política
 * de segurança de conteúdo (CSP).
 *
 * **Sessão.** O `redirect("/login")` do AppShell continua sendo quem barra a
 * sessão inválida, mas ele só roda depois que o servidor já começou a enviar a
 * tela; a partir daí o Next transforma o desvio em navegação do navegador, e o
 * usuário vê o esqueleto piscar antes de cair no login. Aqui o desvio acontece
 * antes de existir corpo de resposta, e sem falar com a API: é só a presença do
 * cookie. Presença não é validade: quem decide se a sessão vale é a API, a cada
 * busca.
 *
 * **CSP (auditoria de 28/11/2026).** Cada resposta de tela sai com uma política
 * nova, com um `nonce` próprio: só o script que o servidor marcou roda, e o que
 * ele carrega herda a permissão (`strict-dynamic`). Um HTML injetado por falha
 * de código não executa. Os cabeçalhos que não mudam por requisição (HSTS,
 * X-Frame-Options e outros) estão em `next.config.ts`.
 *
 * O arquivo se chama `proxy.ts` porque é assim que o Next 16 chama o antigo
 * `middleware.ts`. Ver docs/07-decisions/security-decisions.md, 16/09/2026.
 */

// Nome do cookie definido em lib/api/session-token.ts. Não dá para importar de
// lá: aquele módulo usa `next/headers`, que não existe aqui.
const SESSION_COOKIE = "valide_session"

/** Telas que existem sem sessão: entrar, cadastro da empresa e senha esquecida. */
const PUBLIC_PATHS = ["/login", "/cadastro-empresa", "/esqueci-a-senha"]

export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID())
  const csp = contentSecurityPolicy(nonce, {
    development: process.env.NODE_ENV === "development",
    apiBaseUrl: API_BASE_URL,
  })

  // O Next lê o nonce da política que vai na requisição e o põe nos próprios scripts;
  // `x-nonce` é para o layout raiz marcar o script do tema.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", csp)

  const next = () => {
    const response = NextResponse.next({ request: { headers: requestHeaders } })
    response.headers.set("Content-Security-Policy", csp)
    return response
  }

  // Em modo simulado (ou num deploy sem API configurada) não existe sessão nem
  // cookie. Prender aqui derrubaria a demonstração inteira no login.
  if (!isLive("auth")) return next()

  const { pathname } = request.nextUrl
  if (PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return next()

  if (request.cookies.has(SESSION_COOKIE)) return next()

  const login = request.nextUrl.clone()
  login.pathname = "/login"
  login.search = ""
  return NextResponse.redirect(login)
}

export const config = {
  // Fora daqui: as rotas da API (o proxy do next.config), os arquivos do Next e
  // tudo que tem ponto no nome (imagem, ícone, fonte), que não é tela. O
  // prefetch também fica de fora: ele não executa script, e sem ele o nonce não
  // se perde em páginas pré-carregadas.
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|.*\\..*).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
