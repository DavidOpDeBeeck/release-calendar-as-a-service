import {ICONS} from './icons.ts';

export type IconName = keyof typeof ICONS;

export const Icon = (props: { name: IconName }) => (
    <svg class="icon" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d={ICONS[props.name]}/></svg>
);
