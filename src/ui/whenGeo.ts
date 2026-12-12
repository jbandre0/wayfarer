import { loadGeo } from '../map/geo';
import { toast } from './toast';

/** Run `fn` once the map data is in. For the few actions that need borders or cities (the lists don't wait for it). */
export function whenGeo(fn: () => void) {
  toast('Loading map data…');
  loadGeo().then(fn, () => toast('Map data did not load. Check your connection and try again.'));
}
