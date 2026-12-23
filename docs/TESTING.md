# Testes CP Gestão

## Comandos

```bash
npm run lint
npm run typecheck
npm run build
```

## Modo demonstração

Com `CP_GESTAO_DEMO_MODE=true`:

1. Login → modo demonstração
2. Encomenda **15347** — pasta Make simulada, imagens e texto
3. Dashboard, filtros, paginação, detalhes

## Produção (antes de ligar dados reais)

Seguir checklist em [SECURITY-CHECKLIST.md](./SECURITY-CHECKLIST.md) e cenários da especificação (webhooks, Drive, acesso não autenticado).

## Limitações conhecidas

- **SSE**: notificações em tempo real funcionam por instância; multi-instância Vercel requer pub/sub opcional (Upstash) ou `POLLING_INTERVAL_MS`.
- **Produtos**: página informativa; listagem WC dedicada em evolução.