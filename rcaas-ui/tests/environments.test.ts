import type {Page} from '@playwright/test';
import {dayOf, drawn, EIGHTEEN, expect, monthOf as month, releaseOf, runsOf, test, THREE} from './calendar.ts';

test.beforeEach(({server}) => {
    server.add('webshop', 'Webshop', THREE);
    server.add('portal', 'Customer portal', EIGHTEEN);
});

const chooser = (page: Page) => page.getByRole('button', {name: 'Choose environments'});
const list = (page: Page) => page.getByRole('dialog', {name: 'Environments'});
const pick = (page: Page, name: string) => list(page).getByRole('button', {name, exact: true}).click();
const showing = (page: Page) => page.getByRole('status');
const weeks = (page: Page) => page.getByRole('region', {name: /^Week of/});

test('chooses two environments, and shows all again', async ({page}) => {
    await page.goto('/webshop');
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, All 3');
    await chooser(page).click();
    await expect(chooser(page)).toHaveAttribute('aria-expanded', 'true');
    await pick(page, 'TST');
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, TST');
    await pick(page, 'PRD');
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, 2 of 3');
    await expect(showing(page).getByRole('button', {name: 'Show all'})).toHaveCount(0);
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeVisible();
    await expect(releaseOf(page, 'ACC', '121', 'Wed 6 Jan')).toBeHidden();

    await chooser(page).click();
    await expect(list(page)).toBeHidden();
    await expect(chooser(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(showing(page)).toContainText('TST');
    await expect(showing(page)).toContainText('PRD');
    await showing(page).getByRole('button', {name: 'Show all'}).click();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, All 3');
    await expect(releaseOf(page, 'ACC', '121', 'Wed 6 Jan')).toBeVisible();
});

test('says what’s in use and what’s next', async ({page}) => {
    await page.goto('/webshop');
    await chooser(page).click();
    await expect(list(page).getByRole('button', {name: 'TST'})).toHaveAccessibleDescription('123 next 124 Wed 27 Jan');
    await expect(list(page).getByRole('button', {name: 'PRD'})).toHaveAccessibleDescription('119 next 120 Fri 15 Jan');
    await pick(page, 'TST');
    await page.keyboard.press('Escape');
    await expect(showing(page)).toContainText('TST 123 next 124 Wed 27 Jan, in 13 days');
});

test('finds an environment by name', async ({page}) => {
    await page.goto('/webshop');
    await chooser(page).click();
    await expect(page.getByLabel('Find an environment')).toBeHidden();

    await page.goto('/portal');
    await chooser(page).click();
    await page.getByLabel('Find an environment').fill('nl');
    await expect(list(page).getByRole('group').getByRole('button')).toHaveText([/^UAT NL/, /^ACC NL/, /^PRD NL/]);
    await pick(page, 'ACC NL');
    await page.getByLabel('Find an environment').fill('mars');
    await expect(list(page).getByText('Nothing is called “mars”.')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(releaseOf(page, 'ACC NL', '134', 'Mon 18 Jan')).toBeVisible();
    await chooser(page).click();
    await expect(page.getByLabel('Find an environment')).toHaveValue('');
});

test('shows only the line you press, and all when you press it again', async ({page}) => {
    await page.goto('/webshop');
    const release = releaseOf(page, 'PRD', '120', 'Fri 15 Jan');
    await release.click();
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeHidden();
    await expect(page.getByRole('button', {name: 'All instead of PRD'}).first()).toBeVisible();
    await release.click();
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeVisible();
    await expect(page.getByRole('button', {name: 'Only PRD'}).first()).toBeVisible();
});

test('marks the line you point at', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/webshop');
    const prd = weeks(page).nth(1).getByRole('group', {name: 'PRD'});
    const before = await prd.evaluate(line => getComputedStyle(line).backgroundColor);
    await weeks(page).nth(0).getByRole('group', {name: 'PRD'}).hover();
    await expect(prd).not.toHaveCSS('background-color', before);
    await chooser(page).hover();
    await expect(prd).toHaveCSS('background-color', before);
});

test('grows the release you point at around a number that stays put', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/webshop');
    const release = releaseOf(page, 'PRD', '120', 'Fri 15 Jan');
    const shape = () => release.evaluate(pill => getComputedStyle(pill, '::before').clipPath);
    const number = release.getByText('120');
    await page.waitForFunction(() => document.getAnimations().every(({playState}) => playState === 'finished'));
    const [before, place] = [await shape(), await number.boundingBox()];
    await release.hover();
    await expect.poll(shape).toBe('inset(0px round 99px)');
    expect(await number.boundingBox()).toEqual(place);
    await chooser(page).hover();
    await expect.poll(shape).toBe(before);
});

test('closes what is open with Escape, and only then shows all', async ({page}) => {
    await page.goto('/webshop');
    await releaseOf(page, 'PRD', '120', 'Fri 15 Jan').click();
    await chooser(page).click();
    await page.keyboard.press('Escape');
    await expect(list(page)).toBeHidden();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, PRD');

    await page.getByRole('button', {name: 'Show settings'}).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', {name: 'Settings'})).toBeHidden();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, PRD');

    await page.keyboard.press('Escape');
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, All 3');
});

