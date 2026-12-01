# Auditoria de segurança e de UI/UX: erros encontrados, ajustes feitos e testes

**Data:** 28/11/2026
**Escopo:** backend (`backend/`, `database.py`, migrations), frontend (`frontend/`) e a integração entre os dois
**Resultado:** 33 achados (23 de segurança e 10 de UI/UX), 32 corrigidos. Os 5 achados novos de 30/11 (S-19 a S-23) vieram do teste em PostgreSQL e da verificação do banco real; as migrations 006 e 007 **já estão aplicadas no Supabase**. Ficam os riscos residuais da seção 6
**Estado do código:** comitado localmente na `main` (commit "fix: security and UI/UX audit of 2026-11-28"), **ainda não publicado no repositório e sem deploy** (ver seção 8)

---

## 1. Resumo

| | Antes | Depois |
| --- | --- | --- |
| Sessão forjável por quem lê o repositório (admin de qualquer farmácia) | sim | não: o servidor nem sobe em produção com o segredo padrão |
| Tentativas de login sem limite | 25 seguidas, nenhuma barrada | trava no 8º erro por usuário (429 com tempo de espera) |
| Sessão depois de trocar a senha | continuava valendo | cai em todos os outros aparelhos |
| `npm audit` | 3 vulnerabilidades (1 crítica, 2 altas) | 0 |
| Falhas de acessibilidade (axe, 192 combinações de tela, largura e tema) | 168 combinações com falha, 322 pontos | 0 nas telas reauditadas |
| Rolagem horizontal da página | 4 combinações (Estoque e Pastas em 768) | 0 |
| Alvos de toque abaixo de 44px no celular (tema claro) | 244 | 0 em todas as telas, exceto o calendário e um link dentro de frase na Ajuda (6.4) |
| Testes automáticos | 290 (só frontend) | 300 no frontend + 80 de segurança no backend |
| Violações de CSP no navegador | não havia CSP | 0 em 192 combinações |

Os números de "antes" e "depois" das telas vêm de duas execuções do mesmo roteiro (`evidencias/telas-antes.json` e `telas-depois.json`). Depois da segunda execução ainda houve correções, e as telas afetadas foram reauditadas à parte (seção 5.3).

---

## 2. Como foi testado

| Frente | Como | Ferramenta |
| --- | --- | --- |
| Segurança do backend | Ataques reais contra o servidor rodando (SQLite, Python 3.12 em contêiner descartável), antes e depois das correções | scripts em `evidencias/`, depois `pytest` com `TestClient` |
| Isolamento entre farmácias | Uma segunda farmácia criada no banco de teste, e o administrador da primeira tentando alcançar os ids dela em 17 rotas e 6 listas | `backend/tests/test_isolamento_e_permissoes.py` |
| Segurança do frontend | Leitura do código, `npm audit`, cabeçalhos da resposta, CSP no navegador | Chrome headless por CDP |
| Integração | Frontend em modo `auth` ligado ao backend corrigido: login errado, travado, certo, troca de senha, rotas protegidas | `next dev` + contêiner + Chrome |
| UI e acessibilidade | 33 telas, 3 larguras (360, 768, 1440), 2 temas, axe-core (WCAG 2.0 a 2.2 AA e boas práticas), rolagem horizontal, alvos de toque, erros de console | `auditar-telas.mjs` |
| Teclado | Tab em 8 telas: foco visível, primeiro Tab, parada em elemento invisível | `auditar-teclado.mjs` |
| Regressão | `tsc`, ESLint, 300 testes unitários, `next build` | npm |

O que **não** foi testado: o backend contra PostgreSQL/Supabase real (só SQLite, e a migration 006 do Postgres não foi aplicada em lugar nenhum), a produção em `valide-eight.vercel.app`, Safari e Firefox, leitor de tela de verdade e as telas que o backend ainda não implementa (importação, pedidos da rede, notificações).

---

## 3. Segurança: erros encontrados e ajustes

Severidade: **Crítica** (tomada de conta), **Alta**, **Média**, **Baixa**.

### 3.1 Backend

