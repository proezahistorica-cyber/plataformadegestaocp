# Persistência do estado da maquete (Firestore)

O estado da maquete vive **só no Cloud Firestore**. Não há ficheiro local (`data/maquete-status.json`).

## Onde configurar

As credenciais ficam **apenas no servidor**:

- **Vercel** (obrigatório em produção)
- **Local**: só se quiseres testar contra o mesmo Firestore (`vercel env pull`); não é necessário para o site em produção.

## Credenciais (escolhe um método)

### Método A — variáveis separadas (recomendado na Vercel)

| Variável | Origem no JSON da conta de serviço |
|----------|-------------------------------------|
| `FIREBASE_PROJECT_ID` | `project_id` |
| `FIREBASE_CLIENT_EMAIL` | `client_email` |
| `FIREBASE_PRIVATE_KEY` | `private_key` (colar com `\n` literais ou quebras de linha reais) |

### Método B — JSON numa linha

| Variável | Valor |
|----------|--------|
| `FIREBASE_SERVICE_ACCOUNT_CREDENTIALS` | Ficheiro JSON completo numa linha |

**Não** coloques estas variáveis com prefixo `NEXT_PUBLIC_`.

## Firebase Console

1. Projeto Firebase + Firestore (modo produção).
2. Conta de serviço Google Cloud com papel **Cloud Datastore User**.
3. Publicar `firestore.rules` do repositório (nega acesso público).

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use --add
npx -y firebase-tools@latest deploy --only firestore:rules
```

A coleção `maqueteStatuses` é criada automaticamente ao guardar o primeiro estado.

## Dados

- Coleção: `maqueteStatuses`
- ID: número da encomenda (dígitos)
- Campos: `status`, `updatedAt`, `updatedBy`

## Segurança

- Leitura/escrita na app só via API autenticada (`PATCH /api/orders/{id}/maquete-status`).
- Regras Firestore: `allow read, write: if false` (só Admin SDK no servidor).

## Modo demonstração

Com `CP_GESTAO_DEMO_MODE=true`, os estados não são gravados no Firestore (valores temporários na sessão).