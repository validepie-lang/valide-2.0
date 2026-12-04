# SPEC: Rede de farmácias, vender o lote antes de vencer

**PRD de origem:** `docs/02-prd/prd-rede-de-farmacias.md`
**Autor:** Marcus Campos
**Data:** 14/10/2026
**Status:** aprovada
**Etapa da esteira:** 4 de 12

---

## 1. Resumo técnico

Uma área nova, `/rede`, com quatro abas em rotas próprias. Serviço `network` com dado simulado tipado, guardado no registro da demonstração (cookie `valide_demo`, issue 071), e o contrato v33 para o Pedro. Entregar um pedido grava a SAÍDA do lote com motivo Venda pelo mesmo caminho da saída comum.

## 2. Rotas

| Rota | Tipo | Quem acessa |
| --- | --- | --- |
| `/rede` | Server Component: vitrine (Comprar), com `?busca=` e `?ordem=` | Todos; pedir só Farmacêutico e Administrador |
| `/rede/anuncios` | Server Component: meus anúncios e os lotes que podem ir à venda, com `?produto=` | Todos; anunciar e tirar só Farmacêutico e Administrador |
| `/rede/pedidos` | Server Component: pedidos recebidos | Todos; aceitar, recusar e entregar só Farmacêutico e Administrador |
| `/rede/compras` | Server Component: minhas compras, com `?pedido=` para destacar o recém-feito | Todos; cancelar só Farmacêutico e Administrador |

O cabeçalho e as abas (`TabsNav`) ficam num componente que cada página usa, como Estoque (na execução: o layout não recebe o `?cargo=` da demonstração; ver o plano 079).

## 3. Arquivos

### A criar

| Caminho | O que é |
| --- | --- |
| `src/app/(app)/rede/layout.tsx` | Cabeçalho e abas |
| `src/app/(app)/rede/page.tsx` | Comprar |
| `src/app/(app)/rede/anuncios/page.tsx` | Meus anúncios |
| `src/app/(app)/rede/pedidos/page.tsx` | Pedidos recebidos |
| `src/app/(app)/rede/compras/page.tsx` | Minhas compras |
| `src/lib/mocks/network.ts` | Farmácias da rede, ofertas, meus anúncios, pedidos recebidos e feitos |
| `src/lib/utils/network.ts` e `.test.ts` | Desconto sugerido, disponível, busca e ordem da vitrine, o estado com o registro aplicado, mensagem do WhatsApp |
| `src/lib/services/network.ts` | Leitura e gravação (v33) |
| `src/lib/actions/network.ts` | Ponte das telas de cliente para o serviço |
| `src/components/network/offer-card.tsx` | Cartão da oferta na vitrine |
| `src/components/network/price-tag.tsx` | Preço, custo de referência riscado e desconto |
| `src/components/network/offer-toolbar.tsx` | Busca e ordem da vitrine |
| `src/components/network/order-dialog.tsx` | Fazer pedido |
| `src/components/network/listing-dialog.tsx` | Pôr à venda |
| `src/components/network/listing-list.tsx` | Meus anúncios, com "Tirar da vitrine" |
| `src/components/network/listable-lots.tsx` | Lotes que podem ir à venda, com "Pôr à venda" |
| `src/components/network/order-row.tsx` | Linha de pedido (recebido ou feito) |
| `src/components/network/order-actions.tsx` | Aceitar, recusar, entregar, cancelar, WhatsApp |
| `src/components/network/order-status.tsx` | Selo da situação do pedido |

### A modificar

| Caminho | O que muda |
| --- | --- |
| `src/lib/types/index.ts` | Tipos da rede |
| `src/lib/api/config.ts` | Área `network` |
| `src/lib/utils/demo-journal.ts` | Entradas `listing`, `order`, `netOp` |
| `src/lib/utils/permissions.ts` | `canTradeOnNetwork` |
| `src/components/layout/side-rail.tsx` | Item "Rede" no trilho |
| `src/components/dashboard/shelf-tip-card.tsx` | Texto e destino novos |
| `src/components/products/product-lots-section.tsx` | "Pôr à venda" no detalhe do produto |
| Documentos | `business-rules.md` (seção 10 nova), `api-contract.md` (v33), `para-o-pedro.md`, `ficou-de-fora.md` (fila) |

**Nada fora desta lista pode ser tocado na execução.**

### A reutilizar

| Já existe | Onde |
| --- | --- |
| `TabsNav` | `src/components/ui/tabs-nav.tsx` |
| `PageHeader` | `src/components/layout/page-header.tsx` |
| `Dialog`, `DialogActions` | `src/components/ui/dialog.tsx` |
| `QuantityStepper` | `src/components/ui/quantity-stepper.tsx` |
| `StatusChip` | `src/components/ui/status-chip.tsx` |
| `Metric` | `src/components/ui/metric.tsx` |
| `EmptyState`, `NoPermission` | `src/components/ui/` |
| `registerExit` | `src/lib/services/movements.ts` (a saída da entrega) |
| `whatsappHref` | `src/lib/utils/user-contact.ts` (issue 078) |
| `formatMoney`, `formatDate`, `formatExpiryDistance`, `daysUntil` | `src/lib/utils/` |

