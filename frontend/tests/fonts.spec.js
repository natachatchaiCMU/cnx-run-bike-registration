import { expect, test } from '@playwright/test';

test('Thai fonts load centrally and long event names wrap at 320 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  const heading = page.getByRole('heading', { name: 'รายการแข่งขัน', exact: true });
  const paragraph = page.locator('.event-meta p').first();
  const register = page.getByRole('button', { name: 'สมัครนักแข่ง', exact: true });
  await expect.poll(() => heading.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('Kanit');
  await expect.poll(() => paragraph.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('Sarabun');
  await expect.poll(() => register.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('Sarabun');
  await expect(page.getByText('จักรยานขาไถเชียงใหม่')).toHaveCount(0);
  await expect(page.getByText('ข้อมูลแต่ละบัญชีแยกจากกัน')).toHaveCount(0);
  expect(await page.evaluate(() => document.fonts.check('600 32px Kanit', 'รายการแข่งขัน'))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check('400 16px Sarabun', 'สระและวรรณยุกต์ไทย'))).toBe(true);

  const eventTitle = page.locator('.event-title h2').first();
  await eventTitle.evaluate((element) => {
    element.textContent = 'CNX RUN BIKE สนามทดสอบชื่อรายการแข่งขันจักรยานขาไถภาษาไทยที่ยาวเป็นพิเศษ';
  });
  const box = await eventTitle.boundingBox();
  const lineHeight = await eventTitle.evaluate((element) => Number.parseFloat(getComputedStyle(element).lineHeight));
  expect(box.height).toBeGreaterThan(lineHeight * 1.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await register.click();
  const email = page.getByLabel('อีเมล');
  await expect.poll(() => email.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('Sarabun');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
