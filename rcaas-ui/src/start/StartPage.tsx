import './start.css';
import {useNavigate} from '@solidjs/router';
import {createSignal, Show} from 'solid-js';
import {createProject} from '../api.ts';
import {colourOf} from '../colours.ts';
import {Button} from '../controls/Button.tsx';
import {TextField} from '../controls/fields.tsx';
import {Pill} from '../controls/Pill.tsx';
import {useTitle} from '../title.ts';
import {createDays, type Days} from './days.ts';
import {PassingDays} from './PassingDays.tsx';

const LENGTHS = [12, 18, 28, 60];

function createStart() {
    const navigate = useNavigate();
    const [name, setName] = createSignal('');
    const [error, setError] = createSignal('');
    const [busy, setBusy] = createSignal(false);
    return {
        name, error, busy,
        write: (to: string) => {
            setName(to);
            setError('');
        },
        submit: async (event: SubmitEvent) => {
            event.preventDefault();
            if (busy()) return;
            if (!name().trim()) {
                setError('Give the project a name.');
                (event.currentTarget as HTMLFormElement).querySelector('input')!.focus();
                return;
            }
            setBusy(true);
            try {
                navigate(`/${(await createProject({name: name().trim()})).projectId}`);
            } catch (error) {
                setError((error as Error).message);
                setBusy(false);
            }
        }
    };
}
type Start = ReturnType<typeof createStart>;

export default function StartPage() {
    const start = createStart();
    const [inField, setInField] = createSignal(false);
    const days = createDays(() => inField() || !!start.name());
    useTitle(() => 'Release Calendar');
    return (
        <main class="flex min-h-dvh flex-col overflow-x-clip">
            <div class="m-auto grid w-[min(100%-40px,1180px)] grid-cols-1 justify-items-start pt-10 pb-8 max-md:mt-[5vh] max-md:pt-6 max-md:pb-14">
                <h1 class="sr-only">Release Calendar: know what’s out, and what’s next.</h1>
                <p class="sr-only">It shows which version each environment uses, and on which day the next one comes.</p>
                <Sentence name={start.name().trim()} days={days}/>
                <NameForm start={start} setInField={setInField}/>
            </div>
            <PassingDays today={days.today()}/>
        </main>
    );
}

function Sentence(props: { name: string; days: Days }) {
    const letters = () => LENGTHS.find(most => props.name.length <= most) ?? LENGTHS[LENGTHS.length - 1];
    return (
        <div class="sentence" aria-hidden="true" style={{'--letters': `${letters()}`}}>
            <p>
                <span class="sentence-version">
                    Version <Fading text={`${props.days.next().version}`}/>{' '}
                    <span class="sentence-project">of <span class={{'sentence-example': !props.name}}>{props.name || 'Webshop'}</span></span>
                </span>{' '}
                <span class="sentence-environment">
                    goes to{' '}
                    <Show when={props.days.next().environment} keyed>
                        {environment => <span class="fades" style={colourOf(props.days.next().color)}><Pill kind="release" environment={environment}/></span>}
                    </Show>
                </span>{' '}
                <span class="sentence-when"><Fading text={`${props.days.when()}.`}/></span>
            </p>
        </div>
    );
}

const Fading = (props: { text: string }) => (
    <Show when={props.text} keyed>{text => <span class="fades">{text}</span>}</Show>
);

const NameForm = (props: { start: Start; setInField: (inField: boolean) => void }) => (
    <form class="name-form" onSubmit={props.start.submit} novalidate
          onFocusIn={event => props.setInField(event.target instanceof HTMLInputElement)}
          onFocusOut={() => props.setInField(false)}>
        <TextField label="Project name" placeholder="Webshop" value={props.start.name()} write={props.start.write} error={props.start.error()} readonly={props.start.busy()}/>
        <Button kind="primary" type="submit" icon="arrow-right" label="Create project" busy={props.start.busy()}>Create</Button>
    </form>
);
