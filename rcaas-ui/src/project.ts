import {createContext, createMemo, createSignal, flush, isPending, latest, refresh, useContext} from 'solid-js';
import {findCalendar, findProject, updateProject} from './api.ts';
import type {SprintBasedReleaseSpecificationTO} from './domain/ReleaseTO.ts';
import {YearMonth} from './domain/YearMonth.ts';
import {createToday} from './today.ts';

export type Specification = SprintBasedReleaseSpecificationTO;
type MoveMonths = (to: (month: YearMonth) => YearMonth) => void;

const isSame = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);
const thisMonth = () => YearMonth.parseDate(new Date());

export function createProjectState(id: () => string) {
    const today = createToday();
    const [month, setMonth] = createSignal(thisMonth());
    const [seen, setSeen] = createSignal<YearMonth | undefined>(undefined);
    let moveMonths: MoveMonths | undefined;
    const goTo: MoveMonths = to => {
        if (moveMonths) moveMonths(to);
        else setMonth(to);
    };
    const stay = (at: YearMonth) => void setMonth(month => isSame(month, at) ? month : at);
    const project = createMemo(() => {
        today();
        month();
        return findProject(id());
    });
    const calendar = createMemo(() => {
        today();
        return findCalendar(id(), month().toFormattedString());
    });
    const specifications = createMemo(() => project().specifications.map(({sprintBased}) => sprintBased), {equals: isSame});

    const [saving, setSaving] = createSignal(false);

    const reload = () => {
        refresh(project);
        refresh(calendar);
    };

    return {
        id,
        today,
        project,
        calendar,
        specifications,
        reload,
        saving,
        month: () => seen() ?? latest(month),
        isThisMonth: () => (seen() ?? month()).toFormattedString() === YearMonth.parseDate(new Date(today())).toFormattedString(),
        loadingMonth: () => isPending(() => calendar()),
        nextMonth: () => goTo(month => month.next()),
        previousMonth: () => goTo(month => month.previous()),
        toThisMonth: () => {
            const now = thisMonth();
            goTo(month => isSame(month, now) ? month : now);
        },
        look: (at: YearMonth) => void setSeen(at),
        stay,
        moveMonthsWith: (move: MoveMonths) => {
            moveMonths = move;
            return (last: YearMonth) => {
                moveMonths = undefined;
                stay(last);
                setSeen(undefined);
            };
        },
        save: async (change: (specifications: Specification[]) => Specification[]) => {
            setSaving(true);
            flush();
            try {
                await updateProject(id(), {
                    name: project().name,
                    specifications: change(specifications()).map(sprintBased => ({sprintBased}))
                });
                const loaded = refresh(project);
                refresh(calendar);
                await loaded;
            } finally {
                setSaving(false);
            }
        },
    };
}

export const ProjectContext = createContext<ReturnType<typeof createProjectState>>();
export const useProject = () => useContext(ProjectContext);