| # | Sev. | Erro encontrado | Evidência | Ajuste | Teste |
| --- | --- | --- | --- | --- | --- |
| S-01 | Crítica | O segredo que assina a sessão era um texto fixo no repositório (`troque-este-segredo-em-producao`). Quem lesse o código forjava o cookie de qualquer usuário | Token forjado com esse segredo abriu `/auth/me` como o administrador (200) | `config.py`: em produção o servidor **não sobe** sem `SESSION_SECRET` de 32+ caracteres; o texto antigo conta como "sem segredo"; em desenvolvimento nasce um segredo aleatório por processo. Token passou a `v2` (o `v1` antigo é recusado) | `test_sessao`: token forjado `v1` e `v2`; `test_producao`: 5 casos de subida |
| S-02 | Crítica | O seed semeava a senha `valide123` em todo usuário com hash fictício, em qualquer ambiente, e imprimia a senha no log | `bootstrap_senhas_demo` rodava sempre na subida | Em produção a senha de demonstração **só existe se `DEMO_PASSWORD` for definido**; nunca vai para o log em produção. Contas sem hash válido ficam sem acesso até o administrador definir a senha | `test_producao`: `DEMO_PASSWORD` é `None` em produção |
| S-03 | Alta | Login sem limite de tentativas | 25 senhas erradas seguidas no mesmo usuário, 25 respostas 401, nenhum bloqueio | Novo `throttle.py`: 8 erros por usuário em 15 minutos travam aquele usuário (`429 TOO_MANY_ATTEMPTS`, `Retry-After`, mensagem com os minutos); 80 erros por IP pegam quem varre usuários. Acertar a senha zera a contagem. Tabela com teto de 20 mil chaves | 5 testes de freio, incluindo o teto de memória (que **achou um defeito meu**, corrigido) |
| S-04 | Alta | A sessão sobrevivia à troca de senha: quem tinha o cookie roubado continuava dentro | Token antigo respondeu 200 depois de `POST /auth/password` | O token leva a impressão da senha (`pv`). Trocar a senha, a própria ou pelo administrador, derruba todas as outras sessões; a resposta de `/auth/password` já traz o cookie novo para quem trocou | `test_sessao`: dois aparelhos; redefinição pelo administrador; usuário bloqueado perde a sessão na hora |
| S-05 | Alta | `produtos.ean` era `UNIQUE` no banco inteiro (Postgres e SQLite). Duas farmácias não podiam cadastrar o mesmo código de barras, a segunda recebia erro 500, e o erro revelava que **outra farmácia** já tinha aquele código | `POST /products` da farmácia B com código já usado pela A: `IntegrityError`, HTTP 500 | Migration `006_ean_unico_por_empresa.sql` (Postgres e SQLite): único por `(id_empresa, ean)`. DDL do SQLite novo sem o `UNIQUE` | `test_mesmo_codigo_de_barras_em_duas_farmacias` (e continua 409 `BARCODE_TAKEN` dentro da mesma conta) |
| S-06 | Média | Foto do produto: aceitava HTML com `Content-Type: image/png`; gravava o link com o cabeçalho `Host` que o cliente mandou; lia o arquivo inteiro antes de checar o tamanho; servia sem `nosniff` | Upload de `<script>` como `foto.png` devolveu 200 e `photoUrl` com `evil.example.com` | Confere os primeiros bytes (JPEG, PNG, WebP) e tira a extensão do conteúdo; lê no máximo 2 MB + 1 byte; link vem de `API_PUBLIC_URL`; `/uploads` sai com `nosniff`, `CSP sandbox` e `Cache-Control` | 9 testes em `test_validacao_e_upload` |
| S-07 | Média | `PATCH /companies/current` sem validação de tipo nem de tamanho | `phone` com objeto: **500**; `soonThresholdDays: -5` gravado; fuso `Marte/Olimpo` gravado; razão social de 5.000 letras gravada | Texto com tamanho máximo por campo, e-mail e site com formato, UF de duas letras (maiúscula), fuso existente, janela de 1 a 365 dias. Erro vira 422 em português | 18 casos parametrizados, mais o caso bom |
| S-08 | Média | Enumeração de usuário pelo tempo de resposta: existente 14 ms, inexistente 1 ms | Medido com 6 tentativas de cada | Usuário inexistente ou bloqueado gasta o mesmo tempo de uma conferência de senha. Senha acima de 256 caracteres é recusada sem calcular hash | teste com `mock` (o tempo bruto é instável para testar) |
| S-09 | Média | A API respondia sem `X-Content-Type-Options`, `X-Frame-Options`, `Cache-Control: no-store`, `Referrer-Policy`, CSP nem HSTS; documentação interativa (`/api/v1/docs`) pública em produção; CORS com `allow_methods` e `allow_headers` `*` | Cabeçalhos todos `None`, `/docs` respondeu 200 | Middleware com os cabeçalhos (HSTS quando o cookie é `Secure`); documentação desligada em produção; CORS só com os métodos e cabeçalhos usados; `*` em `API_CORS_ORIGINS` é ignorado | 4 testes |
| S-10 | Média | Sem teto de corpo, de nome, de login, de preço, de estoque e de quantidade: número grande dava 500 no Postgres, corpo gigante enchia a memória | `salePrice: 10^12` | Corpo acima de 3 MB: `413 PAYLOAD_TOO_LARGE`. Preço até R$ 1.000.000,00, estoque e quantidade até 10 milhões, nome até 100, login até 50 e só `[A-Za-z0-9._-]` (a mesma regra da janela do front), senha de 8 a 256 | 12 casos |
| S-11 | Baixa | PBKDF2 com 120 mil iterações (a OWASP pede 600 mil) | | 600 mil para senhas novas; hash antigo continua valendo e **sobe de nível sozinho** no próximo login | teste de rehash com usuário próprio |
| S-12 | Baixa | Logout só apaga o cookie do navegador | Token continua válido até vencer (12 h) | **Não corrigido** (seção 6.3): a sessão é sem estado de propósito. A mitigação é S-04 (trocar a senha derruba o token) | |

