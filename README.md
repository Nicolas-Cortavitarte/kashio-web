# Kashio Web

Modern e-commerce storefront and internal operations panel for **Kashio**, an apparel and sneakers store based in Lima, Peru. Built as part of **SouCode**.

## Overview

Kashio Web delivers the full retail workflow in a single Next.js application: a fast public catalog with variant selection and order tracking for customers, alongside a role-based admin panel covering categories, products, inventory movements, cash register shifts, orders, and team access.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components)
- **UI:** React 19, TypeScript (strict), Tailwind CSS v4
- **Maps:** Leaflet + OpenStreetMap (Nominatim geocoding)
- **Backend Integration:** NestJS REST API (`/api/v1`) via Next.js `rewrites`

## Key Features

### Storefront
- **Editorial Catalog (`/`):** real-time search, category filtering, live size selector chips, dynamic variant pricing, and direct add-to-bag actions.
- **Product Detail (`/products/[slug]`):** image gallery with thumbnails, color/size pickers, stock indicators, and effective pricing.
- **Shopping Bag:** cross-tab synced drawer built with `useSyncExternalStore`.
- **Checkout (`/checkout`):** Peruvian mobile validation, store pickup or Lima delivery with an interactive map picker, 5 payment methods (`Yape`, `Plin`, `Cash`, `Bank Transfer`, `POS`), and one-click **WhatsApp** order summary.
- **Order Tracking (`/track`):** status progress view by order code and phone number.

### Operations Panel (`/admin`)
- **Role-Based Auth (`/login`):** `HttpOnly` cookie authentication with safe redirect handling and full client-state cleanup on sign-out (`ADMIN` & `SELLER` roles).
- **Catalog Management:** categories CRUD, paginated products with profit margin calculation, HTTPS image galleries, and variants with automatic SKU generation.
- **Inventory:** low-stock alerts, paginated movement history, and manual adjustments (`ADMIN`).
- **Cash Registers:** shift open/close with live cash-difference calculation and sales breakdown by payment method.
- **Orders:** multi-filter management, confirm/deliver/cancel lifecycle synced with stock and cash registers, and direct WhatsApp customer outreach.
- **Team:** staff directory and account creation (`ADMIN`).

## Engineering Highlights

- **First-party cookie proxy:** Next.js `rewrites` forward `/api/v1/*` to a server-only `API_ORIGIN`, keeping `HttpOnly` cookies first-party across separate frontend/backend domains (Vercel + Render) without exposing tokens to `localStorage`.
- **Server-trusted commerce:** pricing, shipping costs, order totals, stock updates, and role authorization are always enforced server-side.
- **Modular feature architecture:** domain-separated modules (`features/*`) with shared validation, currency (`PEN`), and timezone (`America/Lima`) utilities.

## Getting Started

```bash
npm install
cp .env.example .env   # Set API_ORIGIN=http://localhost:3000
npm run dev            # Runs at http://localhost:3001
```

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Development server on port `3001` |
| `npm run build` | Production build |
| `npm run start` | Serve production build on port `3001` |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | TypeScript type check |
