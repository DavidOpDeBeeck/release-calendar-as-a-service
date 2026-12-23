import type {Locator, Page} from '@playwright/test';
import {expect, releaseOf, test, THREE} from './calendar.ts';
import type {Release} from './server.ts';

const every = (environment: string, version: number, start: string, sprintLength: number, more: Partial<Release> = {}): Release =>
    ({environment, version, start, sprintLength, color: 'blue', ...more});
const lanesOf = (page: Page, week: string, environment: string) =>
    page.getByRole('region', {name: `Week of ${week}`}).getByRole('group', {name: environment, exact: true});
const lineOn = (page: Page, week: string, environment: string, weekday: number) =>
    lanesOf(page, week, environment).locator('.run').nth(weekday).evaluate(run => getComputedStyle(run, '::before').backgroundImage);

test('shows where a release was, and where it went', async ({page, server}) => {
    server.add('webshop', 'Webshop', THREE);
    await page.goto('/webshop');
    const prd = lanesOf(page, '11 January', 'PRD');
    await expect(prd.locator('.pill[data-kind=gone]')).toBeVisible();
    await expect(prd.locator('.pill[data-kind=gone]')).toHaveText('PRD 120');
    await expect(prd.locator('.pill[data-kind=release]')).toBeVisible();
    await expect(prd.getByText('would be Wed 13 Jan')).toBeAttached();
    await expect(prd.getByText('on Fri 15 Jan, moved from Wed 13 Jan')).toBeAttached();
    expect(await lineOn(page, '11 January', 'PRD', 3)).toContain('repeating-linear-gradient');
    expect(await lineOn(page, '11 January', 'PRD', 5)).toBe('none');
});

test('keeps the version in use in sight when the release of Monday moves', async ({page, server}) => {
    server.add('webshop', 'Webshop', [every('ACC', 1, '2027-01-04', 7, {moved: {'2027-01-11': '2027-01-15'}})]);
    await page.goto('/webshop');
    const acc = lanesOf(page, '11 January', 'ACC');
    await expect(acc.locator('.pill[data-kind=now]')).toHaveText('ACC 1');
    await expect(acc.locator('.pill[data-kind=now]')).toBeVisible();
    await expect(releaseOf(page, 'ACC', '2', 'Fri 15 Jan')).toBeVisible();
});

test('shows a first release that moved', async ({page, server}) => {
    server.add('webshop', 'Webshop', [every('ACC', 5, '2027-01-12', 14, {moved: {'2027-01-12': '2027-01-15'}})]);
    await page.goto('/webshop');
    const acc = lanesOf(page, '11 January', 'ACC');
    await expect(acc.locator('.pill[data-kind=gone]')).toHaveText('ACC 5');
    await expect(releaseOf(page, 'ACC', '5', 'Fri 15 Jan')).toBeVisible();
    expect(await lineOn(page, '11 January', 'ACC', 2)).toContain('repeating-linear-gradient');
    expect(await lineOn(page, '11 January', 'ACC', 0)).toBe('none');
});

test('keeps two rhythms of one environment apart', async ({page, server}) => {
    server.add('webshop', 'Webshop', [
        every('QA', 1, '2027-01-11', 14, {moved: {'2027-01-11': '2027-01-15'}}),
        every('QA', 9, '2027-01-13', 14),
    ]);
    await page.goto('/webshop');
    const [first, second] = [lanesOf(page, '11 January', 'QA').nth(0), lanesOf(page, '11 January', 'QA').nth(1)];
    await expect(first.locator('.pill[data-kind=release]')).toHaveText('QA 1');
    await expect(second.locator('.pill[data-kind=release]')).toHaveText('QA 9');
    await expect(first.getByText('on Fri 15 Jan')).toBeAttached();
    await expect(second.getByText('on Wed 13 Jan')).toBeAttached();
});

test('shows what someone else added in the next month', async ({page, server}) => {
    server.add('webshop', 'Webshop', THREE);
    await page.goto('/webshop');
    await expect(page.getByRole('group', {name: 'DEMO'})).toHaveCount(0);
    server.add('webshop', 'Webshop', [...THREE, every('DEMO', 1, '2027-02-03', 14)]);
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(releaseOf(page, 'DEMO', '1', 'Wed 3 Feb')).toBeVisible();
});

