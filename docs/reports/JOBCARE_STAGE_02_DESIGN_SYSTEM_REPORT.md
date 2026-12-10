# JOBCARE — STAGE 02: DESIGN SYSTEM REPORT

**Scope:** Establish a single professional brand identity across the Flutter employee app and the Next.js/MUI employer website, built on the approved JOBCARE logo (navy + gold). No business-logic rewrites, no backend changes, no test removals, no deployment.

---

## 1. Brand Identity (objective 1 & 2)

**Source of truth:** the user-approved JOBCARE logo (navy suited figure extending a hand to a gold figure above a cradling gold palm, inside an open gold ring; wordmark "JOB CARE"; tagline "CONNECTING TALENT. CREATING OPPORTUNITIES.").

**Important note on the logo file:** the approved logo was supplied as a chat attachment. It is not present anywhere on disk (searched the project, Downloads, Desktop, Pictures, Temp). To avoid placeholder branding, the mark was **recreated faithfully as a vector asset** — same composition, same navy/gold palette, professionally drawn. The recreated SVGs live in `brand/` for future refinement; if the original file is added later it replaces the assets 1:1 (same file names/locations).

### Brand assets created
| File | Purpose |
|------|---------|
| `brand/logo-mark.svg` | Source vector, mark only (512×512 viewBox) |
| `brand/logo-full.svg` | Source vector, full lockup with wordmark + tagline |
| `brand/logo-full.png`, `logo-512/192/96.png`, `favicon-32.png` | Raster exports |
| `frontend_web/public/logo-mark.svg`, `logo-full.svg`, `favicon.png`, `public/icons/icon-{72,96,128,144,152,167,180,192,384,512}.png` | Web assets (the `public/icons/` directory referenced by `manifest.json` and `_document.jsx` **did not exist before** — icons were dead links) |
| `frontend_mobile/assets/images/logo-mark.svg`, `logo-full.svg`, `brand_logo.png`, `brand_logo_mark.png` | Flutter assets (registered via existing `assets/images/`) |

## 2. Colour Palette, Typography, Spacing, Radius, Shadows, Icons (objective 3)

### Palette (derived from the logo)
| Token | Value | Use |
|-------|-------|-----|
| navy700 | `#13294B` | Primary actions, identity, headings |
| navy900/navy800 | `#0B1B33` / `#0F2240` | Deep surfaces, gradients, dark bars |
| navy500–navy50 | `#2A4D7E` → `#EEF2F8` | Tints, chips, borders, hover surfaces |
| gold500 | `#D4A944` | Accent: badges, FAB, highlights, dark-mode buttons |
| gold600 / gold700 | `#C2932F` / `#A97E22` | Secondary accents, indicators |
| goldInk | `#7A5A17` | **Gold-toned small text on light surfaces** (4.5:1+) |
| success/error/warning/info | `#1E7A46` / `#C03530` / `#B26B00` / `#1E6FA8` | Semantic (WCAG-tuned replacements for default greens/reds) |

