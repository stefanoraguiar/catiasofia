# Eventos · Cátia Sofia Rituais

Events site for [Cátia Sofia](https://www.catiasofiarituais.com), served at `eventos.catiasofiarituais.com` and deployed on Vercel. There is no database. Events are JSON files in this repository. The interface is European Portuguese.

Um único modelo de página. A Cátia preenche campos com nome. O layout não muda.

## How content is stored

Each event is `content/events/<slug>.json`, checked against the zod schema in `lib/event-schema.ts`.

Three fixed image slots live in that file:

- **Imagem principal** (`heroImageUrl` + `heroImageAlt`) is required. It is the hero on the event page and the card image on `/eventos`, for upcoming and past events.
- **Foto 2** (`photo2Url`, `photo2Alt`, optional `photo2Caption`) sits beside the registration area. Leave the URL empty and the slot disappears.
- **Foto 3** (`photo3Url`, `photo3Alt`, optional `photo3Caption`) sits after «Sobre o evento». Same rule: empty means hidden.

Older files without `photo2*` / `photo3*` still load; those slots stay empty. A file with no hero image fails validation and will not publish. The public pages are generated from those files at build time and refresh about once an hour, so an event can move into Memória after it ends without a new edit.

Images chosen in the admin stay in the browser until «Guardar evento». That one save commits the JSON together with any new, replaced, or removed images under `public/events/<slug>/`. Deleting an event removes that folder in the same commit. A pasted `https://` address also works, and uploads stay disabled until the slug is valid. An optional YouTube link is stored as a video id and embedded with the privacy-enhanced player. A fixed-price event can optionally use a Stripe `price_` id; donations and free signups keep their own flows. The admin form shows a live preview of the public page while you type.

The placeholder event is `content/events/evento-exemplo.json`. It is not a real gathering.

## Local setup

Node.js 22+.

```bash
cp .env.example .env
# AUTH_SECRET=$(openssl rand -base64 32) and ADMIN_PASSWORD
npm install
npm run dev
```

Leave `CONTENT_WRITE_MODE=local` (or omit `GITHUB_TOKEN`). Saving writes the JSON file on disk. In `npm run dev`, reload the public page to see it. `npm run build`, `npm run lint` and `npm run typecheck` do not need Postgres.

- Site: http://localhost:3000
- Example: http://localhost:3000/eventos/evento-exemplo
- Admin: http://localhost:3000/admin/login

The admin login is one password (`ADMIN_PASSWORD`). The session is an httpOnly cookie signed with `AUTH_SECRET` and lasts 14 days. A wrong password waits a second. After 8 failures the cookie locks login for 15 minutes. Clearing cookies resets the lock; the delay remains.

## Environment variables

| Variable | Required | Use |
| --- | --- | --- |
| `AUTH_SECRET` | yes | Signs the admin session and the lock cookie |
| `ADMIN_PASSWORD` | yes | The only password |
| `NEXT_PUBLIC_SITE_URL` | yes | Public origin, no trailing slash |
| `CONTENT_WRITE_MODE` | no | `local` or `github`. Defaults to `github` when `GITHUB_TOKEN` is set, otherwise `local` |
| `GITHUB_TOKEN` | for GitHub saves | Fine-grained token, Contents read/write on this repo |
| `GITHUB_REPO` | for GitHub saves | `owner/name` |
| `GITHUB_BRANCH` | for GitHub saves | Branch Vercel deploys, usually `main` |
| `STRIPE_SECRET_KEY` | for paid events | Restricted key. Checkout Sessions write to charge, read to list participants. Prices and Products write if `price_data` is refused |
| `NEWSLETTER_FORM_ACTION` | no | URL that receives a form field `email`. Empty shows «Fala comigo» |
| `FREE_SIGNUP_FORM_ACTION` | no | URL that receives `name`, `email`, `phone` and `event`. Empty shows «Fala comigo» |
| `RESEND_API_KEY` | for Love Temple | Sending key for `POST /api/love-temple/inscricao` |
| `LOVE_TEMPLE_FROM_EMAIL` | no | Defaults to `Love Temple <lovetemple@stefanoaguiar.com>` |
| `LOVE_TEMPLE_TO_EMAILS` | no | Comma-separated recipients. Defaults to Cátia and Stefano |

No `DATABASE_URL`. No Prisma. No Blob token. No webhook secret.

Stripe Checkout does not send `payment_method_types` (dynamic payment methods). Stripe Tax stays off until there is an active tax registration. Sessions are tagged with metadata `eventSlug`, `attendeeName`, `attendeeEmail` and `phone`. Checkout also collects `customer_details.phone`. The participants screen prefers that number and falls back to `metadata.phone`. It lists Checkout Sessions with the event slug. A paid, complete session counts as a place. The success page reads the Checkout Session from Stripe to show the online link; it does not store a registration. There is no webhook, because there is nothing local to update.

If two saves overlap, the GitHub file sha (or the local file hash) no longer matches and the admin asks Cátia to reload instead of overwriting.

## Deploy on Vercel

1. Import this repository. Framework: Next.js. Build command: `npm run build`.
2. Set `AUTH_SECRET`, `ADMIN_PASSWORD`, `NEXT_PUBLIC_SITE_URL=https://eventos.catiasofiarituais.com`.
3. Create a fine-grained GitHub token for this repository only, with **Contents: Read and write**. Set `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH=main`. Leave `CONTENT_WRITE_MODE` unset, or set it to `github`.
4. Set `STRIPE_SECRET_KEY` when tickets or donations should charge. Add the webhook only if you later introduce a service that needs it. This app does not expose one.
5. Add the domain `eventos.catiasofiarituais.com`.

Saving in the admin commits the event JSON and its image changes together, in one commit, to `GITHUB_BRANCH`. Vercel rebuilds from that push. After a successful save, the admin says the public site follows in about 1–2 minutes. A sha mismatch is shown as a conflict, not a silent overwrite.

### DNS at PTISP / mydnspt

The main site stays on Squarespace. Only the `eventos` subdomain points at Vercel.

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `eventos` | `cname.vercel-dns.com` |

Do not change the apex or `www` records. If Vercel shows a different CNAME target for this project, use that value.

## Extension points

Love Temple applications from `https://lovetemple.energy` post JSON to `POST /api/love-temple/inscricao`. The route checks the allowed origins, drops honeypot submissions, validates the fields, and emails the organisers through Resend. GitHub Pages can keep its current DNS; the browser talks to this API instead of FormSubmit.

Free on-site signups and the newsletter are not stored. `components/free-signup-slot.tsx` and `components/newsletter-block.tsx` post to `FREE_SIGNUP_FORM_ACTION` and `NEWSLETTER_FORM_ACTION` when those are set. A free signup sends `name`, `email`, `phone` and `event`. Until then they show «Fala comigo». A free event can also use registration mode «ligação externa» and send people to another URL. No provider is chosen here.

The Adobe Fonts on the main site are not licensed for this app. Cormorant Garamond, Montserrat and Josefin Sans stand in, behind CSS variables. The floral mark is a placeholder in `components/logo.tsx`.
