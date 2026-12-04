# Plano 081: Foto de verdade de cada produto da vitrine

## Como

- Busca de imagens por produto (marca e apresentação), cinco candidatas de cada, escolha por prancha: a embalagem certa, sobre fundo branco, sem montagem
- Arquivos em `public/rede/produtos/<produto>.jpg`; o exemplo da rede liga a foto pelo código do lote
- `ProductArt` com foto usa `bg-photo` e `next/image` otimizada

## Arquivos

| Arquivo | Mudança |
| --- | --- |
| `public/rede/produtos/*.jpg` (novos) | As 10 fotos |
| `src/lib/mocks/network.ts` | `photoUrl` por lote; Simeticona 15 ml |
| `src/components/network/product-art.tsx` | Fundo `bg-photo` com foto |
| `src/app/globals.css`, `docs/01-references/design-system.md` | Token `--bg-photo` |
| Documentos | issue, validação, `ficou-de-fora.md` (fila) |