### 3.2 Frontend e dependências

| # | Sev. | Erro encontrado | Evidência | Ajuste | Teste |
| --- | --- | --- | --- | --- | --- |
| S-13 | Crítica | Next.js 16.3.5 com falhas conhecidas: execução remota de código no otimizador de imagem (SVG), execução remota em `use cache`, negação de serviço em server actions, vazamento entre usuários em cache; mais `sharp` e `source-map-js` | `npm audit`: 3 vulnerabilidades (1 crítica, 2 altas) | Next e `eslint-config-next` para 16.4.6 (exato), `npm audit fix` | `npm audit`: 0; `build`, `tsc`, lint e testes passam |
| S-14 | Média | O site não mandava CSP nem cabeçalhos de proteção: qualquer HTML injetado executaria, e o site podia ser colocado em moldura (clickjacking) | Resposta de `/login` sem nenhum dos cabeçalhos | `src/proxy.ts` monta uma CSP **com nonce por requisição** (`script-src 'nonce-…' 'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`, `base-uri 'self'`, `connect-src` só o site, a API e a ViaCEP). `next.config.ts`: `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` (câmera só do site, para o leitor), COOP, HSTS, e some o `X-Powered-By`. O script do tema recebe o nonce | 6 testes em `csp.test.ts`; **0 violações em 192 combinações de tela** no Chrome |
| S-15 | Baixa | Cookies do Next (demonstração, carrinho, rascunho da importação, foto) sem `Secure`; cada serviço repetia o seu bloco de atributos | | `privateCookie()` em `lib/utils/cookie-options.ts` (httpOnly, SameSite=Lax, Secure em produção) usado nos 5 pontos; as preferências de tela (`valide_linhas`, `valide_colunas`) ganham `Secure` em https | 3 testes |
| S-16 | Média | O porteiro (`proxy.ts`) tratava `/esqueci-a-senha` como tela privada: com o login ligado, quem esqueceu a senha era mandado de volta ao login e **nunca chegava ao formulário** | `GET /esqueci-a-senha` sem sessão devia dar 200 | A rota entrou nas telas públicas | e2e: `/esqueci-a-senha` responde 200 sem sessão |
| S-17 | Média | **Achado durante os testes da própria correção S-04:** a troca de senha passa por server action, e o cookie novo que o backend devolve morria no servidor do Next. O navegador ficaria com a sessão antiga (já inválida) e a pessoa seria mandada ao login logo depois de trocar a senha | | `forwardSessionCookie` repassa o `Set-Cookie` da API ao navegador (em `client.ts`) | e2e: depois de trocar a senha o cookie mudou, a pessoa continua em `/configuracoes`, o token antigo dá 401 e o novo dá 200 |
| S-18 | Baixa | A caixa "Sair dos outros aparelhos" prometia uma opção que o servidor não tem mais (S-04 encerra sempre) | | A caixa virou um aviso fixo e verdadeiro; a mensagem de sucesso é uma só | revisão da tela |

### 3.3 O que foi verificado e **não** tinha falha

| Verificação | Resultado |
| --- | --- |
| Isolamento entre farmácias (IDOR): administrador da A contra ids da B em 17 rotas (produto, notas, lotes, foto, saídas, estorno, ajuste, pastas, usuários, mover de pasta) | 17 de 17 respondem 404. Listas, painel e calendário da A sem nenhum dado da B. A B continua intacta depois |
| Mandar `companyId` ou `id_empresa` no corpo | ignorado: a conta vem sempre da sessão |
| Pasta de outra farmácia num produto novo | 404 |
| Permissão por cargo | Balconista: 403 em 8 ações de cargo maior. Farmacêutico: edita produto, não administra a conta. Ninguém muda o próprio cargo nem se bloqueia |
| Injeção de SQL | consultas parametrizadas; os `f"""` do código só interpolam constantes e nomes de coluna fixos |
| XSS | sem `dangerouslySetInnerHTML` além do script do tema (com nonce); React escapa o resto |
| Token no JavaScript | cookie `httpOnly`: `document.cookie` vazio antes e depois do login |
| Mensagem de login | usuário inexistente, senha errada e usuário bloqueado dão a mesma resposta |
| Segredos no repositório | nenhum arquivo versionado com credencial; `.env` e `Banco/` ignorados |
| Erros | resposta 500 e 422 sem pilha nem caminho de arquivo |
| Links externos (`wa.me`) | `rel="noopener noreferrer"` |

