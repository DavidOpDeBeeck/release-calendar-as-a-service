import {render} from '@solidjs/web';
import {installClock, nextFrame, pause, setClock} from './clock.ts';
import {prototype} from './options.ts';
import {installHistory, installStorage} from './own.ts';
import {Played, PROJECT} from './server.ts';
import {shown, type Shown} from './shown.ts';

export type Pane = { prepare: (to: Shown) => Promise<void>; play: () => void };

export function start() {
  installClock(prototype.today);
  installStorage();
  const open = installHistory();

  let unmount: (() => void) | undefined;
  let server: Played | undefined;

  const fetchReally = window.fetch;
  window.fetch = async (input, init) => {
    const request = new Request(input, init);
    return server && new URL(request.url).pathname.startsWith('/api/') ? server.answer(request) : fetchReally(input, init);
  };

  const show = async (to: Shown) => {
    server?.stop();
    unmount?.();
    Object.assign(shown, to);
    setClock(to);
    const scene = prototype.scenes[to.scene];
    localStorage.clear();
    sessionStorage.clear();
    Object.entries({theme: to.dark ? 'dark' : 'light', ...scene.remembers}).forEach(([key, value]) => localStorage.setItem(key, value));
    open(scene.path ?? `/${PROJECT}`);
    server = new Played(scene, prototype.today);
    const page = document.createElement('div');
    page.id = 'root';
    document.body.replaceChildren(page);
    const {default: App} = await import('../App.tsx');
    unmount = render(() => <App/>, page);
    await Promise.race([settled(server), pause(300)]);
    await nextFrame();
  };
  const settled = async (server: Played) => {
    do {
      await nextFrame();
      await nextFrame();
    } while (server.busy);
  };
  let last: Promise<void> = Promise.resolve();
  let asked = 0;

  const pane: Pane = {
    prepare: to => {
      const turn = ++asked;
      return last = last.catch(error => console.error(error)).then(() => turn === asked ? show(to) : undefined);
    },
    play: () => void server?.scene.play?.(server)
  };
  Object.assign(window, pane);
  parent.dispatchEvent(new Event('pane'));
}
