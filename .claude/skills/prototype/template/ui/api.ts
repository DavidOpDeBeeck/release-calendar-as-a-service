// What the server has, over HTTP. In a pane that's the invented one.
import type {CalendarTO} from '../../domain/CalendarTO.ts';
import type {CreateProjectTO, ProjectIdTO, ProjectTO, UpdateProjectTO} from '../../domain/ProjectTO.ts';

async function ask<Answer>(path: string, method = 'GET', sent?: unknown): Promise<Answer> {
  const response = await fetch(`/api/v1/projects${path}`, {method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(sent)});
  if (response.status === 404) throw new Error('NOT_FOUND');
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.map(({message}: { message: string }) => message).join(', '));
  return answer;
}

export const findProject = (id: string) => ask<ProjectTO>(`/${id}`);
export const findCalendar = (id: string, yearMonth: string) => ask<CalendarTO>(`/${id}/calendar?yearMonth=${yearMonth}`);
export const createProject = (project: CreateProjectTO) => ask<ProjectIdTO>('', 'POST', project);
export const updateProject = (id: string, project: UpdateProjectTO) => ask<ProjectIdTO>(`/${id}`, 'PUT', project);
