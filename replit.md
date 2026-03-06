# SafeBand — Emergency Safety Bracelet App

## Overview
A companion mobile app for an ESP32-based safety bracelet. The app manages BLE connection, SOS alerts, emergency contacts, and location sharing.

## Architecture

### Frontend (Expo React Native)
- **Framework**: Expo SDK 54 with Expo Router (file-based routing)
- **State**: React Context (`context/AppContext.tsx`) for global app state
- **Data fetching**: React Query + custom `apiRequest` from `lib/query-client.ts`
- **Storage**: Backend API (in-memory on server)

### Backend (Node.js + Express)
- **Port**: 5000
- **Storage**: In-memory (`server/storage.ts`) — no database
- **API Prefix**: `/api`

## Key Files
- `app/_layout.tsx` — Root layout with AppProvider, QueryClient, fonts
- `app/(tabs)/_layout.tsx` — Tab bar (NativeTabs on iOS 26+, classic Tabs otherwise)
- `app/(tabs)/index.tsx` — Dashboard with BLE status, animated SOS button
- `app/(tabs)/contacts.tsx` — Emergency contacts management
- `app/(tabs)/history.tsx` — SOS event history
- `app/(tabs)/settings.tsx` — Device name, SMS template, BLE toggle
- `app/sos.tsx` — Full-screen SOS alert modal
- `app/contact-form.tsx` — Add/edit contact form modal
- `context/AppContext.tsx` — Global state: BLE, contacts, SOS events, settings
- `server/storage.ts` — In-memory storage class
- `server/routes.ts` — REST API routes
- `shared/schema.ts` — Shared TypeScript types

## API Routes
- `GET/POST /api/contacts` — List/create contacts
- `PUT/DELETE /api/contacts/:id` — Update/delete contact
- `GET /api/sos/history` — List SOS events
- `POST /api/sos` — Create SOS event (with lat/lng)
- `POST /api/sos/:id/resolve` — Mark SOS resolved
- `DELETE /api/sos/:id` — Delete SOS record
- `GET/PUT /api/settings` — Get/update device settings

## Design
- Dark theme: `#0A0A0F` background, `#E8294E` accent (crimson red)
- Font: Inter (400, 500, 600, 700)
- Icon sets: `@expo/vector-icons` (Ionicons)

## BLE Note
Real Bluetooth Low Energy requires a native development build (not Expo Go). The BLE scanner UI is fully implemented and simulates connect/scan/disconnect states. To wire up real BLE: replace `startScan` and `disconnect` in `AppContext.tsx` with `react-native-ble-plx` calls in a custom native build.

## Workflows
- **Start Backend**: `npm run server:dev` (Express on port 5000)
- **Start Frontend**: `npm run expo:dev` (Metro/Expo on port 8081)
