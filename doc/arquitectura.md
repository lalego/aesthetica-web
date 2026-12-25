# Arquitectura del proyecto — Estudio AestheticA

## Visión general

Ecosistema completo para la gestión de la clínica compuesto por tres aplicaciones que conviven en un monorepo. Comparten tipos TypeScript, configuración de clínica y lógica de negocio a través de paquetes internos.

```
aesthetica-web/                    ← raíz del monorepo
├── apps/
│   ├── web/                       ← Landing pública        → Cloudflare Pages
│   ├── admin/                     ← Panel de gestión       → Vercel
│   └── mobile/                    ← App Android/iOS (Fase 3) → Play Store / App Store
├── packages/
│   ├── shared/                    ← Tipos TS + config clínica
│   └── ui/                        ← Componentes cross-platform (Fase 3)
├── turbo.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── package.json
```

---

## Stack tecnológico

| Capa | Tecnología | Justificación |
|---|---|---|
| Monorepo | Turborepo + pnpm workspaces | Builds incrementales, caché compartida, workspace links |
| Landing (web) | Vite + React 18 + TypeScript | Ya existente, rápido para sitio estático |
| Admin (back+front) | Next.js 14 App Router | Full-stack en un solo proyecto: UI + API Routes |
| Admin UI | shadcn/ui + Tailwind | Componentes accesibles, sin lock-in, customizables |
| Base de datos | Supabase (PostgreSQL) | BaaS gratuito: DB + Auth + REST API auto-generada |
| Autenticación | Supabase Auth | SSO para el staff del admin |
| Deploy web | Cloudflare Pages | CDN global, free tier, auto-deploy desde main |
| Deploy admin | Vercel | Soporte nativo Next.js, serverless functions incluidas |
| Mobile (Fase 3) | Expo (React Native) | Comparte lógica con web, build para Android e iOS |

---

## Aplicaciones

### apps/web — Landing pública

Marketing site de la clínica. Sin autenticación.

**Deploy:** Cloudflare Pages
- Build command: `pnpm turbo build --filter=@aesthetica/web`
- Build output: `apps/web/dist`
- Variables de entorno: `NODE_VERSION=22.22.2`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

**Estructura interna:**
```
apps/web/src/
├── components/
│   ├── layout/         Navbar, Footer
│   └── sections/       HeroSection, TreatmentsSection, AboutSection,
│                       BookingSection, ContactSection
├── config/
│   └── clinic.ts       Re-exporta desde @aesthetica/shared
├── hooks/
│   └── useTreatments.ts
├── lib/
│   ├── supabase.ts
│   └── utils.ts        cn() helper
├── pages/
│   └── Home.tsx
├── services/
│   ├── treatmentService.ts   Supabase + MOCK_TREATMENTS fallback
│   └── bookingService.ts     upsert patients + insert appointments
└── types/
    └── index.ts              Re-exporta desde @aesthetica/shared
```

**Flujo de entrada:** `main.tsx` → `QueryClientProvider` → `App.tsx` → `Home.tsx`

**Secciones de la página (orden):**
```
Navbar → Hero → Tratamientos → Quiénes somos → Cita (#agendar) → Contacto → Footer
```

---

### apps/admin — Panel de gestión

Panel interno para el personal de la clínica. Requiere autenticación.

**Deploy:** Vercel
- Root directory: `apps/admin`
- Framework: Next.js (auto-detectado)
- Variables de entorno: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `NEXTAUTH_SECRET`

**Módulos planificados:**

| Módulo | Ruta | Descripción |
|---|---|---|
| Dashboard | `/` | Resumen del día: citas, pacientes nuevos |
| Agenda | `/citas` | Calendario, crear/ver/cancelar citas |
| Pacientes | `/pacientes` | Lista, ficha individual, historial |
| Tratamientos | `/tratamientos` | CRUD: nombre, precio, duración, categoría |
| Facturación | `/facturas` | ✅ Listado, alta libre o desde cita completada, PDF con la plantilla de PdfFormFiller (2026-10-17) — ver CLAUDE.md → "Facturación" |

**API Routes (backend):**
```
apps/admin/app/api/
├── appointments/route.ts
├── patients/route.ts
├── treatments/route.ts
└── invoices/route.ts
```

Todas las rutas de API usan el **Supabase server client** (con service role key, nunca expuesta al cliente).

---

### packages/shared — Paquete compartido

Fuente única de verdad para datos y tipos que usan múltiples apps.

```
packages/shared/src/
├── clinic.ts    CLINIC config (nombre, dirección, teléfono, horarios, redes)
├── types.ts     Treatment, TreatmentCategory interfaces
└── index.ts     barrel export
```

**Uso en cualquier app:**
```typescript
import { CLINIC, Treatment, TreatmentCategory } from '@aesthetica/shared'
```

**Regla:** Nunca hardcodear datos de la clínica en un componente. Siempre importar desde `@aesthetica/shared`.

---

### apps/mobile — App móvil (Fase 3)

App para pacientes (Android + iOS) construida con Expo.

**Qué reutiliza de packages/shared:**
- ✅ Tipos TypeScript (`Treatment`, `TreatmentCategory`)
- ✅ Config de la clínica (`CLINIC`)
- ✅ Lógica de negocio pura (validaciones Zod, helpers de fecha)
- ✅ Llamadas a la API del admin (`apps/admin/app/api/*`)

