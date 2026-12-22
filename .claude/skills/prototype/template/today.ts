// The app as it is today, in React, to compare the new UI with. This goes once the app itself is in Solid.
import {QueryClient} from '@tanstack/react-query';
import {createElement, type FunctionComponent} from 'react';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';

// What it has fetched outlives the page, so a replay has to forget it
const fetched = new Set<QueryClient>();
const mountClient = QueryClient.prototype.mount;
QueryClient.prototype.mount = function () {
  fetched.add(this);
  mountClient.call(this);
};

// Not an import, or it would be checked as if it were Solid
const [load] = Object.values(import.meta.glob<{ default: FunctionComponent }>('../App.tsx'));

/** Returns how to take it off the page again. */
export async function mount(page: HTMLElement) {
  const {default: App} = await load();
  const root = createRoot(page);
  flushSync(() => root.render(createElement(App)));
  return () => {
    root.unmount();
    fetched.forEach(client => client.clear());
  };
}
