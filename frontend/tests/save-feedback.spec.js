import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

async function openNewParentForm(page) {
  const email = `save-feedback-${randomUUID()}@example.test`;
  const password = randomUUID();
  const button = (name) => page.getByRole('button', { name, exact: true });

  await page.goto('/');
  await button('สมัครนักแข่ง').click();
  await button('สมัครสมาชิก').click();
  await page.getByLabel('อีเมล').fill(email);
  await page.getByLabel('รหัสผ่าน').fill(password);
  await button('สร้างบัญชี').click();
  await expect(page.getByRole('heading', { name: 'ข้อมูลผู้ปกครอง', exact: true })).toBeVisible();
}

test('save feedback handles validation, slow requests, duplicate submits, and auto-dismiss', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await openNewParentForm(page);

  let requestCount = 0;
  let releaseSave;
  const saveGate = new Promise((resolve) => {
    releaseSave = resolve;
  });
  await page.route('**/api/account', async (route) => {
    if (route.request().method() !== 'PUT') return route.continue();
    requestCount += 1;
    await saveGate;
    return route.continue();
  });

  const saveButton = page.getByRole('button', { name: 'บันทึกข้อมูลผู้ปกครอง', exact: true });
  await saveButton.click();
  await expect(page.getByText('กรุณากรอกเบอร์โทรศัพท์', { exact: true })).toBeVisible();
  await expect(page.getByText('กรุณากรอกชื่อจริง', { exact: true })).toBeVisible();
  await expect(page.getByText('กรุณากรอกนามสกุล', { exact: true })).toBeVisible();
  await expect(page.locator('.saving-overlay')).toHaveCount(0);
  expect(requestCount).toBe(0);

  await page.getByLabel('เบอร์โทรศัพท์').fill('081-234-5678');
  await page.getByLabel('ชื่อจริง').fill('ผู้ปกครอง');
  await page.getByLabel('นามสกุล').fill('ทดสอบสถานะ');
  await expect(page.getByText('กรุณากรอกเบอร์โทรศัพท์', { exact: true })).toHaveCount(0);

  const form = page.locator('form.profile-form');
  await page.getByLabel('นามสกุล').focus();
  await form.evaluate((element) => {
    element.requestSubmit();
    element.requestSubmit();
  });
  await expect(page.getByText('กำลังบันทึก…', { exact: true })).toBeVisible();
  await expect(saveButton).toBeDisabled();
  await expect(page.getByLabel('นามสกุล')).toBeFocused();
  await expect.poll(() => requestCount).toBe(1);

  releaseSave();
  await expect(page.getByRole('heading', { name: 'เลือกนักแข่ง', exact: true })).toBeVisible();
  const toast = page.locator('.toast');
  await expect(toast.locator('.toast-title')).toHaveText('บันทึกสำเร็จ');
  await expect(page.locator('.saving-overlay')).toHaveCount(0);
  await expect(toast).toBeHidden({ timeout: 4000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.getByRole('button', { name: 'เพิ่มโปรไฟล์นักแข่ง', exact: true }).click();
  await page.getByRole('button', { name: 'บันทึกโปรไฟล์', exact: true }).click();
  await expect(page.getByText('กรุณากรอกรูปนักแข่ง', { exact: true })).toBeVisible();
  await expect(page.getByText('กรุณากรอกชื่อเล่น', { exact: true })).toBeVisible();
  await expect(page.getByText('กรุณากรอกชื่อติดป้าย', { exact: true })).toBeVisible();

  const photoLabel = page.locator('label[for="child-photo"]').first();
  const labelText = await photoLabel.getByText('รูปนักแข่ง').boundingBox();
  const star = await photoLabel.locator('.required-mark').boundingBox();
  expect(Math.abs(star.y - labelText.y)).toBeLessThan(labelText.height);
  await expect(page.getByText('ยังไม่ได้เลือกรูป').first()).toBeVisible();
  const fileChooser = page.waitForEvent('filechooser');
  await page.locator('.file-button-wrap').first().click();
  await (await fileChooser).setFiles([]);

  const bibName = page.getByLabel('ชื่อติดป้ายนักแข่ง');
  await bibName.fill('น้ำใส');
  await expect(page.locator('.field-hint')).toContainText('4/12');
  await bibName.fill('ABCDEFGHIJKLM');
  await page.getByRole('button', { name: 'บันทึกโปรไฟล์', exact: true }).click();
  await expect(page.getByText('ชื่อติดป้ายต้องไม่เกิน 12 ตัวอักษร', { exact: true })).toBeVisible();
  await expect(page.locator('.saving-overlay')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByText('กรุณากรอกเพศ', { exact: true })).toBeVisible();
  await expect(page.locator('.saving-overlay')).toHaveCount(0);
});

test('failed save keeps entered values, closes the overlay, and allows retry', async ({ page }) => {
  await openNewParentForm(page);
  await page.getByLabel('เบอร์โทรศัพท์').fill('089-876-5432');
  await page.getByLabel('ชื่อจริง').fill('ผู้ปกครอง');
  await page.getByLabel('นามสกุล').fill('ทดสอบข้อผิดพลาด');
  await page.getByLabel('ที่อยู่ (ถ้ามี)').fill('ข้อมูลสมมติที่ต้องคงอยู่');

  await page.route('**/api/account', async (route) => {
    if (route.request().method() !== 'PUT') return route.continue();
    await new Promise((resolve) => setTimeout(resolve, 300));
    return route.fulfill({
      status: 422,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่' }),
    });
  });

  const saveButton = page.getByRole('button', { name: 'บันทึกข้อมูลผู้ปกครอง', exact: true });
  await saveButton.click();
  await expect(page.getByText('กำลังบันทึก…', { exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveText('บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่');
  await expect(page.locator('.saving-overlay')).toHaveCount(0);
  await expect(page.getByLabel('เบอร์โทรศัพท์')).toHaveValue('089-876-5432');
  await expect(page.getByLabel('นามสกุล')).toHaveValue('ทดสอบข้อผิดพลาด');
  await expect(page.getByLabel('ที่อยู่ (ถ้ามี)')).toHaveValue('ข้อมูลสมมติที่ต้องคงอยู่');
  await expect(saveButton).toBeEnabled();

  await page.unroute('**/api/account');
  await saveButton.click();
  await expect(page.locator('.toast-title')).toHaveText('บันทึกสำเร็จ');
  await expect(page.locator('.saving-overlay')).toHaveCount(0);
});

test('profile list loading is inline, prevents duplicate requests, and differs from empty data', async ({ page }) => {
  await openNewParentForm(page);
  await page.getByLabel('เบอร์โทรศัพท์').fill('081-234-5678');
  await page.getByLabel('ชื่อจริง').fill('ผู้ปกครอง');
  await page.getByLabel('นามสกุล').fill('ทดสอบโหลดรายการ');
  await page.getByRole('button', { name: 'บันทึกข้อมูลผู้ปกครอง', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'เลือกนักแข่ง', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'รายการแข่งขัน', exact: true }).click();

  let requestCount = 0;
  let releaseRequest;
  const requestGate = new Promise((resolve) => {
    releaseRequest = resolve;
  });
  await page.route('**/api/profiles', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    requestCount += 1;
    await requestGate;
    return route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'โหลดข้อมูลนักแข่งไม่สำเร็จ กรุณาลองใหม่' }),
    });
  });

  const racersButton = page.getByRole('button', { name: 'ข้อมูลนักแข่ง', exact: true });
  await racersButton.evaluate((element) => {
    element.click();
    element.click();
  });
  await expect(page.getByText('กำลังโหลดข้อมูลนักแข่ง…', { exact: true })).toBeVisible();
  await expect(page.locator('.saving-overlay')).toHaveCount(0);
  await expect(page.getByText('ยังไม่มีโปรไฟล์นักแข่งในบัญชีนี้')).toHaveCount(0);
  await expect.poll(() => requestCount).toBe(1);

  releaseRequest();
  await expect(page.getByText('โหลดข้อมูลนักแข่งไม่สำเร็จ', { exact: true })).toBeVisible();
  await expect(page.getByText('ยังไม่มีโปรไฟล์นักแข่งในบัญชีนี้')).toHaveCount(0);

  await page.unroute('**/api/profiles');
  await page.getByRole('button', { name: 'ลองใหม่', exact: true }).click();
  await expect(page.getByText('ยังไม่มีโปรไฟล์นักแข่งในบัญชีนี้')).toBeVisible();
  await expect(page.getByText('โหลดข้อมูลนักแข่งไม่สำเร็จ', { exact: true })).toHaveCount(0);
});
