import {InventedServer} from '../../tests/server.ts';
import type {Scene} from './types.ts';

export const PROJECT = 'calendar';

export class Played extends InventedServer {
  private stopped = false;

  constructor(readonly scene: Scene, today: string) {
    super(today);
    this.slowness = scene.slowness ?? 0;
    this.broken = scene.broken ?? false;
    this.add(PROJECT, scene.name ?? 'Webshop', scene.releases ?? []);
  }

  wait(ms: number) {
    return new Promise<void>(resolve => setTimeout(() => this.stopped || resolve(), ms));
  }

  tap(name: string) {
    find('button, a, [role=button], [role=option], [role=radio], [role=switch], [role=tab]', name).click();
  }

  fill(name: string, value: string) {
    const field = find('input, textarea, select', name);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value);
    for (const type of ['input', 'change']) field.dispatchEvent(new Event(type, {bubbles: true}));
  }

  press(key: string) {
    const target = document.activeElement ?? document.body;
    for (const type of ['keydown', 'keyup']) target.dispatchEvent(new KeyboardEvent(type, {key, code: key, bubbles: true, cancelable: true}));
  }

  stop() {
    this.stopped = true;
  }
}

function find(kind: string, name: string) {
  const all = [...document.querySelectorAll<HTMLElement>(kind)].filter(element => !element.closest('[inert], [aria-hidden=true], [data-aria-hidden=true]'));
  const names = (element: HTMLElement) => [
    element.getAttribute('aria-label'), element.title, element.innerText,
    ...[...(element as HTMLInputElement).labels ?? []].map(label => label.innerText), element.getAttribute('placeholder')
  ].map(text => text?.trim() ?? '');
  const found = all.find(element => names(element).includes(name)) ?? all.find(element => names(element).some(text => text.startsWith(name)));
  if (!found) throw new Error(`Nothing here is called "${name}". There is: ${all.map(element => names(element).find(Boolean)).join(' · ')}`);
  return found;
}
