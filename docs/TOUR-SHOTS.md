# The tour's pictures

Every step of the guided tour (`src/ui/tour.ts`) shows a picture of that part of the app with some
made-up travels in it, so people can see what Wayfarer looks like once it has something in it.
The files are `public/img/tour/*.jpg` (about 400 KB in all; they are in the offline copy, so keep
them small). The Home Screen step's five pictures are `public/img/install/` instead: iPhone Safari's
own menus, which only change when Apple changes them.

They are screenshots, so they go stale when the UI changes. Nothing fails when they do. Redo the
ones that look wrong, following this recipe.

## The demo data
`scripts/tour-demo.json` is a backup file (format v2, `docs/LEGACY-FORMAT.md`) of invented travels:
13 places over 13 countries, 10 visits (one lived, one day trip, one layover), two national parks
visited and two on the bucket list, 7 log entries, 3 trips (one still to come, for the countdown),
country and region marks so the map has colour, and the default rating traits. Nobody's real data.
Dates are fixed, so "In N days" and "Your 2026 in review" drift as time passes: change the trip
dates in the file if a picture needs to show something else.

## Taking them
1. `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev -- --port 5180` (Local mode, so no login).
2. Copy the demo data in: with the app open at http://localhost:5180/wayfarer/, run this in the
   browser console, then reload.
   ```js
   const d = await (await fetch('/@fs/<repo>/scripts/tour-demo.json')).json(); // or paste the JSON
   localStorage.setItem('detour.v1', JSON.stringify(
     { places: d.places, visits: d.visits, exps: d.exps, trips: d.trips, marks: d.marks, cfg: d.cfg }));
   localStorage.setItem('detour.tour.local', 'hide');   // keep the tour out of the way
   ```
   (`/@fs` is refused by some Vite setups; then copy the file to `public/` for the moment, fetch it
   from there, and delete it again.)
3. Set the window to a phone, 375 x 812. The screenshots come out at 2x (about 692 x 1498).
4. Take each picture from the screen it belongs to, then crop it to the part the step talks about:
   roughly landscape, no half-cut rows, no browser chrome, no rail.

| File | Where | What is in it |
|---|---|---|
| `map.jpg` | Map, plaque folded | the chart with the washed countries and the pins |
| `dial.jpg` | Map, plaque open | the dial and the plaque's buttons |
| `panel.jpg` | Map, search "Sweden" and open it | the country ledger down to "Time lived" |
| `parks.jpg` | Map, parks mode, zoomed on the south-west | emblems in their territories, visited ones green |
| `places.jpg` | Places, scrolled to the cards | the first three place cards |
| `bucket.jpg` | `#places/bucket` | the 2027 heading and Hội An's three controls |
| `log.jpg` | Log | two months of entries |
| `trips.jpg` | Trips | Upcoming and the first past trip |
| `stats.jpg` | Stats | the six stat tiles |
| `add.jpg` | Add (the + button) | the first four choices |
| `search.jpg` | Search, typed "japan" | the places and trips it found |
| `backup.jpg` | Settings, scrolled to Backup | the three backup buttons |

5. Crop and shrink each one to 500px wide, JPEG quality ~58 (that keeps them 20-60 KB):
   ```sh
   sips -c <height> <width> --cropOffset <top> <left> shot.png --out c.png
   sips --resampleWidth 500 c.png --out r.png
   sips -s format jpeg -s formatOptions 58 r.png --out public/img/tour/<name>.jpg
   ```
6. Update the step's `alt` in `src/ui/tour.ts` if what the picture shows has changed, and check the
   tour at 375px: a picture is capped at 300px tall and the rest is cut off the bottom.