---

### 3.4 PostgreSQL e banco real (30/11/2026)

Na primeira rodada contra PostgreSQL 16 de verdade (contêiner descartável) e na verificação do projeto Supabase de produção apareceram cinco achados que o SQLite escondia ou que ficam só no banco.

| # | Sev. | Erro encontrado | Evidência | Ajuste | Teste |
| --- | --- | --- | --- | --- | --- |
| S-19 | Crítica | **Banco real aberto à internet.** Seis tabelas sem RLS (`empresas`, `pastas`, `notificacoes`, `produto_notas`, `produto_alteracoes`, `importacoes`) com leitura e escrita para `anon` (a chave pública do Supabase); quatro views `SECURITY DEFINER` (`vw_*`) legíveis por `anon`, que ignoram o RLS e expõem logins, cargos, produtos e lotes de todas as farmácias; `anon` e `authenticated` com privilégio em todas as tabelas | Alerta crítico do Supabase e consulta ao catálogo. Simulação local: `anon` leu 4 usuários e 1 empresa e **criou uma pasta** | Migration 007: RLS em toda tabela, views em `security_invoker`, `REVOKE` de `anon` e `authenticated`. O backend conecta como dono das tabelas e não usa a API REST do Supabase, então não é afetado | Aplicada no banco real e conferida (11 tabelas com RLS, `anon` e `authenticated` sem acesso, alertas ERROR e WARN zerados); 89 testes passando no Postgres depois dela |
| S-20 | Alta | Criar pessoa e bloquear ou liberar pessoa gravavam `1` e `0` numa coluna `boolean`: **erro 500 no PostgreSQL** (no SQLite passava). Existia antes da auditoria | `psycopg2.errors.DatatypeMismatch` no `PATCH /users/:id` | Passa a gravar `bool` de Python | `test_fluxos_basicos`, nos dois motores |
| S-21 | Média | CNPJ com máscara (18 caracteres) numa coluna `VARCHAR(14)` e CEP de 9 caracteres em `VARCHAR(8)`: erro 500. Limite do site em 200 numa coluna de 150 | `StringDataRightTruncation` | O servidor guarda só os dígitos (CNPJ de 14, CEP de 8) e o limite do site passa a 150, igual às colunas do banco real (conferidas) | Teste do caso bom e dos casos de CNPJ e CEP inválidos |
| S-22 | Alta | **Queda silenciosa para SQLite.** O `psycopg2` estava comentado em `backend/requirements.txt`; sem ele o backend só imprime um aviso e sobe contra um SQLite local vazio, no lugar do Supabase | Primeira execução contra Postgres caiu para SQLite sem erro | `psycopg2-binary` instalado pelo `requirements.txt`; em produção a ausência do driver impede a subida | 2 testes de produção |
| S-23 | Baixa | Três funções de gatilho (`fn_*`) sem `search_path` fixo (alerta do Supabase) | Alerta `function_search_path_mutable` | Migration 007 fixa `public, pg_temp` | Conferido no banco real |

**S-05 no banco real.** Antes: `UNIQUE (ean)` no banco inteiro; verificada a ausência de EAN repetido na mesma empresa (a migration podia rodar). Depois da 006: índice `uk_produtos_empresa_ean` em `(id_empresa, ean)`, restrição antiga removida, nenhuma linha alterada.

**Testes nos dois motores.** A suíte do backend passou a rodar também contra PostgreSQL (`VALIDE_TEST_DB=postgres`): **89 testes passando em SQLite e em PostgreSQL 16**. Foram adicionados 9 testes de fluxo (criar e bloquear pessoa, pastas, produto, lote, saída, estorno, ajuste, histórico, listagens) que exercitam SQL que só funciona direito nos dois motores.

**Estado do banco real depois da aplicação** (projeto Supabase de produção, conferido por consulta de leitura): 1 empresa, 4 usuários, 12 produtos, 14 lotes, 10 movimentações e 4 pastas, **as mesmas contagens de antes**. O banco contém só dados de demonstração.

## 4. UI/UX: erros encontrados e ajustes

Medido pelo axe-core (WCAG 2.0 a 2.2 nível AA e boas práticas), por medição de geometria e pelo console, em 33 telas × 3 larguras × 2 temas.

