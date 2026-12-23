import type {CalendarTO} from './domain/CalendarTO.ts';
import type {CreateProjectTO, ProjectIdTO, ProjectTO, UpdateProjectTO} from './domain/ProjectTO.ts';

const NO_ANSWER = 'The server didn’t answer. Try again in a moment.';
const SENTENCES: Record<string, string> = {
    PROJECT_NAME_SHOULD_NOT_BE_NULL: 'Give the project a name.',
    RESCHEDULING_FROM_DATE_SHOULD_BE_A_RELEASE_DATE: 'There’s no release on that date to move.',
    FROM_DATE_SHOULD_BE_BEFORE_TO_DATE: 'The new date has to be after the old one.',
    'Something went wrong': NO_ANSWER,
};

export class NotFound extends Error {
}

async function send<Answer>(path: string, method = 'GET', body?: unknown): Promise<Answer> {
    const response = await fetch(`/api/v1/projects${path}`, {
        method,
        headers: {'Accept': 'application/json', 'Content-Type': 'application/json'},
        body: JSON.stringify(body)
    }).catch(() => undefined);
    if (response?.status === 404) throw new NotFound();
    const answer = await response?.json().catch(() => undefined);
    if (response?.ok && answer) return answer;
    throw new Error(Array.isArray(answer) ? answer.map(({message}) => SENTENCES[message] ?? message).join(' ') : NO_ANSWER);
}

export const findProject = (id: string) => send<ProjectTO>(`/${id}`);
export const findCalendar = (id: string, yearMonth: string) => send<CalendarTO>(`/${id}/calendar?yearMonth=${yearMonth}`);
export const createProject = (project: CreateProjectTO) => send<ProjectIdTO>('', 'POST', project);
export const updateProject = (id: string, project: UpdateProjectTO) => send<ProjectIdTO>(`/${id}`, 'PUT', project);
