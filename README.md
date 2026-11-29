# ORBRIC: The home of football culture

A football jersey store built with React, TypeScript, Vite, Tailwind and Firebase. Customers customize jerseys (sleeve, size, name and number, patches) with live pricing, pay a bKash advance, and track orders. Admins verify payments, manage inventory per size, and run the catalogue from a dashboard.

## What is in the box

| Area | Where |
|---|---|
| Storefront, customizer, cart, checkout, account | `src/pages`, `src/components` |
| Admin dashboard (`/admin/*`) | `src/pages/admin` |
| State (Zustand): auth, catalogue, cart, wishlist, theme | `src/store` |
| Pricing, search, filters, validation, delivery zones | `src/lib` (unit tests in `src/lib/lib.test.ts`) |
| Cloud Functions (orders, payments, stock, reviews, admin) | `functions/src` |
| Security rules and indexes | `firestore.rules`, `storage.rules`, `firestore.indexes.json` |
| Demo data and generated artwork | `scripts/demo-data.mjs`, `scripts/generate-demo-art.mjs`, `public/demo` |

## Security model

The browser is never trusted with money, stock or roles.

| Concern | How it is enforced |
|---|---|
| Admin access | Firebase **custom claim** `admin: true`, set only by `scripts/set-admin.mjs` (Admin SDK). Checked in Firestore rules, Storage rules and every admin Cloud Function. The `/admin` route guard is only a UX nicety. |
| Order totals | `placeOrder` re-reads products, patches, player prints and settings, then recalculates every price, the delivery charge, the total and the remaining amount. Client-sent prices are ignored. |
| Overselling | Stock is checked and reserved inside one Firestore **transaction**. Two buyers cannot both take the last unit. Negative stock is rejected. |
| Duplicate orders | The client sends a `requestId`. The server stores it, and a repeat returns the original order instead of creating another. |
| Reused payments | Each bKash transaction ID can be used on one order only (`transactionIds/{trxId}`). |
| Payment status, order status, stock, notifications | Written only by Cloud Functions. Rules deny all client writes to `orders`. |
| Reviews | Created only by `submitReview`, which checks the order is yours, delivered, and contains the product. The ID `orderId_productId` blocks duplicates. |
| Uploads | Storage rules: images only, under 5 MB, admin-only folders, and customers only into their own `reviews/{uid}` and `avatars/{uid}` folders. |
| Secrets | None in the frontend. Firebase web config is public by design and lives in `.env`. Service-account keys are never committed (`.gitignore`). |

## Order and stock workflow

```
Customer places order  -> stock reserved (Available -1, Reserved +1)   status: Pending payment verification
Admin verifies payment -> status: Payment verified
Admin confirms         -> reservation becomes a sale (Reserved -1)     status: Confirmed
                          -> Processing -> Shipped -> Delivered (sold count updated, review unlocked)
Admin rejects payment  -> units returned to Available                  status: Rejected
Admin cancels (any open stage) -> units returned to Available          status: Cancelled
No verification in 72h -> scheduled job cancels it and returns stock
```

Every status change writes a timeline entry and an in-app notification to the customer.

## Setup

### 1. Firebase project
1. Create a project at the Firebase console and add a **Web app**. Copy its config into `.env` (`cp .env.example .env`).
2. **Authentication**: enable *Email/Password* and *Google*. Add your domain under Authorized domains before going live.
3. **Firestore**: create the database in **production mode**, location **`asia-south1` (Mumbai)**, the closest region to Bangladesh. The functions region in `functions/src/index.ts` (`REGION`) and `VITE_FUNCTIONS_REGION` must match your Firestore location.
4. **Storage**: enable it.
5. **Functions** need the **Blaze** (pay as you go) plan. A small store stays within the free allowance.

### 2. Install
```bash
npm install
npm --prefix functions install
npm i -g firebase-tools && firebase login
# put your project id into .firebaserc
```

