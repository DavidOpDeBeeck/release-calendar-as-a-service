import type {Page} from '@playwright/test';
import {connect, expect, releaseOf, test, THREE} from './calendar.ts';
import type {Release} from './server.ts';

const SEVEN: Release[] = [
    ...THREE,
    {environment: 'DEV', version: 140, start: '2026-11-02', sprintLength: 7, color: 'red'},
    {environment: 'DEMO', version: 110, start: '2026-11-12', sprintLength: 28, color: 'cyan'},
    {environment: 'UAT', version: 115, start: '2026-11-18', sprintLength: 14, color: 'purple'},
    {environment: 'NEW', version: 1, start: '2027-06-01', sprintLength: 14, color: 'pink'},
];

test.beforeEach(({server}) => {
    server.add('webshop', 'Webshop', THREE);
    server.add('portal', 'Portal', SEVEN);
});

const openSettings = async (page: Page, project = 'webshop') => {
    await page.goto(`/${project}`);
    await page.getByRole('button', {name: 'Show settings'}).click();
};
const environment = (page: Page, name: string) => page.getByRole('article').filter({has: page.getByRole('heading', {name})});
const fillRelease = async (page: Page, sprintLength: string) => {
    await page.getByLabel('Environment', {exact: true}).fill('DEMO');
    await page.getByLabel('Version', {exact: true}).fill('7');
    await page.getByLabel('Start date').fill('2027-01-12');
    await page.getByLabel('Sprint length', {exact: true}).fill(sprintLength);
};
const settle = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().map(({finished}) => finished.catch(() => undefined))));

test('shows a card per environment, with what is in use and what comes next', async ({page}) => {
    await openSettings(page);
    await expect(page.getByRole('dialog', {name: 'Settings'})).toBeVisible();
    const tst = environment(page, 'TST');
    await expect(tst.getByText('TST 123')).toBeVisible();
    await expect(tst.getByText('Wed 27 Jan')).toBeVisible();
    await expect(tst.getByText('Every 14 days since Wed 4 Nov, from version 118')).toBeVisible();
    await expect(environment(page, 'PRD').getByText('Moved from Wed 13 Jan to Fri 15 Jan')).toBeVisible();
});

test('opens an environment in place when there are many', async ({page}) => {
    await openSettings(page, 'portal');
    const row = page.getByRole('button', {name: /^DEMO/});
    const move = environment(page, 'DEMO').getByRole('button', {name: 'Move a release'});
    await expect(row).toHaveText(/DEMO in use 112 next 113 on Thu 4 Feb/);
    await expect(page.getByRole('button', {name: /^NEW/})).toHaveText(/NEW – Nothing soon/);
    await expect(move).toBeHidden();
    await settle(page);
    const before = await row.boundingBox();

    await row.hover();
    await page.mouse.down();
    await settle(page);
    expect(await row.boundingBox()).toEqual(before);
    await page.mouse.up();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await expect(move).toBeVisible();
    await settle(page);
    expect(await row.boundingBox()).toEqual(before);

    const lower = page.getByRole('button', {name: /^UAT/});
    const lowerBefore = await lower.boundingBox();
    await lower.press('Enter');
    await expect(environment(page, 'UAT').getByRole('button', {name: 'Move a release'})).toBeVisible();
    await settle(page);
    expect(await lower.boundingBox()).toEqual(lowerBefore);

    await row.press('Enter');
    await expect(move).toBeHidden();
    await settle(page);
    expect(await row.boundingBox()).toEqual(before);
    await expect(page.getByRole('button', {name: 'Add a release'})).toBeInViewport({ratio: .99});
});

test('fits a long name on a line', async ({page, server}) => {
    server.add('long', 'Long', [...SEVEN, {environment: 'Customer acceptance for Belgium, the Netherlands and Luxembourg', version: 1130, start: '2026-11-12', sprintLength: 14, color: 'blue'}]);
    await openSettings(page, 'long');
    await expect(page.getByRole('button', {name: /^Customer acceptance/}).getByText('Thu 21 Jan')).toBeInViewport({ratio: .99});
    await expect(page.getByRole('button', {name: /^DEV/}).getByText('Mon 18 Jan')).toBeInViewport({ratio: .99});
});

