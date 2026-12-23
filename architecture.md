# Arquitetura e design — Kwanza

## Direções visuais consideradas
- Neo-banking minimalista, calma e funcional (escolhida; referência explicitamente pedida).
- Dashboard de trading denso, com tabelas e painéis compactos (0,06; rejeitada: demasiado denso).
- App consumer colorida com cartões e ilustrações (0,04; rejeitada: ruído visual).

## Design escolhido
**Movimento:** utilitário financeiro contemporâneo, com influência de Linear e painéis bancários discretos.
**Princípios:** leitura imediata, poucas decisões por ecrã, números legíveis e fiabilidade acima de ornamentação.
**Cores:** carvão/slate escuro como base, cinza frio e branco para texto, azul só para ações primárias, âmbar para limites e rosa para despesas/atrasos. Tema claro opcional. Verde não é cor de marca.
**Layout:** navegação lateral estreita em desktop e barra inferior fixa em telemóvel; área de trabalho de largura moderada com resumo e listas.
**Motivos:** números tabulares; separadores/bordas finos; etiquetas pequenas e consistentes.
**Interação:** formulários focados, confirmação visível e transições inferiores a 150 ms; sem 3D, gradientes, partículas ou efeitos de vidro.
**Tipografia:** sistema sans-serif moderno, hierarquia por peso e tamanho; importes com numerais tabulares.
**Marca:** Kwanza é um espaço privado de controlo de dinheiro pessoal e trabalho; personalidade: serena, clara, prática.
**Voz:** direta e cordial. Exemplos: “Disponível para gastar”; “Registe um movimento sem perder tempo.”
**Símbolo:** monograma K discreto num quadrado azul-ardósia.
**Cor de marca:** azul aço #3B82F6, apenas em ações e indicadores selecionados.

## Arquitetura técnica
- React + TypeScript + Vite, Tailwind CSS v4 e CSS próprio para tokens visuais.
- SPA estática, sem chamadas de backend; `localStorage` para preferências/PIN e IndexedDB para registos e anexos grandes, com fallback local.
- Dados funcionais tipados e lógica monetária em módulos separados da UI.
- A UI usa o contrato `FinanceRepository`, cuja implementação actual (`LocalFinanceRepository`) delega para IndexedDB e fallback localStorage. Esta primeira fase não contém backend, autenticação ou sincronização.
- Evolução futura: adicionar adaptadores remotos e contexto de identidade atrás do mesmo contrato, com dados isolados por utilizador, migrações de esquema e política explícita de conflitos; preservar os módulos de domínio e a UI. Nenhuma chamada remota é feita nesta versão.
- Tesseract.js para OCR local de imagens; PDF.js para texto embutido e renderização da primeira página para OCR básico.
- Manifesto e service worker próprios; GitHub Actions gera `dist` para GitHub Pages.
- Estrutura: `src/domain` (tipos e regras), `src/lib` (persistência/OCR/exportação), `src/components`, `src/App.tsx`.
