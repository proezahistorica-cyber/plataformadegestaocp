# CP Gestão

Plataforma web interna para a **Companhia Portuguesa** consultar encomendas WooCommerce (somente leitura) e ficheiros de personalização no Google Drive criados pelo Make.

## Stack

- Next.js (App Router), React, TypeScript, Tailwind CSS
- WooCommerce REST API v3 (GET)
- Google Drive API v3 (leitura)
- Autenticação administrador com Argon2id + sessão JWT em cookie HttpOnly

## Regra absoluta

A CP Gestão **nunca** cria, altera ou elimina encomendas no WooCommerce nem ficheiros no Google Drive.

## Arranque rápido (demonstração)

1. `npm install`
2. Crie `.env.local` com `CP_GESTAO_DEMO_MODE=true`
3. `npm run dev`
4. Login → **Entrar em modo demonstração**

## Documentação

- [SETUP.md](./SETUP.md) — configuração completa e Vercel
- [docs/SECURITY-CHECKLIST.md](./docs/SECURITY-CHECKLIST.md) — segurança e RGPD

## Scripts

- `npm run dev` — desenvolvimento
- `npm run build` — build de produção
- `npm run hash-password` — gerar hash Argon2id para `ADMIN_PASSWORD_HASH`

## Licença

Uso interno CP.