| # | Erro encontrado | Onde | Ajuste |
| --- | --- | --- | --- |
| U-01 | **A página inteira rolava para o lado** em 768px: 46px no Estoque, 10px em Pastas. Era o texto `sr-only` (posição absoluta) dentro da tabela, que escapava do recorte da área rolável | `/estoque`, `/estoque/pastas` em 768 | O contêiner da tabela ganhou `relative` (o texto some dentro do recorte); idem Movimentações e a linha do tempo da Home; Pastas ganhou `overflow-x-auto` |
| U-02 | Nome acessível que não contém o texto visível (WCAG 2.5.3): menu da conta ("Conta de …" contra as iniciais) e as colunas da linha do tempo | 28 telas | Iniciais do avatar desenhadas por CSS (`data-initials`); colunas da linha do tempo sem `aria-label` e com o nome vindo do texto visível |
| U-03 | Lista de definição inválida (`dl > div > div`) em "Como o estoque fica" | Entrada e Saída | `StockPreviewRow` aceita `className`, e o divisor saiu do `div` extra |
| U-04 | Marcos sem nome: 6 buscas e 3 `aside` indistinguíveis para leitor de tela | 7 telas | `aria-label` em cada busca (cabeçalho, estoque, pastas, rede, ajuda, leitura) e nos `aside` (menu principal, resumo) |
| U-05 | Ordem de títulos pulando nível (`h1` direto em `h3`) | Movimentações, Rede, Carrinho | Grupos de filtro, cartões de oferta e estados vazios passaram a `h2` |
| U-06 | `aria-label` em `span` sem papel (botão de página desativado) | Estoque, paginação | `role="link"` com `aria-disabled` |
| U-07 | Elemento focável dentro de região `aria-hidden` (rosca "Em risco por pasta") | Início | `inert` no desenho |
| U-08 | Alvos de toque abaixo de 44px no celular (regra do CLAUDE.md, seção 9): 244 elementos no tema claro | 28 telas | Link "Voltar" (18px), caixas de marcar (16px, agora com área de 44px sem mudar o desenho), saída da linha do Estoque, nome do produto, ordenação dos cabeçalhos, chips de filtro, abas Entrar e Cadastrar, filtros de Avisos e Perdas, botões só de ícone (42px de largura), pastas, links soltos. No desktop os tamanhos de antes continuam |
| U-09 | Número de risco em Pastas com 8px de largura como link | Pastas | Preenchimento que dá ao menos 24px |
| U-10 | Mensagem de login travado: o usuário precisa saber quanto esperar | Entrar | A mensagem do backend ("Espere 15 minutos… ou peça a senha nova a quem administra a conta") aparece como veio |

### 4.1 O que o axe **não** achou

Nenhuma falha de **contraste** em 192 combinações (claro e escuro), nenhum campo sem rótulo, nenhuma imagem sem texto alternativo, `lang` correto, um `h1` por tela (a folha de impressão de "Retirar vencidos" tem um segundo `h1` que só existe na impressão).

### 4.2 Teclado

8 telas (Entrar, Início, Estoque, Produto, Saída, Novo produto, Configurações, Avisos), até 45 paradas de Tab cada: o primeiro Tab é "Pular para o conteúdo" em todas as telas da área logada, nenhuma parada em elemento invisível, e todas as paradas mostram foco, **exceto o campo numérico do seletor de quantidade**, onde o foco aparece no contêiner (`focus-within`), por desenho.

---

## 5. Resultados dos testes

### 5.1 Backend (`python -m pytest backend/tests -q`)

| Arquivo | Testes | O que cobre |
| --- | --- | --- |
| `test_sessao.py` | 18 | token forjado, adulterado, vencido; 401 sem cookie em 10 rotas; cookie httpOnly; mensagem única de login; freio; troca e redefinição de senha derrubando sessões; rehash; teto de memória do freio |
| `test_isolamento_e_permissoes.py` | 17 | 17 rotas cross-tenant, listas, EAN igual em duas farmácias, 8 ações negadas ao balconista, farmacêutico, cargo inválido |
| `test_validacao_e_upload.py` | 38 | empresa (18 casos), números, usuário, foto (9), cabeçalhos, CORS, erro sem vazamento |
| `test_producao.py` | 7 | segredo ausente, padrão, curto; produção sem senha de demonstração; desenvolvimento com segredo aleatório; `*` no CORS; docs e HSTS em produção |
| **Total** | **80, todos passando** (~25 s) | |

**Prova de que os testes pegam as falhas:** a mesma suíte contra o código antigo (último commit), sem o arquivo de sessão (que importa funções novas e nem carrega): **34 dos 62 testes restantes falham**. Os que passam são, em sua maioria, os de isolamento entre farmácias (16 de 17) e de permissão por cargo, que já estavam corretos, mais validações que já existiam.

### 5.2 Frontend

| Verificação | Antes | Depois |
| --- | --- | --- |
| `npx tsc --noEmit` | limpo | limpo |
| `npm run lint` | limpo | limpo |
| `npm test` | 290 | **300** (+8 de CSP e origem da API, +2 de cookies) |
| `npm run build` | | compila, `Proxy (Middleware)` ativo |
| `npm audit` | 3 vulnerabilidades | 0 |

