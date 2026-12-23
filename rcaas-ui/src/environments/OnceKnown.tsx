import {Errored, Loading, type Element} from 'solid-js';

export const OnceKnown = (props: { fallback?: Element; children: Element }) => (
    <Errored fallback={() => props.fallback}>
        <Loading fallback={props.fallback}>{props.children}</Loading>
    </Errored>
);
