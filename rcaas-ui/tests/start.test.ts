import type {Page} from '@playwright/test';
import {expect, test, TODAY} from './calendar.ts';

const FIRST = 'Version 124 of Webshop goes to TST in 3 days.';
const REST = 6000;
const LONG = 'Gypsygrapejellyquay'.repeat(4).slice(0, 60);

const sentence = (page: Page) => page.getByRole('paragraph', {includeHidden: true}).filter({hasText: 'goes to'});
const openWithClock = async (page: Page) => {
    await page.clock.install({time: `${TODAY}T10:00`});
    await page.goto('/');
    await expect(sentence(page)).toHaveText(FIRST);
};

test('starts a project with only a name', async ({page}) => {
    await page.goto('/');
    await page.getByRole('button', {name: 'Create project'}).click();
    await expect(page.getByRole('alert')).toHaveText('Give the project a name.');
    await expect(page.getByLabel('Project name')).toBeFocused();

    await page.getByLabel('Project name').fill('Webshop');
    await expect(page.getByRole('alert')).toBeHidden();
    await page.getByRole('button', {name: 'Create project'}).click();
    await expect(page).toHaveURL(/webshop-robin-robin$/);
    await expect(page.getByRole('heading', {name: 'Webshop'})).toBeVisible();
    await expect(page).toHaveTitle('Webshop');
});

test('says so when the server doesn’t answer', async ({page, server}) => {
    server.broken = true;
    await page.goto('/');
    await page.getByLabel('Project name').fill('Webshop');
    await page.getByLabel('Project name').press('Enter');
    await expect(page.getByRole('alert')).toHaveText('The server didn’t answer. Try again in a moment.');
});

test('tells what a calendar does, also to a screen reader', async ({page}) => {
    await page.goto('/');
    await expect(page.getByRole('heading', {name: 'Release Calendar: know what’s out, and what’s next.'})).toBeAttached();
    await expect(page.getByRole('paragraph')).toHaveCount(0);
    await expect(sentence(page)).toHaveText(FIRST);
});

test('goes from release to release', async ({page}) => {
    await openWithClock(page);
    await page.clock.runFor(REST);
    await expect(sentence(page)).toHaveText('Version 124 of Webshop goes to TST today.');
    await page.clock.runFor(REST);
    await expect(sentence(page)).toHaveText('Version 122 of Webshop goes to ACC today.');
});

test('stands still in the field and once there’s a name', async ({page}) => {
    await openWithClock(page);
    const field = page.getByLabel('Project name');
    await field.focus();
    await page.clock.runFor(3 * REST);
    await expect(sentence(page)).toHaveText(FIRST);

    await field.fill('Shop');
    await field.blur();
    await page.clock.runFor(3 * REST);
    await expect(sentence(page)).toHaveText('Version 124 of Shop goes to TST in 3 days.');

    await field.fill('');
    await field.blur();
    await page.clock.runFor(REST);
    await expect(sentence(page)).toHaveText('Version 124 of Webshop goes to TST today.');
});

test('stands still while nobody sees it', async ({page}) => {
    await openWithClock(page);
    const setHidden = (hidden: boolean) => page.evaluate(hidden => {
        Object.defineProperty(document, 'hidden', {configurable: true, value: hidden});
        document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await setHidden(true);
    await page.clock.runFor(3 * REST);
    await expect(sentence(page)).toHaveText(FIRST);
    await setHidden(false);
    await page.clock.runFor(REST);
    await expect(sentence(page)).toHaveText('Version 124 of Webshop goes to TST today.');
});

test('stands still with reduced motion', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await openWithClock(page);
    await page.clock.runFor(3 * REST);
    await expect(sentence(page)).toHaveText(FIRST);
});

test('keeps the field in place while you type, also a long name', async ({page}) => {
    await page.goto('/');
    const field = page.getByLabel('Project name');
    const place = await field.boundingBox();
    for (const name of ['Shop', 'Webshop for everyone', LONG, `${LONG}${LONG}`]) {
        await field.fill(name);
        await expect(sentence(page)).toContainText(name);
        expect(await field.boundingBox()).toEqual(place);
    }
    await field.fill('');
    await page.getByRole('button', {name: 'Create project'}).click();
    await expect(page.getByRole('alert')).toBeVisible();
    expect(await field.boundingBox()).toEqual(place);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
