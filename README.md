# Caravan House — Digital Menu & Admin

Multilingual digital menu (EN / UZ / RU) and admin panel for **Caravan House**, Halal Food Restaurant — Authentic Uzbek & Central Asian Cuisine (Akron, OH).

## Stack

- React + TypeScript + Vite + Tailwind CSS
- Supabase (Auth, Postgres, Storage, RLS)
- Netlify (SPA hosting)

## Setup

```bash
npm install
cp .env.example .env
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run test` | Unit tests |
| `npm run lint` | Lint |
| `npm run process:images` | Crop/optimize dish photos from printed menus |
| `npm run import:menu` | Idempotent menu import into Supabase |

## Admin

Protected routes: `/admin/login`, `/admin`

Create staff in Supabase Auth with metadata:

```json
{
  "restaurant_id": "a1111111-1111-4111-8111-111111111111",
  "role": "owner",
  "full_name": "Staff Name"
}
```

Never commit service role keys or passwords.

## Restaurant

- Phone: +1 440-575-5555 / +1 234-402-0202
- Instagram: @caravanhouseakron
- Address: 2541 Romig Rd, Akron, OH 44320

## Notes

- Prices stored as integer cents (USD)
- Source menus preserved in `source-menu/`
- Import report: `docs/menu-import-report.md`
