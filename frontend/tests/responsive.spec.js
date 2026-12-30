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
    await page.clock.setFixedTime(new Date('2026-12-29T15:59:00+07:00'));
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'รายการแข่งขัน', exact: true })).toBeVisible();
    await expect(page.getByText('ระบบสมัครแข่งขันจักรยานขาไถ', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'JUNIOR PILOT BALANCE BIKE CUP', exact: true })).toBeVisible();
    const topbar = page.locator('.site-header');
    const initialTopbarBox = await topbar.boundingBox();
    const initialLayout = await page.evaluate(() => ({
      mainOffset: document.querySelector('main').offsetTop,
      pageHeight: document.documentElement.scrollHeight,
    }));
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const scrolledTopbarBox = await topbar.boundingBox();
    const scrolledLayout = await page.evaluate(() => ({
      mainOffset: document.querySelector('main').offsetTop,
      pageHeight: document.documentElement.scrollHeight,
    }));
    expect(Math.abs(scrolledTopbarBox.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(scrolledTopbarBox.height - initialTopbarBox.height)).toBeLessThanOrEqual(1);
    expect(scrolledLayout).toEqual(initialLayout);

    const anchorHeading = page.getByRole('heading', { name: 'HOLESHOT 2026 ON TOUR!! X CNX RUN BIKE', exact: true });
    await anchorHeading.evaluate((element) => element.scrollIntoView());
    const anchorBox = await anchorHeading.boundingBox();
    expect(anchorBox.y).toBeGreaterThanOrEqual(scrolledTopbarBox.height - 1);
    await page.evaluate(() => window.scrollTo(0, 0));
    const returnedTopbarBox = await topbar.boundingBox();
    expect(Math.abs(returnedTopbarBox.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(returnedTopbarBox.height - initialTopbarBox.height)).toBeLessThanOrEqual(1);
    const cover = page.getByRole('img', { name: 'ภาพปกรายการ Junior Pilot Balance Bike Cup' });
    await expect(cover).toHaveAttribute('src', '/images/events/junior-pilot-balance-bike-cup.jpg');
    await expect.poll(() => cover.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText('9 มกราคม 2570', { exact: true })).toBeVisible();
    await expect(page.getByText('สนามบินเก่า ฝูงบิน 416 เชียงราย', { exact: true })).toBeVisible();
    await expect(page.getByText('เริ่มรับสมัคร', { exact: true })).toHaveCount(2);
    await expect(page.getByText('สิ้นสุดรับสมัคร', { exact: true })).toHaveCount(2);
    await expect(page.getByText('29 ธันวาคม 2569 เวลา 09:00 น.', { exact: true })).toBeVisible();
    await expect(page.getByText('30 ธันวาคม 2569 เวลา 23:59 น.', { exact: true })).toBeVisible();

    const juniorPilot = page.getByRole('article', { name: 'JUNIOR PILOT BALANCE BIKE CUP' });
    await expect(juniorPilot.locator('.remaining-badge')).toHaveText('เหลือ 1 วัน 8 ชั่วโมง');
    const holeshot = page.getByRole('article', { name: 'HOLESHOT 2026 ON TOUR!! X CNX RUN BIKE' });
    await expect(holeshot.locator('.remaining-badge')).toHaveCount(0);
    await expect(holeshot.getByText('ปิดรับสมัคร', { exact: true })).toBeVisible();
    await expect(holeshot.locator('.status-badge')).toHaveCSS('color', 'rgb(149, 21, 34)');
    await expect(holeshot.getByText('10 ธันวาคม 2569 เวลา 23:59 น.', { exact: true })).toBeVisible();
    await expect(holeshot.getByText('ปิดรับสมัครแล้ว', { exact: true })).toBeVisible();
    await expect(holeshot.getByRole('button', { name: 'สมัครนักแข่ง', exact: true })).toHaveCount(0);
    await expect.poll(() => holeshot.getByRole('img').first().evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
    await expectNoHorizontalOverflow(page, viewport.width);

    await page.getByRole('button', { name: 'รายละเอียดรายการ HOLESHOT 2026 ON TOUR!! X CNX RUN BIKE', exact: true }).click();
    await expect(page.locator('.event-page').getByRole('heading', { name: 'HOLESHOT 2026 ON TOUR!! X CNX RUN BIKE', exact: true })).toBeVisible();
    const breadcrumb = page.getByRole('navigation', { name: 'ตำแหน่งปัจจุบัน' });
    await expect(breadcrumb.getByRole('listitem')).toHaveText(['รายการแข่งขัน', 'HOLESHOT 2026 ON TOUR!! X CNX RUN BIKE']);
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('HOLESHOT 2026 ON TOUR!! X CNX RUN BIKE');
    await expectNoHorizontalOverflow(page, viewport.width);
    await expect(page.getByText('💰 ค่าสมัครรุ่นหลัก 390 บาท / เพิ่มรุ่น 250 บาท', { exact: true })).toBeVisible();
    await expect(page.locator('.event-page').getByRole('button', { name: 'สมัครนักแข่ง', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'ไปหน้าแรก', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'รายการแข่งขัน', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'ตำแหน่งปัจจุบัน' })).toHaveCount(0);

    const info = page.getByRole('button', { name: 'คำอธิบายหน้านี้', exact: true });
    await expect(page.getByText('เลือกงานแข่งขัน แล้วใช้โปรไฟล์นักแข่งที่บันทึกไว้')).toBeHidden();
    await info.click();
    await expect(info).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('เลือกงานแข่งขัน แล้วใช้โปรไฟล์นักแข่งที่บันทึกไว้')).toBeVisible();
    await expectNoHorizontalOverflow(page, viewport.width);
    await page.keyboard.press('Escape');
    await expect(page.getByText('เลือกงานแข่งขัน แล้วใช้โปรไฟล์นักแข่งที่บันทึกไว้')).toBeHidden();
    await expect(info).toBeFocused();

    await page.getByRole('button', { name: 'รายละเอียดรายการ JUNIOR PILOT BALANCE BIKE CUP', exact: true }).click();
    await expect(page.locator('.event-page').getByRole('heading', { name: 'JUNIOR PILOT BALANCE BIKE CUP', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'รูปภาพรายการ', exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: 'โปสเตอร์รายการ Junior Pilot Balance Bike Cup' })).toBeVisible();
    await expect(page.getByText('ฝูงบิน 416 🤝 โฮมสุขภัณฑ์', { exact: true })).toBeVisible();
    await expect(page.getByText('🐻 ถ้วยรางวัลอันดับ 1–8 พร้อมมอบให้กับนักแข่งทุกคนแล้ว!', { exact: true })).toBeVisible();
    const zoomButton = page.getByRole('button', { name: 'ขยายรูป โปสเตอร์รายการ Junior Pilot Balance Bike Cup', exact: true });
    await zoomButton.click();
    const lightbox = page.getByRole('dialog', { name: 'รูปขนาดใหญ่' });
    await expect(lightbox).toBeVisible();
    await expect(lightbox.locator('img')).toHaveAttribute('src', '/images/events/junior-pilot-balance-bike-cup.jpg');
    await expectNoHorizontalOverflow(page, viewport.width);
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();
    await expect(zoomButton).toBeFocused();
    await expectNoHorizontalOverflow(page, viewport.width);
    await page.getByRole('button', { name: 'กลับไปรายการแข่งขัน', exact: true }).click();

    const register = page.getByRole('button', { name: 'สมัครนักแข่ง', exact: true });
    await register.focus();
    await expect(register).toBeFocused();
    await register.press('Enter');
    await expect(page.getByRole('heading', { name: 'ยินดีต้อนรับกลับ', exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page, viewport.width);
  });
}
