# Mundial 2026 — App de Predicciones: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a closed-group football prediction web app for the 2026 World Cup where users register with an invite code, predict match scores, earn points by accuracy, and see a live leaderboard.

**Architecture:** Next.js 15 (App Router) full-stack monolith in a `mundial-2026/` subdirectory of the existing repo. NextAuth v5 handles credentials-based auth. Prisma + SQLite stores all data. football-data.org provides live match data via a server-side wrapper with 1-hour in-memory cache.

**Tech Stack:** Next.js 15, TypeScript, NextAuth v5, Prisma 6, SQLite (dev) / PostgreSQL (prod), Tailwind CSS v3, Vitest, Playwright

---

## File Map

```
mundial-2026/
  package.json
  tsconfig.json
  next.config.ts
  tailwind.config.ts
  postcss.config.js
  .env.local               ← gitignored, real secrets
  .env.example             ← committed template
  prisma/
    schema.prisma
    seed.ts                ← creates admin user + invite codes
  src/
    middleware.ts           ← route protection (auth + role guards)
    app/
      layout.tsx
      page.tsx              ← redirects to /dashboard or /login
      (auth)/
        login/page.tsx
        register/page.tsx
      dashboard/page.tsx    ← leaderboard + next match
      partidos/
        page.tsx            ← list with filters
        [id]/page.tsx       ← detail + prediction form
      admin/page.tsx        ← confirm results + sync button
      api/
        auth/
          [...nextauth]/route.ts
          register/route.ts   ← POST create user (custom, not NextAuth)
        partidos/
          route.ts            ← GET /api/partidos
          sync/route.ts       ← POST /api/partidos/sync (admin)
          [id]/route.ts       ← PUT /api/partidos/[id] confirm result (admin)
        predicciones/
          route.ts            ← POST /api/predicciones upsert
        ranking/
          route.ts            ← GET /api/ranking
    lib/
      db.ts                 ← Prisma singleton
      auth.ts               ← NextAuth config
      football-api.ts       ← football-data.org wrapper + cache
      scoring.ts            ← pure scoring function
    components/
      NavBar.tsx
      MatchCard.tsx
      PredictionForm.tsx
      Leaderboard.tsx
      AdminResultForm.tsx
  tests/
    unit/
      scoring.test.ts
    integration/
      predicciones.test.ts
      ranking.test.ts
    e2e/
      predictions-flow.spec.ts
```

---

## Task 1: Scaffold Next.js project

**Files:**
- Create: `mundial-2026/package.json`
- Create: `mundial-2026/tsconfig.json`
- Create: `mundial-2026/next.config.ts`
- Create: `mundial-2026/tailwind.config.ts`
- Create: `mundial-2026/postcss.config.js`
- Create: `mundial-2026/.env.example`

- [ ] **Step 1: Create the project directory and package.json**

```bash
mkdir mundial-2026
cd mundial-2026
```

Create `mundial-2026/package.json`:

```json
{
  "name": "mundial-2026",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "db:push": "prisma db push",
    "db:seed": "ts-node --project tsconfig.json prisma/seed.ts",
    "db:studio": "prisma studio",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "next": "^15.3.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "next-auth": "^5.0.0-beta.25",
    "@auth/prisma-adapter": "^2.7.2",
    "@prisma/client": "^6.0.0",
    "bcryptjs": "^2.4.3"
  },
  "devDependencies": {
    "typescript": "^5.7.0",
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@types/bcryptjs": "^2.4.6",
    "prisma": "^6.0.0",
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "vitest": "^2.0.0",
    "@vitejs/plugin-react": "^4.0.0",
    "ts-node": "^10.9.0",
    "@playwright/test": "^1.48.0"
  }
}
```

- [ ] **Step 2: Install dependencies**

```bash
cd mundial-2026
npm install
```

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 4: Create next.config.ts**

```typescript
import type { NextConfig } from "next";
const nextConfig: NextConfig = {};
export default nextConfig;
```

- [ ] **Step 5: Create Tailwind config**

`mundial-2026/tailwind.config.ts`:
```typescript
import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
export default config;
```

`mundial-2026/postcss.config.js`:
```js
module.exports = {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
```

- [ ] **Step 6: Create .env.example**

```
AUTH_SECRET=change-me-generate-with-openssl-rand-base64-32
DATABASE_URL=file:./dev.db
FOOTBALL_DATA_API_KEY=your-key-from-football-data.org
FOOTBALL_DATA_COMPETITION_ID=2000
```

- [ ] **Step 7: Create .env.local with real values** (copy from .env.example, fill in)

```bash
cp .env.example .env.local
# Edit .env.local — generate AUTH_SECRET with: openssl rand -base64 32
# Get free API key at https://www.football-data.org/client/register
```

- [ ] **Step 8: Commit**

```bash
git add mundial-2026/
git commit -m "feat: scaffold Next.js project for World Cup predictions app"
```

---

## Task 2: Prisma schema and initial migration

**Files:**
- Create: `mundial-2026/prisma/schema.prisma`

- [ ] **Step 1: Initialize Prisma**

```bash
cd mundial-2026
npx prisma init --datasource-provider sqlite
```

This creates `prisma/schema.prisma` and adds `DATABASE_URL` to `.env`. Replace the generated schema with:

- [ ] **Step 2: Write the schema**

`mundial-2026/prisma/schema.prisma`:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id           String       @id @default(cuid())
  name         String
  email        String       @unique
  password     String
  role         Role         @default(USER)
  predicciones Prediccion[]
  createdAt    DateTime     @default(now())
}

model Partido {
  id           String        @id @default(cuid())
  externalId   String        @unique
  equipoLocal  String
  equipoVisita String
  fase         String
  fechaHora    DateTime
  golesLocal   Int?
  golesVisita  Int?
  estado       EstadoPartido @default(PENDIENTE)
  predicciones Prediccion[]
}

