import { expect, test } from '@playwright/test';

const viewports = [
  { name: '320 portrait', width: 320, height: 720 },
  { name: '390 portrait', width: 390, height: 844 },
  { name: '768 tablet', width: 768, height: 1024 },
  { name: '1024 laptop', width: 1024, height: 768 },
  { name: '1440 desktop', width: 1440, height: 900 },
  { name: 'mobile landscape', width: 844, height: 390 },
];

async function expectNoHorizontalOverflow(page, width) {
  const dimensions = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(width);
  expect(dimensions.body).toBeLessThanOrEqual(width);
}

for (const viewport of viewports) {
  test(`รายการแข่งขันใช้งานได้โดยไม่มีแนวนอนที่ ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'รายการแข่งขัน', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'CNX Run Bike สนามตัวอย่าง', exact: true })).toBeVisible();
    await expect(page.getByText('ยังไม่กำหนดวันแข่งขัน', { exact: true })).toBeVisible();
    await expect(page.getByText('ยังไม่กำหนดสถานที่', { exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page, viewport.width);

    const register = page.getByRole('button', { name: 'สมัครนักแข่ง', exact: true });
    await register.focus();
    await expect(register).toBeFocused();
    await register.press('Enter');
    await expect(page.getByRole('heading', { name: 'ยินดีต้อนรับกลับ', exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page, viewport.width);
  });
}
