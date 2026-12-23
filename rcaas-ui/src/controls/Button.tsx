import {Show, type Element} from 'solid-js';
import {Icon, type IconName} from './Icon.tsx';

type ClassName = string | (string | Record<string, boolean>)[];
type ButtonProps = {
    kind?: 'soft' | 'primary' | 'danger' | 'quiet';
    type?: 'button' | 'submit';
    icon?: IconName;
    label?: string;
    busy?: boolean;
    disabled?: boolean;
    class?: ClassName;
    onClick?: () => void;
    children?: Element;
};

export const Button = (props: ButtonProps) => (
    <button type={props.type ?? 'button'}
            class={['btn', props.kind ?? 'soft', props.class]}
            aria-label={props.label}
            aria-busy={props.busy ? 'true' : undefined}
            disabled={props.disabled}
            onClick={() => props.busy || props.onClick?.()}>
        <span class="btn-in"><Show when={props.icon}>{icon => <Icon name={icon()}/>}</Show>{props.children}</span>
        <Show when={props.busy}><span class="spin" aria-hidden="true"/></Show>
    </button>
);

type IconButtonProps = {
    icon: IconName;
    label: string;
    kind?: ButtonProps['kind'];
    pressed?: boolean;
    disabled?: boolean;
    tabindex?: number;
    class?: ClassName;
    onClick?: (event: MouseEvent) => void;
};

export const IconButton = (props: IconButtonProps) => (
    <button type="button"
            class={['btn icon-btn', props.kind ?? 'soft', props.class]}
            aria-label={props.label}
            title={props.label}
            aria-pressed={props.pressed === undefined ? undefined : props.pressed ? 'true' : 'false'}
            disabled={props.disabled}
            tabindex={props.tabindex}
            onClick={event => props.onClick?.(event)}>
        <Icon name={props.icon}/>
    </button>
);