test('previews a release while it is filled in', async ({page}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await expect(page.getByRole('dialog', {name: 'New release'})).toBeVisible();
    await expect(page.getByRole('radio', {name: 'Red'})).toBeChecked();
    await expect(page.getByText('PRD ?')).toBeVisible();
    await expect(page.getByText('First day')).toBeVisible();

    await page.getByLabel('Environment', {exact: true}).fill('DEMO');
    await page.getByLabel('Version', {exact: true}).fill('7');
    await expect(page.getByText('DEMO 7')).toBeVisible();
    await page.getByLabel('Start date').fill('2027-01-12');
    await expect(page.getByText('Tue 12 Jan')).toBeVisible();
    await expect(page.getByText('And so on')).toBeVisible();
    await page.getByLabel('Sprint length', {exact: true}).fill('7');
    await expect(page.getByText('Tue 19 Jan')).toBeVisible();
    await expect(page.getByText('Tue 26 Jan')).toBeVisible();

    await page.getByLabel('Sprint length', {exact: true}).fill('99999999999999999999');
    await expect(page.getByText('And so on')).toBeVisible();
});

test('chooses the first color that nobody uses', async ({page}) => {
    await openSettings(page, 'portal');
    await page.getByRole('button', {name: 'Add a release'}).click();
    await expect(page.getByRole('radio', {name: 'Yellow'})).toBeChecked();
});

test('adds a release that others see too', async ({page, browser, server}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByText('Name the environment, such as PRD.')).toBeVisible();
    await expect(page.getByLabel('Environment', {exact: true})).toBeFocused();

    await page.getByLabel('Environment', {exact: true}).fill('DEMO');
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByLabel('Version', {exact: true})).toBeFocused();
    await page.getByLabel('Version', {exact: true}).fill('7');
    await page.getByLabel('Start date').fill('2027-01-12');
    await page.getByLabel('Sprint length', {exact: true}).fill('7');
    await page.getByRole('radio', {name: 'Purple'}).click();
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(environment(page, 'DEMO').getByText('Every 7 days since Tue 12 Jan, from version 7')).toBeInViewport();
    await page.getByRole('button', {name: 'Close'}).click();
    await expect(releaseOf(page, 'DEMO', '8', 'Tue 19 Jan')).toBeVisible();

    const elsewhere = await browser.newContext();
    await connect(elsewhere, server);
    const other = await elsewhere.newPage();
    await openSettings(other, new URL(page.url()).pathname.slice(1));
    await expect(releaseOf(other, 'DEMO', '8', 'Tue 19 Jan')).toBeVisible();
    await expect(environment(other, 'DEMO').getByText('DEMO 7')).toBeVisible();
    await elsewhere.close();
});

test('shows the release that was added open, and in view, when there are many', async ({page}) => {
    await page.setViewportSize({width: 390, height: 420});
    await openSettings(page, 'portal');
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByLabel('Environment', {exact: true}).fill('LAST');
    await page.getByLabel('Version', {exact: true}).fill('1');
    await page.getByLabel('Start date').fill('2027-01-20');
    await page.getByLabel('Sprint length', {exact: true}).fill('1');
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByRole('button', {name: /^LAST/})).toHaveAttribute('aria-expanded', 'true');
    await expect(environment(page, 'LAST').getByText('Every day since Wed 20 Jan, from version 1')).toBeInViewport();
});

test('asks for a sprint of at least a day', async ({page}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await fillRelease(page, '');
    await page.getByRole('button', {name: 'Lower Sprint length'}).click();
    await expect(page.getByLabel('Sprint length', {exact: true})).toHaveValue('1');
    await page.getByLabel('Sprint length', {exact: true}).fill('0');
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByRole('alert')).toHaveText('Use at least 1 day.');
    await expect(page.getByLabel('Sprint length', {exact: true})).toBeFocused();
    await expect(page.getByRole('dialog', {name: 'New release'})).toBeVisible();
});

