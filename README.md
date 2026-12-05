# The Beauty Vault 💄

Cosmetics storefront for **thebeautyvault** — WhatsApp ordering + built-in admin panel. Built with React + Vite, Netlify Functions, and Netlify Blobs (no external database needed).

## Features

- Aesthetic storefront (soft pink/cream, elegant serif styling)
- Categories, best sellers, sale badges, stock status
- Shopping bag → **order placed via WhatsApp** (pre-written message)
- Floating WhatsApp button on every page
- **Admin panel** at `/admin` — add/edit/delete products, categories, and store settings (WhatsApp number, announcement, hero text)
- Data stored in Netlify Blobs — saves live, no database setup

## Deploy to Netlify

1. Push this folder to GitHub (or drag-drop won't work — functions need a repo or CLI deploy).
2. On [netlify.com](https://netlify.com): **Add new site → Import from Git** → select the repo.
   Build settings are auto-read from `netlify.toml` (build: `npm run build`, publish: `dist`).
3. **Site settings → Environment variables** → add:
   - `ADMIN_PASSWORD` = your secret admin password (default if unset: `vault123`)
4. Deploy. Done ✅

Or with the CLI:

```bash
npm install
npx netlify login
npx netlify init      # create & link the site
npx netlify deploy --prod
```

## After deploy — first steps

1. Open `yoursite.netlify.app/admin`, log in.
2. Go to **Settings** → put your real WhatsApp number (e.g. `923001234567` — country code, digits only).
3. Add your categories & products (image URL or upload from phone/PC).

## Local development

```bash
npm install
npx netlify dev   # runs site + functions + local blob storage at http://localhost:8888
```

(`npm run dev` also works but runs in demo mode — admin changes save to the browser only.)
