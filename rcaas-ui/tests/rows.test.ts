import type {Page} from '@playwright/test';
import {dayOf, drawn, EIGHTEEN, expect, monthOf, releaseOf, runsOf, test, THREE} from './calendar.ts';

test.beforeEach(({server}) => server.add('portal', 'Customer portal', EIGHTEEN));

const heading = (page: Page) => page.getByRole('banner').getByText(/ 20\d\d$/);
const next = (page: Page) => page.getByRole('button', {name: 'Go to next month'});
const leftOf = async (page: Page, date: string) => {
    const [day, names] = [await dayOf(page, date).locator('xpath=../..').boundingBox(), await page.locator('.rows-corner').boundingBox()];
    return Math.round(day!.x - names!.x - names!.width);
};

async function drag(page: Page, by: number) {
    const {x, y, width} = (await page.locator('.rows').boundingBox())!;
    const from = by < 0 ? x + width - 40 : x + 250;
    await page.mouse.move(from, y + 200);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(from + by * i / 10, y + 200);
    await page.waitForTimeout(150);
    await page.mouse.up();
}

test('follows the mouse to another month, and stays where you let go', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/portal');
    await expect(monthOf(page, 'January 2027')).toBeVisible();
    const start = await leftOf(page, '2027-01-20');
    await drag(page, -300);
    await expect(heading(page)).toHaveText('January 2027');
    expect(await leftOf(page, '2027-01-20')).toBeCloseTo(start - 300, -1);
    await drag(page, -400);
    await expect(heading(page)).toHaveText('February 2027');
    await expect(monthOf(page, 'February 2027')).toBeVisible();
    expect(await leftOf(page, '2027-01-20')).toBeCloseTo(start - 700, -1);
    await expect(dayOf(page, '2027-01-28')).toBeInViewport({ratio: 1});
    await expect(releaseOf(page, 'TST', '154', 'Wed 3 Feb')).toBeInViewport();
    await drag(page, 700);
    await expect(heading(page)).toHaveText('January 2027');
});

test('glides on when you let go while moving', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/portal');
    await runsOf(page.getByRole('group', {name: 'TST', exact: true}));
    await drawn(page);
    const start = await leftOf(page, '2027-01-20');
    await page.locator('.rows').evaluate(view => {
        const send = (type: string, clientX: number) => {
            const until = performance.now() + 5;
            while (performance.now() < until);
            view.dispatchEvent(new PointerEvent(type, {bubbles: true, pointerType: 'mouse', button: 0, clientX}));
        };
        send('pointerdown', 900);
        for (let x = 890; x >= 800; x -= 10) send('pointermove', x);
        send('pointerup', 800);
    });
    await expect.poll(() => leftOf(page, '2027-01-20')).toBeLessThan(start - 120);
    await expect(heading(page)).toHaveText('January 2027');
});

test('doesn’t choose the line you drag, and still does when you press it', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/portal');
    await expect(monthOf(page, 'January 2027')).toBeVisible();
    await drag(page, -120);
    await expect(monthOf(page, 'January 2027').getByRole('group')).toHaveCount(18);
    await expect(page.getByRole('button', {name: 'Show all'})).toHaveCount(0);
    await page.getByRole('button', {name: 'Only TST'}).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', {name: 'Show all'})).toBeVisible();
});

test('goes to the first day of a month with the arrows, also when you press them quickly', async ({page}) => {
    await page.goto('/portal');
    await next(page).click();
    await expect(heading(page)).toHaveText('February 2027');
    await expect.poll(() => leftOf(page, '2027-02-01')).toBe(0);
    for (let i = 0; i < 3; i++) await next(page).click();
    await expect(heading(page)).toHaveText('May 2027');
    await expect.poll(() => leftOf(page, '2027-05-01')).toBe(0);
    await page.getByRole('button', {name: 'Go to previous month'}).click();
    await expect.poll(() => leftOf(page, '2027-04-01')).toBe(0);
    await page.getByRole('button', {name: 'Today'}).click();
    await expect(heading(page)).toHaveText('January 2027');
    await expect(dayOf(page, '2027-01-14')).toBeInViewport({ratio: 1});
});

test('shows the month most of the days are in while you scroll', async ({page}) => {
    await page.goto('/portal');
    const rows = page.locator('.rows');
    await expect(dayOf(page, '2027-01-14')).toBeInViewport({ratio: 1});
    await rows.evaluate(view => view.scrollBy({left: document.querySelector('.rows time[datetime="2027-02-01"]')!.getBoundingClientRect().left - view.clientWidth + 90, behavior: 'instant'}));
    await expect(heading(page)).toHaveText('January 2027');
    await expect(dayOf(page, '2027-02-01')).toBeInViewport();
    await rows.evaluate(view => view.scrollBy({left: view.clientWidth * .6, behavior: 'instant'}));
    await expect(heading(page)).toHaveText('February 2027');
});

