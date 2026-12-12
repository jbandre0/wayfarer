# Wayfarer evaluation (2026-12-11)

Method: read the code (views, state, sync, map), ran the app in Local mode with made-up data at laptop (1366x768) and phone (375x812) sizes, timed startup and state changes. Not tested: signed-in sync against real Supabase, a real iPhone, Safari. Nothing was changed in the app.

## 1. Real problems (fix first)

1. **Clicking outside a form throws away what you typed.** `ui/modal.ts` closes the modal on any mouse-down on the dark backdrop, and on Escape, with no warning. Losing a half-written trip journal or place notes to a stray click is the most likely way to lose data in daily use. Fix: only close on backdrop click when nothing was edited (or ask first).
2. **"Reset ranking" has no confirmation** (`views/rank.ts`). One tap sets every place back to 1500 and zero matches, and writes every place to the database. All your head-to-head work is gone. Fix: tap-again like Delete, or an undo toast.
3. **No undo anywhere.** Delete is "tap again", then it is gone (and only recoverable from the server's trash table by SQL). A 6-second "Deleted. Undo" toast would be safer and faster than tap-again.
4. **Phone layout: the left rail eats about 19% of the width** (70 px of 375), and the map's opening view on a phone is a crop of Africa/Europe, not the world. A bottom tab bar is the normal phone pattern and would give the map and lists the whole width. This is the biggest UI change worth making.
5. **Accessibility basics missing.** The modal has no `role="dialog"`/`aria-modal`, doesn't move focus into itself, doesn't trap or restore focus. The toast isn't `aria-live`. Clickable cards (`<div class="card" @click>`) are not buttons: no keyboard access, no focus ring. (The tour dialog does it right; reuse that.)

## 2. Inefficiencies

- **Everything waits for the map data.** `main.ts startApp()` awaits `loadGeo()` (4.8 MB of JSON, 1.4 MB gzipped, parse ~40 ms on this Mac) before rendering any tab. On a phone on slow data that is a blank screen, even if you open the app just to log a dish. Render the tab shell first, or load the geometry in parallel and draw the map when it lands. Country names (`cn()`) are the only thing the list tabs need from it, and those could come from the small `atlas.json`.
- **Detail data is loaded in full for everyone.** `a1.topo.json` (3.2 MB) is only needed once you zoom to region level; it could load lazily. The service worker caches ~10 MB (356 files) on first visit, of which the 63 park emblems (~1.9 MB) and 4.8 MB of geometry are the bulk.
- **Stats recompute everything on every change** (fine at your data size; would matter at thousands of rows). Not urgent.
- **Every state change redraws the whole map** even while another tab is showing. Measured cost with the Log tab open was small (3-7 ms per change, small test data), so this is only a note.
- **Sync refetches every table on focus/reconnect** (paged full selects). Fine for three users; if data grows, fetch only rows changed since the last sync (`updated_at > last`).
- **JS bundle is 518 KB** (162 KB gzipped) in one file. d3 is imported whole (`import * as d3`); importing only `d3-geo`, `d3-zoom`, `d3-selection`, `d3-transition` would cut it noticeably.
- **Dependencies**: only patch updates pending, plus Vite 6 -> 8 (a major bump, no urgency).

Follow-up (Phase 2): tabs now render before the map data. Two of the ideas above turned out not to be worth it: loading
state/province data on zoom saves no download (the offline cache fetches everything), and the d3 imports are already
tree-shaken. The real unused weight in the bundle is supabase-js's realtime and storage clients (about 90 KB before gzip).

## 3. UI that could be better

- **Places list**: full-width rows that carry little information (name, country, date, a score of "–"). On a laptop most of the row is empty. Ideas: two-column grid, a small "stayed 7 nights / 3 visits" line, a rating shown out of 10, and sort by country or by continent. The row also gives no hint of food/experience counts.
- **Trip editor is a very long single scroll** (name, dates, route, photo link, cost, budget by 5 categories, expenses, transport, languages, words, journal). On a phone it is several screens before Save. Split into tabs or collapse "Costs" and "Language" sections; keep Save pinned at the bottom.
- **Trips have no page of their own** (places do). A trip should open to a read view: route, dates, spend, journal, photos, what you logged during it. Today you only see an edit form.
- **Trips list isn't split into Upcoming / Past**, and has no "in 12 days" countdown.
- **Map**: the bottom plaque covers about a quarter of the world at laptop size (Antarctica and the whole southern ocean). It can fold, but starts open. In the default Atlas colouring every country is painted, so a visited country is hard to spot at world zoom; "My travels" is the clearer default for a tracker. Consider remembering the last choice per device (it already saves the view) and defaulting new users to "My travels".
- **Stats** show bars for years with 0 ("Days on the road by year": 2024 and 2025 with 0). Hide zero rows. KPI "states / provinces: 0" shows even when places have no region, which reads as a bug; show it only when there is a region.
- **Rating** shows "8.0" with no scale. "8.0 / 10" or stars removes the guess.
- **Place form** asks for country, region, coordinates and a city search at once. After picking a city the rest is filled, but the form still looks heavy. Collapse the manual country/region/coordinates behind "Enter manually".
- Place and trip names get truncated in the phone route list ("Marr…").
- Toasts disappear in under 3 seconds with no way to see them again; sync errors are the exception and are handled well.

## 4. Good in theory, probably not used much

Judged from how a solo traveller logs things, not from analytics (there are none).

- **Rank (head to head Elo)**: fun for a few minutes, but the ranking is built from "which was better", which you already express with the ratings. Likely opened a handful of times. Keep, but it doesn't need a main-rail slot: move under Stats or Places as "Rank your places".
- **Rating traits editor** (add/rename/remove sliders): most people set it once and leave it. Fine in Settings; no change needed.
- **Costs with budget by category and itemised expenses**: heavy. People log a total, if anything. The itemised table is only worth it if you actually track spending while travelling; a phone at a market is not where you type five categories. Consider a one-field "quick add expense" on the trip page.
- **Words and phrases picked up / Languages used (per trip)**: charming but low-use; the bucket-list "learn language" field overlaps it.
- **Bucket list planner (priority, target year, language)**: good if you plan; three fields per wish is a lot. Priority alone would cover most of the value.
- **National Parks map mode** (Voronoi territories, 63 emblems): very impressive, but US-parks-only; useful only if that is a real goal. If it is, it deserves a progress line on the main map screen. If not, it is the most expensive code in the app to maintain (territory, emblem sizing, parkLayer).
- **Year in review**: the best "reason to open the app" feature, but it is hidden behind a button in Stats. A prompt in December/January would get it used.
- **Disc golf**: the plan says skipped, but "Disc golf" is still an experience type and its three database columns remain unused. Harmless; just clutter.
- **Photo albums as links**: right call (no storage). It needs a connection and Google/Apple links can expire or be private; worth a hint in the field.

## 5. Opportunities (ordered by value for effort)

1. **Add from your phone fast.** A single "Quick add" button on every screen: pick a place (defaults to the nearest, via GPS), type a dish or note, rating, done. Your two newest features (Food tried, experiences) are exactly the things you log in the moment.
2. **"Where am I / near me"** using the phone's location: show the current country/region as "not visited yet, mark as visited?" and offer a one-tap day-trip visit. That makes the map fill itself in.
3. **Trip page + map line**: draw a trip's route as a line on the map; open a trip to see it. The data (ordered place ids with coordinates) is already there.
4. **Upcoming trips and countdowns**, plus a "to do before you go" checklist per trip (documents, bookings). Bucket list + trip planning is the natural next step after logging.
5. **Timeline view** (Log + visits + trips, by date, with photos links). A single scroll of "your life as a traveller" is what most people want from a travel log.
6. **Share a read-only page or image** of your map or a year in review (a link or an image). Cheaper and safer than the planned brother-to-brother sharing, which needs read filters on every query first (see `supabase/later/sharing.sql` warning).
7. **Recommendations by place**: a "Where to eat / what to see" tag list per place you can reuse as a checklist before returning.
8. **Continent and region progress** (e.g. "Europe 9 of 44") and a UN-193 option, so the 204 denominator isn't the only goal.
9. **Import from outside**: Google Maps Timeline / Takeout, or photo-library locations, to backfill past trips.
10. **Backups**: an automatic periodic JSON to a download, or a reminder after N weeks. Right now it relies on you pressing Download.

## 6. General polish

- Tour: fine, but it reopens at every start until the box is ticked; after a "Skip tour" many people won't tick the box. Consider "Skip" meaning don't show again.
- Empty states are good; add one primary button in each ("Add your first place").
- Dates show in the browser locale in lists but as typed US-format inputs; make the format consistent.
- Currency field is free text; a short list (USD, EUR, SEK, ...) avoids typos like "usd " or "US$".
- Document title is always "Wayfarer"; set it per tab/place so browser history and bookmarks are readable.
- Add a small "version / last updated" line in Settings so "is the new version loaded?" has an answer (the offline copy can show an old build on the first reload).
- Tests cover the pure logic well (173 tests). Nothing covers the views: a couple of smoke tests (render each tab with sample data, no console errors) would catch most breakages cheaply.
- Dark mode was dropped on purpose; fine.

## Suggested order if you want to act on this

1. Modal data-loss fix + confirm on Reset ranking + undo-on-delete (small, protects data).
2. Phone navigation: bottom tab bar (largest daily-use improvement).
3. Start rendering before map data finishes loading.
4. Trip page (read view) + upcoming/past split.
5. Quick add + near-me.
6. Trim or demote rarely used features (Rank slot, itemised costs).
