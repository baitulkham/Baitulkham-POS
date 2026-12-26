# Bait Ul Kham — Perfume Shop ERP Demo

Local-only PWA demo for a perfume / Islamic goods shop ERP (perfume, caps/topi, tasbeeh, accessories).

**No backend.** All data lives in browser `localStorage` (seeded fake JSON).

## Run

```bash
npm install
npm run dev
```

Dev server uses **HTTPS** (for PWA install on phone). Open the **Network** URL Vite prints, e.g. `https://192.168.x.x:5173/` — accept the certificate warning once.

### Install as app (PWA)
- **Android Chrome:** open the HTTPS URL → Install banner / browser menu → Add to Home screen
- **iPhone Safari:** Share → Add to Home Screen
- Works offline after first load (service worker caches the app shell)

## Login (demo PINs)

| User | Role | PIN | Access |
|------|------|-----|--------|
| Shop Owner | owner | `1234` | Everything + Users |
| Ayesha Manager | manager | `2222` | Full shop ops (no Users) |
| Bilal Salesman | salesman | `3333` | Dashboard today sales + Sales + Customers |

Owner can create users on **Users** page and assign **salesman** or **manager**.

## Demo flows

| Action | Effect |
|--------|--------|
| **Sale** | Stock down; unpaid raises customer receivable |
| **Purchase** | Stock up; unpaid raises vendor payable |
| **Production** | Recipe consumes raw → finished perfume up |
| **Recipes CRUD** | Create/edit formulas for blending |
| **Products CRUD** | Add/edit products; detail page shows stock movements |
| **Customers / Vendors CRUD** | Master data + balances |
| **Expense** | Shows on dashboard today expense |
| **Dashboard** | Role-aware: owner/manager full shop pulse; salesman my today sales |

## Language

Toggle **Easy (Roman Urdu + اردو labels)** vs **English** in the header/sidebar.

## Reset

Owner sidebar → **Reset Demo Data** restores the seed catalog.

## Reference

Feature patterns inspired by Smart Supply frontend ops modules (walk-in sale, vendor purchase + credit, products/production recipes, party balances) — adapted for perfume shop local operations only.
