# Bait ul Hamd POS

Counter ERP for Bait ul Hamd. The app talks to `API-Baitulkham`. Shop records live in the database, not in the browser.

## Run

Start the API on port 5000, then:

```bash
npm install
npm run dev
```

Dev server uses HTTPS on port 3000. Accept the certificate warning once.

## Login

Sign in with a staff user created in **Users & Access**. The browser keeps only the session token and the Easy/English language choice.
