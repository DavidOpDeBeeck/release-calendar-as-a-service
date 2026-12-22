// Everything that moves in a pane goes by this clock, so it can be slowed down, or stand still as with
// reduced motion. It also says which day it is, and whether it's dark.

const real = {
  now: performance.now.bind(performance),
  setTimeout: window.setTimeout.bind(window),
  setInterval: window.setInterval.bind(window),
  requestAnimationFrame: window.requestAnimationFrame.bind(window),
  animate: Element.prototype.animate,
  updatePlaybackRate: Animation.prototype.updatePlaybackRate,
  matchMedia: window.matchMedia.bind(window),
};

let chosen = 1;
let speed = 1;
let still = false;
let dark = false;
/** From here on this speed counts, in real time and on this clock. */
let since = {real: 0, here: 0};
const here = (at: number) => since.here + (at - since.real) * speed;

const run = (at: number) => {
  const now = real.now();
  since = {real: now, here: here(now)};
  speed = at;
};

export function setClock(to: { speed: number; still: boolean; dark: boolean }) {
  chosen = to.speed;
  run(chosen);
  still = to.still;
  dark = to.dark;
  followFrame();
}

/** In real time, whatever the speed. */
export const pause = (ms: number) => new Promise<void>(resolve => real.setTimeout(resolve, ms));
export const nextFrame = () => new Promise<void>(resolve => real.requestAnimationFrame(() => resolve()));

/** Before the app loads, as libraries for movement keep the browser's own functions from the start. */
export function installClock(today: string) {
  const started = new Date(`${today}T10:00`).getTime() - real.now();
  Date.now = () => Math.round(started + here(real.now()));
  window.Date = new Proxy(Date, {
    construct: (date, given, as) => Reflect.construct(date, given.length ? given : [date.now()], as),
    apply: date => new date(date.now()).toString()
  });
  performance.now = () => here(real.now());
  const timeStamp = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp')!.get!;
  Object.defineProperty(Event.prototype, 'timeStamp', {get() { return here(timeStamp.call(this)); }});
  window.setTimeout = ((run: TimerHandler, ms = 0, ...rest: unknown[]) => real.setTimeout(run, ms / speed, ...rest)) as typeof window.setTimeout;
  window.setInterval = ((run: TimerHandler, ms = 0, ...rest: unknown[]) => real.setInterval(run, ms / speed, ...rest)) as typeof window.setInterval;
  window.requestAnimationFrame = callback => real.requestAnimationFrame(at => callback(here(at)));

  // While you drag something it goes at full speed, or it wouldn't stay under your finger
  addEventListener('pointerdown', () => run(1), true);
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => run(chosen), true);

  const paced = new WeakSet<Animation>();
  const pace = (animation: Animation) => {
    if (paced.has(animation)) return;
    paced.add(animation);
    if (chosen !== 1) animation.playbackRate *= chosen;
  };
  Element.prototype.animate = function (...how) {
    const animation = real.animate.apply(this, how);
    pace(animation);
    return animation;
  };
  Animation.prototype.updatePlaybackRate = function (rate) {
    real.updatePlaybackRate.call(this, rate * chosen);
  };
  // Those from the stylesheets don't say when they start
  const follow = () => {
    if (chosen !== 1) document.getAnimations().forEach(pace);
    real.requestAnimationFrame(follow);
  };
  follow();

  window.matchMedia = query => {
    const list = real.matchMedia(query);
    const asks = new RegExp(PREFERENCE).exec(query);
    if (asks) Object.defineProperty(list, 'matches', {get: () => prefers(asks[1], asks[2])});
    return list;
  };
  new MutationObserver(followFrame).observe(document.head, {childList: true, subtree: true, characterData: true});
}

const PREFERENCE = '\\(prefers-(reduced-motion|color-scheme)(?:: *([\\w-]+))?\\)';
const prefers = (what: string, value?: string) =>
  what === 'color-scheme' ? !value || dark === (value === 'dark') : still === (value !== 'no-preference');

/** What the stylesheets say about reduced motion and dark goes by the frame, not by this device. */
const media = new WeakMap<CSSMediaRule, string>();
function followFrame() {
  const follow = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && (media.has(rule) || rule.media.mediaText.includes('prefers-'))) {
        const own = media.get(rule) ?? rule.media.mediaText;
        media.set(rule, own);
        const now = own.replace(new RegExp(PREFERENCE, 'g'), (_, what, value) =>
          prefers(what, value) ? '(min-width: 0px)' : '(max-width: 0px)');
        if (rule.media.mediaText !== now) rule.media.mediaText = now;
      }
      if ('cssRules' in rule) follow(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) {
    // The browser keeps those from another site to itself
    if (!sheet.href || new URL(sheet.href).origin === location.origin) follow(sheet.cssRules);
  }
}
