import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);
const fixturePhoto = (name) => ({ name: `${name}.png`, mimeType: 'image/png', buffer: png });
const expectLoaded = async (image) => {
  await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
};

test('a parent can save, edit, and reuse two child profiles after signing in again', async ({ page }) => {
  const email = `mobile-${randomUUID()}@example.test`;
  const password = randomUUID();
  const button = (name) => page.getByRole('button', { name, exact: true });
  const heading = (name) => page.getByRole('heading', { name, exact: true });
  const accountButton = page.locator('.site-header').getByRole('button', { name: 'บัญชีของฉัน', exact: true });
  const openParentForm = async () => {
    await accountButton.click();
    await page.locator('.account-menu-panel').getByRole('button', { name: 'แก้ไขข้อมูลผู้ปกครอง', exact: true }).click();
    await expect(page.locator('.account-menu-panel')).toHaveCount(0);
  };

  await page.goto('/');
  await button('สมัครนักแข่ง').click();
  await button('สมัครสมาชิก').click();
  await page.getByLabel('อีเมล').fill(email);
  await page.getByLabel('รหัสผ่าน').fill(password);
  await button('สร้างบัญชี').click();
  await expect(heading('ข้อมูลผู้ปกครอง')).toBeVisible();
  await page.getByLabel('ชื่อจริง').fill('ผู้ปกครอง');
  await page.getByLabel('นามสกุล').fill('ตัวอย่าง');
  await page.getByLabel('เบอร์โทรศัพท์').fill('081-234-5678');
  await page.getByLabel('LINE ID (ถ้ามี)').fill('parent-demo');
  await page.getByLabel('ที่อยู่ (ถ้ามี)').fill('ที่อยู่สมมติ');
  await button('บันทึกข้อมูลผู้ปกครอง').click();
  await expect(heading('เลือกนักแข่ง')).toBeVisible();
  await expect(page.getByText('ยังไม่มีโปรไฟล์นักแข่งในบัญชีนี้')).toBeVisible();

  async function add(nickname, firstName, birthDate, gender, team = '') {
    await button('เพิ่มโปรไฟล์นักแข่ง').click();
    await page.getByLabel('ชื่อเล่น').fill(nickname);
    await page.getByLabel('ชื่อติดป้ายนักแข่ง').fill(`ป้าย${nickname}`);
    await page.getByLabel('ชื่อจริง').fill(firstName);
    await page.getByLabel('นามสกุล').fill('ตัวอย่าง');
    await page.getByLabel('วันเกิด').fill(birthDate);
    await page.getByLabel(gender === 'boy' ? 'ชาย' : 'หญิง').check();
    await page.getByLabel('ทีม (ถ้ามี)').fill(team);
    await expect(page.getByLabel('รูปนักแข่ง')).toHaveAttribute('required', '');
    await page.getByLabel('รูปนักแข่ง').setInputFiles(fixturePhoto(nickname));
    await expectLoaded(page.getByRole('img', { name: `รูปของ ${nickname}` }));
    await button('บันทึกโปรไฟล์').click();
    await expect(button(`เลือก ${nickname}`)).toBeVisible();
    await expect(page.getByRole('img', { name: `รูปของ ${nickname}` })).toBeVisible();
  }

  await add('เดโมหนึ่ง', 'สมมติหนึ่ง', '2022-02-28', 'girl', 'ทีมสมมติ');
  await add('เดโมสอง', 'สมมติสอง', '2023-10-02', 'boy');
  await button('ข้อมูลนักแข่ง').click();
  await button('แก้ไข เดโมหนึ่ง').click();
  await page.getByLabel('ชื่อเล่น').fill('เดโมหนึ่งแก้ไข');
  await button('บันทึกโปรไฟล์').click();
  await expect(button('แก้ไข เดโมหนึ่งแก้ไข')).toBeVisible();
  await expect(button('แก้ไข เดโมสอง')).toBeVisible();

  await openParentForm();
  await page.getByLabel('รูปผู้ปกครอง (ถ้ามี)').setInputFiles(fixturePhoto('parent'));
  await expectLoaded(page.getByRole('img', { name: 'รูปผู้ปกครอง' }));
  await page.getByLabel('เบอร์โทรศัพท์').fill('089-876-5432');
  await page.getByLabel('ที่อยู่ (ถ้ามี)').fill('ที่อยู่สมมติที่แก้ไขแล้ว');
  await button('บันทึกข้อมูลผู้ปกครอง').click();
  await expect(page.locator('.toast-title')).toHaveText('บันทึกสำเร็จ');
  await expect(page.locator('.toast-detail')).toHaveText('ข้อมูลผู้ปกครอง');
  const viewport = page.viewportSize();
  const toastBox = await page.locator('.toast').boundingBox();
  if (viewport.width >= 768) {
    expect(toastBox.x + toastBox.width).toBeGreaterThan(viewport.width - 40);
    expect(toastBox.y).toBeLessThan(viewport.height / 3);
  } else {
    expect(toastBox.y).toBeGreaterThan(viewport.height / 2);
  }
  await page.getByRole('button', { name: 'ปิดการแจ้งเตือน', exact: true }).click();
  await expect(page.locator('.toast')).toHaveCount(0);
  await accountButton.click();
  await expect(accountButton).toHaveAttribute('aria-expanded', 'true');
  await expectLoaded(page.locator('.account-avatar img'));
  await expect(page.locator('.account-menu-panel')).toContainText(email);
  await page.keyboard.press('Escape');
  await expect(page.locator('.account-menu-panel')).toHaveCount(0);
  await expect(accountButton).toBeFocused();
  await accountButton.click();
  await page.locator('.account-menu-identity').click();
  await expect(heading('บัญชีของฉัน')).toBeVisible();
  await expect(page.locator('.account-menu-panel')).toHaveCount(0);
  await expect(page.getByText('ผู้ปกครอง ตัวอย่าง', { exact: true })).toBeVisible();
  await expect(page.getByText('089-876-5432', { exact: true })).toBeVisible();
  await expect(page.getByText('2 คน', { exact: true })).toBeVisible();
  await expect(page.locator('.overview-racers li')).toHaveCount(2);
  const navLabels = await page.locator('.site-header nav > button, .site-header nav .account-menu-button').allTextContents();
  expect(navLabels.map((label) => label.trim())).toEqual(['รายการแข่งขัน', 'ข้อมูลนักแข่ง', 'บัญชีของฉัน']);
  await button('จัดการข้อมูลนักแข่ง').click();
  await expect(heading('ข้อมูลนักแข่ง')).toBeVisible();
  await page.getByRole('navigation', { name: 'ตำแหน่งปัจจุบัน' }).getByRole('button', { name: 'บัญชีของฉัน', exact: true }).click();
  await expect(heading('บัญชีของฉัน')).toBeVisible();
  await button('แก้ไขข้อมูลผู้ปกครอง').click();
  await expect(heading('ข้อมูลผู้ปกครอง')).toBeVisible();
  await expect(accountButton).toHaveAttribute('aria-current', 'page');
  await accountButton.click();
  await button('ออกจากระบบ').click();
  await expect(heading('รายการแข่งขัน')).toBeVisible();
  await page.reload();
  await button('สมัครนักแข่ง').click();
  await page.getByLabel('อีเมล').fill(email);
  await page.getByLabel('รหัสผ่าน').fill(password);
  await page.locator('form').getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
  await expect(heading('เลือกนักแข่ง')).toBeVisible();
  await expect(page.locator('.profiles').getByRole('listitem')).toHaveCount(2);
  const initialDimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(initialDimensions.scrollWidth).toBeLessThanOrEqual(initialDimensions.viewport);

  await openParentForm();
  await expect(page.getByLabel('ชื่อจริง')).toHaveValue('ผู้ปกครอง');
  await expect(page.getByLabel('นามสกุล')).toHaveValue('ตัวอย่าง');
  await expect(page.getByLabel('เบอร์โทรศัพท์')).toHaveValue('089-876-5432');
  await expect(page.getByLabel('LINE ID (ถ้ามี)')).toHaveValue('parent-demo');
  await expect(page.getByLabel('ที่อยู่ (ถ้ามี)')).toHaveValue('ที่อยู่สมมติที่แก้ไขแล้ว');
  await expect(page.getByRole('img', { name: 'รูปผู้ปกครอง' })).toBeVisible();
  await button('รายการแข่งขัน').click();
  await button('สมัครนักแข่ง').click();
  await button('เลือก เดโมหนึ่งแก้ไข').click();
  await expect(heading('JUNIOR PILOT BALANCE BIKE CUP')).toBeVisible();
  await expect(page.getByText('นักแข่งที่เลือก', { exact: true })).toBeVisible();
  const breadcrumb = page.getByRole('navigation', { name: 'ตำแหน่งปัจจุบัน' });
  await expect(breadcrumb.getByRole('listitem')).toHaveText(['รายการแข่งขัน', 'JUNIOR PILOT BALANCE BIKE CUP', 'เลือกนักแข่ง', 'เดโมหนึ่งแก้ไข']);
  await expect(page.getByText('สมมติหนึ่ง ตัวอย่าง')).toBeVisible();
  await expect(page.locator('.profile-details')).toContainText('ป้ายเดโมหนึ่ง');
  await expect(page.getByText('28 กุมภาพันธ์ 2565')).toBeVisible();
  await expect(page.getByText('หญิง', { exact: true })).toBeVisible();
  await expect(page.getByText('ทีมสมมติ', { exact: true })).toBeVisible();
  await button('สลับนักแข่ง').click();
  await button('เลือก เดโมสอง').click();
  await expect(heading('JUNIOR PILOT BALANCE BIKE CUP')).toBeVisible();
  await expect(page.getByText('สมมติสอง ตัวอย่าง')).toBeVisible();
  await expect(page.getByText('2 ตุลาคม 2566')).toBeVisible();
  await expect(page.getByText('ชาย', { exact: true })).toBeVisible();
  await expect(page.getByText('ทีมสมมติ', { exact: true })).toHaveCount(0);
  await expect(page.getByText('รอเปิดระบบเลือกรุ่นแข่งขัน')).toBeVisible();

  for (const viewport of [
    { width: 320, height: 720 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewport.width);
  }

  await button('ข้อมูลนักแข่ง').click();
  await expect(heading('ข้อมูลนักแข่ง')).toBeVisible();
  await openParentForm();
  await expect(heading('ข้อมูลผู้ปกครอง')).toBeVisible();
  await button('รายการแข่งขัน').focus();
  await expect(button('รายการแข่งขัน')).toBeFocused();
});
