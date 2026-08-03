# Fieldstock Co. — React + Vite + Supabase E-commerce Store

A full e-commerce storefront with customer auth, product browsing, cart,
simulated checkout, order history, and an admin dashboard for managing
products and orders.

## Stack
- **React 18 + Vite** — frontend
- **React Router v6** — routing
- **Tailwind CSS** — styling
- **Supabase** — Postgres database, authentication, row-level security
- **react-hot-toast** — notifications

Checkout is simulated (no real payment gateway) — an order is written to
Supabase but no money moves. Wiring in Stripe later is a small, isolated
change (see "Adding real payments" below).

## 1. Create a Supabase project
1. Go to https://supabase.com and create a new project.
2. Go to **Settings → API** and copy the **Project URL** and **anon public key**.

## 2. Set up the database
1. In your Supabase project, open **SQL Editor → New query**.
2. Paste in the entire contents of `supabase/schema.sql` and run it.
   This creates all tables (`profiles`, `categories`, `products`, `orders`,
   `order_items`), row-level security policies, an auto-profile-creation
   trigger, and a few sample products so the store isn't empty on first run.

## 3. Configure environment variables
```bash
cp .env.example .env
```
Edit `.env` and fill in your project's URL and anon key:
```
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

## 4. Install and run
```bash
npm install
npm run dev
```
Visit http://localhost:5173

## 5. Create your admin account
1. Register a normal account in the app (Sign in → Create one).
2. In Supabase, go to **SQL Editor** and run:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
3. Sign out and back in — you'll now see an "Admin" link in the navbar,
   linking to `/admin` for the dashboard, `/admin/products` to manage
   products, and `/admin/orders` to manage orders and update their status.

## Project structure
```
src/
  lib/supabaseClient.js       Supabase client setup
  context/AuthContext.jsx     session, sign in/up/out, profile + role
  context/CartContext.jsx     cart state, persisted to localStorage
  components/                 Navbar, Footer, ProductCard, route guards
  pages/                      Home, ProductDetail, Cart, Checkout,
                               OrderSuccess, Orders, Login, Register
  pages/admin/                AdminDashboard, AdminProducts,
                               AdminProductForm, AdminOrders
supabase/schema.sql            full DB schema + RLS policies + seed data
```

## How auth & roles work
- Every signup creates a row in `public.profiles` automatically (via a
  Postgres trigger), defaulting to `role = 'customer'`.
- Promoting a user to `role = 'admin'` (see step 5) unlocks `/admin/*`
  routes, gated by the `AdminRoute` component and enforced server-side by
  RLS policies (so even a modified frontend can't bypass it).

## How checkout works
- Cart lives in React state + `localStorage`, so it survives refreshes
  before login.
- At checkout, the app writes one row to `orders` and one row per line
  item to `order_items` in a single flow, then clears the cart.
- No payment is actually processed — the "Place order" button simulates
  a successful charge.

## Adding real payments (Stripe) later
When you're ready to charge real cards:
1. Create a Supabase Edge Function that creates a Stripe PaymentIntent
   server-side (never expose your Stripe secret key in the frontend).
2. In `Checkout.jsx`, call that function to get a `client_secret`, then
   use Stripe's `@stripe/react-stripe-js` `<PaymentElement />` to collect
   card details before calling `handlePlaceOrder`.
3. Only insert the `orders` row after Stripe confirms the payment
   succeeded (e.g. driven by a Stripe webhook that flips order status).

## Notes on stock
This starter does not decrement `stock` automatically when an order is
placed — for a production store you'd typically do that inside a
Postgres function/trigger (or an Edge Function) so it happens atomically
with the order insert.
