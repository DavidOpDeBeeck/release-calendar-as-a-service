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
    await expect(page.getByRole('heading', {name: 'Know what’s out, and what’s next.'})).toBeAttached();
    await expect(page.getByRole('paragraph')).toHaveText(['It shows which version each environment uses, and on which day the next one comes.']);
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
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        const cut = await page.locator('.sentence-version, .sentence-project').evaluateAll(parts => parts.some(({scrollWidth, clientWidth}) => clientWidth && scrollWidth > clientWidth + 1));
        if (name !== LONG) expect(cut).toBe(name.length > LONG.length);
    }
    await field.fill('');
    await page.getByRole('button', {name: 'Create project'}).click();
    await expect(page.getByRole('alert')).toBeVisible();
    expect(await field.boundingBox()).toEqual(place);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('goes on through the days at midnight', async ({page}) => {
    await page.clock.install({time: '2027-01-31T23:59:57'});
    await page.goto('/');
    await page.clock.runFor(REST);
    const days = await page.locator('.passing-day').allTextContents();
    const start = days.indexOf('1', days.indexOf('31'));
    expect(days.slice(start, start + 12)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    expect(days.filter(day => day === '10').length).toBe(2);
});

test('keeps the name while the project is made', async ({page, server}) => {
    server.slowness = 800;
    await page.goto('/');
    const field = page.getByLabel('Project name');
    await field.fill('Webshop');
    await field.press('Enter');
    await expect(field).toHaveJSProperty('readOnly', true);
    await expect(page.getByRole('heading', {name: 'Webshop'})).toBeVisible();
});

for (const width of [1280, 1920, 2560]) {
    test(`keeps the names off the release of today, ${width} wide`, async ({page, isMobile}) => {
        test.skip(isMobile);
        await page.setViewportSize({width, height: 900});
        await openWithClock(page);
        await page.clock.runFor(REST);
        await page.clock.runFor(2000);
        const name = await page.locator('.passing-name').first().evaluate(name => name.getBoundingClientRect().right);
        await expect.poll(() => page.locator('.passing-release:not([data-past])').first().evaluate(release => release.getBoundingClientRect().left)).toBeGreaterThan(name - 13);
    });
}
