# Rajani Jewels

A jewellery store: React, Vite and TypeScript in `frontend/`, Express and MongoDB in `backend/`.

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:5173. The first run downloads a local MongoDB and fills it with sample products. The admin area is at `/admin`; its login is `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`. Copy `backend/.env.example` to `backend/.env` if it is missing.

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
2. Fill the new database once from your computer. In `backend/.env` set `MONGODB_URI` to that string and `ADMIN_EMAIL` and `ADMIN_PASSWORD` to the real admin login, then run `npm run seed`. Clear `MONGODB_URI` afterwards to go back to the local database.
3. Push the folder to GitHub, then import it in Vercel. Leave Root Directory as it is and change no build settings.
4. Add these in Vercel under Settings > Environment Variables, then deploy:
   - `MONGODB_URI`: the Atlas string
   - `JWT_SECRET`: 32 or more random characters
   - `SITE_URL`: only with your own domain, for example `https://rajanijewels.com`
   - Optional: the Razorpay, `SMTP_URL` and `MAIL_FROM` values described below
5. Open `/api/health` on the new address. `{"ok":true}` means the database is connected.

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

## Product images and 3D

Seeded pieces are built from a `design` in `backend/src/seed/catalogue.ts`, which also drives the 3D viewer. `tools/shoot.ts` renders their photos and films. Products added in the admin area use uploaded photos and have no 3D view.

Lifestyle photos in `frontend/public/photos` are from Unsplash, except `bride.webp`, which is [Pexels photo 12089493](https://www.pexels.com/photo/a-woman-in-gold-saree-dress-12089493/).