### 5.3 Telas (Chrome headless, produção local)

| Rodada | Combinações | Com falha de acessibilidade | Pontos | Rolagem horizontal | Alvos < 44px em 360 (claro) |
| --- | --- | --- | --- | --- | --- |
| 1ª, antes | 192 | 168 | 322 | 4 | 244 |
| 2ª, depois das correções U-01 a U-08 | 192 | 14 | 14 | 0 | 65 (35 são os dias do calendário) |
| Reauditoria das telas que ainda falhavam (Início, Pastas, Entrada, Saída, Estoque, Configurações, Entrar) | 42 | 0 | 0 | 0 | 0 |
| Reauditoria final depois do refator da CSP (Entrar, Início, Estoque, Pastas, Entrada, Configurações, Rede em 360 e 1440) | 28 | 0 | 0 | 0 | 0 |

Dos 65 alvos da 2ª rodada, 35 são os dias do calendário (aceitos, 6.4). O resto (caixas de marcar e nomes das pastas, sugestão do Início, número de risco em Pastas, interruptores de Notificações, links de Anúncios, atalho da 404) foi corrigido depois (U-08, U-09) e confirmado numa reauditoria em 360px de Ajuda, Notificações, Anúncios, Rede, Avisos, Perdas e 404, que ainda apontou a Ajuda (link dentro de frase, ver 6.4) e os links de Anúncios e o atalho da 404, corrigidos em seguida e reconfirmados (2 combinações, 0 achados). As telas que **não** foram reauditadas depois da última rodada de correções (Calendário, Movimentações, Importar, Validades pendentes, Retirar vencidos, Usuários, Empresa) só receberam mudanças de componente compartilhado já medidas nas outras. Em 768px o roteiro lista alvos de 36 e 40px: é o desenho (6.4), não regressão. Capturas em `auditoria-2026-11/capturas/`.

### 5.4 Integração ponta a ponta (frontend `auth` ligado ao backend corrigido)

| Passo | Resultado |
| --- | --- |
| `/estoque` sem sessão | 307 para `/login` |
| `/esqueci-a-senha` sem sessão | 200 (antes seria desviada, S-16) |
| `/api/v1/auth/me` pelo proxy do Next | 401 (chega ao backend) |
| Login com senha errada | "Usuário ou senha incorretos. Confira os dados e tente de novo." |
| 8 erros seguidos e depois a senha certa | travado: "Muitas tentativas seguidas. Espere 15 minutos…" |
| `document.cookie` | vazio (cookie httpOnly) |
| Login certo | cai em `/`, menu "Conta de Carlos Mendes (Balconista)" |
| Trocar a senha pela tela | "Senha trocada. Os outros aparelhos vão pedir a senha nova."; cookie novo; continua em `/configuracoes`; token antigo 401, token novo 200 |
| Console | só os 401 e o 429 esperados, nenhuma violação de CSP |

---

## 6. O que NÃO foi corrigido (e por quê)

### 6.1 Depende do time ou de acesso que não tenho

1. **Migrations 006 e 007 no Render, se ele for usado.** No Supabase de produção as duas **já foram aplicadas e conferidas** (30/11), e a suíte rodou em PostgreSQL 16 de verdade. O Render não foi verificado. Bancos SQLite locais antigos têm de ser apagados (`data/valide.db`) para pegar a nova definição.
2. **As senhas dos 4 usuários do banco real** (`admin`, `farmaceutico`, `balconista`, `mariana`) são hashes válidos de 120 mil iterações, provavelmente da senha de demonstração. Troque antes de expor o sistema. **A senha do Supabase vazada no histórico do git** (pendência do Antônio desde 09/11, `Banco/.env`). Não rotacionei e não reescrevi o histórico. Continua exposta até ele trocar.
3. **Variáveis de produção do backend** (seção 7). Sem elas o servidor **recusa subir**, o que é de propósito.

### 6.1b Publicação no repositório (30/11 a 01/12/2026)

O repositório oficial é **`github.com/validepie-lang/valide-2.0`** (público, branch padrão `master`). O repositório privado antigo (`validepie-lang/valide`) não existe mais.

