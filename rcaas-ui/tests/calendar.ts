import {expect, test as base, type BrowserContext, type Page} from '@playwright/test';
import {InventedServer, type Release} from './server.ts';

export {expect};
export const TODAY = '2027-01-14';

export const THREE: Release[] = [
    {environment: 'TST', version: 118, start: '2026-11-04', sprintLength: 14, color: 'blue'},
    {environment: 'ACC', version: 117, start: '2026-11-11', sprintLength: 14, color: 'orange'},
    {environment: 'PRD', version: 116, start: '2026-11-18', sprintLength: 14, color: 'green', moved: {'2027-01-13': '2027-01-15'}},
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
