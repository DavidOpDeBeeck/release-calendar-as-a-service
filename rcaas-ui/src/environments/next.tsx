import {Errored, Loading, type Element} from 'solid-js';
import type {createEnvironmentsNow, EnvironmentNow} from '../coming.ts';

export type EnvironmentsNow = ReturnType<typeof createEnvironmentsNow>;

export const nextOf = ({coming}: EnvironmentNow, today: string) => coming.find(({date}) => date > today);

export const OnceKnown = (props: { fallback?: Element; children: Element }) => (
    <Errored fallback={() => props.fallback}>
        <Loading fallback={props.fallback}>{props.children}</Loading>
    </Errored>
);
