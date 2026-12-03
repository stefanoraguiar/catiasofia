# Eventos · Cátia Sofia Rituais

Events site for [Cátia Sofia](https://www.catiasofiarituais.com), to be served at `eventos.catiasofiarituais.com` and deployed on Vercel. The interface copy below is in European Portuguese, like the product.

Site de encontros da [Cátia Sofia](https://www.catiasofiarituais.com), para servir em `eventos.catiasofiarituais.com`.

Um único modelo de página para todos os eventos (futuros e passados). A Cátia preenche campos com nome, no `/admin`. Não muda o layout.

## O que está incluído

- Listagem pública: próximo encontro em destaque, cartões, secção Memória, e um estado vazio com a inscrição «avisa-me» (guardada na base de dados).
- Página de evento com o modelo fixo, metadados, imagem Open Graph e JSON-LD `schema.org/Event`.
- Inscrição gratuita, bilhete em euros (Stripe Checkout), donativo com mínimo e máximo, ou ligação externa.
- Webhook Stripe que confirma a inscrição (`checkout.session.completed`, `checkout.session.async_payment_succeeded` e falhas assíncronas). A página de sucesso não marca o pagamento como pago.
- Administração com entrada por email e palavra-passe (Auth.js), criar / editar / duplicar / apagar, estados rascunho / publicado / cancelado / adiado, inscrições com CSV, lista «avisa-me».
- Upload de imagens preparado para Vercel Blob. Sem o token, cola-se um endereço https.
- Textos da interface num só sítio (`lib/copy.ts`), em português europeu, para mais tarde acrescentar inglês.
- Um evento de exemplo semeado (`evento-exemplo`), com todos os blocos preenchidos. Não há eventos reais.

## Arranque local

Precisas de Node.js 22+ e de Postgres. Com Docker:

```bash
docker compose up -d
```

Sem Docker, cria a base `eventos` e um utilizador com a mesma ligação do exemplo.

```bash
cp .env.example .env
# preenche AUTH_SECRET (openssl rand -base64 32) e ADMIN_PASSWORD
npm install
npm run db:setup
npm run dev
```

- Site: http://localhost:3000
- Evento exemplo: http://localhost:3000/eventos/evento-exemplo
- Admin: http://localhost:3000/admin/login

`npm run db:setup` aplica as migrações e semeia o evento exemplo. Correr outra vez não reescreve um exemplo que já tenha sido editado. `npm run build` gera o cliente Prisma e compila. `npm run lint` e `npm run typecheck` verificam o código.

Para a base da Neon no Vercel, `DATABASE_URL` é a ligação com pool e `DIRECT_URL` é a ligação direta (sem pool), usada só pelas migrações.

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Postgres (local, Neon, ou Marketplace) |
| `DIRECT_URL` | Postgres direto, para `prisma migrate` |
| `AUTH_SECRET` | Segredo do Auth.js |
| `AUTH_URL` | Origem do site, sem barra no fim |
| `ADMIN_EMAIL` | Email da Cátia para entrar |
| `ADMIN_PASSWORD` | Palavra-passe da administração |
| `NEXT_PUBLIC_SITE_URL` | Origem pública, usada em links e no sitemap |
| `STRIPE_SECRET_KEY` | Chave secreta ou, de preferência, chave restrita `rk_` |
| `STRIPE_WEBHOOK_SECRET` | Segredo de assinatura do webhook |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Não é usada pelo Checkout alojado. Fica reservada. |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob, para enviar imagens |

Nada disto vai para o git. O ficheiro de exemplo é `.env.example`.

### Stripe

Pagamentos únicos com Checkout alojado, em euros. Não passamos `payment_method_types` (métodos dinâmicos, configurados no Dashboard). Não ligamos o Stripe Tax: só deve ser ativado depois de haver um registo fiscal ativo. Sem isso, o Stripe não cobra imposto e a página pode dar a ideia contrária.

A chave restrita precisa de permissão de escrita em Checkout Sessions. Se a criação com `price_data` for recusada, acrescenta escrita em Prices e Products.

Webhook (obrigatório) em `https://eventos.catiasofiarituais.com/api/webhooks/stripe`, com estes eventos:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

Em local, com a [Stripe CLI](https://docs.stripe.com/stripe-cli):

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

O segredo `whsec_...` que a CLI mostra entra em `STRIPE_WEBHOOK_SECRET`. Para desenvolvimento novo, um [sandbox](https://docs.stripe.com/sandboxes) isolado é preferível à conta de teste partilhada. A verificação da assinatura é obrigatória. Uma lista de IPs da Stripe no firewall é defesa extra, não substitui a assinatura.

O lugar de um pagamento pendente fica reservado cerca de 45 minutos. A sessão de Checkout expira ao fim de 35 minutos. A ligação online, se existir, só aparece na página de confirmação depois de a inscrição estar confirmada.

### Imagens

Com `BLOB_READ_WRITE_TOKEN`, o formulário envia JPG, PNG, WEBP ou GIF até 4 MB para um Blob público. Sem o token, o campo aceita um URL.

### Entrada da Cátia

É uma conta só, com email e palavra-passe nas variáveis de ambiente. Não há ligação mágica por email porque ainda não há um serviço de correio configurado. A sessão dura 14 dias.

## Deploy na Vercel

1. Importar este repositório na Vercel. Framework: Next.js. O comando de build é `npm run build`.
2. Criar Postgres no Marketplace (Neon) e copiar `DATABASE_URL` (pool) e a ligação direta para `DIRECT_URL`.
3. Criar um Blob store e definir `BLOB_READ_WRITE_TOKEN`.
4. Definir `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `AUTH_URL` e `NEXT_PUBLIC_SITE_URL` (`https://eventos.catiasofiarituais.com`).
5. Definir as chaves Stripe de teste, e o segredo do webhook depois de o endpoint existir.
6. No primeiro deploy, as migrações não correm sozinhas. Depois de a base estar ligada:

```bash
npx prisma migrate deploy
npx prisma db seed
```

Isto pode ser feito localmente com as variáveis de produção, ou num passo de release. O seed só cria o evento exemplo se o endereço `evento-exemplo` ainda não existir.

7. No projeto Vercel, adicionar o domínio `eventos.catiasofiarituais.com`.

### DNS na PTISP / mydnspt

O site principal continua no Squarespace. Só o subdomínio `eventos` aponta para a Vercel.

Na zona DNS de `catiasofiarituais.com`:

| Tipo | Nome | Valor |
| --- | --- | --- |
| CNAME | `eventos` | `cname.vercel-dns.com` |

Não alteres os registos do apex nem do `www`. Na Vercel, confirma o domínio quando o CNAME propagar. Se a Vercel mostrar outro destino para este projeto, usa esse valor no CNAME.

## O que ainda não está ligado

- Correio transacional das inscrições gratuitas. Nos bilhetes, o Stripe envia o recibo. Não há email nosso a dizer «estás inscrita».
- As fontes Adobe do site principal (Orpheus Pro, Brandon Grotesque, Granville) não estão licenciadas aqui. O site usa Cormorant Garamond, Montserrat e Josefin Sans, por variáveis CSS, para um kit Adobe poder substituí-las.
- O símbolo floral do cabeçalho é um substituto. Troca-se em `components/logo.tsx`.
- Imposto: Stripe Tax desligado até haver registo fiscal.
- Sem as chaves Stripe e o token do Blob, o build e a inscrição gratuita funcionam; o pagamento e o envio de ficheiros respondem com uma mensagem clara.

## O que precisamos para publicar

- Projeto Vercel (ou acesso a um já existente) e o domínio na PTISP.
- Base Neon (ou o `DATABASE_URL` / `DIRECT_URL`).
- `AUTH_SECRET` e a palavra-passe de administração.
- Conta Stripe em modo de teste, chave restrita, e o webhook com o segredo.
- Token do Vercel Blob, quando quiserem enviar fotografias pelo formulário.
