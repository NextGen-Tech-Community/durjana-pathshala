# Durjana Pathshala – দূর্জনা পাঠশালা (Digital Library)

A full-stack Bangla & English Web Digital Library featuring Online PDF Reading, Chunked PDF Uploads, Monthly Subscriptions (default **৳20/month**), Audiobooks, Podcasts, User Portal, and a complete Admin Panel.

## Key Features
- **Public Library (Bilingual বাংলা / EN)**: Editorial homepage, book catalog with search/filter/sort & grid/list views, categories, book details, reader reviews, and book request form.
- **Immersive PDF.js Reader (`/reader/[bookId]`)**: Page navigation, page jump, zoom, rotation, night mode, fullscreen, in-PDF text search, cloud bookmarks, page-wise personal notes, automatic reading progress sync, and permission-based PDF download.
- **Monthly Subscription & Payment System (`/pricing`)**:
  - Default **Monthly Reader Pass (৳20 / 30 days)**, Quarterly (৳55), and Annual (৳199) plans — fully editable in Admin.
  - **Dual Payment Architecture**: Manual **bKash / Nagad** Send Money + TrxID submission with 1-click Admin verification, **SSLCommerz / bKash Merchant Gateway API** with server-to-server webhook verification (`/api/v1/payments/webhook`), and an optional Instant Demo Test Mode.
- **Audiobooks & Podcasts (`/audiobooks`, `/podcasts`)**: Custom HTML5 audio player with seek bar, speed control (`0.5x`–`2x`), sleep timer (`5`–`60 min`), auto-next episode, playlist queue, podcast follow, and offline download.
- **Admin Panel (`/admin`)**:
  - **Chunked PDF Upload** (up to 60MB, Vercel-compatible 1.5MB chunks stored persistently in Neon PostgreSQL) with automatic PDF page counting.
  - Cover & Audio file uploads, Free vs Premium access toggle, Payment TrxID approval queue, Plan price editor, User role/access & 30-day manual Pro grant, Book requests, Analytics charts, and Site/Payment Settings.

## Tech Stack
- **Framework**: Next.js (App Router, TypeScript)
- **Database**: Neon PostgreSQL + Prisma ORM
- **Styling**: Tailwind CSS + Warm Literary Editorial theme (`Hind Siliguri`, `Noto Serif Bengali`, `Fraunces`)
- **PDF & Audio**: `pdfjs-dist`, `pdf-lib`, HTML5 Audio API
- **Charts**: Recharts

## Environment Variables
```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
AUTH_SECRET="your-32-char-secret"
NEXT_PUBLIC_APP_URL="https://your-domain.vercel.app"
# Optional SSLCommerz Merchant API (for live/sandbox gateway redirect)
SSLCOMMERZ_STORE_ID=""
SSLCOMMERZ_STORE_PASSWD=""
```

## Demo Accounts (Seeded)
- **Admin**: `admin@durjanapathshala.com` / `Admin@123`
- **Active Pro Reader**: `reader@durjanapathshala.com` / `Reader@123`
- **Free Reader**: `free@durjanapathshala.com` / `Reader@123`