test('has the days at once, and the lines when they arrive', async ({page}) => {
    let arrive!: () => void;
    const arrived = new Promise<void>(resolve => arrive = resolve);
    await page.route(/calendar\?yearMonth=2027-[3-6]$/, async route => {
        await arrived;
        await route.fallback();
    });
    await page.goto('/portal');
    for (let i = 0; i < 3; i++) await next(page).click();
    await expect.poll(() => leftOf(page, '2027-04-01')).toBe(0);
    const tst = page.getByRole('group', {name: 'TST', exact: true});
    await expect(tst.locator('.rows-name')).toHaveText('TST –');
    await expect(tst.locator('.run')).toHaveCount(0);
    arrive();
    await expect(tst.locator('.rows-name')).toHaveText('TST 162');
    await expect((await runsOf(tst)).locator('.run')).toHaveCount(30);
});

test('says when a month doesn’t load, and tries again there', async ({page}) => {
    const broken = /calendar\?yearMonth=2027-3$/;
    await page.route(broken, route => route.fulfill({status: 500, json: [{message: 'Something went wrong'}]}));
    await page.goto('/portal');
    await next(page).click();
    await expect(releaseOf(page, 'TST', '154', 'Wed 3 Feb')).toBeVisible();
    await next(page).click();
    await expect(page.getByRole('heading', {name: 'The calendar didn’t load'})).toBeVisible();
    await expect(heading(page)).toHaveText('March 2027');
    await page.unroute(broken);
    await page.getByRole('button', {name: 'Try again'}).click();
    await expect(monthOf(page, 'March 2027')).toBeVisible();
    await expect(releaseOf(page, 'TST', '158', 'Wed 3 Mar')).toBeVisible();
});

test('stays in the month when you change to weeks and back', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/portal');
    for (let i = 0; i < 2; i++) await next(page).click();
    await page.getByRole('button', {name: 'Show weeks'}).click();
    await expect(heading(page)).toHaveText('March 2027');
    await expect(page.getByRole('region', {name: /^Week of/}).nth(1)).toContainText('10');
    await expect(releaseOf(page, 'TST', '158', 'Wed 3 Mar')).toBeVisible();
    await next(page).click();
    await expect(heading(page)).toHaveText('April 2027');
    await page.getByRole('button', {name: 'Show a row for each environment'}).click();
    await expect(monthOf(page, 'April 2027')).toBeVisible();
    await expect.poll(() => leftOf(page, '2027-04-01')).toBe(0);
});

test('shows what someone else changed, also in the months next to it', async ({page, server}) => {
    await page.goto('/portal');
    await expect(monthOf(page, 'January 2027').getByRole('group')).toHaveCount(18);
    server.add('portal', 'Customer portal', [...EIGHTEEN, {...THREE[0], environment: 'NEW', start: '2027-02-10'}]);
    await next(page).click();
    await expect(monthOf(page, 'February 2027').getByRole('group')).toHaveCount(19);
    const added = page.getByRole('group', {name: 'NEW', exact: true});
    await expect(added.locator('.runs')).toHaveCount(3);
    await expect(releaseOf(page, 'NEW', '119', 'Wed 24 Feb')).toBeVisible();
    await expect(releaseOf(page, 'NEW', '120', 'Wed 10 Mar')).toBeAttached();
});

test('keeps the days in place when the window changes', async ({page, isMobile}) => {
    test.skip(isMobile);
    await page.goto('/portal');
    for (let i = 0; i < 2; i++) await next(page).click();
    await expect.poll(() => leftOf(page, '2027-03-01')).toBe(0);
    await page.setViewportSize({width: 700, height: 700});
    await expect.poll(async () => Math.abs(await leftOf(page, '2027-03-01'))).toBeLessThanOrEqual(1);
    await page.setViewportSize({width: 1600, height: 900});
    await expect.poll(async () => Math.abs(await leftOf(page, '2027-03-01'))).toBeLessThanOrEqual(1);
    await expect(heading(page)).toHaveText('March 2027');
});

test('goes there without moving when you want less motion', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/portal');
    await expect(monthOf(page, 'January 2027')).toBeVisible();
    const steps = await page.evaluate(async () => {
        const view = document.querySelector('.rows')!;
        const seen = new Set([view.scrollLeft]);
        document.querySelector<HTMLElement>('[aria-label="Go to next month"]')!.click();
        for (let i = 0; i < 20; i++) {
            seen.add(view.scrollLeft);
            await new Promise(requestAnimationFrame);
        }
        return seen.size;
    });
    expect(steps).toBe(2);
    await expect(heading(page)).toHaveText('February 2027');
});

test('stays in the month when you choose a line while it’s still moving', async ({page}) => {
    await page.goto('/portal');
    await expect(monthOf(page, 'January 2027')).toBeVisible();
    await page.evaluate(async () => {
        document.querySelector<HTMLElement>('[aria-label="Go to next month"]')!.click();
        await new Promise(resolve => setTimeout(resolve, 60));
        document.querySelector<HTMLElement>('[aria-label="Only TST"]')!.click();
    });
    await expect(page.getByRole('region', {name: /^Week of/}).first()).toBeVisible();
    await expect(releaseOf(page, 'TST', '154', 'Wed 3 Feb')).toBeVisible();
    await expect(heading(page)).toHaveText('February 2027');
});
