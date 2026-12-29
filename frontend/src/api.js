export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', data } = {}) {
  const formData = data instanceof FormData;
  const response = await fetch(`/api${path}`, {
    method,
    ...(data === undefined ? {} : {
      ...(formData ? {} : { headers: { 'Content-Type': 'application/json' } }),
      body: formData ? data : JSON.stringify(data),
    }),
  }).catch(() => {
    throw new ApiError(0, 'เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');
  });
  if (response.status === 204) return;
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new ApiError(response.status, 'ระบบตอบกลับไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
  }
  const result = await response.json();
  if (!response.ok) throw new ApiError(response.status, result.error);
  return result;
}
