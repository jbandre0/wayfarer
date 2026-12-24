// The guided tour: dims the screen, rings one button at a time and explains it in a box beside it. It opens on every
// app start until "Don't show this again" is ticked (remembered on this device, per account). Replay: Settings.
import { html, render } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { $, $$ } from '../utils/dom';
import { ICONS } from './icons';
import { go, goSub, route } from './tabs';
import { placeCard, union, type Box } from './tourPlace';
import { canAddToHome } from '../utils/install';

/** One picture in a step that shows a sequence (how to add the app to the home screen). */
interface Shot {
  /** File under public/img/install/. */
  img: string;
  /** What to do in that picture. */
  cap: string;
  alt: string;
  /** Where to draw a ring on the picture, as a fraction of its width and height. */
  ring?: { x: number; y: number };
}

interface Step {
  tab: string;
  /** CSS selector of what to ring; every visible match is included. None: the box sits in the middle. */
  target?: string;
  title: string;
  text: string;
  /** A picture of this part of the app with some made-up travels in it, from public/img/tour/ (docs/TOUR-SHOTS.md). */
  pic?: string;
  /** What that picture shows, for screen readers. */
  alt?: string;
  shots?: Shot[];
  /** Left out of the tour when this says no (checked once, when the tour opens). */
  when?: () => boolean;
}

const STEPS: Step[] = [
  { tab: 'map', title: 'Welcome to Wayfarer', text: 'Your own chart of where you have been, where you want to go and what happened there. Here is a quick walk round.', pic: 'map.jpg', alt: 'The chart of the world with visited countries washed in colour and a pin on every place' },
  { tab: 'map', target: '#dial', title: 'The dial', text: 'The number is how many countries you have been to. The plaque below it (tap the dial if it is closed) switches between Atlas and My travels colours, Regions and Countries, and which kinds of visit are shown.', pic: 'dial.jpg', alt: 'The brass dial reading 13, and the plaque under it with the colouring and visit-kind buttons' },
  { tab: 'map', target: '#msearch, #zfind', title: 'Find a country', text: 'Search for a country or province to jump to it, or just click it on the chart. Its ledger opens, where you can mark it or add a place there.', pic: 'panel.jpg', alt: "Sweden's ledger: flag, status Lived, 1 place, 2 visits, 3 nights, 2 years 6 months lived" },
  { tab: 'map', target: '#zparks', title: 'National parks', text: 'Shows the 63 U.S. national parks on the map. Each has its own territory, which fills in once you have visited.', pic: 'parks.jpg', alt: "The south-western United States, a park emblem in each park's own territory, visited ones washed green" },
  { tab: 'places', target: '[data-tour="add-place"]', title: 'Places', text: 'Add a city, a town or any spot. Then open it and add visits: a layover, a day trip, a stay or time lived there. Its status comes from your visits.', pic: 'places.jpg', alt: 'Place cards for Stockholm, Kyoto and Reykjavík with their rating, last date, visits and status' },
  { tab: 'places', target: '[data-tour="place-lists"]', title: 'Bucket list, parks and rank', text: 'Plan the places you want to go, tick off national parks, and rank favourites by picking between two at a time.', pic: 'bucket.jpg', alt: 'The bucket list planner: Hội An under 2027, with a priority, a target year and a language to learn' },
  { tab: 'log', target: '[data-tour="add-exp"]', title: 'Log', text: 'Record things you did: a great meal, a hike, a stranger who changed your day.', pic: 'log.jpg', alt: 'Log entries grouped by month, each with its category, place, date and rating' },
  { tab: 'trips', target: '[data-tour="add-trip"]', title: 'Trips', text: 'Group places into a route, with dates, a journal, what it cost, and a link to your photo album.', pic: 'trips.jpg', alt: 'The trips list: an upcoming trip to Vietnam, and past trips with their cost and photo album' },
  { tab: 'stats', target: '[data-tour="nav-stats"]', title: 'Stats', text: 'Your totals. Once you have dated visits, your Year in review is at the top.', pic: 'stats.jpg', alt: 'Stat tiles: places visited, visits, nights away, experiences logged, trips, days on the road and what you spent' },
  { tab: 'stats', target: '#qadd', title: 'Add from anywhere', text: "A place, a visit, a dish or an experience, from any screen. \"I'm here now\" finds where you are and marks it for today.", pic: 'add.jpg', alt: "The Add sheet: I'm here now, Place, Visit and Food" },
  { tab: 'stats', target: '#gsearch', title: 'Search everything', text: 'Find any place, experience or trip from anywhere. On a keyboard, just press /.', pic: 'search.jpg', alt: 'A search for “japan” that found the place Kyoto and the trip Japan in spring' },
  { tab: 'config', target: '[data-tour="backup"]', title: 'Backups and settings', text: 'Download a copy of your data now and then. Your rating traits and currency are here too, and you can take this tour again.', pic: 'backup.jpg', alt: 'The Backup part of Settings, with Download backup, Copy JSON and Restore from file' },
  {
    tab: 'config',
    title: 'Keep it on your Home Screen',
    text: 'Add Wayfarer to your Home Screen and it opens like any other app: full screen, signed in, and working with no connection.',
    when: canAddToHome,
    shots: [
      { img: '1-menu.jpg', cap: 'In Safari, tap the menu beside the address.', alt: "Safari's address bar, with the menu button to the left of the address", ring: { x: 0.283, y: 0.427 } },
      { img: '2-share.jpg', cap: 'Tap Share.', alt: "Safari's page menu, with Share in the middle" },
      { img: '3-add.jpg', cap: 'Scroll down the share sheet and tap "Add to Home Screen".', alt: 'The share sheet, with "Add to Home Screen" below "Find on Page"' },
      { img: '4-confirm.jpg', cap: 'Leave "Open as Web App" on, then tap Add.', alt: 'The "Add to Home Screen" box, with the name Wayfarer and the Add button at the top right' },
      { img: '5-home.jpg', cap: 'Wayfarer is on your Home Screen. Open it from there from now on.', alt: 'A Home Screen with the Wayfarer icon' },
    ],
  },
];