**Qué NO puede reutilizar:**
- ❌ Componentes React DOM / Tailwind (web-only)
- ❌ Componentes shadcn/ui

Para la UI, `packages/ui/` en Fase 3 usará **NativeWind** (Tailwind para React Native).

---

## Base de datos — Supabase

### Tablas

```
treatments          id, name, category, description, duration_min, price_eur, is_active, image_url
patients            id, full_name, email (opcional), phone, gdpr_consent, tax_id, address, postal_code, updated_at
specialists         id, name, bio, image_url
appointments        id, patient_id, treatment_id, specialist_id, scheduled_at, duration_min, status, notes
treatment_history   id, patient_id, treatment_id, performed_at, notes, specialist_id
invoices            id, number, series, seq, issued_on, patient_id, appointment_id, customer_* (snapshot), payment_method, observations, tax_rate, subtotal, tax, total
invoice_items       id, invoice_id, position (1-3), description, amount (IVA incl.), treatment_id
```

RLS habilitado en todas las tablas.

### Clientes Supabase

| App | Tipo de cliente | Key usada |
|---|---|---|
| apps/web | Browser client | `anon key` (expuesta, restringida por RLS) |
| apps/admin (UI) | Browser client | `anon key` |
| apps/admin (API Routes) | Server client | `service_role key` (solo en servidor) |

---

## Convenciones de código

**Imports de path:**
- `@/*` → `src/*` dentro de cada app
- `@aesthetica/shared` → `packages/shared/src/index.ts`

**Styling:** Tailwind utility classes. `cn()` de `@/lib/utils` para clases condicionales.

**Iconos:** `lucide-react` únicamente.

**TypeScript:** strict mode. Props con interfaces explícitas.

**RGPD:** Todos los formularios con checkbox explícito referenciando RGPD (UE) 2016/679 y LOPDGDD.

---

## Migración — historial

### Lo que se hizo (2026-06-27)

El proyecto original `aesthetica-web` (Vite + React) fue convertido en la raíz del monorepo sin perder el historial git.

**Cambios estructurales:**
- `src/` → `apps/web/src/`
- `public/` → `apps/web/public/`
- Archivos de config (`vite.config.ts`, `tsconfig.json`, etc.) → `apps/web/`
- `package.json` raíz reemplazado por workspace root
- `pnpm-workspace.yaml` + `turbo.json` + `tsconfig.base.json` añadidos a raíz

**Paquete shared creado:**
- `packages/shared/src/types.ts` ← `src/types/index.ts`
- `packages/shared/src/clinic.ts` ← `src/config/clinic.ts`
- `apps/web/src/types/index.ts` y `apps/web/src/config/clinic.ts` convertidos en re-exports de `@aesthetica/shared`

### Hecho (pasos 1-7 completados)

Pasos 1-6 (pnpm, lockfile, workspace, landing verificada, admin creado con Next.js 14, shadcn/ui inicializado) completados durante la migración inicial.

Paso 7 completado el **2026-08-21**, con retraso: el build de Cloudflare Pages llevaba desactualizado desde la migración (`npm run build` / `dist`, sin reflejar el monorepo), lo que rompió el auto-deploy en silencio durante ~1 mes. Corregido en el dashboard de Cloudflare (cuenta `Lalego@gmail.com`, login vía GitHub — ver `doc/entorno-desarrollo-estado.md` para el detalle completo):
```
Build command:        pnpm turbo build --filter=@aesthetica/web
Build output dir:     apps/web/dist
NODE_VERSION:         22.22.2
```
Además hizo falta un `.npmrc` con `hoist=false` en la raíz para evitar que pnpm mezclara `@types/react` de `apps/web` (v18) y `apps/admin` (v19) — ver detalle en `doc/entorno-desarrollo-estado.md`.

### Pendiente

- [x] (2026-10-20) Variables de entorno reales de Supabase: Cloudflare Pages y Vercel tienen las de producción, y los `.env.local` de web y admin apuntan al Supabase local.
- [x] (2026-10-20) `apps/admin` está conectado a Vercel: proyecto `aesthetica-web-admin` (team `aesthetica1`), que despliega en cada push a `main`.
- [x] Módulos de `apps/admin` (Citas, Pacientes, Tratamientos, Usuarios, Facturación) conectados a Supabase real con auth de staff. No se usan API Routes sino Server Components + Server Actions (más un Route Handler para el PDF de facturas) — ver CLAUDE.md.

---

## Roadmap

Lo publicado en cada versión está en [`CHANGELOG.md`](../CHANGELOG.md).

| Fase | Contenido |
|---|---|
| ✅ Fase 1 | Landing pública (web), desplegada en Cloudflare Pages con auto-deploy verificado (2026-08-21). Ampliada en la v1.0.0 (2026-10-20) con páginas de tratamientos, versión en inglés y SEO. |
| ✅ Fase 2 | Panel admin con Supabase real y acceso del personal: citas, pacientes, tratamientos, usuarios, agenda y facturación (v0.3.0 a v0.5.0). |
| ⬜ Fase 3 | App móvil Expo (Android) + packages/ui NativeWind |
| 🔄 Fase 4 | ✅ Dominio personalizado `aestheticavanzada.com` y correo `info@` (2026-10-19). ⬜ Panel de pacientes y notificaciones. |
