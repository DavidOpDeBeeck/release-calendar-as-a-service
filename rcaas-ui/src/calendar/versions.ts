import {createSignal} from 'solid-js';

const KEY = 'showVersionsForEachDay';

export function createVersionsOnEachDay() {
    const [shown, setShown] = createSignal(localStorage.getItem(KEY) === 'true');
    return {
        shown,
        toggle: () => {
            localStorage.setItem(KEY, `${!shown()}`);
            setShown(shown => !shown);
        }
    };
}
export type VersionsOnEachDay = ReturnType<typeof createVersionsOnEachDay>;