test('gives more than five environments a row each, and fewer the weeks', async ({page}) => {
    await page.goto('/portal');
    await expect(weeks(page)).toHaveCount(0);
    await expect(month(page, 'January 2027').getByRole('group')).toHaveCount(18);
    await expect(month(page, 'January 2027').getByText('PRD FR', {exact: true}).first()).toBeInViewport({ratio: 1});
    await expect(dayOf(page, '2027-01-14')).toBeInViewport({ratio: 1});
    await expect(releaseOf(page, 'ACC NL', '134', 'Mon 18 Jan')).toBeVisible();
    await expect(page.getByRole('group', {name: 'ACC NL'}).locator('.rows-name').getByText('133')).toBeInViewport();

    await page.goto('/webshop');
    await expect(weeks(page)).toHaveCount(5);
});

test('stays in rows when you choose a line, and when you see all again', async ({page}) => {
    await page.goto('/portal');
    const rows = month(page, 'January 2027').getByRole('group');
    await page.getByRole('button', {name: 'Only ACC NL'}).click();
    await expect(rows).toHaveCount(1);
    await expect(weeks(page)).toHaveCount(0);
    await expect(releaseOf(page, 'ACC NL', '134', 'Mon 18 Jan')).toBeVisible();
    await chooser(page).click();
    await pick(page, 'TST');
    await page.keyboard.press('Escape');
    await expect(rows).toHaveCount(2);
    await expect(weeks(page)).toHaveCount(0);
    await showing(page).getByRole('button', {name: 'Show all'}).click();
    await expect(rows).toHaveCount(18);
});

test('keeps the row you press in view while the others fold away and come back', async ({page, server, isMobile}) => {
    test.skip(isMobile);
    server.add('forty', 'Forty', Array.from({length: 40}, (_, i) => ({...EIGHTEEN[i % 18], environment: `E${i + 1}`})));
    await page.goto('/forty');
    const name = page.getByRole('group', {name: 'E30', exact: true}).locator('.rows-name');
    const height = async () => Math.round((await name.boundingBox())!.y);
    const topOfRows = async () => page.locator('.rows-corner').evaluate(corner => Math.round(corner.getBoundingClientRect().bottom) + 1);
    await page.locator('.rows').evaluate(view => view.scrollTop = 700);
    await expect(name).toBeInViewport({ratio: 1});
    await page.getByRole('button', {name: 'Only E30', exact: true}).click();
    await expect.poll(height).toBe(await topOfRows());
    await expect(name).toBeInViewport({ratio: 1});
    await page.getByRole('button', {name: 'All instead of E30'}).click();
    await page.waitForTimeout(500);
    await expect(name).toBeInViewport({ratio: 1});
    await expect(page.getByRole('group', {name: 'E31', exact: true}).locator('.rows-name')).toBeInViewport({ratio: 1});
});

test('shows the version on the first day of another month, and all its days', async ({page}) => {
    await page.goto('/portal');
    const tst = page.getByRole('group', {name: 'TST'});
    await expect(tst.locator('.rows-name')).toHaveText('TST 151');
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(month(page, 'February 2027')).toBeVisible();
    await expect(tst.locator('.rows-name')).toHaveText('TST 153');
    await expect((await runsOf(tst)).locator('.run')).toHaveCount(28);
});