model Prediccion {
  id          String  @id @default(cuid())
  userId      String
  partidoId   String
  golesLocal  Int
  golesVisita Int
  puntos      Int?
  user        User    @relation(fields: [userId], references: [id])
  partido     Partido @relation(fields: [partidoId], references: [id])

  @@unique([userId, partidoId])
}

model CodigoInvitacion {
  id        String   @id @default(cuid())
  codigo    String   @unique
  usado     Boolean  @default(false)
  createdAt DateTime @default(now())
}

enum Role {
  USER
  ADMIN
}

enum EstadoPartido {
  PENDIENTE
  FINALIZADO
}
```

- [ ] **Step 3: Push schema to DB (creates dev.db)**

```bash
npx prisma db push
```

Expected output: `Your database is now in sync with your Prisma schema.`

- [ ] **Step 4: Verify DB was created**

```bash
ls prisma/dev.db
```

- [ ] **Step 5: Commit**

```bash
git add prisma/
git commit -m "feat: add Prisma schema with User, Partido, Prediccion, CodigoInvitacion"
```

---

## Task 3: Scoring logic (TDD)

**Files:**
- Create: `mundial-2026/src/lib/scoring.ts`
- Create: `mundial-2026/tests/unit/scoring.test.ts`

- [ ] **Step 1: Create Vitest config**

`mundial-2026/vitest.config.ts`:
```typescript
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
```

- [ ] **Step 2: Write the failing tests**

`mundial-2026/tests/unit/scoring.test.ts`:
```typescript
import { describe, it, expect } from "vitest";
import { calculatePoints } from "@/lib/scoring";

