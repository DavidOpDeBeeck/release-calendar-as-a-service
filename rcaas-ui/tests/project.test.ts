import {connect, expect, releaseOf, test, THREE} from './calendar.ts';

test.beforeEach(({server}) => server.add('webshop', 'Webshop', THREE));

test('shows the releases of a month, and goes to another', async ({page, isMobile}) => {
    await page.goto('/webshop');
    await expect(page.getByText('14', {exact: true})).toHaveAttribute('aria-current', 'date');
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeVisible();
    await expect(releaseOf(page, 'PRD', '120', 'Fri 15 Jan')).toBeVisible();
    await expect(page.getByRole('button', {name: 'Today'})).toBeHidden();

    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(page.getByText('February 2027')).toBeVisible();
    await expect(releaseOf(page, 'PRD', '122', 'Wed 10 Feb')).toBeVisible();

    if (!isMobile) {
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('ArrowLeft');
        await expect(page.getByText('December 2026')).toBeVisible();
    }
    await page.getByRole('button', {name: 'Today'}).click();
    await expect(page.getByText('January 2027')).toBeVisible();
});

test('only shows weeks with a day of the month', async ({page}) => {
    await page.goto('/webshop');
    await expect(page.getByRole('region', {name: /^Week of/})).toHaveCount(5);
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(page.getByRole('region', {name: 'Week of 1 February'})).toBeVisible();
    await expect(page.getByRole('region', {name: /^Week of/})).toHaveCount(4);
});

test('shows where a release was, and where it went', async ({page}) => {
    await page.goto('/webshop');
    const prd = page.getByRole('region', {name: 'Week of 11 January'}).getByRole('group', {name: 'PRD'});
    await expect(prd.getByText('would be Wed 13 Jan')).toBeAttached();
    await expect(prd.getByText('on Fri 15 Jan, moved from Wed 13 Jan')).toBeAttached();
});

test('adds a release that others see too', async ({page, browser, server}) => {
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Show settings'}).click();
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByText('Name the environment, such as PRD.')).toBeVisible();
    await expect(page.getByLabel('Environment', {exact: true})).toBeFocused();

    await page.getByLabel('Environment', {exact: true}).fill('DEMO');
    await page.getByLabel('Version', {exact: true}).fill('7');
    await page.getByLabel('Start date').fill('2027-01-12');
    await page.getByLabel('Sprint length', {exact: true}).fill('7');
    await page.getByRole('radio', {name: 'Purple'}).click();
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByRole('heading', {name: 'DEMO'})).toBeVisible();
    await page.getByRole('button', {name: 'Close'}).click();
    await expect(releaseOf(page, 'DEMO', '8', 'Tue 19 Jan')).toBeVisible();

    const elsewhere = await browser.newContext();
    await connect(elsewhere, server);
    const other = await elsewhere.newPage();
    await other.goto(page.url());
    await expect(releaseOf(other, 'DEMO', '8', 'Tue 19 Jan')).toBeVisible();
    await elsewhere.close();
});

test('moves a release, and back', async ({page}) => {
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Show settings'}).click();
    const tst = page.getByRole('article').filter({has: page.getByRole('heading', {name: 'TST'})});
    await tst.getByRole('button', {name: 'Move a release'}).click();
    await page.getByLabel('From date').fill('2027-01-14');
    await page.getByLabel('To date').fill('2027-01-20');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(page.getByRole('alert')).toHaveText('There’s no release on that date to move.');

    await page.getByLabel('From date').fill('2027-01-13');
    await page.getByRole('button', {name: 'Move release'}).click();
    await expect(tst.getByText('Moved from Wed 13 Jan to Wed 20 Jan')).toBeVisible();
    await expect(releaseOf(page, 'TST', '123', 'Wed 20 Jan')).toBeVisible();

    await tst.getByRole('button', {name: 'Delete rescheduling'}).click();
    await expect(tst.getByText('Moved from')).toBeHidden();
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeVisible();
});

test('removes an environment', async ({page}) => {
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Show settings'}).click();
    await page.getByRole('button', {name: 'Remove ACC'}).click();
    await expect(page.getByRole('heading', {name: 'ACC'})).toBeHidden();
    await expect(page.getByRole('group', {name: 'ACC', includeHidden: true})).toHaveCount(0);
});

test('is light or dark, and remembers it', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/webshop');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', {name: 'Toggle color mode'}).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
});

test('says so when a calendar isn’t there', async ({page, server}) => {
    await page.goto('/gone');
    await expect(page.getByRole('heading', {name: 'This calendar isn’t here'})).toBeVisible();
    server.add('gone', 'Back again', THREE);
    await page.getByRole('button', {name: 'Try again'}).click();
    await expect(page.getByRole('heading', {name: 'Back again'})).toBeVisible();
});
