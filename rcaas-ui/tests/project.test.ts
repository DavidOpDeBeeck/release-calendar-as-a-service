import {expect, test, THREE} from './calendar.ts';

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
