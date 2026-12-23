import {Thread, type Stop} from '../controls/Thread.tsx';

export const Preview = (props: { color: string; stops: Stop[] }) => (
    <div class="rounded-2xl bg-surface px-4 pt-4.5 pb-3.5 [--under:var(--surface)]" aria-hidden="true">
        <Thread color={props.color} stops={props.stops}/>
    </div>
);
