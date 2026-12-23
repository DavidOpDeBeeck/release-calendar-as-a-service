import {Errored, Loading, type Element} from 'solid-js';

export const WhenLoaded = (props: { otherwise: Element; children: Element }) => (
    <Errored fallback={props.otherwise}>
        <Loading fallback={props.otherwise}>{props.children}</Loading>
    </Errored>
);
