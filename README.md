# Grocery SaaS Frontend

React + TypeScript + Vite + Tailwind v4. Implements the shared foundation
only: auth (login + customer registration), the API client with token
refresh, Redux Toolkit + TanStack Query wiring, routing with role-based
guards, and the three app shells (vendor / customer / platform admin) that
feature pages will be built into next.

## Setup

```bash
npm install
cp .env.example .env   # point VITE_API_BASE_URL at your running backend
npm run dev
```

Needs the backend (see the `grocery-backend-phase8` delivery) running and
reachable at the URL in `.env`, with its `CORS_ORIGIN` set to this app's dev
URL (`http://localhost:5173` by default).


## What's here

- **`src/services/apiClient.ts`** — Axios instance. Attaches the access
  token to every request; on a 401, refreshes once (concurrent 401s share a
  single in-flight refresh, not one each) and retries the original request;
  if the refresh itself fails, clears tokens and fires an
  `auth:session-expired` event that `App.tsx` listens for.
- **`src/features/auth/`** — `authSlice` (Redux) + `authApi`. Tokens persist
  to `localStorage` (`src/services/tokenStorage.ts`) so a page reload
  doesn't bounce you back to `/login`.
- **Role is read from the JWT itself**, not a separate API field — the
  backend's `/auth/login` only ever returns `{accessToken, refreshToken}`.
  `src/utils/jwt.ts` decodes (never verifies — the server already did) the
  payload to get `role`/`shopId`/`customerId`.
- **`src/routes/`** — `ProtectedRoute` requires auth and, optionally, a
  specific role set; wrong-role access redirects to that user's own home
  rather than a dead end. `homePathForRole` is the one place that decides
  `PLATFORM_ADMIN → /admin`, `SHOP_OWNER/MANAGER/STAFF → /vendor`,
  `CUSTOMER → /app`.
- **`src/layouts/`** — `VendorLayout` (leaf green), `CustomerLayout`
  (turmeric), `AdminLayout` (ink) — each a nav + outlet shell. The color
  split is deliberate: which layout you're in is always visible at a
  glance. Nav links point at routes that don't exist yet (products,
  inventory, orders, etc.) — add them to `AppRoutes.tsx` as you build each
  page.
- **`src/components/ui/`** — `Button` (leaf/turmeric/outline variants),
  `FormField` (underline-style input, not a boxed/rounded field — see the
  design notes below). Deliberately minimal; expand as real pages need more.
- Validation (`src/utils/validation.ts`) mirrors the backend's Zod schemas
  by hand for now — if you change a field on the backend's
  `auth/validation.ts`, update this file too (no shared package between
  them yet).

## Voice search on shop screens

`features/voice/VoiceSearchButton` (mic + EN/हिं/मरा, remembered via `voiceLanguages.ts`) sits next to the search on New
sale, Products, Stock adjustment and the master list. It sends the transcript to `POST /voice/search` (now open to the
shop team as well as customers), which drops "show me / मला … दाखवा / मुझे … दिखाओ" and returns the product name.

## Expenses

`/vendor/expenses` (owner and managers). Record what the shop spends (category from `features/expenses/categories.ts`
in English / Hindi / Marathi, or "Other"), mark **monthly bills** paid when they're due, and see the month by category
against last month. Reports → Profit shows net profit (profit on goods − expenses − salaries paid; managers see profit
after expenses, without salaries) and the dashboard shows this month so far.

## Menu, product rows, quantities

The shop menu is grouped (`layouts/vendorNav.ts`: Sell · Stock · Money · Shop), with Dashboard and Notifications at the
top. Customer products are compact rows (name, price, Add; stock left under Add), so about five fit on a phone screen.
Stock shows without trailing zeros (`utils/quantity.ts`: "12 pieces", "3 kg").

## Stock reasons

`features/inventory/stockReasons.ts` is the ready-made list (English / Hindi / Marathi, and whether each fits stock in, out, or
both); `ReasonPicker` shows it with an "Other — write your own" box, in the Adjust window and the Stock adjustment tab. The English
text is what's saved; the history shows the Hindi and Marathi under it. Add a reason by adding a line to the list.

## Temporary passwords

Creating a shop, a team member or a customer with a mobile shows `TempPasswordCard` once (copy, Send on WhatsApp, expiry). The login
page handles `mustChangePassword` by asking for a new password (`ChooseNewPassword`) before signing in. "Make new temporary password"
is on Team → Access, Customers, and the admin's shop page.