test('keeps two rhythms apart that have the same name, version and color', async ({page, server}) => {
    server.add('webshop', 'Webshop', [every('QA', 1, '2027-01-04', 14), every('QA', 1, '2027-01-13', 14)]);
    await page.goto('/webshop');
    await expect(lanesOf(page, '11 January', 'QA').locator('.pill[data-kind=release]')).toHaveCount(1);
    await expect(lanesOf(page, '11 January', 'QA').nth(1).getByText('on Wed 13 Jan')).toBeAttached();
});

const boxesOf = async (pills: Locator) => (await Promise.all((await pills.all()).map(pill => pill.boundingBox()))).filter(box => box !== null);
const apart = async (pills: Locator) => {
    const boxes = await boxesOf(pills);
    return boxes.slice(1).every((box, i) => box.x >= boxes[i].x + boxes[i].width);
};

for (const width of [360, 800, 1280, 1440]) {
    test(`keeps long names off the next release, ${width} wide`, async ({page, server}) => {
        await page.setViewportSize({width, height: 700});
        server.add('webshop', 'Webshop', [every('PRODUCTION-EUROPE', 123, '2027-01-05', 1), every('CUSTOMER-NORTH', 123, '2027-01-04', 7, {moved: {'2027-01-11': '2027-01-12'}}),
            every('BUILD', 123456, '2027-01-04', 7, {moved: {'2027-01-11': '2027-01-12'}}), every('CUSTOMER-SOUTH', 123, '2027-01-13', 14, {moved: {'2027-01-13': '2027-01-15'}})]);
        await page.goto('/webshop');
        const pills = lanesOf(page, '11 January', 'PRODUCTION-EUROPE').locator('.pill');
        await expect(pills).toHaveCount(7);
        await expect.poll(() => apart(pills)).toBe(true);
        const moved = lanesOf(page, '11 January', 'CUSTOMER-NORTH');
        for (const environment of ['CUSTOMER-NORTH', 'BUILD', 'CUSTOMER-SOUTH'])
            await expect.poll(() => apart(lanesOf(page, '11 January', environment).locator('.pill'))).toBe(true);
        await expect(moved.getByText('CUSTOMER-NORTH 124 would be Mon 11 Jan, moved to Tue 12 Jan')).toBeAttached();
    });
}

test('crosses out a long version too, where there is room', async ({page, server}) => {
    await page.setViewportSize({width: 1440, height: 800});
    server.add('webshop', 'Webshop', [every('BUILD', 123456, '2027-01-04', 7, {moved: {'2027-01-11': '2027-01-12'}})]);
    await page.goto('/webshop');
    await expect(lanesOf(page, '11 January', 'BUILD').locator('.pill[data-kind=gone]')).toBeVisible();
    await expect(lanesOf(page, '11 January', 'BUILD').locator('.pill[data-kind=now]')).toBeVisible();
});

test('says which environment it is where a line starts, also on a phone', async ({page, server}) => {
    await page.setViewportSize({width: 360, height: 700});
    server.add('webshop', 'Webshop', [every('DEMO', 12345, '2027-01-13', 14), every('LAST', 123, '2027-01-17', 14), every('DAILY', 123, '2027-01-12', 1), every('STAGING', 44, '2027-01-05', 7)]);
    await page.goto('/webshop');
    for (const environment of ['DEMO', 'LAST', 'DAILY', 'STAGING']) {
        const name = lanesOf(page, '11 January', environment).locator('[data-named] .pill-name');
        await expect(name).toBeVisible();
        expect(await name.evaluate(({scrollWidth, clientWidth}) => scrollWidth - clientWidth)).toBeLessThanOrEqual(1);
    }
});

test('starts a line only where the environment starts', async ({page, server}) => {
    server.add('webshop', 'Webshop', [every('ACC', 1, '2026-12-21', 7), every('DEMO', 1, '2027-01-11', 7)]);
    await page.goto('/webshop');
    await expect(lanesOf(page, '28 December', 'ACC').locator('.run').first()).not.toHaveAttribute('data-first');
    await expect(lanesOf(page, '11 January', 'DEMO').locator('.run').first()).toHaveAttribute('data-first');
});
