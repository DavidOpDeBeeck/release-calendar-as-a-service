import {createContext, createMemo, createSignal, flush, isPending, latest, refresh, useContext} from 'solid-js';
import {findCalendar, findProject, updateProject} from './api.ts';
import type {SprintBasedReleaseSpecificationTO} from './domain/ReleaseTO.ts';
import {YearMonth} from './domain/YearMonth.ts';
import {createToday} from './today.ts';

export type Specification = SprintBasedReleaseSpecificationTO;

const thisMonth = () => YearMonth.parseDate(new Date());

export function createProjectState(id: () => string) {
    const today = createToday();
    const [month, setMonth] = createSignal(thisMonth());
    const project = createMemo(() => {
        today();
        month();
        return findProject(id());
    });
    const calendar = createMemo(() => {
        today();
        return findCalendar(id(), month().toFormattedString());
    });
    const specifications = createMemo(() => project().specifications.map(({sprintBased}) => sprintBased));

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
        month: () => latest(month),
        isThisMonth: () => month().toFormattedString() === YearMonth.parseDate(new Date(today())).toFormattedString(),
        loadingMonth: () => isPending(() => calendar()),
        nextMonth: () => void setMonth(month => month.next()),
        previousMonth: () => void setMonth(month => month.previous()),
        toThisMonth: () => {
            const now = thisMonth();
            setMonth(month => month.toFormattedString() === now.toFormattedString() ? month : now);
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