### 3. Deploy rules, indexes and functions
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
npm run functions:build
firebase deploy --only functions
```
Indexes take a few minutes to build. Order lists and notifications show an error until they finish.

### 4. Seed demo data
Create a service-account key (Project settings > Service accounts), save it **outside the repo**, then:
```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json
npm run seed
```
This writes 6 categories, 36 products (6 per category), 6 patches, 8 player prints, demo reviews and default settings. Every demo document has `isDemo: true` and shows a "Demo" badge in the admin. Remove all of it later with `npm run seed:purge`. Real data is untouched. Settings are never overwritten on re-seed.

### 5. Create your first admin
Register on the site, then:
```bash
npm run make-admin -- you@example.com
```
Sign out and back in so the new token carries the claim. `/admin` is now available from the account menu. Use `--revoke` to remove it.

### 6. Run
```bash
npm run dev
```

### Local emulators (optional)
```bash
# .env: VITE_USE_EMULATORS=true
firebase emulators:start
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 npm run seed
```

### Deploy the site
```bash
npm run deploy      # builds the web app and functions, then deploys everything
```

## Pricing configuration

All prices and charges come from Firestore, so admin changes apply instantly and are used by the server too.

* Sleeve prices: **Settings > Default jersey prices** (defaults: Player ৳1,150/1,250, Fan ৳850/950, Retro ৳1,350/1,450). A product can override either sleeve or add a discount price.
* Custom name and number: **Customization**. Imported player prints: **Customization** (add, edit, disable, delete).
* Patches (with images): **Patches**.
* Delivery (Inside Dhaka ৳70, Outside Dhaka ৳130, Subcity ৳100), advance (৳200), bKash number: **Settings**.

Delivery zone is derived from the address (district and thana), validated again on the server. Subcity means Savar, Keraniganj, Dhamrai, Nawabganj, Dohar, Gazipur and Narayanganj. Edit `classifyZone` in `src/lib/bd-locations.ts` and `functions/src/lib.ts` if your definition differs. Keep the two in sync.

## Data model (Firestore)

`users`, `users/{uid}/addresses`, `categories`, `products` (`sizesAndStock`, `reserved`), `patches`, `playerCustomizations`, `carts/{uid}`, `wishlists/{uid}`, `orders` (+ `internalNotes`), `reviews`, `notifications`, `settings/store`, `newsletter`, `contactMessages`, plus server-only `orderRequests` and `transactionIds`.

## Testing

What was verified while building this:

* TypeScript strict type-check for the web app and the functions: passing.
* Production build (`npm run build`): passing.
* `npm test`: 12 unit tests passing. They cover the sleeve price table, the worked example (Player Full ৳1,250 + Ronaldo 7 ৳250 + two patches ৳200 = ৳1,700; with ৳70 delivery ৳1,770; ৳1,570 after the ৳200 advance), cart line separation, delivery zones, custom name and number validation, and natural-language search queries.

**Not verified here:** Firestore rules, Cloud Functions and the UI were not executed against a live Firebase project, the emulators or a browser. Please run this checklist once before launch (emulators are the safest place):

1. As a guest, open a jersey, choose options and press Add to cart. You are sent to sign in and, after registering, the exact configuration is in your cart.
2. Customize with an imported name, two patches and a full sleeve. Confirm the live total, then the cart and checkout totals.
3. Check out with a transaction ID. Confirm the order appears as *Pending payment verification* and **Inventory** shows Available -1, Reserved +1.
4. Try the same transaction ID on a second order. It must be refused.
5. As admin: verify the payment, then Confirmed > Processing > Shipped > Delivered. Confirm customer notifications at each step.
6. As that customer: the review form appears on the product page only after delivery, and only once.
7. Place and cancel another order. Stock returns to Available.
8. With one unit left, order from two browsers at once. Exactly one succeeds.
9. As a non-admin, try to open `/admin` (blocked) and write to `orders`, `products` or `users.role` from the browser console (denied by rules).

## Known limits and sensible next steps

* **Search** runs in the browser over the active catalogue (loaded live from Firestore). That is fast and flexible for hundreds to a few thousand products. Beyond that, move to Algolia or Typesense.
* **bKash verification is manual** by design. There is no payment API call, so an entered transaction ID is never treated as paid.
* **Refunds** for an advance already verified on a cancelled order are handled outside the app.
* **Notifications are in-app only.** For email, add the Firebase *Trigger Email* extension on the `notifications` collection.
* **Hardening to consider:** Firebase App Check, rate limits on callable functions, a Content-Security-Policy tuned for your hosting setup, and a Firestore backup schedule.
* **Artwork:** demo jerseys, categories, banners, patches and the hero are generated illustrations in generic colours with no crests, sponsors or licensed marks. Replace `public/brand/hero.svg` with your campaign photography, and upload real product photos from **Admin > Products**. Do not use club or federation marks without a licence.
