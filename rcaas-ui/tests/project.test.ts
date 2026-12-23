import {expect, releaseOf, test, THREE} from './calendar.ts';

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

test('is light or dark, and remembers it', async ({page, isMobile}) => {
    test.skip(isMobile, 'On a phone the button is in the settings.');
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

test('goes back to this month and keeps the keyboard in the bar', async ({page}) => {
    await page.setViewportSize({width: 360, height: 700});
    await page.goto('/webshop');
    for (let i = 0; i < 8; i++) await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(page.getByText('September 2027')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await page.getByRole('button', {name: 'Today'}).press('Enter');
    await expect(page.getByText('January 2027')).toBeVisible();
    await expect(page.getByRole('button', {name: 'Go to previous month'})).toBeFocused();
});

test('fits the longest month on a small phone', async ({page}) => {
    await page.setViewportSize({width: 360, height: 640});
    await page.goto('/webshop');
    for (let month = 1; month < 9; month++) await page.getByRole('button', {name: 'Go to next month'}).click();
    const september = page.getByText('September 2027');
    await expect(september).toBeVisible();
    expect(await september.evaluate(({scrollWidth, clientWidth}) => scrollWidth - clientWidth)).toBeLessThanOrEqual(0);
});

test('goes on to the next day by itself', async ({page, server}) => {
    await page.goto('/webshop');
    await expect(page.locator('time[aria-current=date]')).toHaveText('14');
    server.today = '2027-01-15';
    await page.clock.setFixedTime('2027-01-15T07:00');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.locator('time[aria-current=date]')).toHaveText('15');
});
