# Rajani Jewels

A jewellery store: React, Vite and TypeScript in `frontend/`, Express and MongoDB in `backend/`.

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173. The first run downloads a local MongoDB and fills it with the Rajani Jewels catalogue (191 pieces). The admin area is at `/admin`; its login is `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`. Copy `backend/.env.example` to `backend/.env` if it is missing.

| Command | What it does |
|---|---|
| `npm test` | API tests against a temporary database and a stand-in for Razorpay |
| `npm run typecheck` | Checks both packages |
| `npm run build`, then `npm start` | Builds, then serves the site and API from one process |
| `npm run seed -- --samples` | Adds anything missing, with sample reviews |
| `npm run seed -- --remove-samples` | Deletes the sample reviews |

## Folders

| Folder | What is in it |
|---|---|
| `frontend/` | The website: React, Vite, styles, pictures |
| `backend/` | The API: Express, MongoDB, orders, payments, admin |
| `api/` | One small file that lets Vercel run `backend/` |
| `vercel.json` | Vercel build, routes and security headers |

## Deploy on Vercel

The whole folder is one Vercel project: the site and API share one address.

1. Create a free MongoDB Atlas cluster (Mumbai is closest). Under Network Access allow `0.0.0.0/0`, because Vercel has no fixed address. Copy the connection string and add a database name, for example `...mongodb.net/rajani`.
2. Push the folder to GitHub, then import it in Vercel. Leave Root Directory as it is and change no build settings.
3. Add these in Vercel under Settings > Environment Variables (Production), then redeploy. They only take effect on a new deployment.
   - `MONGODB_URI`: the Atlas string
   - `JWT_SECRET`: 32 or more random characters
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10 or more characters): your admin login
   - `SITE_URL`: only with your own domain, for example `https://rajanijewels.com`
   - Optional: the Razorpay, `SMTP_URL` and `MAIL_FROM` values described below
4. Open `/api/health` on the new address. `{"ok":true}` means everything is connected. Otherwise its `reason` says what to fix.

An empty database fills itself with the catalogue, the offers and the admin account on the first visit. A database already in use is never changed.

## Going live

Set these in `backend/.env` or on your host.

1. `NODE_ENV=production`, `SITE_URL=https://your-domain`, and a `JWT_SECRET` of 32 or more random characters.
2. `MONGODB_URI`: the MongoDB Atlas connection string. Allow your server's address in Atlas, then run `npm run seed` once.
3. `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Online payment appears at checkout once both are set. Start with test keys.
4. `RAZORPAY_WEBHOOK_SECRET`: create a webhook in the Razorpay dashboard for `https://your-domain/api/payments/razorpay/webhook` with `payment.captured`, `payment.failed` and `order.paid`. It confirms orders when a customer pays and closes the browser.
5. `SMTP_URL` and `MAIL_FROM` for order confirmations and password resets. Without it, development mail is saved in `backend/.outbox` and production mail is not sent.
6. Optional: `COD_LIMIT` (0 means no limit), `FREE_SHIPPING_OVER`, `SHIPPING_FEE`.

Then fill in the phone, email, address and social links in `frontend/src/config.ts`, and change the admin password.

## How payment works

The server prices every order from the database and reserves stock before asking Razorpay for a payment order. After payment it checks Razorpay's signature, then fetches the payment and compares the order, amount and currency. Unpaid orders are released after 30 minutes. Money that arrives later is flagged as a refund due.

## The catalogue

`backend/src/seed/original-products.ts` holds the 191 pieces of the original Rajani Jewels site as they were written there; `original.ts` sorts them into six categories and four collections. `npm run seed` adds whatever is missing and never overwrites an edit made in the admin area. On a database that still holds the older design samples, it hides them; it does not delete them.

- **Price on request.** The original site has no prices. A piece with price 0 shows "Price on request" and an enquiry button that opens WhatsApp. Set a price and stock in the admin area and it can be bought like any other piece.
- **Photos** are in `frontend/public/catalogue` at original quality, each with a light `-card.webp` for lists. **Films** are in `films`; shorter turning cuts are in `turning` and `light`.
- `node tools/import-original.mjs <original>/frontend` brings them in again from the original project.
- The homepage opens on six of these films in a moving light (`frontend/src/home/Lamp.tsx`, films in `light`; `node tools/import-original.mjs <original>/frontend light` cuts them again). New arrivals hang on a gold chain (`home/Chain.tsx`).

## Product images and 3D

The design samples are built from a `design` in `backend/src/seed/catalogue.ts`, which also drives the 3D viewer. `tools/shoot.ts` renders their photos and films. Products added in the admin area use uploaded photos and have no 3D view.

Lifestyle photos in `frontend/public/photos` are from Unsplash, except `bride.webp`, which is [Pexels photo 12089493](https://www.pexels.com/photo/a-woman-in-gold-saree-dress-12089493/).

`tools/gems.ts` renders the loose stones in `public/gems`. The gift that unties itself at the top of the homepage is rendered by `tools/box.ts` (`npx tsx tools/box.ts unwrap|unwrap-m`) with `npm run dev` running. `tools/grade.mjs` gives new lifestyle photographs the site's warm dark tone. Colours and fonts are set once, at the top of `frontend/src/styles/base.css`.