- **Por que não foi enviado o `main` local:** ele tem 135 commits e o histórico contém `Banco/.env` (commit `b9f1b5b`) com a senha do Supabase antigo. O `valide-2.0` nunca teve esse arquivo. Uma branch criada a partir do `main` local levaria o histórico junto.
- **Como foi feito:** os seis commits da auditoria foram aplicados (cherry-pick) em cima do `master` do Antônio (commit `4345529`, de 15/11), numa branch `auditoria-seguranca-ux`, para abrir pull request. O `master` não é tocado.
- **Verificação de segredos na branch:** nenhum `.env`, nenhuma pasta `Banco/`, e o valor da senha antiga não aparece em nenhum arquivo.
- **Conflitos resolvidos:** `backend/deps.py` (fica a consulta única com JOIN do Antônio, e a checagem da impressão da senha da auditoria entra logo depois), `frontend/next.config.ts` (o proxy `/api/v1` dele e os cabeçalhos de segurança convivem), `frontend/src/proxy.ts` (fica a versão com CSP, que é um superconjunto da dele).
- **Não aplicado, porque o frontend dele é mais antigo e não tem essas telas:** `lide-panel`, `network/listable-lots`, `offer-card`, `offer-toolbar`, `services/cart.ts`, `rede/anuncios`, `auth-tabs`, `expiry-timeline-bars`. Os ajustes de acessibilidade e de cookie nesses arquivos ficam para quando o frontend dele for atualizado. Em `shelf-tip-card`, `entry-summary` e `entry-form` ficou a versão dele (só `aria-label="Resumo"` foi reaplicado).
- **Testes sobre a base dele:** backend 89 de 89 em SQLite e em PostgreSQL 16 (migrations 001 a 006 aplicadas pelo `aplicar_migrations.py`); frontend com `tsc` sem erro, `eslint` sem aviso, 234 testes passando e `next build` de produção concluído; servidor de produção responde com CSP com nonce e os cabeçalhos de segurança.
- **Não reauditado no frontend dele:** as 192 combinações de tela (axe, estouro horizontal, CSP no navegador) foram medidas no frontend do projeto local, não no dele. Fazer essa rodada depois que ele for atualizado.
- O deploy na Vercel não foi feito: o site público está em modo demonstração e não muda com a auditoria.

### 6.2 Mudança de comportamento que o time precisa saber

- Em produção, os usuários do seed (`admin`, `farmaceutico`, `balconista`, `mariana`) **ficam sem acesso** enquanto não tiverem senha definida, porque `valide123` deixou de ser semeada. Se o ambiente publicado hoje depende dessa senha, defina `DEMO_PASSWORD` de propósito ou redefina as senhas pelo administrador.
- Todas as sessões abertas caem uma vez (o token mudou de `v1` para `v2`).
- O freio de login conta por processo do servidor. Com mais de um servidor, o limite real é "limite × servidores"; para escalar, o contador precisa ir para o banco ou Redis. Atrás de proxy, ligue `API_TRUST_PROXY=true` só se o proxy for seu (senão todo mundo parece vir do mesmo IP).

### 6.3 Riscos aceitos

| Risco | Por que fica |
| --- | --- |
| Logout não invalida um token roubado antes de vencer (12 h) | Sessão sem estado foi decisão de 16/09. A troca de senha (S-04) é o botão de pânico. Revogar de verdade pede uma coluna `sessoes_validas_desde` no banco |
| O site publicado em modo demonstração não tem login: qualquer pessoa abre tudo | É o desenho da demonstração. **Não coloque dado real** nele |
| CSP com `style-src 'unsafe-inline'` | Gráficos e barras usam o atributo `style`; isso não executa script. O `script-src` é estrito |
| Foto enviada não é recodificada nem passa por antivírus | Os primeiros bytes são conferidos e o arquivo é servido com `sandbox`; reprocessar imagem é melhoria |
| Rotas que o backend ainda não tem (importação, rede, notificações, `PATCH /users/me/notification-preferences`) | Não existem para auditar; quando existirem, passam pelo mesmo roteiro |

### 6.4 UX observada e deixada

- **Link dentro de frase** (Ajuda, "Configurações, Empresa", 18px de altura): fica, é a exceção de link em texto corrido do WCAG 2.5.8.
- **Calendário em 360px:** os dias medem 38 × 48 (sete colunas em 328px). Passa no mínimo de 24px do WCAG 2.2, mas não nos 44px do projeto. Fechar exigiria célula maior que a tela permite.
- **Botão "Lide" flutuante cobre parte de um campo** em formulários longos no celular (visto em Configurações, Empresa, no campo CNPJ). Não mexi: é decisão de desenho da 082.
- **Em 768px** o desenho usa 40 e 36px (o breakpoint `md` é tratado como desktop). Passa no WCAG 2.2 (24px), e foge dos 44px do projeto só nesse tamanho de tela.

---

## 7. Variáveis de ambiente novas

Estão documentadas em `.env.example` (raiz).

| Variável | Para quê | Produção |
| --- | --- | --- |
| `VALIDE_ENV=production` ou `SESSION_COOKIE_SECURE=true` | liga o modo produção (o servidor se recusa a subir inseguro) | **obrigatória uma das duas** |
| `SESSION_SECRET` | segredo da sessão, 32+ caracteres (`python -c "import secrets; print(secrets.token_urlsafe(48))"`) | **obrigatória**; trocar derruba todas as sessões |
| `API_PUBLIC_URL` | endereço público da API, para o link da foto | recomendada |
| `API_CORS_ORIGINS` | origens do site que chamam a API | recomendada |
| `API_TRUST_PROXY` | confiar no `X-Forwarded-For` | só atrás de proxy próprio |
| `DEMO_PASSWORD` | senha dos usuários do seed | **deixe vazia** em conta real |
| `LOGIN_MAX_FALHAS`, `LOGIN_JANELA_MINUTOS` | freio de login (padrão 8 e 15) | opcional |