test('shows moved releases, a late first one and the same name twice in rows', async ({page, server}) => {
    const once = {sprintLength: 14, color: 'blue'};
    server.add('moves', 'Moves', [
        ...THREE,
        {...once, environment: 'START', version: 5, start: '2027-01-12', moved: {'2027-01-12': '2027-01-15'}},
        {...once, environment: 'FIRST', version: 7, start: '2026-12-18', moved: {'2027-01-01': '2027-01-05'}},
        {...once, environment: 'QA', version: 1, start: '2027-01-11', moved: {'2027-01-11': '2027-01-15'}},
        {...once, environment: 'QA', version: 9, start: '2027-01-13'},
    ]);
    await page.goto('/moves');
    const line = (name: string) => month(page, 'January 2027').getByRole('group', {name, exact: true});
    const thread = async (name: string, day: number) => (await runsOf(line(name))).locator('.run').nth(day - 1).evaluate(run => getComputedStyle(run, '::before').backgroundImage);
    await expect(month(page, 'January 2027').getByRole('group')).toHaveCount(7);

    await expect(line('START').locator('.rows-name')).toHaveText('START –');
    await expect((await runsOf(line('START'))).locator('.pill[data-kind=gone]')).toBeVisible();
    await expect(releaseOf(page, 'START', '5', 'Fri 15 Jan')).toBeVisible();
    expect(await thread('START', 11)).toBe('none');
    expect(await thread('START', 13)).toContain('repeating-linear-gradient');

    await expect(line('FIRST').locator('.rows-name')).toHaveText('FIRST 8');
    await expect((await runsOf(line('FIRST'))).locator('.run').first()).toContainText('FIRST 8 would be Fri 1 Jan, moved to Tue 5 Jan');
    await expect(releaseOf(page, 'FIRST', '8', 'Tue 5 Jan')).toBeVisible();
    expect(await thread('FIRST', 3)).toContain('repeating-linear-gradient');

    await expect(line('QA').nth(0).locator('.rows-name')).toHaveText('QA –');
    await expect(line('QA').nth(1).locator('.rows-name')).toHaveText('QA 9');
    await expect(line('QA').nth(0).getByText('on Fri 15 Jan')).toBeAttached();
    await expect(line('QA').nth(1).getByText('on Wed 13 Jan')).toBeAttached();
});

test('keeps rows apart that have the same name, version and color', async ({page, server}) => {
    const qa = {environment: 'QA', version: 1, sprintLength: 14, color: 'blue'};
    server.add('same', 'Same', [...THREE, {...qa, start: '2027-01-04'}, {...qa, start: '2027-01-13'}, {...qa, environment: 'DAILY', version: 12345, start: '2027-01-05', sprintLength: 1}]);
    await page.goto('/same');
    const rows = month(page, 'January 2027').getByRole('group', {name: 'QA'});
    const [one, other] = [await runsOf(rows.nth(0)), await runsOf(rows.nth(1))];
    await expect(one.locator('.pill[data-kind=release]')).toHaveText(['QA 1', 'QA 2']);
    await expect(other.locator('.pill[data-kind=release]')).toHaveText(['QA 1', 'QA 2']);
    await expect(one.locator('.run').nth(12).locator('.pill')).toHaveCount(0);
    await chooser(page).click();
    await expect(list(page).getByRole('button', {name: 'QA'}).nth(0)).toHaveAccessibleDescription('1 next 2 Mon 18 Jan');
    await expect(list(page).getByRole('button', {name: 'QA'}).nth(1)).toHaveAccessibleDescription('1 next 2 Wed 27 Jan');

    const pills = month(page, 'January 2027').getByRole('group', {name: 'DAILY'}).locator('.pill');
    await expect.poll(() => pills.evaluateAll(all => {
        const boxes = all.map(pill => pill.getBoundingClientRect());
        return boxes.slice(1).every(({left}, i) => left >= boxes[i].right);
    })).toBe(true);
});

test('keeps the days and the names in view with more rows than fit', async ({page, server}) => {
    const forty = Array.from({length: 40}, (_, i) => ({...EIGHTEEN[i % 18], environment: `E${i + 1}`}));
    server.add('forty', 'Forty', forty);
    await page.setViewportSize({width: 700, height: 700});
    await page.goto('/forty');
    const january = month(page, 'January 2027');
    await january.getByRole('button', {name: 'Only E40'}).focus();
    await expect(january.getByRole('group', {name: 'E40'})).toBeInViewport();
    await expect(january.getByRole('group', {name: 'E1', exact: true})).not.toBeInViewport();
    await expect(dayOf(page, '2027-01-14')).toBeInViewport({ratio: 1});
    await expect(page.getByRole('heading', {name: 'Forty'})).toBeInViewport({ratio: 1});
    await january.evaluate(view => view.scrollBy({left: 200, behavior: 'instant'}));
    await expect(dayOf(page, '2027-01-12')).not.toBeInViewport();
    await expect(january.getByText('E40', {exact: true}).first()).toBeInViewport({ratio: 1});
});