## Purchase prices

`useCanSeeCosts()` (hooks) says whether to show purchase prices, profit and batch costs: owner/manager always, staff only if the
owner ticked **Let staff see and enter purchase prices** in My shop. Product form, Products table, Adjust stock, Add size and the
master list hide their cost boxes otherwise; staff record deliveries with the quantity only. **Costs to fill in** (`/vendor/costs`,
with a count in the menu and a note on Inventory) is where the owner adds the missing prices. The server enforces all of it.

## Design notes

The look is taken from two things every kirana shop has: the **painted signboard** over the door and the
**blue-ink carbon bill book** on the counter. Tokens live in `src/index.css` under `@theme` (Tailwind v4's
CSS-first config; there's no `tailwind.config.js`).

- **Colours have jobs, not moods.** `pen` (bill-book blue) is the shop's working colour: vendor buttons, links,
  focus, the active menu item. `turmeric` (signboard yellow) is the customer side. `leaf` only means money kept
  or work done (savings, paid, completed). `brick` means offers, problems and errors. `ink`/`paper`/`paper-dim`
  are text, white surfaces and the grey of a steel counter.
- **One typeface, Anek**, self-hosted from `@fontsource-variable` (no Google Fonts call). Its Latin and
  Devanagari cuts were designed together, so Marathi and Hindi product names match the English ones. Headings
  use its condensed width (signboard lettering, `.font-display`); body text uses normal width; prices use
  tabular figures (`.num`) so columns line up.
- **The signboard is the one loud element**: the yellow board with an inset painted frame across the top of
  every customer screen, carrying the shop's own name, and the blue/yellow boards on sign-in and
  registration. Everything else stays quiet.
- **Shared classes**: `.field` (boxed 44px input; `field-sm`, `field-lg`, `field-error`), `.link`, and the
  `rounded-control` (buttons, inputs) / `rounded-panel` (tables, lists, cards) radii. Status codes such as
  `READY_FOR_PICKUP` are shown in sentence case through `utils/statusText.ts`; `Badge` does this on its own.
- **Shells**: vendor = sidebar on desktop, top bar + drawer on phone/tablet. Customer = signboard + tabs on
  tablet/desktop, signboard + bottom tab bar on phones. Admin = ink header with tabs.

The brand name "Apna Dukaan" and the login/register copy are placeholders. Swap them for whatever you
actually want to call this.

## Vendor dashboard (Milestone 2)

Every API call below was verified against the real backend running live in
this sandbox, with real data — not just type-checked. Response shapes in
`src/features/*/types.ts` are hand-confirmed to match actual JSON, field for
field (one real backend inconsistency turned up and was fixed in the same
pass: `GET /inventory/:productId/transactions` was the only endpoint still
returning raw snake_case columns; it's camelCase now, matching everything
else — see the backend's own changelog/README for that fix).

- **`/vendor`** — dashboard tiles (today's sales/orders, pending, completed
  today, low stock, totals) from `GET /reports/dashboard`.
- **`/vendor/categories`** — create, rename, delete (delete is disabled
  while a category still has products, matching the backend's own guard).
- **`/vendor/products`** — search, category filter, low-stock filter; add/
  edit modal; discount management is scoped to what the API actually
  exposes — **there's no endpoint to list a product's discount history**,
  only the single currently-best-applying one (`appliedDiscount`) plus
  create/delete-by-id. So this manages "the current discount," not a
  schedule of upcoming/past ones. Worth a backend endpoint if you need real
  discount scheduling later.
- **`/vendor/inventory`** — current stock + low-stock filter; an adjust-stock
  modal (all 8 transaction types from the spec, with the required
  `direction` field for `ADJUSTMENT`); a transaction-history modal per
  product.
- **`/vendor/orders`** and **`/vendor/orders/:id`** — status filter list;
  detail view shows items/totals and only the status-transition buttons the
  backend would actually accept from the current state
  (`ALLOWED_TRANSITIONS` in `features/orders/types.ts` mirrors the backend's
  map by hand, same risk as the other hand-mirrored validation files — keep
  them in sync if the backend's rules change). "Mark cash payment received"
  is shown unconditionally since **the order detail endpoint doesn't return
  payment method/status** — the button just fails server-side with a clear
  error if it's the wrong order type or already paid. A `GET
  /orders/:id` that included payment info would let the UI hide the button
  instead of letting it fail, if that's worth a backend change later.

## Customer app (Milestone 3)

Routes under `/app`: home (welcome, search, categories, offers), categories, products
(search + category filter), cart, checkout, orders, order detail, invoice, updates
(notifications), profile.

- **Cart** is client-side (the backend has no cart table, by design) and stores only
  `productId + name + unit + quantity`. Prices are re-fetched live for every line each
  time the cart is shown, so a stale cart can't carry a stale price, and items that
  went out of stock or off sale are flagged and block checkout. Carts are saved per
  user id on the device, so on a shared phone one person never sees another's cart.
- **Checkout sends only product ids and quantities.** The total shown in the cart is an
  *estimate*, computed with the same BigInt rounding rule as the server
  (`src/utils/money.ts`); the server recomputes everything and its figure is the one
  that counts. Verified: for a basket built to force rounding (2.5 kg at 15% off +
  0.375 kg × ₹33.33), the cart estimate and the real server total are both ₹118.75.
- **Customers see less than staff.** While building this I found the Phase 3
  `GET /products` returned the *same* payload to every role — including your cost price,
  exact stock and thresholds, plus inactive/unavailable products — to any customer
  token. Fixed in the backend (customers now get a reduced shape with an `inStock`
  flag, only active+available products, and the low-stock filter is ignored for them),
  with tests. The UI types in `features/catalog/types.ts` reflect the reduced shape.
- **Order detail now includes payment method/status** (backend change). That let the
  vendor page show the cash button only when it applies, and lets the customer see
  Paid/Pending and open the invoice once paid.
- **Voice search** uses the browser's speech-to-text (Chrome/Edge) and sends only the
  transcript to `POST /voice/search`. English only — the backend parser only strips
  English lead-ins like "show me". Hidden automatically where the browser has no
  speech recognition. **Not tested in a real browser or with a real microphone.**
- **Online payment is UPI straight to each shop.** Checkout offers it only when the
  shop owner has saved a UPI ID in My shop (`/shops/me` returns `onlinePayment: 'UPI'`).
  The order page's Pay by UPI panel gets the `upi://pay` link from the server (shop's
  UPI ID + the order's amount), opens it on a phone and shows it as a QR code on a
  computer. "I have paid" only tells the shop to check; the order stays PENDING until the
  owner or a manager taps Payment received. The order page polls every 15 s meanwhile.
  The old gateway path (`gatewayCheckout.ts`) is kept for later, per-shop Razorpay.

### Tests

`npm test` runs 63 vitest tests (jsdom + Testing Library): the money math against figures
taken from real server responses, per-user cart isolation, the cart's estimate vs the
server total, the quantity stepper (steps, typed fractions, garbage snaps back, removal
at zero) and the product card (discount display, add-to-cart, no add button when out of
stock). They exercise the real components, but this is still **not** a browser: nobody
has clicked through these pages yet, and layout/styling are unverified beyond compiling.

## Vendor gaps (Milestone 4)

- **Customers** (`/vendor/customers`): searchable, paged list with orders, total spent, last order.
- **Reports** (`/vendor/reports`): Sales (by day or month, totals, average order, bar chart + table),
  Orders (counts by status), Payments (cash/online received, still to collect), Inventory (low stock
  now + recent stock movements). Date ranges are **whole local days**, sent as exact instants — a bare
  date would silently drop the last day's orders (covered by tests). The Inventory tab ignores the
  range because stock is a "right now" view. No charting library: the chart is plain bars, with the
  exact figures in the table beneath it.
- **Notifications** (`/vendor/notifications`): new orders, payments, cancellations, low stock, with an
  unread count in the menu. Same component as the customer's Updates page. Notifications don't link
  to the order they're about (the backend doesn't store which order) — a possible next improvement.
- **Voice** (`/vendor/voice`): type or speak ("Add 20 kilograms sugar to stock"). The server returns a
  preview and **nothing changes until you press Confirm**; stock questions are answered immediately.
  Typing always works; the Speak button only appears in browsers with speech recognition
  (Chrome/Edge) and has **not been tried with a real microphone**. English only.
- **Orders now show the customer** (name in the list; name and mobile on the detail page).
- **The menu follows the role.** Owners/managers see everything; staff see Products (they can add, edit and remove products and discounts),
  Inventory, Orders and Notifications, and start on the order queue instead of the owner-only
  dashboard. Typing an owner-only address (customers, reports, voice) as staff sends them back to
  their own home; the server refuses those calls regardless. Note there is currently no way to *create* a staff account (no screen or endpoint), so the
  staff view is covered by unit tests but has never been used live.

Verified for real: every endpoint these screens call was exercised against the running backend with
real data, including the report date filters (a range ending yesterday correctly excludes today's
orders) and the day-label fix. Like earlier milestones, none of it has been looked at in a browser.

## Team (owner only)

`/vendor/team`: the owner adds managers and staff (name, mobile, a password the owner chooses and tells
them), changes a person's role, sets a new password, or deactivates/reactivates them. Deactivating
takes effect immediately on the server. The deactivated person's open session is ended on their next
action ("Your session has expired"), and trying to sign in again says the account has no active shop.
Only the owner sees the Team menu item and page; the owner row has no controls. Also: after a silent
token refresh the app re-reads the signed-in role, so a promotion or demotion shows up without
signing out (pages the person can no longer use may look empty until then).

## Master product list · staff salary

**Master list:** Products → **Add from master list** (`pages/vendor/MasterListPage.tsx`): search in any language, tick items, fill "Your prices and stock", add. **Suggest a new item** / **Suggest another size** / **Fix and send again** use `features/master/MasterItemModal.tsx`. Master-linked products show their names read-only in the edit form. Admin: **Master product list** (`pages/admin/AdminMasterPage.tsx`) — Waiting for approval / All items, Approve, Reject (reason), Edit, + Size, merge a duplicate into an existing item, Remove, Import CSV (check first, then import).

**Salary (owner):** Team → **Details & salary** (`pages/vendor/StaffDetailPage.tsx`: salary month with due/paid/still to pay and entries, salary with history, details) and **Salaries** (`pages/vendor/SalariesPage.tsx`: everyone for a month, totals). API: `features/team/salaryApi.ts`.

## New price now or later · sizes and packs · live search

**New stock arrived** with a new selling price/MRP asks "When should the new price start?" (Now, for all stock / When the old stock is sold out) when there's stock on the shelf. A waiting price shows on Products ("Next ₹85.00 after 1 old PIECE sold") and in the edit form with **Start it now** / **Keep ₹80**. The edit form remounts when the price changes so saving can't put an old price back.

**Sizes**: Products → **+ Add size** (`pages/vendor/products/AddSizeModal.tsx`) — asks the main product's own size the first time, suggests a code. Sizes are listed under their product (↳). Editing a size only shows size-specific fields. `ProductNames` takes `size` (shown as a small tag after the name). Customer `ProductCard` shows one card with a size button group (`role="radiogroup"`); the chosen size sets price/MRP/stock/offer and goes into the cart by its own id as "Lux Soap 200 g".

`SearchBar` searches 400 ms after typing stops (`SEARCH_DELAY_MS`); Enter is immediate; × clears; there's no Search button. Customer Products and Home use `useInfiniteQuery` with "Show more" and `keepPreviousData` (no flicker while typing). Home lists products straight away with `sort=offers`, filtered in place by the search.

## Who handles each order, stock adjustment, stock left

Order detail has **OrderAssignment** (`pages/vendor/components/`): owner/manager pick anyone, seeing each person's open orders, with a "Give to … (least busy)" shortcut; staff get "Take this order" on unassigned orders. The Orders list has a Handled-by column and filter (staff start on "Me"); My shop has the auto-assign switch.

**Stock adjustment** (`pages/vendor/StockAdjustmentPage.tsx`, menu item for all team roles): every product with its system stock and an "Actually have" box; only typed, different numbers are sent (`POST /inventory/count`). Search covers all three names, code and keywords.

Customer product cards show "10 left" / "99.8 KG left", and "Only 3 left" in red at or below the shop's minimum.

Tests: `OrderHandling.test.tsx`, `StockAdjustmentPage.test.tsx`, `ProductCard.test.tsx`.

## MRP, import / export, sample products

- **MRP** on the product form (empty for loose goods), with a live "customers see MRP ₹62.00 and save ₹2.00" hint and a
  check that your price isn't above it; "New MRP" when new stock arrives.
- Customers see **our price, the MRP struck through and "Save ₹X (Y%)"** (`components/PriceWithMrp.tsx`); cart, checkout,
  order and bill show **You save on MRP** (`components/MrpSavings.tsx`); bills show each line's MRP. Staff product list
  shows the MRP under the price.
- **Products → Import CSV / Export CSV** (owner and manager): pick a file → see every row's result (new, update with
  what changes, unchanged, problems with line numbers) → Import. Links to the empty template, the 68 sample products
  (`public/samples/sample-grocery-products.csv`) and your current products. Warns when Excel saved without UTF-8.
- `npm test` runs 105 tests. Checked in headless Chrome: imported the 68 sample products through the screen, exported
  them, and the customer card and cart with MRP savings.

## Windows that fit the screen

- Every pop-up window (`components/ui/Modal.tsx`) is now at most the screen's height: the title stays at the top and
  only the inside scrolls, the page behind doesn't move, and on a phone it fills the width. `size="lg" | "xl"` gives wider
  forms; `<ModalFooter>` keeps a form's main button in view while it scrolls.
- **Add / Edit product** uses the wide size with fields side by side (Product, Names, Price, Stock), a sticky
  **Add product / Save changes** bar, and Edit splits into two tabs: **Details** and **Quantity prices & offer**.
- `npm test` runs 96 tests. Checked at 1280, 820 and 390 px wide.

## New stock at a new price, names in three languages, price check

- **Inventory → Adjust → New stock arrived** asks what you paid for each unit (pre-filled) and an optional new selling
  price, and explains what happens ("old stock stays at the price you paid", "every piece now sells at ₹100"). The
  window shows **On the shelf, by what you paid**, oldest (sold next) first.
- **Product names in Marathi and Hindi** and **other words customers use** on the product form. Every product list
  (customer cards, cart, orders, staff Products, Inventory, New sale) shows the English name with "साखर · चीनी" under it
  (`components/ProductNames.tsx`).
- **Voice search language**: customers choose मराठी / हिंदी / English next to the Voice button (remembered on the
  device); the browser listens in that language (mr-IN / hi-IN / en-IN). On a phone the search box now gets the full
  width.
- **Plainer discount screens**: "Offer for all customers" (was "Discount"), simpler explanations, and **What will a
  customer pay?** (`components/PriceCheck.tsx`) on every product's Edit window and in each customer's Discounts window:
  pick a customer and a quantity and it explains the price in numbered steps, from the server's own quote.
- `npm test` runs 94 tests. Checked in headless Chrome: product with three names, Marathi and Hinglish search, the
  Colgate delivery at a new price, the price check for Rahul (₹338.20), and the customer screen at phone width.

## Quantity prices and customer discounts

- **Products → Edit → Price by quantity**: add slabs ("from 10 KG"), typing either the price per unit or the total for
  that quantity (₹356 for 10 KG fills in ₹35.60); a live line shows what customers will pay.
- **Customers → Give discount**: a discount for one customer, on everything (%) or one product (% or ₹ per unit), with
  optional dates and a staff note. Owner and manager only.
- **The cart and New sale no longer work prices out in the browser.** Both ask the server (`POST /orders/quote`), so
  slabs, offers and a customer's own discount always match the bill. Lines explain themselves ("Price for 10 KG or
  more (normally ₹36.00)", "Your discount: 5% off"). New sale now blocks a sale the stock can't cover before you press it.
- Customers see "Your price: 5% off" and slab lines on product cards, and **Profile → Your discounts**. Bills show
  "quantity price" and "customer discount".
- **Bug fixed**: the product edit window kept the product as it was when opened, so after applying a discount it still
  said "No discount" and couldn't remove it. It now reloads.
- `npm test` runs 85 tests. Checked in headless Chrome against the running backend: slab set-up, a customer discount,
  Rahul's cart and order (₹338.20 for 10 kg), Priya's prices (₹36 / ₹72 / ₹356), a counter sale billed to Rahul, and its bill.

## Platform admin, My shop, registration QR, Order again

- **Platform admin** (`/admin`): tiles for the whole platform, a searchable list of shops (Active / Switched off
  filter), **Create shop** (suggests a code from the name), and a page per shop (`/admin/shops/:id`) to edit details,
  set a new owner password, get the shop's registration QR, and switch the shop off or back on. The dead "Platform
  users" menu item is gone.
- **My shop** (`/vendor/shop`, owner edits, manager views): name, address, phone (printed on bills), plus the
  registration link and QR code with Copy link, Download QR (PNG) and Print poster. The QR is generated in the browser
  (`qrcode` package, the only new dependency). The vendor header now shows the shop's name.
- **Registration has no shop list any more.** `/shop/SHIV001/register` (the QR/link) or `/register?shop=SHIV001` goes
  straight to that shop; plain `/register` asks for the shop code. This follows the spec ("the customer should never
  see a shop-selection page").
- **Order again** on a customer's order: puts the same products and quantities in the cart at today's prices, and says
  which ones are out of stock or no longer sold. Only ids and quantities are reused.
- **Bug fixed: after placing an order the customer landed on an empty cart** instead of the order page (clearing the cart
  re-rendered checkout before the order counted as placed). Covered by `CheckoutPage.test.tsx`.
- When a session ends because the shop was switched off or the person's access was removed, the sign-in page now says
  that (once) instead of "Your session has expired".
- **Checked in a real browser this time** (headless Chrome against the running backend): admin creates a shop, owner edits
  My shop, a customer registers through the link, places an order, uses Order again, then the admin switches the shop
  off and both the customer and owner are locked out with the right message, and back on. Also looked at the admin list at
  phone width (the table scrolls sideways).
- `npm test` runs 73 tests.

## Counter sales, customers you add, and profit

- **New sale** (`/vendor/sale`, everyone who works in the shop): choose who it's for (default "Walk-in
  customer (no details)"; search 2+ letters/digits to pick an existing customer; or add a new one on the
  spot), search products and add them, adjust quantities. Only product ids and quantities are sent; the
  server prices everything, and the "Estimated total" is worked out the same way. The "paying cash and taking
  the goods now" box (on by default) completes and bills the sale immediately; unticked, it becomes a normal
  order. Completed counter sales can't be undone from the app.
- **Purchase price** is a required field when adding a product, with a live line under it: "Profit ₹10.00 per kg
  (20.0% of the selling price)", or a red warning if you'd sell below cost (allowed, for clearance). The products
  list has a "Cost · margin" column; older products with no purchase price show a "No purchase price" badge and
  can't be saved until one is entered.
- **Customers** gets an **Add customer** button (name required, mobile optional) and a "No app account" label.
  Staff don't see the Customers page, but can add and search customers from New sale.
- **Reports → Profit** (owner/manager): sales, cost of goods, profit, margin, per-day or per-month table and
  the most profitable products, with a clear note when some sales have no known cost. The dashboard has a
  "Today's profit" tile.
- **Bills**: the printable bill is now shared, so the shop can print one for a counter sale
  (`/vendor/orders/:id/invoice`). It shows "Billed to".
- Voice: adding a product now requires a purchase price ("Add Tata Salt, one kilogram, purchase price 24
  rupees, selling price 30 rupees, stock 50").
- `npm test` runs 63 tests.

### Not built yet

Returns/refunds and undoing a completed sale, adding more platform admins from a screen, blocking/deactivating a customer, a way for a walk-in customer to later claim their record when they
get a phone, a "forgot password" flow for customers, suppliers and purchases, discount history,
Hindi/Marathi voice, real online payments.

## Product names in the reader's language

`components/ProductNames.tsx` shows every product name on the shop and customer screens: the main name in the reader's
language and a smaller second name, from `features/names` (`pickNames` falls back to English when a name is missing and
never repeats a name). The languages come from `GET /shops/me` `names` through `NamePrefsProvider` (wrapped around the
vendor and customer pages; admin pages use the default English + मराठी). People choose their own with
`NameLanguagePicker` (customer Profile; bottom of the shop menu); the owner sets the shop default in My shop. Owner and
managers fill in missing names on **Names to fill in** (`/vendor/names`).

## Thermal bills (2-inch / 3-inch roll printers)

`/vendor/orders/:id/receipt` (outside the vendor menu, shop roles only) shows `components/ThermalReceipt.tsx`: the bill
in one column, 48 mm wide for 58 mm paper or 72 mm for 80 mm (`features/receipt/paperWidth.ts`; the choice is kept in
localStorage per device). `printReceipt()` measures the bill and adds `@page { size: <roll>mm <height>mm; margin: 0 }`
before `window.print()`, so the printer gets one strip the length of the bill. Chrome sends it as an image, so
Devanagari prints on printers with no Devanagari font. Names use the shop's default languages (the paper goes to the
customer). Android + Bluetooth printers print through the RawBT print service.