No Next (Vercel), nada novo: `API_ORIGIN` e `NEXT_PUBLIC_API_*` seguem como antes.

---

## 8. Arquivos alterados e como repetir

**Registro no repositório (30/11/2026).** A auditoria está em cinco commits locais, **sem push e sem deploy**: o principal (99 arquivos, abaixo), a correção dos erros achados no PostgreSQL (boolean, tamanhos de coluna, queda silenciosa para SQLite, suíte nos dois motores), o script de verificação da 006 e a migration 007 com o seu script de verificação. O commit principal leva só o que é da auditoria, montado assim:

- 92 arquivos que só a auditoria alterou ou criou (inclui testes, `throttle.py`, migration 006, `csp.ts`, `cookie-options.ts`, relatório, roteiros e evidências).
- 6 arquivos que a auditoria compartilha com trabalho em andamento do Antônio ou da 086 (`backend/deps.py`, `database.py`, `frontend/next.config.ts`, `header-actions.tsx`, `lib/api/client.ts`, `lib/services/demo-store.ts`): entrou a versão do último commit mais **só** as alterações da auditoria. O restante continua na árvore de trabalho, sem commit.
- `frontend/src/proxy.ts`, que nunca tinha sido versionado, entrou inteiro (porteiro de sessão e CSP).

Ficaram **de fora**, ainda na árvore de trabalho: o trabalho da issue 086 (Configurações), os scripts de Render e Supabase do Antônio (`aplicar_migrations_render.py`, `exportar_supabase.py`, `importar_render.py`), `migrations/004` e `005`, `vercel.json` e `backend/db.py`. Duas alterações da auditoria acompanham esse resto porque estão dentro de arquivos da 086: a troca da caixa "Sair dos outros aparelhos" por um aviso fixo (`password-form.tsx`, S-18) e a linha da migration 006 na lista de `aplicar_migrations_render.py`. Entram quando a 086 e o Render forem comitados.

O que entrou no commit foi **verificado sozinho**, exportando o índice para uma pasta limpa: `tsc` e lint limpos, 295 testes do frontend (os 5 restantes são da 086) e os 80 do backend passando.

**Backend (novos):** `backend/throttle.py`, `backend/tests/` (conftest + 4 arquivos), `backend/requirements-dev.txt`, `supabase/migrations/006_ean_unico_por_empresa.sql`, `supabase/migrations/sqlite/006_ean_unico_por_empresa.sql`.
**Backend (alterados):** `config.py`, `security.py`, `deps.py`, `main.py`, `routes/auth.py`, `users.py`, `companies.py`, `product_extras.py`, `products.py`, `lots.py`, `movements.py`, `database.py` (DDL do EAN), `aplicar_migrations*.py`, `.env.example`, `README.md`.
**Frontend (novos):** `src/lib/utils/csp.ts`, `cookie-options.ts` e os dois testes.
**Frontend (alterados):** `proxy.ts`, `next.config.ts`, `app/layout.tsx`, `package.json` e lock (Next 16.4.6), `lib/api/client.ts` e `session-token.ts`, os cinco serviços com cookie, `password-form.tsx`, e 40 componentes de interface (lista completa em `git diff --stat`).
**Documentação:** este relatório, `07-decisions/security-decisions.md` (decisão de 28/11), `01-references/api-contract.md` (v40).

**Repetir os testes**

```
# backend (da raiz; Python 3.10 ou mais novo)
pip install -r backend/requirements-dev.txt
python -m pytest backend/tests -q

# frontend
cd frontend && npx tsc --noEmit && npm run lint && npm test && npm audit

# telas (servidor de produção no ar: npm run build && npx next start -p 3199)
npm i axe-core   # numa pasta fora do repositório
BASE=http://localhost:3199 AXE=<pasta>/node_modules/axe-core/axe.min.js OUT=<pasta de saída> \
  node docs/06-validations/auditoria-2026-11/auditar-telas.mjs
BASE=http://localhost:3199 OUT=<pasta de saída> node docs/06-validations/auditoria-2026-11/auditar-teclado.mjs
```

`OUT` precisa ser uma pasta **fora** do projeto (o Chrome cria o perfil dentro dela). As evidências desta auditoria estão em `auditoria-2026-11/evidencias/` (resultado bruto das telas antes e depois, teclado, e os dois scripts de ataque da linha de base) e as capturas em `auditoria-2026-11/capturas/`.