test('keeps the choice in the next month', async ({page}) => {
    await page.goto('/portal');
    await page.getByRole('button', {name: 'Only TST'}).click();
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(releaseOf(page, 'TST', '154', 'Wed 3 Feb')).toBeVisible();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, TST');
    await expect(releaseOf(page, 'DEV', '156', 'Mon 1 Feb')).toBeHidden();
});

test('works by keyboard, and stays on the line', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/portal');
    await page.getByRole('button', {name: 'Only TST'}).focus();
    await page.keyboard.press('ArrowRight');
    await expect(month(page, 'February 2027')).toBeVisible();
    await expect(page.getByRole('button', {name: 'Only TST'})).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', {name: 'All instead of TST'}).first()).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByText('January 2027')).toBeVisible();
    await expect(page.getByRole('button', {name: 'All instead of TST'}).first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', {name: 'Only TST'})).toBeFocused();
});

test('shows all when the chosen environment is removed', async ({page}) => {
    await page.goto('/webshop');
    await releaseOf(page, 'ACC', '121', 'Wed 6 Jan').click();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, ACC');
    await page.getByRole('button', {name: 'Show settings'}).click();
    await page.getByRole('button', {name: 'Remove ACC'}).click();
    await expect(page.getByRole('heading', {name: 'ACC'})).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, All 2');
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeVisible();
    await expect(showing(page)).toHaveText('');
});

test('chooses both lines of an environment that is there twice', async ({page, server}) => {
    server.add('twice', 'Twice', [...THREE, {environment: 'PRD', version: 20, start: '2026-11-16', sprintLength: 14, color: 'purple'}]);
    await page.goto('/twice');
    await chooser(page).click();
    await list(page).getByRole('button', {name: 'PRD'}).first().click();
    await expect(list(page).getByRole('button', {name: 'PRD', pressed: true})).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(releaseOf(page, 'PRD', '120', 'Fri 15 Jan')).toBeVisible();
    await expect(releaseOf(page, 'PRD', '24', 'Mon 11 Jan')).toBeVisible();
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeHidden();
});

test('has nothing to choose with one environment', async ({page, server}) => {
    server.add('one', 'One', THREE.slice(0, 1));
    await page.goto('/one');
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeVisible();
    await expect(chooser(page)).toHaveCount(0);
    await releaseOf(page, 'TST', '123', 'Wed 13 Jan').click();
    await expect(showing(page)).toHaveText('');
});

test('closes the list by pressing outside, and keeps the choice', async ({page, isMobile}) => {
    await page.goto('/webshop');
    await chooser(page).click();
    await pick(page, 'TST');
    const line = weeks(page).first().getByRole('group', {name: 'TST'});
    await (isMobile ? line.tap() : line.click({position: {x: 200, y: 10}}));
    await expect(list(page)).toBeHidden();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, TST');
});

test('shows the calendar when what’s next doesn’t load', async ({page}) => {
    await page.route('**/calendar?yearMonth=2027-2', route => route.abort());
    await page.goto('/webshop');
    await expect(releaseOf(page, 'TST', '123', 'Wed 13 Jan')).toBeVisible();
    await chooser(page).click();
    await pick(page, 'TST');
    await chooser(page).click();
    await expect(showing(page)).toContainText('TST');
    await showing(page).getByRole('button', {name: 'Show all'}).click();
    await expect(releaseOf(page, 'ACC', '121', 'Wed 6 Jan')).toBeVisible();
});

