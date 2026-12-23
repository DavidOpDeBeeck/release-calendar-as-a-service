import {createContext, createMemo, createSignal, isPending, latest, refresh, useContext} from 'solid-js';
import {findCalendar, findProject, updateProject} from './api.ts';
import type {SprintBasedReleaseSpecificationTO} from './domain/ReleaseTO.ts';
import {YearMonth} from './domain/YearMonth.ts';

export type Specification = SprintBasedReleaseSpecificationTO;

const thisMonth = () => YearMonth.parseDate(new Date());

export function createProjectState(id: () => string) {
    const [month, setMonth] = createSignal(thisMonth());
    const project = createMemo(() => {
        month();
        return findProject(id());
    });
    const calendar = createMemo(() => findCalendar(id(), month().toFormattedString()));
    const specifications = createMemo(() => project().specifications.map(({sprintBased}) => sprintBased));

    const [saves, setSaves] = createSignal(0);

    const reload = () => {
        refresh(project);
        refresh(calendar);
    };

    return {
        id,
        project,
        calendar,
        specifications,
        reload,
        saves,
        month: () => latest(month),
        isThisMonth: () => month().toFormattedString() === thisMonth().toFormattedString(),
        loadingMonth: () => isPending(() => calendar()),
        nextMonth: () => void setMonth(month => month.next()),
        previousMonth: () => void setMonth(month => month.previous()),
        toThisMonth: () => {
            const now = thisMonth();
            setMonth(month => month.toFormattedString() === now.toFormattedString() ? month : now);
        },
        save: async (change: (specifications: Specification[]) => Specification[]) => {
            await updateProject(id(), {
                name: project().name,
                specifications: change(specifications()).map(sprintBased => ({sprintBased}))
            });
            setSaves(saves => saves + 1);
            reload();
        },
    };
}

export const ProjectContext = createContext<ReturnType<typeof createProjectState>>();
export const useProject = () => useContext(ProjectContext);
