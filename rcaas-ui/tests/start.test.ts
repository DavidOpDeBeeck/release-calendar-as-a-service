import {expect, test} from './calendar.ts';

test('starts a project with only a name', async ({page}) => {
    await page.goto('/');
    await page.getByRole('button', {name: 'Create project'}).click();
    await expect(page.getByRole('alert')).toHaveText('Give the project a name.');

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
