// Whether to show "Keep it on your Home Screen". The pictures in that tour step are iPhone Safari's own menus, so it
// is only shown where they match: an iPhone or iPad browser, and not an app that is already on the home screen.

/** Pure: iPhone/iPad (iPadOS claims to be a Mac, so a Mac with a touch screen counts) and not already installed. */
export function iosWeb(ua: string, standalone: boolean, maxTouch = 0): boolean {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouch > 1);
  return ios && !standalone;
}

/** True when this browser can add the app to the home screen the way the tour's pictures show. */
export function canAddToHome(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  const standalone = nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  return iosWeb(nav.userAgent, standalone, nav.maxTouchPoints);
}
