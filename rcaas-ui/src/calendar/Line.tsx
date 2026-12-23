import {Show, type Element} from 'solid-js';
import {colourOf} from '../colours.ts';
import {useChoice} from '../environments/choice.ts';
import type {Lane} from './lanes.ts';

export type Near = { near: string | undefined; setNear: (environment: string | undefined) => void };

type LineProps = Near & {
    lane: Lane;
    position: number;
    order: number;
    tabbable: boolean;
    empty?: boolean;
    children: Element;
};

export default function Line(props: LineProps) {
    const choice = useChoice();
    const name = () => props.lane.environment;
    const pressable = () => choice.possible() && !props.empty;
    let closesList = false;
    const press = ({detail}: MouseEvent) => {
        if ((!detail || !closesList) && pressable()) choice.press(name());
        closesList = false;
    };
    return (
        <div class="lane" role="group" aria-label={name()} aria-hidden={props.empty ? 'true' : undefined}
             style={{...colourOf(props.lane.color), '--row': `${props.order}`}}
             data-position={props.position} data-pressable={pressable() ? '' : undefined}
             data-off={choice.shows(name()) ? undefined : ''} data-near={choice.possible() && props.near === name() ? '' : undefined}
             onPointerDown={() => closesList = !!document.querySelector(':popover-open')} onClick={press}
             onPointerEnter={event => event.pointerType === 'mouse' && props.setNear(name())} onPointerLeave={() => props.setNear(undefined)}>
            <Show when={props.tabbable && pressable()}>
                <button type="button" class="only" aria-label={choice.chosen().length === 1 ? `All instead of ${name()}` : `Only ${name()}`}/>
            </Show>
            {props.children}
        </div>
    );
}
