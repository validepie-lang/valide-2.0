import type { NextConfig } from "next";

/**
 * Endereço do backend FastAPI (backend/). Só é usado aqui, no build, para montar
 * o proxy abaixo. Não tem o prefixo NEXT_PUBLIC_ de propósito: quem precisa
 * falar com a API é o servidor, não o navegador.
 *
 * Em produção (Vercel) aponta para a API hospedada. Sem esta variável não há
 * proxy, e o desenvolvimento local segue chamando o backend direto pela
 * NEXT_PUBLIC_API_URL do .env.local.
 */
const API_ORIGIN = process.env.API_ORIGIN?.replace(/\/+$/, "")

const nextConfig: NextConfig = {
  /**
   * Proxy de `/api/v1/*` para o backend.
   *
   * Isto é transporte, não regra: nenhuma linha da API vive aqui, nenhum dado é
   * lido ou gravado por este arquivo. O front continua sendo só front, e a API
   * continua só no backend (CLAUDE.md seção 3).
   *
   * A razão de existir é o cookie de sessão. Publicado, o front mora em
   * valide-eight.vercel.app e a API em outro domínio. Cookie entre dois sites
   * diferentes é cookie de terceiros: o navegador recusa, e o login entra em
   * laço. Passando pelo proxy, o navegador enxerga um domínio só, o cookie é do
   * próprio site e nada precisa afrouxar SameSite.
   */
  async rewrites() {
    if (!API_ORIGIN) return []
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_ORIGIN}/api/v1/:path*`,
      },
    ]
  },
  // Não conta ao mundo qual framework (e versão) responde
  poweredByHeader: false,
  /**
   * Foto do produto: a embalagem é gerada no serviço de imagem do Trae, e a URL
   * fica gravada em `foto_url`. O next/image recusa host que não esteja aqui.
   */
  images: {
    remotePatterns: [{ protocol: "https", hostname: "coresg-normal.trae.ai" }],
  },
  /**
   * Cabeçalhos de segurança que valem para toda resposta, inclusive arquivo
   * estático (auditoria de 28/11/2026). A política de conteúdo (CSP) muda a cada
   * requisição por causa do nonce e fica em `src/proxy.ts`.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Ninguém põe o Valide dentro de uma moldura (clickjacking)
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // A câmera é do leitor de código de barras, só do próprio site; o resto fica desligado
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ]
  },
  // O Next reescreve um bloco no CLAUDE.md a cada `next dev`, e esse texto usa
  // travessão, que este projeto não permite em documento nenhum.
  agentRules: false,
  experimental: {
    serverActions: {
      // A planilha do catálogo sobe por server action (issue 056). O padrão é 1 MB;
      // a Vercel aceita até 4,5 MB por requisição. A tela recusa acima de 4 MB
      // (MAX_CATALOG_BYTES), e a folga é do multipart
      bodySizeLimit: "4.3mb",
    },
  },
};

export default nextConfig;