test('fits the bar on a small phone', async ({page, isMobile}) => {
    test.skip(!isMobile);
    await page.setViewportSize({width: 360, height: 640});
    await page.goto('/portal');
    await page.getByRole('button', {name: 'Only PRD NL'}).click();
    for (let month = 1; month < 9; month++) await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(page.getByText('September 2027')).toBeVisible();
    for (const name of ['Go to previous month', 'Go to next month', 'Today', 'Choose environments', 'Show settings', 'Show all']) {
        await expect(page.getByRole('button', {name})).toBeInViewport({ratio: 1});
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('goes sideways through the days by keyboard when a month doesn’t fit', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.setViewportSize({width: 600, height: 700});
    await page.goto('/portal');
    const january = month(page, 'January 2027');
    await expect(dayOf(page, '2027-01-14')).toBeInViewport({ratio: 1});
    await page.getByRole('button', {name: 'Only TST'}).focus();
    const before = await january.evaluate(({scrollLeft}) => scrollLeft);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => january.evaluate(({scrollLeft}) => scrollLeft)).toBeGreaterThan(before + 20);
    await expect(january).toBeVisible();
    await expect(async () => {
        await page.keyboard.press('ArrowRight');
        await expect(month(page, 'February 2027')).toBeVisible({timeout: 100});
    }).toPass();
    await expect(page.getByRole('button', {name: 'Only TST'})).toBeFocused();
});

test('comes back to the row you were on, also far down', async ({page, server, isMobile}) => {
    test.skip(isMobile);
    server.add('forty', 'Forty', Array.from({length: 40}, (_, i) => ({...EIGHTEEN[i % 18], environment: `E${i + 1}`})));
    await page.goto('/forty');
    await chooser(page).click();
    await page.getByLabel('Find an environment').fill('E40');
    await pick(page, 'E40');
    await page.keyboard.press('Escape');
    await page.getByRole('button', {name: 'All instead of E40'}).first().focus();
    await page.keyboard.press('Escape');
    const button = page.getByRole('button', {name: 'Only E40'});
    await expect(button).toBeFocused();
    await expect(button).toBeInViewport({ratio: 1});
});

test('chooses nothing where an environment isn’t there yet', async ({page, server}) => {
    server.add('later', 'Later', [THREE[0], {environment: 'DEMO', version: 1, start: '2027-01-13', sprintLength: 14, color: 'pink'}]);
    await page.goto('/later');
    await expect(releaseOf(page, 'DEMO', '1', 'Wed 13 Jan')).toBeVisible();
    const empty = weeks(page).first().locator('.lane').nth(1);
    await empty.click({position: {x: 100, y: 10}});
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, All 2');
    await expect(empty.getByRole('button', {includeHidden: true})).toHaveCount(0);
    await expect(weeks(page).nth(2).getByRole('button', {name: 'Only DEMO'})).toHaveCount(1);
});

test('forgets a choice that is all there is', async ({page, server}) => {
    await page.goto('/webshop');
    await chooser(page).click();
    await pick(page, 'TST');
    await page.keyboard.press('Escape');
    server.add('webshop', 'Webshop', THREE.slice(0, 1));
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(chooser(page)).toHaveCount(0);
    server.add('webshop', 'Webshop', THREE);
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, All 3');
});

test('keeps the month readable next to a long name', async ({page, server, isMobile}) => {
    test.skip(!isMobile);
    await page.setViewportSize({width: 360, height: 640});
    server.add('long', 'Long', [...THREE, {...THREE[0], environment: 'Production Belgium Region 1'}]);
    await page.goto('/long');
    await chooser(page).click();
    await pick(page, 'Production Belgium Region 1');
    await page.keyboard.press('Escape');
    const january = page.getByText('January 2027');
    expect(await january.evaluate(({scrollWidth, clientWidth}) => scrollWidth - clientWidth)).toBeLessThanOrEqual(0);
    await expect(page.getByRole('button', {name: 'Show settings'})).toBeInViewport({ratio: 1});
});

const changeLayout = async (page: Page, isMobile: boolean, to: string) => {
    if (isMobile) await page.getByRole('button', {name: 'Show settings'}).click();
    await page.getByRole('button', {name: to, exact: true}).click();
    await expect(page.getByRole('dialog', {name: 'Settings'})).toBeHidden();
};

test('changes a small calendar to rows, and remembers it', async ({page, isMobile}) => {
    await page.goto('/webshop');
    await expect(weeks(page)).toHaveCount(5);
    await changeLayout(page, isMobile, 'Show a row for each environment');
    await expect(month(page, 'January 2027').getByRole('group')).toHaveCount(3);
    await expect(releaseOf(page, 'PRD', '120', 'Fri 15 Jan')).toBeVisible();
    await drawn(page);
    await releaseOf(page, 'PRD', '120', 'Fri 15 Jan').click();
    await expect(month(page, 'January 2027')).toBeVisible();
    await page.reload();
    await expect(month(page, 'January 2027').getByRole('group')).toHaveCount(3);
    await page.goto('/portal');
    await expect(month(page, 'January 2027').getByRole('group')).toHaveCount(18);

    await page.goto('/webshop');
    await changeLayout(page, isMobile, 'Show weeks');
    await expect(weeks(page)).toHaveCount(5);
});

test('changes many environments to weeks, and back', async ({page, isMobile}) => {
    await page.goto('/portal');
    await changeLayout(page, isMobile, 'Show weeks');
    await expect(weeks(page)).toHaveCount(5);
    await expect(releaseOf(page, 'ACC NL', '134', 'Mon 18 Jan')).toBeVisible();
    await changeLayout(page, isMobile, 'Show a row for each environment');
    await expect(month(page, 'January 2027').getByRole('group')).toHaveCount(18);
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('layout')))).toEqual([]);
});

