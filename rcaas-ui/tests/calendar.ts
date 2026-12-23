import {expect, test as base, type BrowserContext, type Locator, type Page} from '@playwright/test';
import {InventedServer, type Release} from './server.ts';

export {expect};
export const TODAY = '2027-01-14';

export const THREE: Release[] = [
    {environment: 'TST', version: 118, start: '2026-11-04', sprintLength: 14, color: 'blue'},
    {environment: 'ACC', version: 117, start: '2026-11-11', sprintLength: 14, color: 'orange'},
    {environment: 'PRD', version: 116, start: '2026-11-18', sprintLength: 14, color: 'green', moved: {'2027-01-13': '2027-01-15'}},
];

export const EIGHTEEN: Release[] = [
    {environment: 'DEV', version: 143, start: '2026-11-02', sprintLength: 7, color: 'red'},
    {environment: 'TST', version: 141, start: '2026-11-04', sprintLength: 7, color: 'orange'},
    {environment: 'INT', version: 134, start: '2026-11-06', sprintLength: 14, color: 'yellow'},
    {environment: 'QA', version: 133, start: '2026-11-10', sprintLength: 14, color: 'pink'},
    {environment: 'LOAD', version: 131, start: '2026-11-05', sprintLength: 28, color: 'purple'},
    {environment: 'DEMO', version: 130, start: '2026-11-12', sprintLength: 28, color: 'cyan'},
    {environment: 'DOCS', version: 130, start: '2026-11-17', sprintLength: 28, color: 'teal'},
    {environment: 'UAT BE', version: 132, start: '2026-11-11', sprintLength: 14, color: 'blue'},
    {environment: 'UAT NL', version: 132, start: '2026-11-12', sprintLength: 14, color: 'blue'},
    {environment: 'UAT DE', version: 131, start: '2026-11-19', sprintLength: 14, color: 'blue'},
    {environment: 'ACC BE', version: 130, start: '2026-11-18', sprintLength: 14, color: 'orange'},
    {environment: 'ACC NL', version: 130, start: '2026-11-19', sprintLength: 14, color: 'orange', moved: {'2027-01-14': '2027-01-18'}},
    {environment: 'ACC DE', version: 129, start: '2026-11-26', sprintLength: 14, color: 'orange'},
    {environment: 'PRE', version: 129, start: '2026-11-25', sprintLength: 28, color: 'purple'},
    {environment: 'PRD BE', version: 127, start: '2026-11-25', sprintLength: 28, color: 'green'},
    {environment: 'PRD NL', version: 127, start: '2026-11-26', sprintLength: 28, color: 'green'},
    {environment: 'PRD DE', version: 126, start: '2026-11-10', sprintLength: 28, color: 'green'},
    {environment: 'PRD FR', version: 126, start: '2026-11-17', sprintLength: 28, color: 'green'},
];

export const connect = async (context: BrowserContext, server: InventedServer) => {
    await context.clock.setFixedTime(`${TODAY}T10:00`);
    await context.route('**/api/**', async route => {
        const request = route.request();
        const answer = await server.answer(new Request(request.url(), {method: request.method(), body: request.postData()}));
        await route.fulfill({status: answer.status, headers: Object.fromEntries(answer.headers), body: await answer.text()});
    });
};

export const test = base.extend<{ server: InventedServer }>({
    server: [async ({context}, use) => {
        const server = new InventedServer(TODAY);
        await connect(context, server);
        await use(server);
    }, {auto: true}],
});

export const releaseOf = (page: Page, environment: string, version: string, day: string) =>
    page.getByRole('group', {name: environment, exact: true, includeHidden: true})
        .locator('.run', {hasText: `on ${day}`})
        .locator('.pill[data-kind=release]', {hasText: new RegExp(`(^|\\s)${version}$`)});

export const monthOf = (page: Page, name: string) => page.getByRole('region', {name, exact: true});

export const dayOf = (page: Page, date: string) => page.locator(`.rows time[datetime="${date}"]`);

export const runsOf = async (line: Locator) => {
    await expect(line.locator('.runs')).toHaveCount(3);
    return line.locator('.runs').nth(1);
};

export const drawn = (page: Page) => page.locator('.rows').evaluate(async view => {
    await Promise.all(view.getAnimations({subtree: true}).map(({finished}) => finished));
});
