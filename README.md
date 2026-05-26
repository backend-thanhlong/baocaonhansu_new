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

## Docker deploy with Cloudflare Tunnel

`docker compose up -d --build` now starts `cloudflared` as a Docker service too:

```powershell
docker compose up -d --build
```

The `cloudflared` container shares the `app` service network namespace, so the existing remote tunnel target `http://localhost:3000` continues to work without changing the tunnel hostname mapping in Cloudflare.

Before using it, set `CLOUDFLARED_TOKEN` in `.env`.

If you prefer restarting the tunnel on the Windows host instead of inside Docker, you can still use the PowerShell wrapper:

```powershell
.\scripts\deploy.ps1
```

The script will:

- run `docker compose up -d --build`
- stop any existing `cloudflared` process
- start `cloudflared` again on the host

If you only want to restart the tunnel:

```powershell
.\scripts\restart-cloudflared.ps1
```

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
