import type {Page} from '@playwright/test';
import {expect, test, THREE} from './calendar.ts';

test.beforeEach(({server}) => server.add('webshop', 'Webshop', THREE));

const openSettings = async (page: Page) => {
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Show settings'}).click();
};

const fillRelease = async (page: Page, sprintLength: string) => {
    await page.getByLabel('Environment').fill('DEMO');
    await page.getByLabel('Version', {exact: true}).fill('7');
    await page.getByLabel('Start date').fill('2027-01-12');
    await page.getByLabel('Sprint length', {exact: true}).fill(sprintLength);
};

test('keeps the first change when the next one follows at once', async ({page, server}) => {
    await openSettings(page);
    server.slowness = 400;
    const remove = (environment: string) => page.getByRole('button', {name: `Remove ${environment}`}).elementHandle();
    const both = [await remove('TST'), await remove('ACC')];
    await page.evaluate(buttons => buttons.forEach(button => (button as HTMLElement).click()), both);
    await expect(page.getByRole('heading', {name: 'TST'})).toHaveCount(0);
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect.poll(() => server.busy).toBe(false);
    await page.reload();
    await page.getByRole('button', {name: 'Show settings'}).click();
    await expect(page.getByRole('article').getByRole('heading')).toHaveText(['ACC', 'PRD']);
});

test('removes one environment with a double click', async ({page}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Remove TST'}).dblclick({delay: 60});
    await expect(page.getByRole('heading', {name: 'TST'})).toHaveCount(0);
    await page.waitForTimeout(300);
    await expect(page.getByRole('article').getByRole('heading')).toHaveText(['ACC', 'PRD']);
});

test('asks for a sprint of at least a day', async ({page}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await fillRelease(page, '');
    await page.getByRole('button', {name: 'Lower Sprint length'}).click();
    await expect(page.getByLabel('Sprint length', {exact: true})).toHaveValue('1');
    await page.getByLabel('Sprint length', {exact: true}).fill('0');
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByText('Use at least 1 day.')).toBeVisible();
});

test('starts afresh in another calendar', async ({page, server}) => {
    server.add('shop', 'Shop', THREE);
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByLabel('Environment').fill('DEMO');
    await page.evaluate(() => {
        history.pushState(null, '', '/shop');
        dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('heading', {name: 'Shop'})).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('keeps the keyboard in the settings', async ({page}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).press('Enter');
    await expect(page.getByLabel('Environment')).toBeFocused();
    await page.getByRole('button', {name: 'Cancel'}).press('Enter');
    await expect(page.getByRole('dialog').locator(':focus')).toHaveCount(1);
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('January 2027')).toBeAttached();
});

test('stays closed when it’s closed while saving', async ({page, server}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await fillRelease(page, '7');
    server.slowness = 400;
    await page.getByRole('button', {name: 'Add release'}).click();
    await page.getByRole('button', {name: 'Close'}).click();
    await expect(page.locator('[data-date="2027-01-19"]').getByText('DEMO 8')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('keeps the drawer open when selecting text ends outside it', async ({page, isMobile}) => {
    test.skip(isMobile, 'There is no space next to the drawer.');
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByLabel('Environment').fill('DEMO');
    const field = (await page.getByLabel('Environment').boundingBox())!;
    await page.mouse.move(field.x + 40, field.y + 10);
    await page.mouse.down();
    await page.mouse.move(100, field.y + 10, {steps: 4});
    await page.mouse.up();
    await expect(page.getByLabel('Environment')).toHaveValue('DEMO');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.mouse.click(100, 300);
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('keeps the focus in the settings when the last one is removed', async ({page, server}) => {
    server.add('webshop', 'Webshop', THREE.slice(0, 1));
    await openSettings(page);
    await page.getByRole('button', {name: 'Remove TST'}).press('Enter');
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(page.getByRole('dialog').locator(':focus')).toHaveCount(1);
});

test('opens the settings of a project with a sprint of zero days', async ({page, server}) => {
    server.add('webshop', 'Webshop', [{...THREE[0], start: '2025-11-05', sprintLength: 0}, THREE[1]]);
    await page.goto('/webshop');
    await expect(page.getByRole('heading', {name: 'The calendar didn’t load'})).toBeVisible();
    await page.getByRole('button', {name: 'Show settings'}).click();
    await expect(page.getByText('since Wed 5 Nov 2025')).toBeVisible();
    await expect(page.getByText('since Wed 11 Nov,')).toBeVisible();
    await page.getByRole('button', {name: 'Remove TST'}).click();
    await expect(page.getByRole('article')).toHaveCount(1);
    await page.getByRole('button', {name: 'Close'}).click();
    await expect(page.locator('[data-date="2027-01-06"]').getByText('ACC 121')).toBeVisible();
});

test('takes a version of at most nine digits', async ({page}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    const version = page.getByLabel('Version', {exact: true});
    await version.fill('9999999991');
    await expect(version).toHaveValue('999999999');
    await version.press('ArrowUp');
    await expect(version).toHaveValue('999999999');
});