describe("calculatePoints", () => {
  it("returns 3 for exact score", () => {
    expect(calculatePoints({ golesLocal: 2, golesVisita: 1 }, { golesLocal: 2, golesVisita: 1 })).toBe(3);
  });

  it("returns 3 for exact 0-0 draw", () => {
    expect(calculatePoints({ golesLocal: 0, golesVisita: 0 }, { golesLocal: 0, golesVisita: 0 })).toBe(3);
  });

  it("returns 2 for correct winner and same goal difference", () => {
    // predicted 2-0 (diff +2), real 3-1 (diff +2)
    expect(calculatePoints({ golesLocal: 2, golesVisita: 0 }, { golesLocal: 3, golesVisita: 1 })).toBe(2);
  });

  it("returns 1 for correct winner only", () => {
    // predicted 2-0 (diff +2), real 1-0 (diff +1)
    expect(calculatePoints({ golesLocal: 2, golesVisita: 0 }, { golesLocal: 1, golesVisita: 0 })).toBe(1);
  });

  it("returns 1 for correct draw (non-exact scores)", () => {
    // predicted 0-0, real 1-1
    expect(calculatePoints({ golesLocal: 0, golesVisita: 0 }, { golesLocal: 1, golesVisita: 1 })).toBe(1);
  });

  it("returns 0 for wrong winner", () => {
    expect(calculatePoints({ golesLocal: 2, golesVisita: 0 }, { golesLocal: 0, golesVisita: 1 })).toBe(0);
  });

  it("returns 0 for predicted draw but winner exists", () => {
    expect(calculatePoints({ golesLocal: 1, golesVisita: 1 }, { golesLocal: 2, golesVisita: 0 })).toBe(0);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
cd mundial-2026
npm test -- tests/unit/scoring.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/scoring'`

- [ ] **Step 4: Create src directory structure and implement scoring.ts**

```bash
mkdir -p src/lib
```

`mundial-2026/src/lib/scoring.ts`:
```typescript
type Score = { golesLocal: number; golesVisita: number };

export function calculatePoints(prediction: Score, result: Score): number {
  if (prediction.golesLocal === result.golesLocal && prediction.golesVisita === result.golesVisita) {
    return 3;
  }
  const predDiff = prediction.golesLocal - prediction.golesVisita;
  const realDiff = result.golesLocal - result.golesVisita;
  const predWinner = Math.sign(predDiff);
  const realWinner = Math.sign(realDiff);
  if (predWinner === realWinner && predDiff === realDiff) {
    return 2;
  }
  if (predWinner === realWinner) {
    return 1;
  }
  return 0;
}
```

- [ ] **Step 5: Run tests to verify they all pass**

```bash
npm test -- tests/unit/scoring.test.ts
```

Expected: `7 tests passed`

- [ ] **Step 6: Commit**

```bash
git add src/lib/scoring.ts tests/unit/scoring.test.ts vitest.config.ts
git commit -m "feat: add scoring logic with full unit test coverage"
```

---

## Task 4: Prisma singleton and Football API wrapper

**Files:**
- Create: `mundial-2026/src/lib/db.ts`
- Create: `mundial-2026/src/lib/football-api.ts`

- [ ] **Step 1: Create the Prisma singleton**

`mundial-2026/src/lib/db.ts`:
```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["query"] : [] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

- [ ] **Step 2: Create the football-data.org wrapper**

`mundial-2026/src/lib/football-api.ts`:
```typescript
export type ExternalMatch = {
  id: number;
  homeTeam: { name: string };
  awayTeam: { name: string };
  stage: string;
  utcDate: string;
  score: {
    fullTime: { home: number | null; away: number | null };
    winner: string | null;
  };
};

type CacheEntry = { data: ExternalMatch[]; fetchedAt: number };
let _cache: CacheEntry | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function fetchMatches(): Promise<ExternalMatch[]> {
  if (_cache && Date.now() - _cache.fetchedAt < CACHE_TTL_MS) {
    return _cache.data;
  }

  const competitionId = process.env.FOOTBALL_DATA_COMPETITION_ID ?? "2000";
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;

  if (!apiKey) throw new Error("FOOTBALL_DATA_API_KEY is not set");

  const res = await fetch(
    `https://api.football-data.org/v4/competitions/${competitionId}/matches`,
    { headers: { "X-Auth-Token": apiKey }, next: { revalidate: 0 } }
  );

  if (!res.ok) {
    throw new Error(`football-data.org error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  const matches: ExternalMatch[] = json.matches ?? [];
  _cache = { data: matches, fetchedAt: Date.now() };
  return matches;
}
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/db.ts src/lib/football-api.ts
git commit -m "feat: add Prisma singleton and football-data.org API wrapper"
```

---

## Task 5: NextAuth v5 configuration

**Files:**
- Create: `mundial-2026/src/lib/auth.ts`
- Create: `mundial-2026/src/app/api/auth/[...nextauth]/route.ts`

- [ ] **Step 1: Create auth configuration**

`mundial-2026/src/lib/auth.ts`:
```typescript
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });
        if (!user) return null;
        const valid = await bcrypt.compare(credentials.password as string, user.password);
        if (!valid) return null;
        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: string }).role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as string;
      return session;
    },
  },
  pages: { signIn: "/login" },
});
```

- [ ] **Step 2: Extend NextAuth types to include id and role**

`mundial-2026/src/types/next-auth.d.ts`:
```typescript
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & { id: string; role: string };
  }
}
```

- [ ] **Step 3: Create the API route handler**

```bash
mkdir -p src/app/api/auth/\[...nextauth\]
```

`mundial-2026/src/app/api/auth/[...nextauth]/route.ts`:
```typescript
import { handlers } from "@/lib/auth";
export const { GET, POST } = handlers;
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/auth.ts src/app/api/auth/ src/types/
git commit -m "feat: configure NextAuth v5 with credentials provider"
```

---

## Task 6: Middleware for route protection

**Files:**
- Create: `mundial-2026/src/middleware.ts`

- [ ] **Step 1: Write middleware**

`mundial-2026/src/middleware.ts`:
```typescript
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { nextUrl, auth: session } = req;
  const isLoggedIn = !!session?.user;

  const isPublic = ["/login", "/register"].includes(nextUrl.pathname);
  const isAdmin = nextUrl.pathname.startsWith("/admin") || nextUrl.pathname.startsWith("/api/partidos/sync") || (nextUrl.pathname.match(/^\/api\/partidos\/.+$/) && req.method === "PUT");

  if (!isLoggedIn && !isPublic) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  if (isAdmin && session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
};
```

- [ ] **Step 2: Commit**

```bash
git add src/middleware.ts
git commit -m "feat: add middleware for auth and admin route protection"
```

---

## Task 7: Register API route

**Files:**
- Create: `mundial-2026/src/app/api/auth/register/route.ts`

- [ ] **Step 1: Write the register route**

```bash
mkdir -p src/app/api/auth/register
```

`mundial-2026/src/app/api/auth/register/route.ts`:
```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const { name, email, password, codigoInvitacion } = await req.json();

  if (!name || !email || !password || !codigoInvitacion) {
    return NextResponse.json({ error: "Todos los campos son obligatorios" }, { status: 400 });
  }

  const codigo = await prisma.codigoInvitacion.findUnique({ where: { codigo: codigoInvitacion } });
  if (!codigo || codigo.usado) {
    return NextResponse.json({ error: "Código de invitación inválido o ya usado" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Ya existe una cuenta con ese email" }, { status: 400 });
  }

  const hashed = await bcrypt.hash(password, 12);

  await prisma.$transaction([
    prisma.user.create({ data: { name, email, password: hashed } }),
    prisma.codigoInvitacion.update({ where: { id: codigo.id }, data: { usado: true } }),
  ]);

  return NextResponse.json({ ok: true }, { status: 201 });
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/auth/register/
git commit -m "feat: add register API route with invite code validation"
```

---

## Task 8: Login and Register pages

**Files:**
- Create: `mundial-2026/src/app/(auth)/login/page.tsx`
- Create: `mundial-2026/src/app/(auth)/register/page.tsx`
- Create: `mundial-2026/src/app/layout.tsx`
- Create: `mundial-2026/src/app/page.tsx`
- Create: `mundial-2026/src/app/globals.css`

- [ ] **Step 1: Create root layout**

```bash
mkdir -p src/app/\(auth\)/login src/app/\(auth\)/register
```

`mundial-2026/src/app/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

`mundial-2026/src/app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Mundial 2026 — Quiniela" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-gray-50 text-gray-900">{children}</body>
    </html>
  );
}
```

`mundial-2026/src/app/page.tsx`:
```tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function HomePage() {
  const session = await auth();
  if (session) redirect("/dashboard");
  redirect("/login");
}
```

- [ ] **Step 2: Create Login page**

`mundial-2026/src/app/(auth)/login/page.tsx`:
```tsx
"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      email: fd.get("email"),
      password: fd.get("password"),
      redirect: false,
    });
    if (res?.error) {
      setError("Email o contraseña incorrectos");
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-sm rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-center text-2xl font-bold">⚽ Mundial 2026</h1>
        <p className="mb-6 text-center text-sm text-gray-500">Quiniela del grupo</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input name="email" type="email" placeholder="Email" required className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <input name="password" type="password" placeholder="Contraseña" required className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-gray-500">
          ¿No tienes cuenta?{" "}
          <Link href="/register" className="text-indigo-600 hover:underline">Regístrate con código de invitación</Link>
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create Register page**

`mundial-2026/src/app/(auth)/register/page.tsx`:
```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        email: fd.get("email"),
        password: fd.get("password"),
        codigoInvitacion: fd.get("codigoInvitacion"),
      }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Error al registrarse");
      setLoading(false);
    } else {
      router.push("/login?registered=true");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-sm rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="mb-6 text-center text-xl font-bold">Crear cuenta</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input name="name" type="text" placeholder="Tu nombre" required className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <input name="email" type="email" placeholder="Email" required className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <input name="password" type="password" placeholder="Contraseña (min 8 caracteres)" minLength={8} required className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <input name="codigoInvitacion" type="text" placeholder="Código de invitación" required className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {loading ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-gray-500">
          ¿Ya tienes cuenta? <Link href="/login" className="text-indigo-600 hover:underline">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/
git commit -m "feat: add login and register pages with NextAuth integration"
```

---

## Task 9: Partidos API routes

**Files:**
- Create: `mundial-2026/src/app/api/partidos/route.ts`
- Create: `mundial-2026/src/app/api/partidos/sync/route.ts`
- Create: `mundial-2026/src/app/api/partidos/[id]/route.ts`

- [ ] **Step 1: GET /api/partidos — list all matches**

```bash
mkdir -p src/app/api/partidos/sync src/app/api/partidos/\[id\]
```

`mundial-2026/src/app/api/partidos/route.ts`:
```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const partidos = await prisma.partido.findMany({
    orderBy: { fechaHora: "asc" },
  });
  return NextResponse.json(partidos);
}
```

- [ ] **Step 2: POST /api/partidos/sync — sync from football-data.org (admin)**

`mundial-2026/src/app/api/partidos/sync/route.ts`:
```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchMatches } from "@/lib/football-api";
import { auth } from "@/lib/auth";

export async function POST() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let matches;
  try {
    matches = await fetchMatches();
  } catch (err) {
    console.error("football-data.org sync failed:", err);
    return NextResponse.json({ error: "No se pudo conectar con football-data.org" }, { status: 502 });
  }

  let synced = 0;
  for (const m of matches) {
    await prisma.partido.upsert({
      where: { externalId: String(m.id) },
      create: {
        externalId: String(m.id),
        equipoLocal: m.homeTeam.name,
        equipoVisita: m.awayTeam.name,
        fase: m.stage,
        fechaHora: new Date(m.utcDate),
      },
      update: {
        equipoLocal: m.homeTeam.name,
        equipoVisita: m.awayTeam.name,
        fase: m.stage,
        fechaHora: new Date(m.utcDate),
      },
    });
    synced++;
  }

  return NextResponse.json({ synced });
}
```

- [ ] **Step 3: PUT /api/partidos/[id] — confirm result (admin)**

`mundial-2026/src/app/api/partidos/[id]/route.ts`:
```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { calculatePoints } from "@/lib/scoring";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { golesLocal, golesVisita } = await req.json();
  if (typeof golesLocal !== "number" || typeof golesVisita !== "number") {
    return NextResponse.json({ error: "golesLocal y golesVisita son requeridos" }, { status: 400 });
  }

  const partido = await prisma.partido.update({
    where: { id: params.id },
    data: { golesLocal, golesVisita, estado: "FINALIZADO" },
    include: { predicciones: true },
  });

  // Calculate and persist points for all predictions
  await Promise.all(
    partido.predicciones.map((pred) =>
      prisma.prediccion.update({
        where: { id: pred.id },
        data: {
          puntos: calculatePoints(
            { golesLocal: pred.golesLocal, golesVisita: pred.golesVisita },
            { golesLocal, golesVisita }
          ),
        },
      })
    )
  );

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/api/partidos/
git commit -m "feat: add partidos API routes (list, sync, confirm result)"
```

---

## Task 10: Predicciones API route

**Files:**
- Create: `mundial-2026/src/app/api/predicciones/route.ts`

- [ ] **Step 1: Write the upsert route**

```bash
mkdir -p src/app/api/predicciones
```

`mundial-2026/src/app/api/predicciones/route.ts`:
```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { partidoId, golesLocal, golesVisita } = await req.json();
  if (!partidoId || typeof golesLocal !== "number" || typeof golesVisita !== "number") {
    return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
  }

  const partido = await prisma.partido.findUnique({ where: { id: partidoId } });
  if (!partido) return NextResponse.json({ error: "Partido no encontrado" }, { status: 404 });

  if (partido.fechaHora <= new Date()) {
    return NextResponse.json({ error: "El plazo para predecir este partido ha cerrado" }, { status: 400 });
  }

  const prediccion = await prisma.prediccion.upsert({
    where: { userId_partidoId: { userId: session.user.id, partidoId } },
    create: { userId: session.user.id, partidoId, golesLocal, golesVisita },
    update: { golesLocal, golesVisita },
  });

  return NextResponse.json(prediccion);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/predicciones/
git commit -m "feat: add predicciones upsert API with deadline validation"
```

---

## Task 11: Ranking API route

**Files:**
- Create: `mundial-2026/src/app/api/ranking/route.ts`

- [ ] **Step 1: Write the ranking route**

```bash
mkdir -p src/app/api/ranking
```

`mundial-2026/src/app/api/ranking/route.ts`:
```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      predicciones: { select: { puntos: true } },
    },
  });

  const ranking = users
    .map((u) => ({
      id: u.id,
      name: u.name,
      puntos: u.predicciones.reduce((sum, p) => sum + (p.puntos ?? 0), 0),
      prediccionesRealizadas: u.predicciones.length,
    }))
    .sort((a, b) => b.puntos - a.puntos);

  return NextResponse.json(ranking);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/ranking/
git commit -m "feat: add ranking API route"
```

---

## Task 12: NavBar component and Dashboard page

**Files:**
- Create: `mundial-2026/src/components/NavBar.tsx`
- Create: `mundial-2026/src/components/Leaderboard.tsx`
- Create: `mundial-2026/src/app/dashboard/page.tsx`

- [ ] **Step 1: Create NavBar**

```bash
mkdir -p src/components src/app/dashboard
```

`mundial-2026/src/components/NavBar.tsx`:
```tsx
"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useSession } from "next-auth/react";

export default function NavBar() {
  const { data: session } = useSession();
  return (
    <nav className="border-b bg-white px-4 py-3 flex items-center justify-between">
      <Link href="/dashboard" className="font-bold text-indigo-600">⚽ Mundial 2026</Link>
      <div className="flex items-center gap-4 text-sm">
        <Link href="/partidos" className="text-gray-600 hover:text-indigo-600">Partidos</Link>
        {session?.user?.role === "ADMIN" && (
          <Link href="/admin" className="text-gray-600 hover:text-indigo-600">Admin</Link>
        )}
        <button onClick={() => signOut({ callbackUrl: "/login" })} className="text-gray-500 hover:text-red-500">
          Salir
        </button>
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: Create Leaderboard component**

`mundial-2026/src/components/Leaderboard.tsx`:
```tsx
type RankingEntry = { id: string; name: string; puntos: number; prediccionesRealizadas: number };

export default function Leaderboard({ ranking, currentUserId }: { ranking: RankingEntry[]; currentUserId: string }) {
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <div className="space-y-2">
      {ranking.map((entry, i) => (
        <div
          key={entry.id}
          className={`flex items-center justify-between rounded-lg border px-4 py-3 ${entry.id === currentUserId ? "border-indigo-300 bg-indigo-50" : "bg-white"}`}
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">{medals[i] ?? `${i + 1}.`}</span>
            <span className="font-medium">{entry.name}</span>
          </div>
          <div className="text-right">
            <span className="font-bold text-indigo-600">{entry.puntos} pts</span>
            <span className="ml-2 text-xs text-gray-400">({entry.prediccionesRealizadas} pred.)</span>
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create Dashboard page**

`mundial-2026/src/app/dashboard/page.tsx`:
```tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import NavBar from "@/components/NavBar";
import Leaderboard from "@/components/Leaderboard";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const users = await prisma.user.findMany({
    select: { id: true, name: true, predicciones: { select: { puntos: true } } },
  });
  const ranking = users
    .map((u) => ({
      id: u.id,
      name: u.name,
      puntos: u.predicciones.reduce((s, p) => s + (p.puntos ?? 0), 0),
      prediccionesRealizadas: u.predicciones.length,
    }))
    .sort((a, b) => b.puntos - a.puntos);

  const nextMatch = await prisma.partido.findFirst({
    where: { fechaHora: { gt: new Date() }, estado: "PENDIENTE" },
    orderBy: { fechaHora: "asc" },
  });

  return (
    <div>
      <NavBar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">🏆 Clasificación</h1>
        <Leaderboard ranking={ranking} currentUserId={session.user.id} />
        {nextMatch && (
          <div className="mt-8 rounded-lg border bg-yellow-50 p-4 text-sm">
            <span className="font-medium">Próximo partido: </span>
            {nextMatch.equipoLocal} vs {nextMatch.equipoVisita} —{" "}
            {new Date(nextMatch.fechaHora).toLocaleString("es-ES")}
          </div>
        )}
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/ src/app/dashboard/
git commit -m "feat: add NavBar, Leaderboard component and Dashboard page"
```

---

## Task 13: Partidos list page and MatchCard component

**Files:**
- Create: `mundial-2026/src/components/MatchCard.tsx`
- Create: `mundial-2026/src/app/partidos/page.tsx`

- [ ] **Step 1: Create MatchCard component**

`mundial-2026/src/components/MatchCard.tsx`:
```tsx
import Link from "next/link";
import { Partido, Prediccion } from "@prisma/client";

type Props = {
  partido: Partido;
  prediccion?: Pick<Prediccion, "golesLocal" | "golesVisita" | "puntos"> | null;
};

export default function MatchCard({ partido, prediccion }: Props) {
  const isPast = partido.fechaHora <= new Date();
  const isFinalizado = partido.estado === "FINALIZADO";

  return (
    <Link href={`/partidos/${partido.id}`} className="block rounded-xl border bg-white p-4 hover:border-indigo-300 transition-colors">
      <div className="mb-1 text-xs text-gray-400">{partido.fase} · {new Date(partido.fechaHora).toLocaleString("es-ES")}</div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{partido.equipoLocal}</span>
        <div className="text-center">
          {isFinalizado ? (
            <span className="rounded bg-gray-100 px-2 py-0.5 text-sm font-bold">{partido.golesLocal} – {partido.golesVisita}</span>
          ) : isPast ? (
            <span className="text-xs text-gray-400">En juego</span>
          ) : (
            <span className={`rounded px-2 py-0.5 text-xs font-medium ${prediccion ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
              {prediccion ? `${prediccion.golesLocal}-${prediccion.golesVisita}` : "Predice"}
            </span>
          )}
        </div>
        <span className="font-medium">{partido.equipoVisita}</span>
      </div>
      {isFinalizado && prediccion && (
        <div className="mt-1 text-center text-xs text-indigo-600">
          Tu predicción: {prediccion.golesLocal}-{prediccion.golesVisita} · +{prediccion.puntos ?? 0}pts
        </div>
      )}
    </Link>
  );
}
```

- [ ] **Step 2: Create Partidos list page**

```bash
mkdir -p src/app/partidos
```

`mundial-2026/src/app/partidos/page.tsx`:
```tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import NavBar from "@/components/NavBar";
import MatchCard from "@/components/MatchCard";
import { prisma } from "@/lib/db";

export default async function PartidosPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const partidos = await prisma.partido.findMany({
    orderBy: { fechaHora: "asc" },
    include: {
      predicciones: { where: { userId: session.user.id } },
    },
  });

  return (
    <div>
      <NavBar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Partidos</h1>
        <div className="space-y-3">
          {partidos.length === 0 && (
            <p className="text-center text-gray-400 py-8">No hay partidos. El admin debe sincronizar desde football-data.org.</p>
          )}
          {partidos.map((partido) => (
            <MatchCard key={partido.id} partido={partido} prediccion={partido.predicciones[0] ?? null} />
          ))}
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/MatchCard.tsx src/app/partidos/
git commit -m "feat: add MatchCard component and partidos list page"
```

---

## Task 14: Partido detail and PredictionForm

**Files:**
- Create: `mundial-2026/src/components/PredictionForm.tsx`
- Create: `mundial-2026/src/app/partidos/[id]/page.tsx`

- [ ] **Step 1: Create PredictionForm component**

`mundial-2026/src/components/PredictionForm.tsx`:
```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  partidoId: string;
  initialGolesLocal?: number;
  initialGolesVisita?: number;
};

export default function PredictionForm({ partidoId, initialGolesLocal = 0, initialGolesVisita = 0 }: Props) {
  const router = useRouter();
  const [golesLocal, setGolesLocal] = useState(initialGolesLocal);
  const [golesVisita, setGolesVisita] = useState(initialGolesVisita);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    const res = await fetch("/api/predicciones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partidoId, golesLocal, golesVisita }),
    });
    if (res.ok) {
      setMessage("✓ Predicción guardada");
      router.refresh();
    } else {
      const data = await res.json();
      setMessage(data.error ?? "Error al guardar");
    }
    setSaving(false);
  }

  function ScoreInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
    return (
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(0, value - 1))} className="w-8 h-8 rounded-full border text-lg font-bold hover:bg-gray-50">−</button>
        <span className="w-8 text-center text-xl font-bold">{value}</span>
        <button type="button" onClick={() => onChange(value + 1)} className="w-8 h-8 rounded-full border text-lg font-bold hover:bg-gray-50">+</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border bg-white p-6">
      <h2 className="mb-4 text-center font-semibold">Tu predicción</h2>
      <div className="flex items-center justify-center gap-6 mb-6">
        <ScoreInput value={golesLocal} onChange={setGolesLocal} />
        <span className="text-gray-400">–</span>
        <ScoreInput value={golesVisita} onChange={setGolesVisita} />
      </div>
      {message && <p className={`mb-3 text-center text-sm ${message.startsWith("✓") ? "text-green-600" : "text-red-500"}`}>{message}</p>}
      <button type="submit" disabled={saving} className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
        {saving ? "Guardando..." : "Guardar predicción"}
      </button>
    </form>
  );
}
```

- [ ] **Step 2: Create Partido detail page**

```bash
mkdir -p "src/app/partidos/[id]"
```

`mundial-2026/src/app/partidos/[id]/page.tsx`:
```tsx
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import NavBar from "@/components/NavBar";
import PredictionForm from "@/components/PredictionForm";
import { prisma } from "@/lib/db";

export default async function PartidoDetailPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) redirect("/login");

  const partido = await prisma.partido.findUnique({
    where: { id: params.id },
    include: { predicciones: { where: { userId: session.user.id } } },
  });
  if (!partido) notFound();

  const prediccion = partido.predicciones[0] ?? null;
  const isOpen = partido.fechaHora > new Date() && partido.estado === "PENDIENTE";

  return (
    <div>
      <NavBar />
      <main className="mx-auto max-w-lg px-4 py-8">
        <div className="mb-6 text-center">
          <div className="text-sm text-gray-400 mb-1">{partido.fase} · {new Date(partido.fechaHora).toLocaleString("es-ES")}</div>
          <div className="flex items-center justify-center gap-4 text-xl font-bold">
            <span>{partido.equipoLocal}</span>
            {partido.estado === "FINALIZADO" ? (
              <span className="text-2xl">{partido.golesLocal} – {partido.golesVisita}</span>
            ) : (
              <span className="text-gray-300">vs</span>
            )}
            <span>{partido.equipoVisita}</span>
          </div>
        </div>

        {isOpen ? (
          <PredictionForm
            partidoId={partido.id}
            initialGolesLocal={prediccion?.golesLocal ?? 0}
            initialGolesVisita={prediccion?.golesVisita ?? 0}
          />
        ) : (
          <div className="rounded-xl border bg-gray-50 p-6 text-center text-sm text-gray-500">
            {partido.estado === "FINALIZADO" ? (
              <>
                <p>Partido finalizado.</p>
                {prediccion ? (
                  <p className="mt-2 font-medium text-indigo-600">
                    Tu predicción: {prediccion.golesLocal}–{prediccion.golesVisita} · {prediccion.puntos ?? 0} puntos
                  </p>
                ) : (
                  <p className="mt-2">No realizaste predicción para este partido.</p>
                )}
              </>
            ) : (
              <p>El plazo para predecir ha cerrado.</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/PredictionForm.tsx "src/app/partidos/[id]/"
git commit -m "feat: add prediction form and partido detail page"
```

---

## Task 15: Admin page and AdminResultForm

**Files:**
- Create: `mundial-2026/src/components/AdminResultForm.tsx`
- Create: `mundial-2026/src/app/admin/page.tsx`

- [ ] **Step 1: Create AdminResultForm component**

`mundial-2026/src/components/AdminResultForm.tsx`:
```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { partidoId: string; equipoLocal: string; equipoVisita: string };

export default function AdminResultForm({ partidoId, equipoLocal, equipoVisita }: Props) {
  const router = useRouter();
  const [golesLocal, setGolesLocal] = useState(0);
  const [golesVisita, setGolesVisita] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function handleConfirm() {
    setSaving(true);
    const res = await fetch(`/api/partidos/${partidoId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ golesLocal, golesVisita }),
    });
    if (res.ok) {
      setMessage("✓ Resultado confirmado y puntos calculados");
      router.refresh();
    } else {
      const data = await res.json();
      setMessage(data.error ?? "Error");
    }
    setSaving(false);
  }

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <span className="text-sm font-medium">{equipoLocal}</span>
      <div className="flex items-center gap-2">
        <input type="number" min={0} value={golesLocal} onChange={(e) => setGolesLocal(Number(e.target.value))} className="w-14 rounded border px-2 py-1 text-center text-sm" />
        <span>–</span>
        <input type="number" min={0} value={golesVisita} onChange={(e) => setGolesVisita(Number(e.target.value))} className="w-14 rounded border px-2 py-1 text-center text-sm" />
      </div>
      <span className="text-sm font-medium">{equipoVisita}</span>
      <button onClick={handleConfirm} disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
        {saving ? "Guardando..." : "Confirmar resultado"}
      </button>
      {message && <span className={`text-sm ${message.startsWith("✓") ? "text-green-600" : "text-red-500"}`}>{message}</span>}
    </div>
  );
}
```

- [ ] **Step 2: Create Admin page**

```bash
mkdir -p src/app/admin
```

`mundial-2026/src/app/admin/page.tsx`:
```tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import NavBar from "@/components/NavBar";
import AdminResultForm from "@/components/AdminResultForm";
import { prisma } from "@/lib/db";
import SyncButton from "@/components/SyncButton";

export default async function AdminPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard");

  const partidos = await prisma.partido.findMany({
    where: { estado: "PENDIENTE" },
    orderBy: { fechaHora: "asc" },
  });

  return (
    <div>
      <NavBar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Panel de Admin</h1>
          <SyncButton />
        </div>
        <h2 className="mb-4 font-semibold">Partidos pendientes de resultado</h2>
        <div className="space-y-4">
          {partidos.length === 0 && <p className="text-gray-400">No hay partidos pendientes.</p>}
          {partidos.map((p) => (
            <div key={p.id} className="rounded-xl border bg-white p-4">
              <div className="mb-3 text-xs text-gray-400">{p.fase} · {new Date(p.fechaHora).toLocaleString("es-ES")}</div>
              <AdminResultForm partidoId={p.id} equipoLocal={p.equipoLocal} equipoVisita={p.equipoVisita} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Create SyncButton component** (needed by AdminPage)

`mundial-2026/src/components/SyncButton.tsx`:
```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SyncButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSync() {
    setLoading(true);
    setMessage("");
    const res = await fetch("/api/partidos/sync", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setMessage(`✓ ${data.synced} partidos sincronizados`);
      router.refresh();
    } else {
      setMessage(data.error ?? "Error al sincronizar");
    }
    setLoading(false);
  }

  return (
    <div className="flex items-center gap-3">
      {message && <span className={`text-sm ${message.startsWith("✓") ? "text-green-600" : "text-red-500"}`}>{message}</span>}
      <button onClick={handleSync} disabled={loading} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50">
        {loading ? "Sincronizando..." : "🔄 Sincronizar partidos"}
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/AdminResultForm.tsx src/components/SyncButton.tsx src/app/admin/
git commit -m "feat: add admin page with result confirmation and sync button"
```

---

## Task 16: Seed script

**Files:**
- Create: `mundial-2026/prisma/seed.ts`

- [ ] **Step 1: Write the seed script**

`mundial-2026/prisma/seed.ts`:
```typescript
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hashed = await bcrypt.hash("admin123", 12);
  await prisma.user.upsert({
    where: { email: "admin@mundial2026.local" },
    create: { name: "Admin", email: "admin@mundial2026.local", password: hashed, role: "ADMIN" },
    update: {},
  });

  const codes = ["AMIGOS2026", "MUNDIAL26", "QUINIELA1", "QUINIELA2", "QUINIELA3"];
  for (const codigo of codes) {
    await prisma.codigoInvitacion.upsert({
      where: { codigo },
      create: { codigo },
      update: {},
    });
  }

  console.log("Seed complete. Admin: admin@mundial2026.local / admin123");
  console.log("Invite codes:", codes.join(", "));
}

main().catch(console.error).finally(() => prisma.$disconnect());
```

- [ ] **Step 2: Run the seed**

```bash
cd mundial-2026
npm run db:seed
```

Expected output:
```
Seed complete. Admin: admin@mundial2026.local / admin123
Invite codes: AMIGOS2026, MUNDIAL26, QUINIELA1, QUINIELA2, QUINIELA3
```

- [ ] **Step 3: Commit**

```bash
git add prisma/seed.ts
git commit -m "feat: add seed script with admin user and invite codes"
```

---

## Task 17: Integration tests

**Files:**
- Create: `mundial-2026/tests/integration/predicciones.test.ts`
- Create: `mundial-2026/tests/integration/ranking.test.ts`

> **Note:** Integration tests hit the real SQLite DB configured via `DATABASE_URL=file:./test.db` in `.env.test`.

- [ ] **Step 1: Create .env.test**

```
DATABASE_URL=file:./test.db
AUTH_SECRET=test-secret-for-tests-only
FOOTBALL_DATA_API_KEY=dummy
FOOTBALL_DATA_COMPETITION_ID=2000
```

- [ ] **Step 2: Update vitest.config.ts to load .env.test**

`mundial-2026/vitest.config.ts`:
```typescript
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { DATABASE_URL: "file:./test.db" },
    setupFiles: ["tests/setup.ts"],
  },
});
```

- [ ] **Step 3: Create test setup file**

`mundial-2026/tests/setup.ts`:
```typescript
import { prisma } from "@/lib/db";
import { execSync } from "child_process";
import { afterAll, beforeAll } from "vitest";

beforeAll(() => {
  process.env.DATABASE_URL = "file:./test.db";
  execSync("npx prisma db push --force-reset", { env: { ...process.env, DATABASE_URL: "file:./test.db" } });
});

afterAll(async () => {
  await prisma.$disconnect();
});
```

- [ ] **Step 4: Write predicciones integration test**

`mundial-2026/tests/integration/predicciones.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

async function createTestUser(email: string) {
  return prisma.user.create({
    data: { name: "Test", email, password: await bcrypt.hash("pass", 1), role: "USER" },
  });
}

async function createTestPartido(fechaHora: Date) {
  return prisma.partido.create({
    data: { externalId: `ext-${Date.now()}`, equipoLocal: "España", equipoVisita: "Francia", fase: "Grupo", fechaHora },
  });
}

describe("Predicciones API logic", () => {
  beforeEach(async () => {
    await prisma.prediccion.deleteMany();
    await prisma.partido.deleteMany();
    await prisma.user.deleteMany();
  });

  it("allows prediction when match is in the future", async () => {
    const user = await createTestUser("u1@test.com");
    const futureDate = new Date(Date.now() + 3_600_000);
    const partido = await createTestPartido(futureDate);

    const pred = await prisma.prediccion.create({
      data: { userId: user.id, partidoId: partido.id, golesLocal: 2, golesVisita: 1 },
    });
    expect(pred.golesLocal).toBe(2);
  });

  it("enforces unique constraint: one prediction per user per match", async () => {
    const user = await createTestUser("u2@test.com");
    const partido = await createTestPartido(new Date(Date.now() + 3_600_000));

    await prisma.prediccion.create({
      data: { userId: user.id, partidoId: partido.id, golesLocal: 1, golesVisita: 0 },
    });

    await expect(
      prisma.prediccion.create({
        data: { userId: user.id, partidoId: partido.id, golesLocal: 2, golesVisita: 2 },
      })
    ).rejects.toThrow();
  });
});
```

- [ ] **Step 5: Write ranking integration test**

`mundial-2026/tests/integration/ranking.test.ts`:
```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/db";
import { calculatePoints } from "@/lib/scoring";
import bcrypt from "bcryptjs";

describe("Ranking calculation", () => {
  beforeEach(async () => {
    await prisma.prediccion.deleteMany();
    await prisma.partido.deleteMany();
    await prisma.user.deleteMany();
  });

  it("sums points correctly across multiple matches", async () => {
    const user = await prisma.user.create({
      data: { name: "Juan", email: "juan@test.com", password: await bcrypt.hash("x", 1) },
    });

    const p1 = await prisma.partido.create({
      data: { externalId: "e1", equipoLocal: "A", equipoVisita: "B", fase: "Grupo", fechaHora: new Date(Date.now() - 1000), golesLocal: 2, golesVisita: 1, estado: "FINALIZADO" },
    });
    const p2 = await prisma.partido.create({
      data: { externalId: "e2", equipoLocal: "C", equipoVisita: "D", fase: "Grupo", fechaHora: new Date(Date.now() - 1000), golesLocal: 0, golesVisita: 0, estado: "FINALIZADO" },
    });

    await prisma.prediccion.createMany({
      data: [
        { userId: user.id, partidoId: p1.id, golesLocal: 2, golesVisita: 1, puntos: calculatePoints({ golesLocal: 2, golesVisita: 1 }, { golesLocal: 2, golesVisita: 1 }) }, // 3pts
        { userId: user.id, partidoId: p2.id, golesLocal: 1, golesVisita: 0, puntos: calculatePoints({ golesLocal: 1, golesVisita: 0 }, { golesLocal: 0, golesVisita: 0 }) }, // 0pts
      ],
    });

    const result = await prisma.user.findUnique({
      where: { id: user.id },
      select: { predicciones: { select: { puntos: true } } },
    });
    const total = result!.predicciones.reduce((s, p) => s + (p.puntos ?? 0), 0);
    expect(total).toBe(3);
  });
});
```

- [ ] **Step 6: Run integration tests**

```bash
npm test -- tests/integration/
```

Expected: all integration tests pass.

- [ ] **Step 7: Commit**

```bash
git add tests/ vitest.config.ts
git commit -m "test: add integration tests for predicciones and ranking"
```

---

## Task 18: E2E test with Playwright

**Files:**
- Create: `mundial-2026/playwright.config.ts`
- Create: `mundial-2026/tests/e2e/predictions-flow.spec.ts`

- [ ] **Step 1: Create Playwright config**

`mundial-2026/playwright.config.ts`:
```typescript
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
```

- [ ] **Step 2: Write E2E test**

`mundial-2026/tests/e2e/predictions-flow.spec.ts`:
```typescript
import { test, expect } from "@playwright/test";
import { prisma } from "../../src/lib/db";
import bcrypt from "bcryptjs";

test.beforeAll(async () => {
  // Seed a test user and invite code
  await prisma.codigoInvitacion.upsert({
    where: { codigo: "E2E_CODE" },
    create: { codigo: "E2E_CODE" },
    update: { usado: false },
  });
  await prisma.partido.upsert({
    where: { externalId: "e2e-match-1" },
    create: {
      externalId: "e2e-match-1",
      equipoLocal: "España",
      equipoVisita: "México",
      fase: "Grupo A",
      fechaHora: new Date(Date.now() + 7_200_000),
    },
    update: {},
  });
});

test("full prediction flow: register → login → predict → see ranking", async ({ page }) => {
  // Register
  await page.goto("/register");
  await page.fill('[name="name"]', "E2E User");
  await page.fill('[name="email"]', "e2e@test.com");
  await page.fill('[name="password"]', "securepass1");
  await page.fill('[name="codigoInvitacion"]', "E2E_CODE");
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/login/);

  // Login
  await page.fill('[name="email"]', "e2e@test.com");
  await page.fill('[name="password"]', "securepass1");
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/dashboard/);

  // Go to partidos
  await page.click('a[href="/partidos"]');
  await expect(page.locator("text=España")).toBeVisible();

  // Click match and predict
  await page.click("text=España");
  await expect(page.locator("text=Tu predicción")).toBeVisible();
  await page.click('button:has-text("+"):nth-of-type(1)'); // increment local goals
  await page.click('button:has-text("Guardar predicción")');
  await expect(page.locator("text=Predicción guardada")).toBeVisible();

  // Go to dashboard and verify user appears in ranking
  await page.click('a[href="/dashboard"]');
  await expect(page.locator("text=E2E User")).toBeVisible();
});
```

- [ ] **Step 3: Install Playwright browsers**

```bash
npx playwright install chromium
```

- [ ] **Step 4: Run E2E tests (with dev server running)**

```bash
npm run dev &
npm run test:e2e
```

Expected: 1 test passed.

- [ ] **Step 5: Commit**

```bash
git add playwright.config.ts tests/e2e/
git commit -m "test: add E2E test for full prediction flow"
```

---

## Task 19: Verify full build

- [ ] **Step 1: Run all unit + integration tests**

```bash
cd mundial-2026
npm test
```

Expected: all tests pass.

- [ ] **Step 2: Run TypeScript compiler check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Build for production**

```bash
npm run build
```

Expected: build completes without errors.

- [ ] **Step 4: Final commit**

```bash
git add .
git commit -m "chore: verify full build and test suite passes"
```
