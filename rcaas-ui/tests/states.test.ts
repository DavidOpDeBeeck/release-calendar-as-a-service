import {expect, test, THREE} from './calendar.ts';

test('says so when a calendar isn’t there', async ({page, server}) => {
    await page.goto('/gone');
    await expect(page.getByRole('heading', {name: 'This calendar isn’t here'})).toBeVisible();
    server.add('gone', 'Back again', THREE);
    await page.getByRole('button', {name: 'Try again'}).click();
    await expect(page.getByRole('heading', {name: 'Back again'})).toBeVisible();
});

test('goes to the start page when a calendar isn’t there', async ({page}) => {
    await page.goto('/gone');
    await page.getByRole('link', {name: 'Make a new calendar'}).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByLabel('Project name')).toBeVisible();
});

test('gets the calendar again after the server didn’t answer', async ({page, server}) => {
    server.add('webshop', 'Webshop', THREE);
    server.broken = true;
    await page.goto('/webshop');
    await expect(page.getByRole('heading', {name: 'The calendar didn’t load'})).toBeVisible();
    await expect(page.getByText('The server didn’t answer. Try again in a moment.')).toBeVisible();
    await expect(page.getByRole('link')).toHaveCount(0);
    server.broken = false;
    await page.getByRole('button', {name: 'Try again'}).click();
    await expect(page.getByRole('heading', {name: 'Webshop'})).toBeVisible();
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`only says it’s waiting when that takes a while, with motion: ${reducedMotion}`, async ({page, server}) => {
        server.add('webshop', 'Webshop', THREE);
        server.slowness = 1500;
        await page.emulateMedia({reducedMotion});
        await page.goto('/webshop');
        const waiting = page.getByRole('main').filter({hasText: 'Getting the calendar…'});
        await expect(waiting).toBeVisible();
        expect(await waiting.evaluate(main => getComputedStyle(main).animationDelay)).toBe('0.3s');
        expect(await waiting.evaluate(main => getComputedStyle(main).animationFillMode)).toBe('backwards');
        await expect(page.getByRole('heading', {name: 'Webshop'})).toBeVisible();
        await expect(waiting).toBeHidden();
    });
}

test('takes you from an empty project to its first release', async ({page, server}) => {
    server.add('webshop', 'Webshop', []);
    await page.goto('/webshop');
    const nothingPlanned = page.getByRole('heading', {name: 'Nothing planned yet'});
    await expect(nothingPlanned).toBeVisible();
    await page.getByRole('button', {name: 'Add a release'}).click();
    await expect(page.getByRole('dialog', {name: 'New release'})).toBeVisible();

    await page.getByLabel('Environment').fill('PRD');
    await page.getByLabel('Version', {exact: true}).fill('7');
    await page.getByLabel('Start date').fill('2027-01-12');
    await page.getByLabel('Sprint length', {exact: true}).fill('7');
    await page.getByRole('button', {name: 'Add release'}).click();
    await expect(page.getByRole('heading', {name: 'PRD'})).toBeVisible();
    await expect(nothingPlanned).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', {name: 'Show settings'})).toBeFocused();
});

test('leaves the bar and “Try again” free when nothing is planned', async ({page, server}) => {
    await page.setViewportSize({width: 360, height: 300});
    server.add('webshop', 'Webshop', []);
    await page.goto('/webshop');
    await expect(page.getByRole('heading', {name: 'Nothing planned yet'})).toBeVisible();
    await page.getByRole('button', {name: 'Go to next month'}).click({trial: true, timeout: 2000});
    await page.getByRole('button', {name: 'Show settings'}).click({trial: true, timeout: 2000});

    await page.setViewportSize({width: 360, height: 568});
    await page.route('**/calendar?*', route => route.abort());
    await page.reload();
    await page.getByRole('button', {name: 'Try again'}).click({trial: true, timeout: 5000});
    await expect(page.getByRole('heading', {name: 'Nothing planned yet'})).toHaveCount(0);
});
