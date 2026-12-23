# Dukaan Manager — Complete Project Guide & Update Runbook

> **Purpose:** Single source of truth for this codebase, architecture, UI conventions, release workflow, and version history. Read this file first before making any changes.

---

## 1. Quick Project Facts

- **App Name:** Dukaan Manager (Mobile Repair Shop Management PWA + Android + Desktop)
- **Current Version:** `1.1.9` (Android `versionCode`: `11`, SW Cache: `dukaan-manager-v13`)
- **Live Web App:** https://dukaan-manager-6c75b.web.app
- **Firebase Project ID:** `dukaan-manager-6c75b`
- **GitHub Repository:** `https://github.com/creatorboss-design/dukaan-manager.git`
- **Stack:** React 19, Vite 8 (`vite.config.js`), Tailwind CSS v4 (`@tailwindcss/vite`), React Router 7, Firebase 12 (Auth + Firestore persistent cache), Capacitor 8 (Android), Electron 43 + Electron Forge 7, `jspdf` + `jspdf-autotable`, `html5-qrcode`, `papaparse`, `lucide-react`, `oxlint`.

---

## 2. File & Responsibility Map (Where to Edit What)

### Root & Config
| File | What it controls |
|------|------------------|
| `package.json` | App `"version"`, dependencies, npm scripts (`dev`, `build`, `lint`, `package`, `make`, `build:android`) |
| `vite.config.js` | Vite + Tailwind v4 + manual Rollup/Rolldown chunks (`firebase`, `pdf`, `scanner`) |
| `firebase.json` | Firebase Hosting (`dist/`), SPA rewrite, asset cache headers, `no-cache` for `sw.js` |
| `firestore.rules` | Role & shop-scoped Firestore security rules (`owner`, `staff`, `pending`, `app_config`) |
| `storage.rules` | Firebase Storage rules (`/invoices/{userId}/{fileName}`) |
| `capacitor.config.json` | Capacitor `appId` (`com.dukaan.manager`), `appName`, `webDir: "dist"` |
| `forge.config.cjs` | Electron Forge packager + Squirrel (Windows), `.deb`/`.zip` (Linux), GitHub publisher |
| `.github/workflows/release.yml` | GitHub Actions workflow triggered on `v*` tags (builds Windows `.exe`, Linux `.deb`/`.zip`, signed Android `.apk`) |
| `index.html` | Fonts (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`), `theme-color` (`#EAE3FF`), SW registration |
| `public/manifest.json` | PWA metadata, icons, `theme_color` (`#EAE3FF`), `background_color` (`#1F124C`) |
| `public/sw.js` | Service Worker network-first cache (`CACHE_NAME` must be bumped on every web deploy) |

### Core App, Routing & Contexts
| File | What it controls |
|------|------------------|
| `src/main.jsx` | React root mount |
| `src/App.jsx` | Providers, `BrowserRouter` (or `HashRouter` in Electron), `ProtectedRoute` (browser-enforced; guest-browseable in downloadable apps), `RootRoute`, lazy routes, `BackButtonHandler`, `UpdateBanner`, `LoginModal` |
| `src/index.css` | Tailwind v4 `@theme` color/font tokens, `.bg-violet-hero`, GPU animations (`sheetEnter`, `modalSheetUp`, `cardReveal`, `popIn`, `floatSlow`), `.cv-auto` |
| `src/firebase/config.js` | Firebase init + `persistentLocalCache` + `persistentMultipleTabManager` |
| `src/contexts/AuthContext.jsx` | `user`, `userProfile`, `isOwner`, `login`, `registerOwner`, `registerStaff`, `resetPassword`, `logout`, `loginModalOpen`, `openLoginModal`, `closeLoginModal`, `requireAuth` |
| `src/contexts/AppContext.jsx` | Language (`en`/`hi`/`ur` + `documentElement.dir` RTL/LTR via `setLanguage`/`toggleLang`), `shopSettings` synced with `shops/{shopId}` (falls back to defaults when logged out) |
| `src/contexts/ToastContext.jsx` | Toast queue rendered at `z-[120]` above `BottomNav` and `Modal` |

### Hooks & Utilities
| File | What it controls |
|------|------------------|
| `src/hooks/useFirestore.js` | `useCollection(name, constraints, deps, { enabled })` — shop-scoped `onSnapshot` (silently disabled with no error when `!user`), auto-adds `createdByUid`/`createdByName`/`createdAt` and `updatedByUid`/`updatedByName`/`updatedAt`, strips `id` on write |
| `src/hooks/useAppUpdateCheck.js` | Checks `app_config/latest_release` in Firestore (`versionCode` on Android, `isNewerVersion` vs `WEB_VERSION` on Web, skips Electron via `isElectronApp()`) |
| `src/hooks/useModalBackStack.js` | Modal stack for Android hardware back button |
| `src/hooks/useNavigationHistory.js` | Route stack for Android hardware back button |
| `src/utils/platform.js` | `isElectronApp()` and `isDownloadableApp()` (`Capacitor.isNativePlatform() \|\| isElectronApp()`) — distinguishes native/desktop apps from web browsers |
| `src/utils/prefetchRoutes.js` | Route dynamic importers + `prefetchRoute` / `prefetchCoreRoutes` |
| `src/utils/appUpdate.js` | Android APK downloader + `@m430/capacitor-app-install` installer |
| `src/utils/cloudinary.js` | Unsigned Cloudinary PDF upload (`cloud_name: hxqxp0xx`, `upload_preset: invoices_unsigned`) — used to stay on Firebase free Spark plan |
| `src/utils/generatePDF.js` | `jspdf` repair/GST invoice generator (dynamically imported in `Repairs.jsx`) |
| `src/utils/exportCSV.js` | `papaparse` CSV exporter |
| `src/utils/formatCurrency.js` | `formatINR` (`₹` with `en-IN` grouping) |
| `src/utils/friendlyError.js` | Maps Firebase auth/firestore error codes to readable messages |
| `src/utils/openExternal.js` | Opens links via Capacitor `Browser` on Android or `window.open` on Web/Electron |
| `src/utils/shopCode.js` | Collision-checked 6-character shop code generator |
| `src/utils/translations.js` | Complete `en` / `hi` / `ur` dictionary (`LANGUAGES`, `t(key, lang)`, `tl(value, lang)` for display-translating Firestore enums without mutating DB values) |
| `src/utils/validation.js` | `toPositiveNumber(value, fieldName, { allowZero })` |
| `src/utils/whatsapp.js` | `buildWhatsAppLink(phone, message)` (`wa.me` with default `+91` for 10-digit numbers) |

### Layout, Shared & Landing Components
| File | What it controls |
|------|------------------|
| `src/components/layout/PageWrapper.jsx` | Soft lavender `#EAE3FF` frame + curved white `#FFFFFF` sheet (`min-h-dvh`, `overflow-x-clip`, `animate-sheet-enter`) |
| `src/components/layout/Header.jsx` | Sticky lavender header, avatar on Dashboard / RTL-aware Back `<` on sub-pages, 3-language cycler (`EN`/`हिं`/`ار`), guest Login CTA, Quick-Jump Menu (`≡`) to all modules |
| `src/components/layout/BottomNav.jsx` | Floating dark-plum pill dock (`Dashboard`, `Repairs`, `Inventory`, `Cashbook`, `Team` [owner], `Settings`) |
| `src/components/auth/AuthFormCard.jsx` | Shared Login / Owner Signup / Staff Signup / Forgot Password form card used by both `Login.jsx` and `LoginModal.jsx` |
| `src/components/shared/Modal.jsx` | **Portaled to `document.body`** (`createPortal`, configurable `zClass` defaulting to `z-[100]`, `max-h-[88dvh]`, centered, body scroll lock) |
| `src/components/shared/LoginModal.jsx` | **Stacked above forms (`z-[120]`)** via `Modal.jsx`; triggered by `requireAuth()` when a guest tries to save/modify data or taps Login |
| `src/components/inventory/BarcodeScanner.jsx` | **Portaled to `document.body`** (`createPortal`, `z-[110]`, lazy-loaded in `Inventory.jsx`) |
| `src/components/shared/UpdateBanner.jsx` | Top update bar + modal popup; clears SW caches before reload on Web, downloads/installs APK on Android |
| `src/components/shared/BigButton.jsx`, `Input.jsx`, `Select.jsx`, `ConfirmDialog.jsx`, `StatusBadge.jsx`, `Skeleton.jsx`, `Toast.jsx`, `OfflineBanner.jsx`, `ErrorBoundary.jsx`, `BackButtonHandler.jsx` | Shared UI primitives (translated via `t()` / `tl()`) |
| `src/components/landing/*` | Marketing page sections rendered only in web browsers (`Navbar`, `Hero`, `TrustStrip`, `FeaturesGrid`, `ScreenshotsGallery`, `HowItWorks`, `FreeForever`, `Footer`) |

### Pages (`src/pages/`)
| Route | File | Access | Purpose |
|-------|------|--------|---------|
| `/` | `Landing.jsx` | Browser Public | Marketing page in web browsers; **bypassed directly to `/dashboard` inside downloadable apps** (`isDownloadableApp()`) |
| `/download` | `Download.jsx` | Browser Public | Auto-fetches latest `.exe`, `.deb`, `.apk` from GitHub Releases API (redirects to `/dashboard` in downloadable apps) |
| `/login` | `Login.jsx` | Public | Full-page auth screen wrapping `AuthFormCard.jsx` |
| *(in-place)* | `PendingApproval.jsx` | Pending | Shown while `role === "pending"` |
| *(in-place)* | `AccountRecovery.jsx` | No profile | Re-link via Shop Code or create a new shop |
| `/dashboard` | `Dashboard.jsx` | Open in App / Member on Web | Stats, Ready pulse, Owner Today's Income + Analytics/Sales shortcuts, Quick Actions, Warranty Reminders, Analytics |
| `/repairs` | `Repairs.jsx` | Open in App / Member on Web | 6-stage repair pipeline, repeat-issue check, PDF invoice, Cloudinary upload, WhatsApp Notify (`requireAuth()` before saves/status/delete/upload) |
| `/inventory` | `Inventory.jsx` | Open in App / Member on Web | 2-col item grid, scan-to-sell, atomic `runTransaction` sale -> `inventory_sales` + `cashbook`, low-stock supplier WhatsApp reorder (`requireAuth()` before saves/sales/delete) |
| `/phones` | `Phones.jsx` | Open in App / Member on Web | Second-hand phone IMEI ledger, profit tracking, Exchange Calculator, auto-logs `"Phone Sale"` income (`requireAuth()` before saves/delete) |
| `/cashbook` | `CashBook.jsx` | Open in App / Member* on Web | 3 tabs: `Hisab` (owner reads all; staff can add), `Udhaar` (reminders + owner mark-paid), `Suppliers` (members read/create; owner edits/clears/deletes) (`requireAuth()` before writes) |
| `/customers` | `Customers.jsx` | Open in App / Member on Web | Unified customer directory merged by phone across `repairs`, `inventory_sales`, and sold `phones` |
| `/analytics` | `Analytics.jsx` | **Owner** (with Login CTA for guests) | Dukaan Overview (Net Profit, Margin, 7-day Cashflow chart, KPIs, Pipeline, Dues, Top Issues) + Team Work per-member breakdown |
| `/sales` | `Sales.jsx` | **Owner** (with Login CTA for guests) | Unified Selling Ledger ("what, how much, when, customer, staff") across `inventory_sales`, sold `phones`, and non-duplicate `cashbook` income + CSV export |
| `/team` | `Team.jsx` | **Owner** (with Login CTA for guests) | Real-time `onSnapshot` Shop Code invite card, approve `pending` -> `staff`, revoke `staff` -> `pending` |
| `/settings` | `Settings.jsx` | Open in App / Member on Web | Shop settings (`shopName`, `gst`, `branch`, `warrantyDays`), 3-language picker (`English`/`हिंदी`/`اردو`), owner links & CSV exports (`requireAuth()` before save) |

### Native Wrappers
- **Electron:** `electron/main.cjs`, `electron/preload.cjs`, `assets/icons/`
- **Android:** `android/app/build.gradle` (`versionCode`, `versionName`), `android/variables.gradle` (`compileSdkVersion = 36`), `android/app/src/main/AndroidManifest.xml`, `android/app/src/main/java/com/dukaan/manager/MainActivity.java`
- **Cloud Functions (not deployed — Spark plan):** `functions/index.js`

---

## 3. Firestore Data Model & Security Rules (`firestore.rules`)

- `users/{uid}`: `{ name, email, role ("owner" | "staff" | "pending"), shopId }`
  - Self-create allowed only as `"pending"` or `"owner"` (only if `shops/{shopId}.ownerId == uid`). Self-update cannot alter `role` or `shopId`.
- `app_config/latest_release`: `{ versionName, versionCode, apkUrl, releaseNotes }`
  - Public read (`allow read: if true`), client write disabled (`allow write: if false` — edit only in Firebase Console).
- `shops/{shopId}`: `{ name, ownerId, createdAt, gst?, branch?, warrantyDays?, logo? }`
  - Subcollections:
    - `repairs`: members read/create/update; owner delete
    - `inventory`: members read/create/update; owner delete
    - `inventory_sales`: members read/create
    - `phones`: members read/create/update/delete
    - `cashbook`: members create (`amount >= 0`, `type in ['income', 'expense']`); owner read/update/delete
    - `credit_tracker`: members read/create; owner update/delete
    - `suppliers`: members read/create; owner update/delete

---

## 4. Critical UI & Code Rules (Never Break These)

1. **Modal & Scanner Portal Rule**: Any fullscreen overlay (`Modal.jsx`, `BarcodeScanner.jsx`) **must** use `createPortal(..., document.body)`. Never render `fixed inset-0` inside a CSS-transformed parent like `.animate-sheet-enter`, or it will trap behind the sticky `Header`. `LoginModal.jsx` passes `zClass="z-[120]"` so it stacks cleanly on top of any open form `Modal` (`z-[100]`).
2. **Downloadable App vs. Web Browser Rule**: Only downloadable apps (`isDownloadableApp()`) bypass `Landing.jsx` / `/download` and allow unauthenticated UI browsing (`!user`); normal web browsers keep the public marketing page at `/` and require `/login` on protected routes. All mutations in downloadable apps must call `requireAuth()` before writing to Firestore.
3. **Owner-Only `useCollection` Rule**: Always pass `{ enabled: isOwner }` when subscribing to owner-only collections (`cashbook`, `suppliers` updates/writes, etc.) on pages accessible to staff (`Dashboard.jsx`, `Settings.jsx`) so staff accounts don't trigger `permission-denied` console errors. Also `useCollection` disables listeners cleanly without error when `!user`.
4. **Firestore Enum Localization Rule**: Never translate values stored in Firestore (`repairs.status`, `inventory.category`, `phones.status`/`condition`, `users.role`); always translate at render time with `tl(value, lang)`.
5. **Avoid Double-Counting Sales**: `Inventory.jsx` (`handleSell`) writes to both `inventory_sales` and `cashbook` (`category: "Accessory Sale"`). `Phones.jsx` writes `"Phone Sale"` to `cashbook`. Therefore `Sales.jsx` reads `inventory_sales` + sold `phones` + `cashbook` income *excluding* `"Accessory Sale"` and `"Phone Sale"`.
6. **Design Palette**: Lavender outer canvas (`#EAE3FF`), soft lavender cards (`#F4F0FF`, border `#E5DDFB`), deep plum ink/active pills (`#1F124C`), iris accent (`#6342D8`), lavender CTA pills (`#CBB9FC`), crisp white curved inner sheets (`rounded-t-[2rem]`).

---

## 5. Step-by-Step Release & Deployment Checklist

Whenever updating the app for a new version (e.g., `X.Y.Z`, incrementing `versionCode`):

1. **Bump Version in 5 Places**:
   - `package.json` → `"version": "X.Y.Z"`
   - `src/hooks/useAppUpdateCheck.js` → `const WEB_VERSION = "X.Y.Z";`
   - `android/app/build.gradle` → `versionCode <N+1>` and `versionName "X.Y.Z"`
   - `src/pages/Settings.jsx` → `{t("appName", lang)} vX.Y.Z`
   - `public/sw.js` → bump `CACHE_NAME` (e.g. `"dukaan-manager-v9"` → `"dukaan-manager-v10"`)
   *(Also update fallback URLs in `src/pages/Download.jsx` if desired; live `/download` auto-fetches from GitHub API.)*

2. **Lint, Build Web & Sync Android**:
   ```powershell
   npm run lint
   npm run build
   npm run build:android
   ```

3. **Deploy to Firebase** (run outside sandbox if sandbox blocks configstore/network):
   ```powershell
   firebase deploy --only hosting
   # If firestore.rules or storage.rules changed:
   firebase deploy --only firestore:rules,hosting
   ```

4. **Build Signed Local Android APK** (optional for direct local testing; CI also builds it on tag push):
   ```powershell
   cd android
   .\gradlew.bat assembleRelease --no-daemon
   Copy-Item app\build\outputs\apk\release\app-release.apk ..\dukaan-manager.apk -Force
   ```

5. **Commit, Tag & Push to GitHub** *(Note: on Windows, use `-c http.sslBackend=openssl` if default `schannel` hits `SEC_E_UNTRUSTED_ROOT`)*:
   ```powershell
   git add <changed files>
   git commit -m "Release vX.Y.Z: <summary>"
   git tag vX.Y.Z
   git -c http.sslBackend=openssl push origin main
   git -c http.sslBackend=openssl push origin vX.Y.Z
   ```
   Pushing tag `vX.Y.Z` triggers `.github/workflows/release.yml` to build & attach Windows `.exe`, Linux `.deb`/`.zip`, and `dukaan-manager.apk` to GitHub Releases.

6. **Update Firestore `app_config/latest_release` (Last Step!)**:
   Once GitHub Actions finishes uploading `vX.Y.Z` assets, update `app_config/latest_release` in Firebase Console:
   - `versionName`: `"X.Y.Z"` (string)
   - `versionCode`: `<N+1>` (number)
   - `apkUrl`: `"https://github.com/creatorboss-design/dukaan-manager/releases/download/vX.Y.Z/dukaan-manager.apk"`
   - `releaseNotes`: release summary string

---

## 6. Version History (Recent Updates)

- **v1.1.9 (`versionCode 11`)**: Fixed Quick Action modal reopen-on-back bug by clearing `?new=1`/`?sell=1`/`?expense=1` with `{ replace: true }` (`Repairs.jsx`, `Inventory.jsx`, `Phones.jsx`, `CashBook.jsx`), fixed duplicate back-stack entry in `useNavigationHistory.js`, and hardened `Header.jsx` `handleBack` to check `window.history.state?.idx > 0`.
- **v1.1.8 (`versionCode 10`)**: Bypassed the marketing landing page (`Landing.jsx`) and `/download` inside downloadable apps only (Android Capacitor & Windows/Linux Electron via `src/utils/platform.js` `isDownloadableApp()`, using `HashRouter` in Electron `file://` mode) while keeping the website landing page intact in web browsers; enabled open app exploration in downloadable apps with a stacked `LoginModal` (`src/components/shared/LoginModal.jsx` sharing `AuthFormCard.jsx`) triggered via `requireAuth()` before saving, editing, selling, changing status, or deleting any record.
- **v1.1.7 (`versionCode 9`)**: Completed full 3-language localization (**English**, **Hindi `hi`**, **Urdu `ur` with RTL layout**): expanded `src/utils/translations.js` with `LANGUAGES` + `tl()` helper (so Firestore stored enum values remain intact while displayed text translates everywhere), updated `AppContext.jsx` for `en`/`hi`/`ur` + `documentElement.dir`, upgraded `Settings.jsx` to a 3-language selector and `Header.jsx` cycler, and wired translations across all layout, shared, auth, and feature pages (`Dashboard`, `Repairs`, `Inventory`, `Phones`, `CashBook`, `Customers`, `Analytics`, `Sales`, `Team`, `Settings`, `Login`, `PendingApproval`, `AccountRecovery`).
- **v1.1.6 (`versionCode 8`)**: Fixed mobile horizontal overflow caused by long usernames in `Dashboard.jsx` greeting + added `overflow-x-clip`/`overflow-x-hidden` on `html`, `body`, `PageWrapper.jsx`, `min-w-0` across grid cards and search inputs (`Dashboard`, `Inventory`, `Repairs`, `Phones`, `CashBook`, `Analytics`, `Sales`) so every screen centers cleanly across all mobile/tablet/desktop viewports.
- **v1.1.5 (`versionCode 7`)**: Added `PROJECT_GUIDE.md` runbook, bundled all `v1.1.4` audit bug fixes into a tagged GitHub Release (`Download.jsx` auto-resolution of `.exe`/`.deb`/`.apk`, `Settings.jsx` async sync + `inventory_sales` CSV export, `useCollection` `{ enabled }` option + clean `id`/`createdAt` stripping, direct-sold `Phones.jsx` cashbook logging, ₹0 `Repairs.jsx` estimated cost support, lint cleanups).
- **v1.1.4 (`versionCode 6`)**: Fixed `suppliers` permission (`isShopMember` can read/create; `isShopOwner` can update/delete) + Edit/Clear Due UI in `CashBook.jsx`; added per-user attribution (`createdByUid`/`Name`, `updatedByUid`/`Name`); added Owner-only **Analytics** (`/analytics`) for Dukaan & Team Work and **Sales** (`/sales`) unified selling ledger.
- **v1.1.3 (`versionCode 5`)**: Fixed modal clipping bug by portaling `Modal.jsx` and `BarcodeScanner.jsx` to `document.body`; removed `UpdateBanner` scroll overlap; fixed `Dashboard` and `BottomNav` label truncation.
- **v1.1.2 (`versionCode 4`)**: Redesigned full UI to Lavender & Deep Plum curved-sheet aesthetic; added GPU animations, idle/hover route prefetching, dynamic `generatePDF` & lazy `BarcodeScanner` loading, `Header` back button & quick-jump menu, real-time `Team.jsx` listener, and hardened `useAppUpdateCheck.js` / `UpdateBanner.jsx`.
- **v1.1.1 (`versionCode 3`)**: Initial Android release signing & automated web/Android update check.