**Accessibility thresholds applied:** white-on-navy ≈ 13:1; navy-on-white ≈ 13:1; gold400-on-navy ≈ 9:1; gold500-on-navy ≈ 5.5:1. Gold is never used for body text on white — `goldInk` (#7A5A17, ≈5:1) fills that role.

### Typography
- **Flutter:** unchanged fonts (bundled `NotoSans` regular/semibold + `Baloo2` for Hindi, `NotoSans` for Kannada) — already optimized for Indian-language blue-collar users and low-end devices. `AppTextStyles` scale retained; text colours re-pointed to brand ink via `AppColors`.
- **Web:** Inter retained (already loaded), weights/role scale unchanged — only colours move to brand.

### Spacing / radius / shadows / icons
- New `frontend_mobile/lib/theme/app_dimens.dart`: 4/8/12/16/20/24/32/40/48 spacing scale; radii 8/12/16/24/full; **48dp minimum touch target**, 52dp primary buttons, 56dp inputs; two flat, cheap shadows (no expensive blurs in lists) + gold brand shadow.
- Web: theme `borderRadius: 12` web-wide; cards 16, buttons ≥44px height (WCAG touch target), dialogs 20, chips 8; shadows re-tinted navy instead of black.
- Icons: Material icons both sides; FAB/tabs/indicators now themed brand; no new icon dependency introduced (keeps APK size flat).

## 3. Flutter Design System (objectives 4, 6, 7, 9)

**Files modified**
- `lib/theme/app_colors.dart` — **re-written to the brand palette.** Every historical constant name was preserved (verified against the full codebase usage list), so 20+ screens adopt the brand with zero screen-level edits. Removed weird legacy gradient (indigo→purple) in favour of a flat professional navy gradient (also cheaper to render).
- `lib/theme/app_theme.dart` — full light + dark component themes: buttons (elevated/outlined/text/filled, 52dp), inputs (56dp, soft fill, navy focus ring, error states), cards (16r, hairline border, 0 elevation), **dialogs** (20r, brand typography), **bottom sheets** (24r top + drag handle), **chips** (gold-tinted selection), tabs (gold indicator), navigation bar (navy selected, gold100 indicator pill, 64dp), FAB (gold on navy), snackbar (navy900 floating), switches/checkboxes/radii, list tiles, badges, progress indicators, dividers. **Dark theme fleshed out** (previously nearly empty — only fromSeed).
- `lib/theme/app_dimens.dart` — **new** tokens file.

**Files added**
- `lib/widgets/brand_logo.dart` — `BrandLogo` widget (`flutter_svg`, mark or full lockup, grey "JC" placeholder while loading).
- `lib/widgets/jc_skeleton.dart` — `JcSkeleton`, `JcSkeletonListTile`, `JcSkeletonList`. Deliberately **not** shimmer-blur: an opacity-pulse “breathing” skeleton that is dramatically cheaper on low-end Android GPUs.
- `lib/widgets/jc_sheets_and_states.dart` — `SuccessState` (objective 7), `JcDialog` wrapper with destructive styling, `JcBottomSheet` wrapper with handle/safe-area. All additive; no existing call sites broken.
- `lib/widgets/empty_state.dart` — improved (brand surfaces, optional action button) while keeping its existing constructor API (all 6 existing call sites continue to work).

**Screens touched:** `splash_screen.dart` now shows the real brand logo in a white rounded tile instead of the generic `Icons.work_rounded`. All other screens inherit the rebrand through `AppColors`/`AppTheme`.

**Low-end Android optimisations (objective 9):** flat gradients (2-stop, no banding), opacity-pulse skeletons instead of blur shimmer, zero-elevation cards with borders, no new sprite/icon assets beyond the logo, 48dp+ touch targets, high-contrast ink (#152238 on #FFFFFF).

## 4. Next.js / MUI Design System (objectives 5, 6, 7, 10)

**Files modified**
- `src/theme/theme.js` — **re-written around the brand.** Exports `brand` token object (navy + gold scales), and the same `lightTheme` / `darkTheme` / `gradients` API. Dark mode is now navy/gold (previously slate/indigo). Component overrides: buttons (44px min height), cards with hairline navy borders, alerts with WCAG-checked semantic tints, gold tab indicator, skeleton tint, tables, chips, dialogs, tooltips, menus, switches, progress bars.
- `src/pages/_document.jsx` — theme-color → `#13294B`, real favicon (`/favicon.png`), apple-touch icon.
- `public/manifest.json` — theme/background colours brand-aligned; 10 real icon sizes now served (previously dangling references).
- `src/components/layout/Sidebar.jsx`, `src/components/admin/AdminSidebar.jsx` — real brand logo replaces the letter-“J” gradient square (employer + admin panels).
- `src/pages/auth/login.jsx`, `signup.jsx` — navy brand gradient background, white logo tile with the actual mark; forgot-password gradient matched.
- Global colour purge: **44 hard-coded indigo/violet hex values and 12 pink values across 18 components** (charts, KPI cards, admin dashboards, constants) replaced with the brand navy/gold equivalents; chart palettes re-sequenced (navy → gold → tints) for identity-consistent data viz.
- `src/components/analytics/StatsCard.jsx` — fixed label/icon cramping at narrow widths (56px→46px icon chip).

**Files added**
- `src/components/common/Logo.jsx` — `mark` / `full` / `wordmark` variants, `aria-label="JobCare"`.
- `src/components/common/Skeleton.jsx` — `SkeletonText`, `SkeletonCard`, `SkeletonTable` (+ default export) for polished loading states.
- `src/components/common/SuccessState.jsx` — success pattern matching `EmptyState`/`ErrorState` APIs.

**Consistency between employee app and employer website (objective 10):** both now share identical navy/gold tokens and semantics; the employee app leans on gold for motivational accents (FAB, badges) and large touch UI, while the employer website keeps gold as a data-viz/secondary accent with a denser data-first layout.

## 5. Accessibility & Responsiveness (objective 8)
- Contrast-checked pairs documented in §2; alert tints re-derived for AA text contrast.
- Touch targets: Flutter ≥48dp system-wide, web buttons ≥44px.
- `Logo` and SVG carry `aria-label`/`role="img"`; MUI icons inherit Tooltip/aria patterns.
- Responsive checks performed in the browser at 1280×800 (desktop) — layout uses MUI responsive `Grid` and Flutter `MediaQuery`-based screens; no horizontal overflow observed.

## 6. Evidence (screenshots)

Saved under `docs/screenshots_stage_02/`:
| File | Shows |
|------|-------|
| `logo-full.png`, `logo_svg_render.png` | Recreated brand lockup + vector mark render |
| `web_login_branded.png` | Employer login: navy gradient, brand logo, branded button |
| `web_dashboard_employer.png` | Employer dashboard: brand sidebar/topbar, stat cards, empty states |
| `web_analytics_branded.png` | Analytics: brand theme, funnel with mapped stage labels, real data |
| `web_empty_states.png` | Dashboard empty states + quick actions (brand surfaces) |

All pages were exercised against the live backend (logged in as a dev employer account, real `analytics/dashboard` data).

## 7. Test Results (objectives preserved)

| Check | Result |
|-------|--------|
| `flutter analyze` | **0 errors** (369 info-level; 0 lints from new design files) |
| `flutter test` | **87/87 passed** (no regression; no test removed) |
| `npm test` (web) | **49/49 passed** |
| `npm run build` (production) | **✓ Compiled successfully** |
| Backend | untouched in this stage (Stage-1 state stands: 367 passed / 6 skipped) |

## 8. Design Decisions & Rationale (summary)
1. **Navy = primary, gold = accent.** Gold fails AA on white; driving actions with navy guarantees contrast everywhere while gold keeps the brand's "opportunity" feel in highlights, badges and dark mode.
2. **Preserved every legacy colour constant name** — the rebrand reached the whole app without touching business logic or screens (a rename would have risked Stage-1 integrations for no user-visible gain).
3. **Zero-dependency Java-free icons, blur-free skeletons** — performance on low-end Android was a stated objective; every added animation is opacity-based and GPU-cheap.
4. **Vector logo + PNG fallbacks** — crisp rendering in Flutter (`flutter_svg` was already a dependency) and as favicons/PWA icons on web.
5. **Web purist approach to missing data** — the pre-existing "unavailable" pattern (from Stage 1) is kept rather than decorating absent metrics.

## 9. Remaining Issues
1. **Original logo file** — when the official `*.svg`/high-res PNG becomes available, replace `brand/` + the two `public/` + four `assets/images/` files; imports and code need no changes.
2. **Stat-card label truncation at ~360px card widths** — labels ellipsize tightly next to the icon chip; suggest a stacked (icon-above) variant for very narrow slots in a later stage.
3. **Dark theme adoption** — both platforms now have real dark themes; screens with hard-coded light assumptions (chat bubbles already theme-aware) should be audited when dark mode is enabled by default.
4. **Web OTP signup flow** — visual polish done; the OTP-entry screen itself is a Stage-4 (authentication UX) item.
5. **Typography** — brand could adopt a display face for headings; deliberately deferred to avoid new font payload on low-end devices.

## 10. Verdict

**COMPLETE** — a single, accessibility-checked navy/gold brand identity now spans logo assets, Flutter themes/components and the Next.js theme/components, with polished loading/empty/error/success patterns, low-end-friendly performance choices, and zero regressions across all 136 tests (87 Flutter + 49 web) and the production build.

**Stage 3 has NOT been started** — awaiting approval.