test('moves an upcoming release, and back', async ({page}) => {
    await openSettings(page);
    const tst = environment(page, 'TST');
    await tst.getByRole('button', {name: 'Move a release'}).click();
    await expect(page.getByRole('dialog', {name: 'Move a release'})).toBeVisible();
    const upcoming = page.getByRole('group', {name: 'Coming up for TST'}).getByRole('button');
    await expect(upcoming.first()).toHaveText('124 Wed 27 Jan');
    await expect(upcoming.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('From date')).toHaveValue('2027-01-27');

    await page.getByRole('button', {name: '125 Wed 10 Feb'}).click();
    await expect(page.getByLabel('From date')).toHaveValue('2027-02-10');
    await expect(upcoming.first()).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', {name: '124 Wed 27 Jan'}).click();
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(page.getByRole('alert')).toHaveText('Pick the new day.');
    await expect(page.getByLabel('To date')).toBeFocused();
    await page.getByLabel('To date').fill('2027-01-29');
    await expect(page.getByText('2 days later than planned.')).toBeVisible();
    await expect(page.getByText('Fri 29 Jan')).toBeVisible();

    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(tst.getByText('Moved from Wed 27 Jan to Fri 29 Jan')).toBeVisible();
    await expect(releaseOf(page, 'TST', '124', 'Fri 29 Jan')).toBeVisible();

    await tst.getByRole('button', {name: 'Delete rescheduling'}).click();
    await expect(tst.getByText('Moved from')).toBeHidden();
    await expect(releaseOf(page, 'TST', '124', 'Wed 27 Jan')).toBeVisible();
});

test('comes back to the same open environment after moving a release', async ({page}) => {
    await page.setViewportSize({width: 390, height: 420});
    await openSettings(page, 'portal');
    await page.getByRole('button', {name: /^UAT/}).click();
    await environment(page, 'UAT').getByRole('button', {name: 'Move a release'}).click();
    await page.getByLabel('To date').fill('2027-01-30');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(environment(page, 'UAT').getByText('Moved from Wed 27 Jan to Sat 30 Jan')).toBeInViewport();
});

test('says so when there’s no release to move on a day', async ({page}) => {
    await openSettings(page);
    const tst = environment(page, 'TST');
    await tst.getByRole('button', {name: 'Move a release'}).click();
    await page.getByLabel('From date').fill('2027-01-14');
    await page.getByLabel('To date').fill('2027-01-20');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(page.getByRole('alert')).toHaveText('There’s no release on that date to move.');
    await expect(page.getByLabel('To date')).toHaveValue('2027-01-20');

    await page.getByLabel('From date').fill('2027-01-13');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(tst.getByText('Moved from Wed 13 Jan to Wed 20 Jan')).toBeVisible();
});

test('removes an environment', async ({page}) => {
    await openSettings(page);
    await page.getByRole('button', {name: 'Remove ACC'}).click();
    await expect(page.getByRole('heading', {name: 'ACC'})).toBeHidden();
    await expect(page.getByRole('group', {name: 'ACC', includeHidden: true})).toHaveCount(0);
});

test('keeps the others open when an environment is removed', async ({page}) => {
    await openSettings(page, 'portal');
    await page.getByRole('button', {name: /^ACC/}).click();
    await page.getByRole('button', {name: /^DEMO/}).click();
    await page.getByRole('button', {name: 'Remove ACC'}).click();
    await expect(page.getByRole('heading', {name: 'ACC'})).toBeHidden();
    await expect(page.getByRole('button', {name: /^DEMO/})).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('button', {name: /^UAT/})).toHaveAttribute('aria-expanded', 'false');
});

test('opens the settings while what comes next is on its way', async ({page}) => {
    let arrive = () => {};
    const arrived = new Promise<void>(resolve => arrive = resolve);
    await page.route('**/calendar?yearMonth=2027-2', async route => {
        await arrived;
        await route.fallback();
    });
    await openSettings(page);
    const tst = environment(page, 'TST');
    await expect(tst.getByText('Every 14 days')).toBeVisible();
    await expect(tst.getByText('Wed 27 Jan')).toBeHidden();
    await expect(page.getByText('Getting the calendar…')).toBeHidden();
    await settle(page);
    const before = await tst.boundingBox();

    arrive();
    await expect(tst.getByText('Wed 27 Jan')).toBeVisible();
    expect(await tst.boundingBox()).toEqual(before);
});

