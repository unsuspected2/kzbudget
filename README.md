# Kwanza — Finanças pessoais

PWA mobile-first para acompanhar carteiras, despesas, poupanças, dívidas e recibos. A aplicação funciona sem backend: movimentos e anexos são guardados no IndexedDB do navegador, com fallback local. Os montantes iniciais das carteiras começam a zero; introduza os seus saldos reais em **Carteiras → Saldo inicial**.

## Executar localmente

Requer Node.js 20+ e pnpm 10.12.1. Na raiz do projeto:

```bash
pnpm install
pnpm dev
pnpm exec vite --host 0.0.0.0 --port 3001 --strictPort
```

A aplicação fica acessível no endereço apresentado pelo Vite. Para validar: `pnpm test` e `pnpm build`.

## Publicar em GitHub Pages

1. Crie um repositório GitHub chamado **kzbudget** e envie o conteúdo deste projeto para o ramo `main`.
2. Em **Settings → Pages**, escolha **GitHub Actions** como fonte de publicação.
3. O workflow `.github/workflows/deploy.yml` instala dependências, compila a PWA com o caminho `/kzbudget/` e publica `dist` em cada push para `main`.
4. Se mudar o nome do repositório, ajuste `base` em `vite.config.ts` e a mesma referência no workflow/configuração.

## Instalar no telemóvel

Abra a URL publicada por HTTPS no Chrome/Android ou Safari/iOS. No Android escolha **Instalar app** ou **Adicionar ao ecrã inicial**; no iPhone/iPad use **Partilhar → Adicionar ao ecrã principal**. Depois da primeira visita, a interface básica é servida pelo service worker; OCR usa pacotes de idioma carregados localmente no browser e pode necessitar de ligação na primeira utilização.

## Funcionalidades e privacidade

Inclui carteiras BAI, BFA, Multicaixa Express, PayPal e RedotPay; movimentos pessoais/de trabalho, transferências internas, reservas, atalhos de despesas, carregamentos móveis, registo de dívidas/reembolsos, OCR de imagens/PDF, backup JSON e exportação CSV. Não existe sincronização entre dispositivos. O PIN é uma barreira visual e não encripta a base de dados local. Guarde os ficheiros de backup em segurança.