const PAD = 6;
const SHOTS = import.meta.env.BASE_URL + 'img/install/';
const PICS = import.meta.env.BASE_URL + 'img/tour/';
/** The steps this device gets: STEPS without the ones their `when` turns down. Fixed while the tour is open. */
let steps: Step[] = STEPS;
let key = 'detour.tour.local';
let open = false;
let step = 0;
let hide = false;
let from = { tab: 'map', sub: '' };
let raf = 0;
let scrolled = -1;

/** Which account's "don't show again" to use. */
export function setTourUser(id: string) {
  key = 'detour.tour.' + id;
}

function hidden() {
  try {
    return localStorage.getItem(key) === 'hide';
  } catch {
    return false;
  }
}

function remember() {
  try {
    if (hide) localStorage.setItem(key, 'hide');
    else localStorage.removeItem(key);
  } catch {
    /* storage blocked: the tour will simply come back */
  }
}

/** At app start: open unless it was dismissed for good. */
export function autoTour() {
  if (!hidden()) startTour();
}

export function startTour() {
  if (open) return;
  open = true;
  steps = STEPS.filter((s) => !s.when || s.when());
  step = 0;
  scrolled = -1;
  hide = hidden();
  from = { ...route() };
  const el = document.createElement('div');
  el.id = 'tour';
  document.body.append(el);
  window.addEventListener('keydown', onKey, true);
  show();
  follow();
}

function endTour() {
  if (!open) return;
  open = false;
  remember();
  cancelAnimationFrame(raf);
  window.removeEventListener('keydown', onKey, true);
  block(false);
  $('#tour').remove();
  if (from.sub) {
    go(from.tab);
    goSub(from.tab, from.sub);
  } else go(from.tab);
}

/** Keep the keyboard and screen readers out of the app behind the tour. */
function block(on: boolean) {
  for (const s of ['#rail', 'main']) $(s).inert = on;
}

/** "Skip tour" (or Escape) means it: do not show it again. Settings still has "Take the tour". */
function skip() {
  hide = true;
  endTour();
}

