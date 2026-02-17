# Ecommerce Store Builder (Material UI + Supabase)

Production-ready ecommerce store builder with:
- Next.js App Router
- Supabase Auth + Postgres + Storage
- Material UI (MUI)
- Vercel-ready deployment

## Core Features
- User signup/login
- One store per user (owner-only dashboard)
- Store profile: name + description
- Product CRUD: name, price (INR decimal), single image, stock
- Public store URL via UUID: `/store/<store-uuid>`
- Guest cart + guest checkout
- Shipping address capture
- PayU hosted checkout
- Shipping management lifecycle (`pending -> packed -> shipped -> delivered`)
- Dashboard order operations for payment + shipping updates

## Tech Stack
- Next.js (latest App Router)
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- Material UI (`@mui/material`, Emotion)
- PayU
- TypeScript

## 1) Environment Setup
Copy `.env.example` to `.env.local` and fill values:

```bash
cp .env.example .env.local
```

Required:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (for seed + server admin operations)
- `NEXT_PUBLIC_SITE_URL` (example: `http://localhost:3000`)
- `PAYMENT_MODE` (`demo` for stubbed payment, `payu` for PayU flow)
- `PAYU_MERCHANT_KEY`
- `PAYU_MERCHANT_SALT`
- `PAYU_ENV` (`test` or `prod`)

For competition/demo without gateway onboarding:
- Set `PAYMENT_MODE=demo`
- Orders are created and automatically marked `paid` without external payment redirection.

Optional seed credentials:
- `DEMO_OWNER_EMAIL`
- `DEMO_OWNER_PASSWORD`

## 2) Database Setup (Supabase)
Run `supabase/schema.sql` in Supabase SQL Editor.

This creates and configures:
- `stores`
- `products`
- `orders`
- `order_items`
- RLS for owner-restricted store/product/order access
- Guest checkout inserts
- Public `product-images` storage bucket + owner upload policies

## 3) Install + Run
```bash
npm install
npm run dev
```

## 4) Seed Demo Data
```bash
npm run seed
```

Seed creates:
- Demo owner user
- Demo store
- Demo products with INR decimal price values

Demo user credentials after seed:
- Email: `demo@storebuilder.local` (or `DEMO_OWNER_EMAIL` if set)
- Password: `demo123456` (or `DEMO_OWNER_PASSWORD` if set)

## Route Map
- `/` landing
- `/auth/signup`, `/auth/login`
- `/dashboard` store management
- `/dashboard/products` product CRUD
- `/dashboard/orders` payment + shipping management
- `/store/<store-uuid>` public storefront
- `/store/<store-uuid>/checkout`
- `/store/<store-uuid>/success?order=<order-id>`

## Money + Status Model
- Product price column: `price` (`numeric(12,2)`) in INR
- Order totals:
  - `subtotal = sum(cart items)`
  - `shipping = 0`
  - `tax = 0`
  - `total = subtotal`
- Payment status: `pending | paid | failed | refunded`
- Shipping status: `pending | packed | shipped | delivered`
- Shipment fields: `courier_name`, `tracking_id`

## Vercel Deployment
1. Push repo to Git provider.
2. Import into Vercel.
3. Add environment variables in Vercel project settings.
4. Deploy.