## 4. Dados

### Tipos

```ts
export interface NetworkPharmacy {
  id: string
  tradeName: string
  district: string
  city: string
  state: string
  /** só dígitos, com DDD: o contato é pelo WhatsApp */
  phone: string
  /** distância até a farmácia de quem vê, em km, calculada pelo servidor */
  distanceKm: number
}

/** Lote que outra farmácia pôs à venda (a vitrine) */
export interface NetworkOffer {
  id: string
  pharmacy: NetworkPharmacy
  productName: string
  brand: string | null
  unit: ProductUnit
  lotCode: string
  expiresAt: string
  expiryStatus: ExpiryStatus
  /** quanto ainda dá para pedir */
  available: number
  /** centavos, por unidade */
  unitPrice: number
  /** custo de aquisição de quem vende, por unidade, em centavos: a base do desconto */
  referencePrice: number
  createdAt: string
}

/** Lote que a minha farmácia pôs à venda */
export interface NetworkListing extends Omit<NetworkOffer, "pharmacy"> {
  productId: string
  lotId: string
  /** quanto foi posto à venda */
  quantity: number
  /** reservado em pedido aceito */
  reserved: number
  /** já entregue */
  sold: number
}

export type NetworkOrderStatus = "pending" | "accepted" | "declined" | "delivered"

export interface NetworkOrder {
  id: string
  /** número curto para a conversa entre as farmácias */
  number: string
  side: "received" | "placed"
  /** a outra farmácia: quem compra (recebido) ou quem vende (feito) */
  pharmacy: NetworkPharmacy
  /** o anúncio (recebido) ou a oferta (feito) */
  listingId: string
  productName: string
  unit: ProductUnit
  lotCode: string
  expiresAt: string
  expiryStatus: ExpiryStatus
  quantity: number
  unitPrice: number
  status: NetworkOrderStatus
  createdAt: string
  updatedAt: string
}

/** Lote do meu estoque que pode ir à venda */
export interface ListableLot {
  productId: string
  productName: string
  unit: ProductUnit
  lotId: string
  lotCode: string
  expiresAt: string
  expiryStatus: ExpiryStatus
  /** quantidade no lote menos o que já está à venda */
  quantity: number
  /** custo de aquisição por unidade, em centavos */
  cost: number
}
```

### Serviços

| Função | Arquivo | Retorno |
| --- | --- | --- |
| `getOffers({ search, sort })` | `src/lib/services/network.ts` | `NetworkOffer[]` |
| `getMyListings()` | idem | `NetworkListing[]` |
| `getListableLots(productId?)` | idem | `ListableLot[]` |
| `getOrders(side)` | idem | `NetworkOrder[]` |
| `createListing({ lotId, quantity, unitPrice })` | idem | `NetworkListing` |
| `removeListing(id)` | idem | `void` |
| `placeOrder({ offerId, quantity })` | idem | `NetworkOrder` |
| `cancelOrder(id)` | idem | `void` |
| `respondOrder(id, "accept" \| "decline")` | idem | `void` |
| `deliverOrder(id)` | idem | `void` |

### Endpoints consumidos (contrato v33, proposto)

| Método | Rota | Já está no contrato? |
| --- | --- | --- |
| GET | `/network/offers?search=&sort=` | **não, adicionar** |
| GET | `/network/listings` | **não, adicionar** |
| GET | `/network/listable-lots?productId=` | **não, adicionar** |
| POST | `/network/listings` | **não, adicionar** |
| DELETE | `/network/listings/:id` | **não, adicionar** |
| GET | `/network/orders?side=received\|placed` | **não, adicionar** |
| POST | `/network/orders` | **não, adicionar** |
| DELETE | `/network/orders/:id` | **não, adicionar** |
| POST | `/network/orders/:id/accept`, `/decline`, `/deliver` | **não, adicionar** |

### Mock

- 6 farmácias da rede em Salvador e Lauro de Freitas, nomes fictícios, com distância
- 10 ofertas de produtos reais (nomes e preços de farmácia), A vencer e No prazo, com 5 a 64 dias, nenhuma vencida
- 2 anúncios meus, sobre lotes reais do catálogo de exemplo (Losartana LS4471 e Neosaldina NS4417)
- 3 pedidos recebidos: 2 esperando resposta, 1 aceito
- 2 compras: 1 aceita, 1 entregue
- Datas relativas a hoje, como o resto do exemplo

## 5. Comportamento

### Ação: pôr à venda

1. Em "Meus anúncios", cada lote que pode ir à venda mostra o preço sugerido e "Pôr à venda"
2. A janela traz o lote, a quantidade (tudo o que sobra, com − e +) e o preço por unidade já preenchido com o sugerido, e diz por quê ("35% abaixo do custo, porque vence em 16 dias")
3. Embaixo, quanto volta se vender tudo e quanto se perde se vencer
4. "Pôr à venda" grava; a janela fecha e o anúncio aparece no topo da lista

### Ação: pedir

