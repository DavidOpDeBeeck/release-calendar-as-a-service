import {createSignal} from 'solid-js';
import type {Specification} from '../project.ts';

export const keyOf = ({version: {environment, value, color}, startDate, sprintLength}: Specification) =>
    [environment, value, color, startDate, sprintLength].join(' ');

export function createUnfolded() {
    const [keys, setKeys] = createSignal<string[]>([]);
    const fold = (specification: Specification) => void setKeys(keys => keys.filter(key => key !== keyOf(specification)));
    const unfold = (specification: Specification) => void setKeys(keys => [...keys, keyOf(specification)]);
    const has = (specification: Specification) => keys().includes(keyOf(specification));
    return {has, unfold, toggle: (specification: Specification) => has(specification) ? fold(specification) : unfold(specification)};
}
export type Unfolded = ReturnType<typeof createUnfolded>;