test('has room for the buttons in the settings of a small phone', async ({page, isMobile}) => {
    test.skip(!isMobile);
    await page.setViewportSize({width: 360, height: 640});
    await page.goto('/webshop');
    await page.getByRole('button', {name: 'Show settings'}).click();
    const fits = async (layout: string) => {
        for (const name of ['Add a release', layout, 'Dark']) {
            const button = page.getByRole('button', {name, exact: true});
            await expect(button).toBeInViewport({ratio: 1});
            expect((await button.boundingBox())!.height).toBeLessThan(50);
        }
    };
    await fits('Show a row for each environment');
    await page.getByRole('button', {name: 'Show a row for each environment'}).click();
    await page.getByRole('button', {name: 'Show settings'}).click();
    await fits('Show weeks');
});

test('adds what is new to the choice', async ({page, server}) => {
    await page.goto('/webshop');
    await releaseOf(page, 'PRD', '120', 'Fri 15 Jan').click();
    server.add('webshop', 'Webshop', [...THREE, {environment: 'DEMO', version: 1, start: '2027-02-03', sprintLength: 14, color: 'pink'}]);
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(releaseOf(page, 'DEMO', '1', 'Wed 3 Feb')).toBeVisible();
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, 2 of 4');
});

test('leaves nothing out when every environment is ticked', async ({page}) => {
    await page.goto('/webshop');
    await chooser(page).click();
    for (const name of ['TST', 'ACC', 'PRD']) await pick(page, name);
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, All 3');
    await expect(list(page).getByRole('button', {pressed: true})).toHaveCount(3);
    await expect(list(page).getByRole('button', {name: 'Show all'})).toHaveCount(0);
    await pick(page, 'ACC');
    await expect(chooser(page)).toHaveAccessibleName('Choose environments, 2 of 3');
});

test('keeps the keyboard where you are', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/webshop');
    await chooser(page).click();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('January 2027')).toBeVisible();
    await expect(list(page)).toBeFocused();
    await pick(page, 'TST');
    await page.keyboard.press('Escape');
    await showing(page).getByRole('button', {name: 'Show all'}).press('Enter');
    await expect(chooser(page)).toBeFocused();

    await page.getByRole('button', {name: 'Only TST'}).focus();
    await page.getByRole('heading', {name: 'Webshop'}).click();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('February 2027')).toBeVisible();
    await expect(page.getByRole('button', {name: 'Only TST'})).not.toBeFocused();
});

test('starts another month at its first day after going back and forth', async ({page}) => {
    await page.setViewportSize({width: 600, height: 700});
    await page.goto('/portal');
    await expect(dayOf(page, '2027-01-12')).toBeInViewport({ratio: 1});
    await expect(dayOf(page, '2027-01-01')).not.toBeInViewport();
    await page.getByRole('button', {name: 'Go to next month'}).click();
    await expect(month(page, 'February 2027')).toBeVisible();
    await page.waitForTimeout(400);
    await changeLayout(page, true, 'Show weeks');
    await expect(weeks(page).first()).toBeVisible();
    await changeLayout(page, true, 'Show a row for each environment');
    await expect(month(page, 'February 2027')).toBeVisible();
    await expect(dayOf(page, '2027-02-01')).toBeInViewport({ratio: 1});
    await expect(dayOf(page, '2027-02-20')).not.toBeInViewport();
});
