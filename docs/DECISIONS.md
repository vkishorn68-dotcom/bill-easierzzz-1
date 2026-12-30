# Architecture & Design Decisions

## Current Build (Interactive Web App + Gemini AI Backend)
- **Framework**: React 19 + Vite + TypeScript + Tailwind CSS v4 with Express backend (`server.ts`).
- **Visual System**: Exact Stitch tokens (`#12355B` navy primary, `#F2A900` amber upload CTA, `#F7F8FA` background, `#FFFFFF` surface, `#101828` text, `#475467` muted, `#1B7F3B` green, `#8A5A00` on `#FFF4D6` warning, `#B42318` red), `Plus Jakarta Sans` + `Noto Sans Tamil` + `IBM Plex Mono` with tabular numerals.
- **Persistence**: Client state (records, bills, payments, customers, projects, vehicles, operators, settings, admin limits) persists automatically in `localStorage`.
- **AI Notebook Reading**: `POST /api/scan-notebook` calls Gemini (`gemini-helium`) via the `@google/genai` Interactions API on the server with structured JSON output and `store: false`. The client never touches `GEMINI_API_KEY`.
- **Billing Math**: `src/billing.ts` implements integer-paise arithmetic (`roundHalfUp`), overnight shifts, hourly rounding (`none` / `15m` / `30m`), extra expenses, optional tax, and rupee round-off.
- **Exports**: Real `.xlsx` Excel generation via `xlsx` and printable bilingual A4 PDF / Project Summary via print-optimized CSS (`window.print()`).

## Not Yet Connected to External Paid Services
- **Supabase PostgreSQL + Auth + Storage (RLS)**: Currently replaced by browser `localStorage` so every screen and workflow runs immediately without setup.
- **WhatsApp Cloud API (Meta)**: Settings includes all 6 message templates and linking/unlinking UX; live webhook delivery requires Meta Business Verification and a dedicated phone number.
- **AI Accuracy Verification**: Must be measured on 20 initial real handwritten pages and 100+ before public launch (target ≥90% on date/time/money fields, <2% wrong-but-marked-clear).
