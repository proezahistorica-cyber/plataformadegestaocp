# CP Gestão — Guia de configuração

Plataforma **exclusivamente de consulta** para encomendas WooCommerce e ficheiros no Google Drive.

## 1. Instalação

```bash
npm install
cp .env.example .env.local   # se existir; caso contrário crie .env.local manualmente
```

## 2. Arranque local

```bash
# Modo demonstração (recomendado para explorar a interface)
# Em .env.local:
# CP_GESTAO_DEMO_MODE=true

npm run dev
```

Abra `http://localhost:3000` e utilize **Entrar em modo demonstração**.

## 3. Credenciais de administrador (produção, sem base de dados)

A autenticação é **stateless**: hash Argon2id + JWT em cookie HttpOnly. Ver [docs/AUTH.md](docs/AUTH.md).

```bash
npm run hash-password
```

Defina no ambiente (Vercel → Settings → Environment Variables):

- `ADMIN_USERNAME`
- `ADMIN_PASSWORD_HASH_B64` (saída do comando acima — **não** use o hash Argon2 em texto no `.env`; o Next.js corrompe os `$`)
- `AUTH_SECRET` (string aleatória ≥ 32 caracteres; por exemplo `openssl rand -base64 32`)

**2FA e registos:** com Firebase configurado, ative TOTP em **Conta** e consulte **Registos de login**. Os eventos guardam-se no Firestore (`loginAuditLogs`); o segredo 2FA cifra-se em `cpGestaoConfig/twoFactorAuth`.

## 4. WooCommerce (READ)

1. WordPress → WooCommerce → Definições → Avançado → API REST → Adicionar chave.
2. Descrição: **CP Gestão — Leitura**. Permissões: **Leitura**.
3. Variáveis: `WOOCOMMERCE_URL` (HTTPS), `WOOCOMMERCE_CONSUMER_KEY`, `WOOCOMMERCE_CONSUMER_SECRET`.

Teste na aplicação: **Configuração** → **Testar ligação**.

## 5. Webhooks

Crie dois webhooks com destino `https://SEU_DOMINIO/api/webhooks/woocommerce`:

- `order.created`
- `order.updated`

Defina `WOOCOMMERCE_WEBHOOK_SECRET` (igual ao configurado no WooCommerce).

## 6. Google Drive

1. Projeto Google Cloud → ativar **Google Drive API**.
2. Conta de serviço com acesso **Leitor** à pasta principal das encomendas (partilha a pasta com o email da conta de serviço).
3. `GOOGLE_DRIVE_ROOT_FOLDER_ID` — ID da pasta raiz.
4. `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS` — JSON da conta de serviço (uma linha).

Padrão de pastas Make: `NUMERO -- CLIENTE -- DATA`.

## 7. Testes

- Pasta de exemplo em demo: encomenda **15347**.
- Página **Estado das ligações** para diagnóstico honesto de SSE/webhooks.

## 8. Estado da maquete na Vercel (Firebase)

Na Vercel **tem** de configurar **Firestore** para guardar o estado da maquete:

1. Criar projeto Firebase e base Firestore (modo produção).
2. Conta de serviço com papel **Cloud Datastore User**.
3. Publicar `firestore.rules` (nega acesso público).
4. Na Vercel: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (ou JSON numa linha em `FIREBASE_SERVICE_ACCOUNT_CREDENTIALS`).

Passo a passo completo e segurança: [docs/MAQUETE-PERSISTENCE.md](docs/MAQUETE-PERSISTENCE.md).

## 9. Vercel

1. Importar repositório Next.js.
2. Configurar todas as variáveis de ambiente.
3. `CP_GESTAO_DEMO_MODE=false` em produção.
4. Rever limitações do plano (funções, tráfego, uso comercial).

## 10. Revogar credenciais

- WooCommerce: revogar chaves REST antigas.
- Google Cloud: eliminar chaves da conta de serviço e criar novas.
- `AUTH_SECRET`: alterar e forçar novo login.

## Variáveis de ambiente (resumo)

| Variável | Obrigatória (produção) |
|----------|-------------------------|
| `ADMIN_USERNAME` | Sim |
| `ADMIN_PASSWORD_HASH` | Sim |
| `AUTH_SECRET` | Sim |
| `WOOCOMMERCE_*` | Sim |
| `WOOCOMMERCE_WEBHOOK_SECRET` | Recomendado |
| `GOOGLE_DRIVE_*` | Se usar ficheiros |
| `CP_GESTAO_DEMO_MODE` | Não (false em produção) |
| `POLLING_INTERVAL_MS` | Não |
| `FIREBASE_PROJECT_ID` + email + chave | Sim na Vercel (maquete) |
| `UPSTASH_REDIS_*` | Opcional (futuro broadcast) |