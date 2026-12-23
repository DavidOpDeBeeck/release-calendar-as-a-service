import {connect, expect, test, THREE} from './calendar.ts';

test.beforeEach(({server}) => server.add('webshop', 'Webshop', THREE));

test('shows the releases of a month, and goes to another', async ({page, isMobile}) => {
    await page.goto('/webshop');
    const day = (date: string) => page.locator(`[data-date="${date}"]`);
    await expect(day('2027-01-14').getByText('14')).toHaveAttribute('aria-current', 'date');
    await expect(day('2027-01-13').getByText('TST 123')).toBeVisible();
    await expect(day('2027-01-15').getByText('PRD 120')).toBeVisible();

    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(page.getByText('February 2027')).toBeVisible();
    await expect(day('2027-02-10').getByText('PRD 122')).toBeVisible();

    if (!isMobile) {
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('ArrowLeft');
        await expect(page.getByText('December 2026')).toBeVisible();
    }
    await page.getByRole('button', {name: 'Today'}).click();
    await expect(page.getByText('January 2027')).toBeVisible();
});

test('shows every version on every day, and remembers it', async ({page}) => {
    await page.goto('/webshop');
    const version = page.locator('[data-date="2027-01-20"]').getByText('PRD 120');
    await expect(version).toBeHidden();
    await page.getByRole('button', {name: 'Show all versions for each day'}).click();
    await expect(version).toBeVisible();
    await page.reload();
    await expect(version).toBeVisible();
});

test('adds a release that others see too', async ({page, browser, server}) => {
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Show settings'}).click();
    await page.getByRole('button', {name: 'Add a release'}).click();
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByText('Name the environment, such as PRD.')).toBeVisible();
    await expect(page.getByLabel('Environment')).toBeFocused();

    await page.getByLabel('Environment').fill('DEMO');
    await page.getByLabel('Version', {exact: true}).fill('7');
    await page.getByLabel('Start date').fill('2027-01-12');
    await page.getByLabel('Sprint length', {exact: true}).fill('7');
    await page.getByRole('radio', {name: 'Purple'}).click();
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByRole('heading', {name: 'DEMO'})).toBeVisible();
    await page.getByRole('button', {name: 'Close'}).click();
    await expect(page.locator('[data-date="2027-01-19"]').getByText('DEMO 8')).toBeVisible();

    const elsewhere = await browser.newContext();
    await connect(elsewhere, server);
    const other = await elsewhere.newPage();
    await other.goto(page.url());
    await expect(other.locator('[data-date="2027-01-19"]').getByText('DEMO 8')).toBeVisible();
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
    await expect(page.locator('[data-date="2027-01-20"]').getByText('TST 123')).toBeVisible();

    await tst.getByRole('button', {name: 'Delete rescheduling'}).click();
    await expect(tst.getByText('Moved from')).toBeHidden();
    await expect(page.locator('[data-date="2027-01-13"]').getByText('TST 123')).toBeVisible();
});

test('removes an environment', async ({page}) => {
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Show settings'}).click();
    await page.getByRole('button', {name: 'Remove ACC'}).click();
    await expect(page.getByRole('heading', {name: 'ACC'})).toBeHidden();
    await expect(page.locator('[data-date="2027-01-20"]').getByText(/ACC/)).toHaveCount(0);
});

test('is light or dark, and remembers it', async ({page}) => {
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
