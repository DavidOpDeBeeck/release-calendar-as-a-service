// What the panes would otherwise share, as they're on the same address: the browser's history and its storage.

/** Going back in one pane doesn't go back in the other. Returns how to open the app at a path. */
export function installHistory() {
  const replace = history.replaceState.bind(history);
  let entries: { state: unknown; url: string }[] = [{state: null, url: location.href}];
  let at = 0;
  const show = () => replace(entries[at].state, '', entries[at].url);
  const entry = (state: unknown, url?: string | URL | null) => ({state, url: new URL(url ?? '', location.href).href});

  history.pushState = (state, _, url) => {
    entries = [...entries.slice(0, ++at), entry(state, url)];
    show();
  };
  history.replaceState = (state, _, url) => {
    entries[at] = entry(state, url);
    show();
  };
  history.go = (by = 0) => void setTimeout(() => {
    if (!by || !entries[at + by]) return;
    at += by;
    show();
    dispatchEvent(new PopStateEvent('popstate', {state: entries[at].state}));
  });
  history.back = () => history.go(-1);
  history.forward = () => history.go(1);

  return (path: string) => {
    entries = [entry(null, path)];
    at = 0;
    show();
  };
}

export function installStorage() {
  for (const name of ['localStorage', 'sessionStorage']) {
    const kept = new Map<string, string>();
    const storage: Storage = {
      get length() { return kept.size; },
      key: at => [...kept.keys()][at] ?? null,
      getItem: key => kept.get(key) ?? null,
      setItem: (key, value) => void kept.set(key, String(value)),
      removeItem: key => void kept.delete(key),
      clear: () => kept.clear(),
    };
    Object.defineProperty(window, name, {value: storage, configurable: true});
  }
}
