# Backend (NestJS)

Run migrations and start dev server for the backend.

Install dependencies:

```bash
npm install
```

Generate Prisma client and run migrations (after DB is up):

```bash
npx prisma generate
npx prisma db push
```

Start dev server:

```bash
npm run dev
```

Local dev (Docker):

1. Start DB and services via Docker Compose:

```bash
docker compose up -d db
```

2. Create `.env` in `backend` from `.env.example` and adjust values.

3. Generate Prisma client and push schema:

```bash
cd backend
npx prisma generate
npx prisma db push
npx ts-node prisma/seed.ts
npm run dev
```

Notes:
- Do not commit `backend/.env` — it is included in `.gitignore`.
- All `/leads/*` routes require either a Clerk session token (`Authorization: Bearer <token>`, verified against `CLERK_SECRET_KEY`) or the legacy `x-api-key: <ADMIN_API_KEY>` header for scripts/CI. See `.env.example` for the full list of required variables.
- The frontend's `/api/proxy/leads/*` routes fetch and forward the signed-in user's Clerk token automatically — the browser never needs to know about `CLERK_SECRET_KEY` or `ADMIN_API_KEY`.
- `POST /leads/:id/outreach` generates a cold email / LinkedIn message / WhatsApp message for a lead. Defaults to **Ollama** (free, local — run `ollama serve` and pull a model first; `OLLAMA_BASE_URL` default `http://localhost:11434`, `OLLAMA_MODEL` default `qwen2.5:1.5b`). Set `LLM_PROVIDER=anthropic` plus `ANTHROPIC_API_KEY` (optional `ANTHROPIC_MODEL`, default `claude-sonnet-5`) to use Claude instead — better output quality, but a paid API. Results are cached on the lead; pass `?force=true` to regenerate.
- Billing: `GET /billing/plans` lists Free and Freelancer. `GET /billing/status` requires a signed-in account. Free refreshes every 30 days. Freelancer is a one-time UPI payment with manual activation and renewal.

### Manual UPI activation

1. Configure `NEXT_PUBLIC_UPI_PAYMENT_EMAIL` on the frontend. Reply to requests with your Lead Radar merchant UPI details and ask for the transaction reference.
2. Check the actual credit in your bank or merchant app. Confirm the amount is ?599 and look up the customer's Clerk user ID using their Lead Radar sign-in email.
3. With the backend built and `DATABASE_URL` set, record the confirmed payment from the backend directory.

   ```sh
   npm run billing:activate-upi -- <clerk-user-id> <12-digit-upi-reference>
   ```

The command records the reference once and activates 50 searches for 30 days. Run `prisma migrate deploy` before using the updated backend. For Docker Compose, set the frontend email in `frontend/.env`.
