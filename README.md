This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Notes (22 Dec 2026)
This is **helloprobash.com** (the repo name says HelloOman).
- `src/server/news-store.ts` keeps all posts in memory (new posts appear within ~1 minute, deletions within ~10) and serves photos from `/media/news/...`. The API sends photos as base64, ~22 MB for the whole list, so never call the full list from a page.
- `src/components/BusinessAd.tsx` picks MusaFly / Hello Founders / Sheba by headline; no own ad on news about death, accidents, crime or war.
- Deploy on the server: `git pull && docker compose up -d --build`.

## How updates go live
Push to `main`. The server checks every minute (`hp-site.timer`, script in branch `server-ops`: `ops/hp-site-sync.sh`), builds, checks the home page, and goes back to the old version by itself if something is wrong. The running version is at https://helloprobash.com/deploy.json

## Speed (24 Dec 2026)
- Cloudflare Cache Rules (zone helloprobash.com) keep resized photos (`/_next/image`) and the home page HTML. The home page time comes from the `Cloudflare-CDN-Cache-Control` header in `next.config.ts` (30 s + 30 s).
- Resized photos are also kept on the server in the Docker volume `image-cache`, so an update does not make them again.
- There is no `loading.tsx` on purpose: it hid the whole page behind a spinner. `LoadingBar.tsx` shows a thin line after a tap instead.

## E-paper
The server draws the paper itself (`ops/epaper/`): just after midnight Dhaka time, with that day's date, and again within half an hour when the news changes. A page published by hand in the panel is left alone that day.
None of `ops/epaper/` goes live with a push. After a change there, update the checksums in `ops/epaper/update-design.sh` and run it on the server.
