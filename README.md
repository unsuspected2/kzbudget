# Kwanza — Finanças pessoais

PWA mobile-first para acompanhar carteiras, despesas, poupanças, dívidas e recibos. A aplicação funciona sem backend: a interface usa um contrato de repositório e, nesta versão, a implementação é local (IndexedDB com fallback localStorage). Os montantes iniciais das carteiras começam a zero; introduza os saldos reais em **Carteiras → Saldo inicial**.

## Executar localmente

Requer Node.js 20+ e pnpm 10.12.1. Na raiz do projeto:

```bash
pnpm install
pnpm dev -- --port 3001
```

A porta 3001 evita conflitos se a 3000 já estiver ocupada. Para validar: `pnpm test` e `pnpm build`.

## Publicar em GitHub Pages

1. Descomprima este pacote e copie **todos os ficheiros e pastas**, incluindo os ficheiros ocultos `.github/`, para a raiz do repositório `kzbudget` (não apenas o README).
2. Confirme que `package.json`, `pnpm-lock.yaml`, `index.html`, `src/`, `public/` e `.github/workflows/deploy.yml` estão na raiz do repositório.
3. Faça commit e push para o ramo `main`.
4. Em **Settings → Pages**, escolha **GitHub Actions** como fonte de publicação. Aguarde que o workflow “Deploy to GitHub Pages” termine com sucesso.
5. A publicação de um repositório chamado `kzbudget` usa o caminho `/kzbudget/`, configurado no workflow por `GITHUB_PAGES=true`.

Se o endereço `https://unspected2.github.io/kzbudget/` mostrar “Site not found”/404, o site ainda não está publicado ou o Pages não está configurado para GitHub Actions. Um 404 não é um erro de renderização React; verifique o workflow, o ramo `main` e a fonte de publicação em Settings → Pages. Este projecto não consegue alterar o repositório remoto: o push tem de ser feito pelo titular.

## Instalar no telemóvel

Abra a URL publicada por HTTPS no Chrome/Android ou Safari/iOS. No Android escolha **Instalar app** ou **Adicionar ao ecrã inicial**; no iPhone/iPad use **Partilhar → Adicionar ao ecrã principal**. Depois da primeira visita, a interface básica é servida pelo service worker; OCR pode precisar de ligação na primeira utilização para obter recursos locais do browser.

## Funcionalidades e privacidade

Inclui carteiras BAI, BFA, Multicaixa Express, PayPal e RedotPay; movimentos pessoais/de trabalho, transferências internas, reservas, atalhos de despesas e carregamentos móveis, registo de dívidas/reembolsos, OCR de imagens/PDF, backup JSON e exportação CSV. Não existe sincronização entre dispositivos nem conta/backend nesta fase. O PIN é uma barreira visual e não encripta os dados guardados no dispositivo. Guarde os backups em segurança.