test('keeps working when what comes next doesn’t load', async ({page}) => {
    await page.route('**/calendar?yearMonth=2027-2', route => route.fulfill({status: 500, json: [{message: 'Something went wrong'}]}));
    await openSettings(page);
    const tst = environment(page, 'TST');
    await expect(tst.getByText('Every 14 days')).toBeVisible();
    await tst.getByRole('button', {name: 'Move a release'}).click();
    await page.getByLabel('From date').fill('2027-01-27');
    await page.getByLabel('To date').fill('2027-01-29');
    await page.unroute('**/calendar?yearMonth=2027-2');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(tst.getByText('Moved from Wed 27 Jan to Fri 29 Jan')).toBeVisible();
    await expect(tst.getByText('TST 123')).toBeVisible();
});

const holdNextProject = async (page: Page) => {
    let arrive = () => {};
    const arrived = new Promise<void>(resolve => arrive = resolve);
    let asked = 0;
    await page.route('**/projects/webshop', async route => {
        if (route.request().method() === 'GET' && ++asked === 2) await arrived;
        await route.fallback();
    });
    return arrive;
};
const openSettingsInFebruary = async (page: Page) => {
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await page.getByRole('button', {name: 'Show settings'}).click();
};

test('keeps what you fill in while another month arrives', async ({page, server}) => {
    const arrive = await holdNextProject(page);
    await openSettingsInFebruary(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByLabel('Environment', {exact: true}).fill('DEMO');
    await page.getByLabel('Version', {exact: true}).fill('7');
    server.add('webshop', 'Webshop', [...THREE, {environment: 'UAT', version: 1, start: '2027-01-12', sprintLength: 7, color: 'red'}]);
    arrive();
    await expect(page.getByRole('group', {name: 'UAT', includeHidden: true})).not.toHaveCount(0);
    await expect(page.getByLabel('Environment', {exact: true})).toHaveValue('DEMO');
    await expect(page.getByLabel('Version', {exact: true})).toHaveValue('7');
    await expect(page.getByLabel('Version', {exact: true})).toBeFocused();
    await expect(page.getByRole('radio', {name: 'Red'})).toBeChecked();

    await page.getByRole('button', {name: 'Cancel'}).click();
    await expect(environment(page, 'UAT').getByText('Tue 19 Jan')).toBeVisible();
});

test('moves the release you chose when someone else removed another environment', async ({page, server}) => {
    const arrive = await holdNextProject(page);
    await openSettingsInFebruary(page);
    await environment(page, 'ACC').getByRole('button', {name: 'Move a release'}).click();
    server.add('webshop', 'Webshop', THREE.slice(1));
    arrive();
    await expect(page.getByRole('group', {name: 'Coming up for ACC'})).toBeVisible();
    await page.getByLabel('To date').fill('2027-01-22');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(environment(page, 'ACC').getByText('Moved from Wed 20 Jan to Fri 22 Jan')).toBeVisible();
    await expect(environment(page, 'PRD').getByText('Moved from Wed 20 Jan')).toBeHidden();
});

test('says so when someone else removed the environment', async ({page, server}) => {
    const arrive = await holdNextProject(page);
    await openSettingsInFebruary(page);
    await environment(page, 'PRD').getByRole('button', {name: 'Move a release'}).click();
    server.add('webshop', 'Webshop', THREE.slice(0, 2));
    arrive();
    await page.getByLabel('From date').fill('2027-01-27');
    await page.getByLabel('To date').fill('2027-01-29');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(page.getByRole('alert')).toHaveText('PRD isn’t in the settings anymore.');
});

test('changes between light and dark in the settings on a phone', async ({page, isMobile}) => {
    await openSettings(page);
    const dark = page.getByRole('button', {name: 'Dark'});
    if (!isMobile) {
        await expect(dark).toBeHidden();
        return;
    }
    await dark.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', {name: 'Light'})).toBeVisible();
});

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

test('starts afresh in another calendar', async ({page, server}) => {
    server.add('shop', 'Shop', THREE);
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByLabel('Environment', {exact: true}).fill('DEMO');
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
    await expect(page.getByLabel('Environment', {exact: true})).toBeFocused();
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
    await expect(releaseOf(page, 'DEMO', '8', 'Tue 19 Jan')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('waits with the next change until what comes next is there too', async ({page}) => {
    await openSettings(page);
    await expect(environment(page, 'TST').getByText('Wed 27 Jan')).toBeVisible();
    let arrive = () => {};
    const arrived = new Promise<void>(resolve => arrive = resolve);
    await page.route('**/calendar?yearMonth=2027-2', async route => {
        await arrived;
        await route.fallback();
    });
    await page.getByRole('button', {name: 'Remove TST'}).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', {name: 'Remove ACC'}).click();
    await page.waitForTimeout(500);
    arrive();
    await expect(environment(page, 'TST')).toHaveCount(0);
    await expect(environment(page, 'ACC')).toBeVisible();
    await page.getByRole('button', {name: 'Remove ACC'}).click();
    await expect(environment(page, 'ACC')).toHaveCount(0);
    await page.reload();
    await page.getByRole('button', {name: 'Show settings'}).click();
    await expect(page.getByRole('article').getByRole('heading')).toHaveText(['PRD']);
});

test('keeps the drawer open when selecting text ends outside it', async ({page, isMobile}) => {
    test.skip(isMobile, 'There is no space next to the drawer.');
    await openSettings(page);
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByLabel('Environment', {exact: true}).fill('DEMO');
    const field = (await page.getByLabel('Environment', {exact: true}).boundingBox())!;
    await page.mouse.move(field.x + 40, field.y + 10);
    await page.mouse.down();
    await page.mouse.move(100, field.y + 10, {steps: 4});
    await page.mouse.up();
    await expect(page.getByLabel('Environment', {exact: true})).toHaveValue('DEMO');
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
    await expect(releaseOf(page, 'ACC', '121', 'Wed 6 Jan')).toBeVisible();
});

test('moves the release of the environment you chose, also with the same name and start', async ({page, server}) => {
    server.add('webshop', 'Webshop', [THREE[0], {...THREE[0], version: 218}]);
    await openSettings(page);
    await environment(page, 'TST').nth(1).getByRole('button', {name: 'Move a release'}).click();
    await expect(page.getByRole('group', {name: 'Coming up for TST'}).getByText('224')).toBeVisible();
    await page.getByLabel('To date').fill('2027-01-29');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(environment(page, 'TST').nth(1).getByText('Moved from')).toBeVisible();
    await expect(environment(page, 'TST').nth(0).getByText('Moved from')).toHaveCount(0);
});

test('knows what is in use on the next day', async ({page, server}) => {
    await openSettings(page);
    await expect(environment(page, 'PRD').getByText('PRD 119')).toBeVisible();
    server.today = '2027-01-15';
    await page.clock.setFixedTime('2027-01-15T07:00');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(environment(page, 'PRD').getByText('PRD 120')).toBeVisible();
});

test('leaves the version open when two moves become one', async ({page, server}) => {
    server.add('webshop', 'Webshop', [{...THREE[0], moved: {'2027-01-13': '2027-01-26'}}]);
    await openSettings(page);
    await page.getByRole('button', {name: 'Move a release'}).click();
    await page.getByLabel('From date').fill('2027-01-27');
    await page.getByLabel('To date').fill('2027-01-29');
    await expect(page.locator('.stop[data-kind=gone] b')).toHaveText('124');
    await expect(page.locator('.stop[data-kind=release] b')).toHaveText('?');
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

test('comes back to the same place in the list without adding a release', async ({page}) => {
    await page.setViewportSize({width: 390, height: 420});
    await openSettings(page, 'portal');
    const list = page.locator('.drawer-body');
    await list.evaluate(list => list.scrollTo({top: 120, behavior: 'instant'}));
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByRole('button', {name: 'Cancel'}).click();
    await expect(page.getByRole('button', {name: 'Add a release'})).toBeVisible();
    await expect.poll(() => list.evaluate(({scrollTop}) => scrollTop)).toBe(120);
});

test('shows what’s in use when the server is still on the day before', async ({page, server}) => {
    server.today = '2027-01-31';
    await page.clock.setFixedTime('2027-02-01T00:30');
    await openSettings(page);
    await expect(environment(page, 'TST').getByText('TST 124')).toBeVisible();
});
