// "Show route on map": switch to the map, draw the trip's route and zoom to it.
import { resize } from '../map';
import { Geo } from '../map/geo';
import { M } from '../map/mapState';
import { zoomToBox } from '../map/parkLayer';
import { tripStops } from '../map/route';
import { renderView } from '../map/viewbar';
import { routeBox } from '../state/route';
import { S } from '../state/state';
import { go } from '../ui/tabs';
import { toast } from '../ui/toast';
import { whenGeo } from '../ui/whenGeo';
import { $ } from '../utils/dom';

export function showRoute(tripId: string) {
  if (!Geo.ready) return whenGeo(() => showRoute(tripId));
  const t = S.trips.find((x) => x.id === tripId);
  if (!t) return;
  const stops = tripStops(t);
  if (!stops.length) return toast('None of these stops can be placed on the map');
  M.route = { tripId, name: t.name, stops };
  M.sel = { c: null, r: null, pt: null };
  $('#panel').classList.remove('on');
  go('map');
  renderView();
  requestAnimationFrame(() => {
    if (M.W !== $('#mapbox').clientWidth) resize();
    zoomToBox(routeBox(stops));
  });
}
