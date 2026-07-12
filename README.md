# Orbit Website 26

Next.js App Router website for Orbit NIT Trichy.

## Local Database

Postgres runs in Docker, so it does not need to be installed directly on your
computer.

Copy the example environment files:

```bash
cp .env.example .env.local
cp .env.docker.example .env.docker
```

Replace the database password placeholder in both copied files with the same
local password. Then start Postgres:

```bash
pnpm db:up
```

The first start downloads PostgreSQL and creates the database. Its contents are
kept in a Docker volume, so stopping or restarting Docker does not delete them.

Apply the current database schema:

```bash
pnpm db:migrate
```

The first Drizzle migration is for an empty database. Do not run it against a
database where Prisma already created the auth tables; it will stop because the
tables already exist. Such a database must first record the initial migration
as already applied. New databases, including this local Docker setup, can run
`pnpm db:migrate` normally.

When `db/schema.ts` changes, create and review a migration before applying it:

```bash
pnpm db:generate
pnpm db:migrate
```

Useful commands:

```bash
pnpm db:up
pnpm db:down
pnpm db:logs
pnpm db:migrate
pnpm db:generate
pnpm db:check
pnpm db:studio
```

## Getting Started

This repository uses pnpm `9.15.9`; npm installs are blocked to prevent lockfile
conflicts. Install the project Node version, enable pnpm, and start the
development server:

```bash
nvm install
corepack enable pnpm
pnpm install
pnpm dev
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