1. Na vitrine, "Pedir" abre a janela com a oferta, a quantidade (até o disponível) e o total
2. "Enviar pedido" grava e leva a "Minhas compras", com o pedido destacado
3. O pedido fica "Esperando resposta"; enquanto isso, "Cancelar pedido" desfaz

### Ação: responder e entregar

1. Em "Pedidos recebidos", o pedido novo tem "Aceitar" e "Recusar"
2. Aceitar reserva a quantidade (sai do disponível na vitrine) e mostra "Marcar como entregue" e "Conversar pelo WhatsApp", com a mensagem pronta
3. Marcar como entregue grava a SAÍDA do lote com motivo Venda e a observação "Venda pela rede para <farmácia>, pedido <número>"; a saída aparece em Movimentações

## 6. Estados da tela

| Estado | O que mostra | Texto |
| --- | --- | --- |
| Carregando | O `loading.tsx` da área logada | |
| Vazio (vitrine) | Ícone, frase e limpar a busca | "Nenhum lote à venda com esse nome" |
| Vazio (anúncios) | Frase e a lista de lotes que podem ir à venda logo embaixo | "Nada seu à venda agora" |
| Vazio (pedidos) | Ícone, frase, ação para anunciar | "Nenhum pedido ainda" |
| Erro | O `error.tsx` da área logada; erro de gravação na própria janela | Mensagem do servidor |
| Sem permissão | O Balconista vê tudo e não vê os botões; uma linha diz quem faz | "Quem anuncia, compra e responde pedidos é o Farmacêutico ou o Administrador." |

## 7. Validações

| Campo | Regra | Mensagem de erro |
| --- | --- | --- |
| Quantidade (anunciar) | Inteiro de 1 até o que sobra no lote | "O lote tem N à venda no máximo. Confira a quantidade." |
| Preço por unidade | Maior que zero | "Informe o preço por unidade." |
| Quantidade (pedir) | Inteiro de 1 até o disponível | "Esta oferta tem N disponíveis. Confira a quantidade." |

O servidor confere de novo: lote vencido (`422 LOT_EXPIRED`), quantidade acima do lote (`422 LISTING_QUANTITY_EXCEEDED`), oferta esgotada (`409 OFFER_UNAVAILABLE`), pedido que já teve resposta (`409 ORDER_NOT_PENDING`).

## 8. Design

### Tokens usados

| Elemento | Token |
| --- | --- |
| Cartão da oferta | `bg-surface`, `border-line`, `shadow-card` |
| Preço | `text-fg`, `font-display` |
| Custo riscado | `text-fg-muted line-through` |
| Desconto | `bg-primary-soft text-fg` (marca, nunca verde) |
| Situação do pedido | neutra; aceito em `bg-primary-soft` |

### Cores de status

- [x] Vermelho, amarelo e verde só comunicam validade: o chip de validade do lote; desconto e situação do pedido são neutros ou da marca
- [x] Produto sem lote não entra (só lote com validade vai à venda)
- [x] Status tem cor mais ícone mais rótulo (`StatusChip`)

### Responsividade

| Largura | Comportamento |
| --- | --- |
| 360px | Vitrine em uma coluna; abas rolam para o lado; ações do pedido em largura inteira |
| 768px | Vitrine em duas colunas |
| 1440px | Vitrine em três colunas; anúncios e lotes lado a lado |

## 9. Permissões

| Cargo | Pode |
| --- | --- |
| Administrador | Tudo |
| Farmacêutico | Tudo |
| Balconista | Ver a vitrine, os anúncios e os pedidos |

A interface esconde, o servidor bloqueia.

## 10. Critérios de aceite

- [ ] O cartão do Início leva a "Meus anúncios"
- [ ] Pôr à venda um lote: o preço sugerido segue a tabela; o anúncio aparece e sai da lista de lotes
- [ ] Pedir na vitrine: o pedido aparece em "Minhas compras" esperando resposta; cancelar desfaz
- [ ] Aceitar um pedido recebido reduz o disponível do anúncio; recusar não
- [ ] Marcar entregue: a saída com motivo Venda aparece em Movimentações e o lote baixa no estoque
- [ ] Balconista (`?cargo=balconista`) vê sem os botões
- [ ] Trata vazio, erro e sem permissão
- [ ] Funciona em 360px, 768px e 1440px
- [ ] Funciona em tema claro e escuro
- [ ] Zero hex solto
- [ ] Sem travessão nos textos
- [ ] `npx tsc --noEmit` sem erro e lint sem warning

## 11. Riscos técnicos

| Risco | Resposta |
| --- | --- |
| Cookie do registro passa de 3,5 KB | As entradas da rede são curtas (ids e números); o registro já descarta as mais antigas |
| Pedido recebido simulado sobre um lote que a pessoa já baixou | Aceitar e entregar conferem o lote de agora, como o servidor faria |

## 12. Fora desta SPEC

- "Pôr à venda" direto da linha do tempo do Início (077)
- Entrada automática do lote comprado
- Item "Rede" na barra do celular (fica com seis destinos; no celular, chega-se pelo cartão do Início)
- Avisos (sino) de pedido novo