function move(by: number) {
  const next = step + by;
  if (next < 0) return;
  if (next >= steps.length) return endTour();
  step = next;
  show();
}

function show() {
  const s = steps[step];
  if (route().tab !== s.tab || route().sub) go(s.tab);
  const last = step === steps.length - 1;
  render(
    html`<div class="tshade"></div>
      <div class="thole"></div>
      <div class="tcard slip ${s.shots ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="ttitle">
        <i class="tarrow"></i>
        <div class="thead"><span class="medal" aria-hidden="true">${ICONS[s.tab]}</span><h2 id="ttitle">${s.title}</h2></div>
        <p aria-live="polite">${s.text}</p>
        ${s.pic ? html`<span class="tpic"><img src=${PICS + s.pic} alt=${s.alt ?? ''} loading="lazy"></span>` : ''}
        ${s.shots ? html`<ol class="tshots">${s.shots.map((sh) => html`<li>
          <p>${sh.cap}</p>
          <span class="tpic">
            <img src=${SHOTS + sh.img} alt=${sh.alt} loading="lazy">
            ${sh.ring ? html`<i class="tring" style="left:${sh.ring.x * 100}%;top:${sh.ring.y * 100}%"></i>` : ''}
          </span>
        </li>`)}</ol>` : ''}
        <div class="tstep">${step + 1} of ${steps.length}</div>
        <label class="thide"><input type="checkbox" .checked=${live(hide)} @change=${(e: Event) => { hide = (e.target as HTMLInputElement).checked; }}> Don't show this again</label>
        <div class="tacts">
          ${last ? '' : html`<button class="btn ghost sm" @click=${skip}>Skip tour</button>`}
          <span class="sp"></span>
          ${step ? html`<button class="btn ghost sm" @click=${() => move(-1)}>Back</button>` : ''}
          <button class="btn accent sm tnext" @click=${() => move(1)}>${last ? 'Done' : 'Next'}</button>
        </div>
      </div>`,
    $('#tour'),
  );
  $('#tour .tnext').focus({ preventScroll: true });
}

function visibleBoxes(selector: string): [HTMLElement[], Box[]] {
  const els = $$(selector).filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  return [els, els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height }))];
}

/** Every frame, so the ring keeps up with resizing, scrolling and redraws. */
function follow() {
  raf = requestAnimationFrame(follow);
  const root = $('#tour');
  // Another box (such as "save this device's data?") always wins: stand aside until it is closed.
  const aside = $('#modal').classList.contains('on');
  root.hidden = aside;
  block(!aside);
  if (aside) return;
  const s = steps[step];
  let [els, boxes] = s.target ? visibleBoxes(s.target) : [[], []];
  if (els.length && scrolled !== step) {
    scrolled = step;
    els[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    [els, boxes] = visibleBoxes(s.target!);
  }
  const t = union(boxes);
  const view = { w: window.innerWidth, h: window.innerHeight };
  const card = $('#tour .tcard');
  const p = placeCard(t && { x: t.x - PAD, y: t.y - PAD, w: t.w + 2 * PAD, h: t.h + 2 * PAD }, { w: card.offsetWidth, h: card.offsetHeight }, view);
  const hole = $('#tour .thole');
  hole.classList.toggle('none', !t);
  Object.assign(hole.style, t
    ? { left: t.x - PAD + 'px', top: t.y - PAD + 'px', width: t.w + 2 * PAD + 'px', height: t.h + 2 * PAD + 'px' }
    : { left: '50%', top: '50%', width: '0px', height: '0px' });
  card.style.left = Math.round(p.x) + 'px';
  card.style.top = Math.round(p.y) + 'px';
  card.dataset.side = p.side ?? '';
  card.style.setProperty('--at', Math.round(p.at) + 'px');
}

/** Captured before the app's own shortcuts, which must not fire behind the tour. */
function onKey(e: KeyboardEvent) {
  if ($('#modal').classList.contains('on')) return;
  e.stopPropagation();
  if (e.key === 'Escape') skip();
  else if (e.key === 'ArrowRight') move(1);
  else if (e.key === 'ArrowLeft') move(-1);
  else if (e.key === '/') e.preventDefault();
}
