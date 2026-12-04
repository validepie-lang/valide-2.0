# Plano 083: O lote certo na bipagem

## Como

1. `gs1.ts` com teste: texto legível e cru, data AAMMDD com dia 00, GTIN para EAN-13
2. Regras puras com teste: `validateRestock`, `defaultExitLot`, recusa de venda de lote vencido, entrada `restock` no registro
3. Serviço e ação: `restockLot` (`POST /products/:id/lots/:lotId/entries`; no simulado, a entrada `restock`); `registerExit` simulado recusa venda de vencido
4. `findScanned` no serviço: código exato, como hoje, ou código 2D pelo GTIN
5. Entrada: `EntryLotChoice` em cima dos campos; lote existente = só quantidade; número repetido = "Somar ao lote X"; o resumo mostra o lote escolhido
6. Saída: lote marcado por `defaultExitLot`, motivo Vencimento ao escolher lote vencido, aviso do lote lido; "O que está saindo" sai para `exit-details-card.tsx`
7. Câmera: `data_matrix` no leitor do navegador; `BrowserMultiFormatReader` no ZXing
8. Conferência por CDP: Dipirona (L2291 vencido, L2318) e Losartana (LS4471, LS4602), entrada somando, número repetido, código 2D na entrada e na saída, venda de vencido recusada; 1440 e 360, claro e escuro

## Arquivos

Os da SPEC, seção 3.
