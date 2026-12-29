<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { ApiError, api } from './api';

const logoPath = '/images/logos/836664241_986928794449085_2155958507637601610_n.jpg';
const sampleEvent = {
  name: 'CNX Run Bike สนามตัวอย่าง',
  date: 'ยังไม่กำหนดวันแข่งขัน',
  location: 'ยังไม่กำหนดสถานที่',
  status: 'รายการตัวอย่าง',
};
const eventName = sampleEvent.name;
const genderLabels = { boy: 'ชาย', girl: 'หญิง' };
const formatDate = new Intl.DateTimeFormat('th-TH', { dateStyle: 'long', timeZone: 'UTC' });
const displayDate = (date) => formatDate.format(new Date(`${date}T00:00:00Z`));
const emptyProfile = () => ({
  nickname: '', firstName: '', lastName: '', birthDate: '', gender: '', team: '',
});
const parentProfile = (source = {}) => ({
  firstName: source.firstName ?? '',
  lastName: source.lastName ?? '',
  phone: source.phone ?? '',
  lineId: source.lineId ?? '',
  address: source.address ?? '',
});

const view = ref('events');
const destination = ref('profiles');
const accountDestination = ref(null);
const mode = ref('login');
const credentials = ref({ email: '', password: '' });
const account = ref(null);
const profiles = ref([]);
const selected = ref(null);
const form = ref(null);
const parentForm = ref(null);
const photoFile = ref(null);
const photoPreview = ref('');
const removePhoto = ref(false);
const error = ref('');
const notice = ref('');
const toast = ref('');
const fieldErrors = ref({});
const busy = ref(true);
const saving = ref(false);
const pageHeading = ref(null);
let toastTimer;

const fieldLabels = {
  photo: 'รูปเด็ก',
  phone: 'เบอร์โทรศัพท์',
  firstName: 'ชื่อจริง',
  lastName: 'นามสกุล',
  nickname: 'ชื่อเล่น',
  birthDate: 'วันเกิด',
  gender: 'เพศ',
};

function clearMessages() {
  error.value = '';
  notice.value = '';
}

function clearFieldErrors() {
  fieldErrors.value = {};
}

function clearToast() {
  clearTimeout(toastTimer);
  toast.value = '';
}

function showToast(message) {
  clearToast();
  toast.value = message;
  toastTimer = setTimeout(() => {
    toast.value = '';
  }, 3000);
}

function validationMessage(element, emptyAfterTrim) {
  const label = fieldLabels[element.name] || 'ข้อมูล';
  if (element.validity.valueMissing || emptyAfterTrim) return `กรุณากรอก${label}`;
  if (element.validity.tooShort) return `${label}ต้องมีอย่างน้อย ${element.minLength} ตัวอักษร`;
  if (element.validity.tooLong) return `${label}ต้องมีไม่เกิน ${element.maxLength} ตัวอักษร`;
  if (element.validity.typeMismatch) return `กรุณากรอก${label}ให้ถูกต้อง`;
  return `กรุณาตรวจสอบ${label}`;
}

function validateForm(formElement) {
  const errors = {};
  let firstInvalid;
  for (const element of formElement.elements) {
    if (!element.name || element.disabled || !element.validity) continue;
    const emptyAfterTrim = element.required
      && typeof element.value === 'string'
      && element.type !== 'file'
      && element.type !== 'radio'
      && !element.value.trim();
    if (element.validity.valid && !emptyAfterTrim) continue;
    errors[element.name] ??= validationMessage(element, emptyAfterTrim);
    firstInvalid ??= element;
  }
  fieldErrors.value = errors;
  if (!firstInvalid) return true;
  nextTick(() => firstInvalid.focus());
  return false;
}

function clearValidFieldError(event) {
  const element = event.target;
  if (!element.name || !fieldErrors.value[element.name]) return;
  const isValid = element.type === 'radio'
    ? [...event.currentTarget.elements].some((item) => item.name === element.name && item.checked)
    : element.validity.valid && (!element.required || element.type === 'file' || element.value.trim());
  if (!isValid) return;
  const nextErrors = { ...fieldErrors.value };
  delete nextErrors[element.name];
  fieldErrors.value = nextErrors;
}

function photoUrl(source, type) {
  if (!source?.hasPhoto) return '';
  const path = type === 'account' ? '/api/account/photo' : `/api/profiles/${source.id}/photo`;
  return `${path}?v=${source.photoVersion || 0}`;
}

function releasePhotoPreview() {
  if (photoPreview.value.startsWith('blob:')) URL.revokeObjectURL(photoPreview.value);
}

function resetPhoto(source, type) {
  releasePhotoPreview();
  photoFile.value = null;
  photoPreview.value = photoUrl(source, type);
  removePhoto.value = false;
}

function selectPhoto(event) {
  const [file] = event.target.files;
  if (!file) return;
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    fieldErrors.value = { ...fieldErrors.value, photo: 'รูปต้องเป็นไฟล์ JPEG หรือ PNG เท่านั้น' };
    event.target.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    fieldErrors.value = { ...fieldErrors.value, photo: 'รูปต้องมีขนาดไม่เกิน 5 MB' };
    event.target.value = '';
    return;
  }
  clearMessages();
  releasePhotoPreview();
  photoFile.value = file;
  photoPreview.value = URL.createObjectURL(file);
  removePhoto.value = false;
  const nextErrors = { ...fieldErrors.value };
  delete nextErrors.photo;
  fieldErrors.value = nextErrors;
}

function removeParentPhoto() {
  releasePhotoPreview();
  photoFile.value = null;
  photoPreview.value = '';
  removePhoto.value = true;
}

function multipart(data) {
  const body = new FormData();
  for (const [key, value] of Object.entries(data)) body.append(key, value ?? '');
  if (photoFile.value) body.append('photo', photoFile.value);
  if (removePhoto.value) body.append('removePhoto', 'true');
  return body;
}

function focusHeading() {
  nextTick(() => pageHeading.value?.focus());
}

function changeView(next) {
  if (next !== 'account') resetPhoto();
  view.value = next;
  selected.value = null;
  form.value = null;
  if (next !== 'account') parentForm.value = null;
  focusHeading();
}

function openAuth(nextMode, nextDestination = 'profiles') {
  clearMessages();
  mode.value = nextMode;
  destination.value = nextDestination;
  credentials.value.password = '';
  changeView('auth');
}

function clearAccount() {
  resetPhoto();
  account.value = null;
  profiles.value = [];
  parentForm.value = null;
  accountDestination.value = null;
  credentials.value = { email: '', password: '' };
}

async function run(action, options = {}) {
  if (options.saving && saving.value) return;
  clearMessages();
  busy.value = true;
  if (options.saving) {
    clearToast();
    saving.value = true;
  }
  try {
    await action();
  } catch (failure) {
    if (failure instanceof ApiError && failure.status === 401 && account.value) {
      const next = view.value === 'pick' || view.value === 'account' ? view.value : 'profiles';
      clearAccount();
      openAuth('login', next);
    }
    if (!(failure instanceof ApiError)) console.error('Application request failed', failure.name);
    error.value = failure instanceof ApiError ? failure.message : 'ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง';
  } finally {
    if (options.saving) saving.value = false;
    busy.value = false;
  }
}

onMounted(() => run(async () => {
  try {
    account.value = (await api('/me')).account;
  } catch (failure) {
    if (!(failure instanceof ApiError && failure.status === 401)) throw failure;
  }
}));
onBeforeUnmount(() => {
  releasePhotoPreview();
  clearTimeout(toastTimer);
});

async function showProfiles(next) {
  profiles.value = (await api('/profiles')).profiles;
  changeView(next);
}

function goToProfiles(next) {
  if (!account.value) return openAuth('login', next);
  return run(() => showProfiles(next));
}

function openAccount(nextDestination = null) {
  if (!account.value) return openAuth('login', 'account');
  clearMessages();
  accountDestination.value = nextDestination;
  parentForm.value = parentProfile(account.value);
  clearFieldErrors();
  resetPhoto(account.value, 'account');
  changeView('account');
}

function authenticate() {
  return run(async () => {
    const signingUp = mode.value === 'signup';
    account.value = (await api(`/auth/${mode.value}`, { method: 'POST', data: credentials.value })).account;
    credentials.value.password = '';
    if (signingUp) {
      openAccount(destination.value);
      notice.value = 'กรอกข้อมูลผู้ปกครองครั้งเดียวเพื่อใช้ซ้ำในการสมัคร';
    } else if (destination.value === 'account') {
      openAccount();
    } else {
      await showProfiles(destination.value);
    }
  });
}

function logout() {
  return run(async () => {
    await api('/auth/logout', { method: 'POST', data: {} });
    clearAccount();
    changeView('events');
    notice.value = 'ออกจากระบบแล้ว';
  });
}

function openForm(profile) {
  clearMessages();
  clearFieldErrors();
  form.value = profile ? { ...profile, team: profile.team ?? '' } : emptyProfile();
  resetPhoto(profile, 'profile');
  focusHeading();
}

function closeForm() {
  clearMessages();
  clearFieldErrors();
  form.value = null;
  resetPhoto();
  focusHeading();
}

function saveProfile(event) {
  if (!validateForm(event.currentTarget)) return;
  return run(async () => {
    const { id, nickname, firstName, lastName, birthDate, gender, team } = form.value;
    const data = multipart({ nickname, firstName, lastName, birthDate, gender, team });
    const { profile } = await api(id ? `/profiles/${id}` : '/profiles', {
      method: id ? 'PUT' : 'POST',
      data,
    });
    profiles.value = id
      ? profiles.value.map((item) => item.id === id ? profile : item)
      : [...profiles.value, profile];
    closeForm();
    showToast('บันทึกสำเร็จ');
  }, { saving: true });
}

function saveAccount(event) {
  if (!validateForm(event.currentTarget)) return;
  return run(async () => {
    account.value = (await api('/account', { method: 'PUT', data: multipart(parentForm.value) })).account;
    resetPhoto(account.value, 'account');
    showToast('บันทึกสำเร็จ');
    const next = accountDestination.value;
    accountDestination.value = null;
    if (next === 'pick' || next === 'profiles') {
      await showProfiles(next);
    } else {
      parentForm.value = parentProfile(account.value);
    }
  }, { saving: true });
}

function chooseProfile(id) {
  return run(async () => {
    selected.value = (await api(`/profiles/${id}`)).profile;
    focusHeading();
  });
}
</script>

<template>
  <svg class="icon-library" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <symbol id="bike" viewBox="0 0 24 24"><circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 5-8 4 8H5m9 0 3-9h3M8 9h4"/></symbol>
    <symbol id="calendar" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 11h18M8 3v4m8-4v4"/></symbol>
    <symbol id="user" viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></symbol>
    <symbol id="enter" viewBox="0 0 24 24"><path d="M13 4h7v16h-7M3 12h12m-4-4 4 4-4 4"/></symbol>
    <symbol id="exit" viewBox="0 0 24 24"><path d="M11 4H4v16h7m-2-8h12m-4-4 4 4-4 4"/></symbol>
    <symbol id="plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
    <symbol id="check" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></symbol>
    <symbol id="back" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></symbol>
    <symbol id="edit" viewBox="0 0 24 24"><path d="m4 16 12-12 4 4L8 20H4zm9-9 4 4"/></symbol>
    <symbol id="location" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
    <symbol id="clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></symbol>
    <symbol id="children" viewBox="0 0 24 24"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20a6 6 0 0 1 12 0m0-5a4 4 0 0 1 6 3.5"/></symbol>
    <symbol id="shield" viewBox="0 0 24 24"><path d="M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6z"/><path d="m9 12 2 2 4-5"/></symbol>
  </svg>

  <header class="site-header">
    <div class="header-inner">
      <div class="brand">
        <img :src="logoPath" alt="CNX RUN BIKE" class="brand-logo">
        <div class="brand-copy">
          <strong>CNX RUN BIKE</strong>
          <span>ระบบสมัครแข่งขันจักรยานขาไถ</span>
        </div>
      </div>
      <nav aria-label="เมนูหลัก" class="actions">
        <button type="button" :disabled="busy" :aria-current="view === 'events' ? 'page' : undefined"
          @click="clearMessages(); changeView('events')">
          <svg class="icon" aria-hidden="true"><use href="#calendar"/></svg> รายการแข่งขัน
        </button>
        <template v-if="account">
          <button type="button" :disabled="busy" :aria-current="view === 'account' ? 'page' : undefined"
            @click="openAccount()">
            <svg class="icon" aria-hidden="true"><use href="#user"/></svg> ข้อมูลผู้ปกครอง
          </button>
          <button type="button" :disabled="busy" :aria-current="view === 'profiles' ? 'page' : undefined"
            @click="goToProfiles('profiles')">
            <svg class="icon" aria-hidden="true"><use href="#user"/></svg> โปรไฟล์เด็ก
          </button>
          <button type="button" :disabled="busy" @click="logout">
            <svg class="icon" aria-hidden="true"><use href="#exit"/></svg> ออกจากระบบ
          </button>
        </template>
        <button v-else type="button" :disabled="busy" @click="openAuth('login')">
          <svg class="icon" aria-hidden="true"><use href="#enter"/></svg> เข้าสู่ระบบ
        </button>
      </nav>
    </div>
  </header>

  <div v-if="saving" class="saving-overlay" role="status" aria-live="polite" aria-atomic="true">
    <div class="saving-card">
      <span class="loading-spinner" aria-hidden="true"></span>
      <strong>กำลังบันทึก…</strong>
    </div>
  </div>

  <div v-if="toast" class="toast-region" role="status" aria-live="polite" aria-atomic="true">
    <p class="toast">
      <svg class="icon" aria-hidden="true"><use href="#check"/></svg>
      {{ toast }}
    </p>
  </div>

  <main :aria-busy="busy">
    <div v-if="error || notice" class="message-shell">
      <p v-if="error" class="message error" role="alert">
        <svg class="icon" aria-hidden="true"><use href="#info"/></svg>{{ error }}
      </p>
      <p v-if="notice" class="message" role="status">
        <svg class="icon" aria-hidden="true"><use href="#check"/></svg>{{ notice }}
      </p>
    </div>

    <section v-if="view === 'events'" class="page-section">
      <header class="page-heading">
        <div>
          <h1 ref="pageHeading" tabindex="-1">รายการแข่งขัน</h1>
          <div class="event-intro">
            <span class="event-intro-icon" aria-hidden="true">
              <svg class="icon"><use href="#children"/></svg>
            </span>
            <p>
              <strong>เลือกงานแล้วใช้โปรไฟล์ลูกที่บันทึกไว้</strong>
              <span>สมัครครั้งต่อไปได้โดยไม่ต้องกรอกข้อมูลเดิมซ้ำ</span>
            </p>
          </div>
        </div>
      </header>
      <div class="event-grid">
        <article class="event-card" aria-labelledby="sample-event-title">
          <div class="event-cover">
            <img :src="logoPath" alt="" aria-hidden="true">
            <span class="status-badge">{{ sampleEvent.status }}</span>
          </div>
          <div class="event-content">
            <div class="event-title">
              <p class="event-kicker">สนามแข่งขัน</p>
              <h2 id="sample-event-title">{{ sampleEvent.name }}</h2>
            </div>
            <div class="event-meta">
              <p><svg class="icon" aria-hidden="true"><use href="#calendar"/></svg><span>{{ sampleEvent.date }}</span></p>
              <p><svg class="icon" aria-hidden="true"><use href="#location"/></svg><span>{{ sampleEvent.location }}</span></p>
            </div>
            <details class="event-details">
              <summary><svg class="icon" aria-hidden="true"><use href="#info"/></svg>รายละเอียดรายการ</summary>
              <p>รายการนี้ใช้สำหรับทดลองเลือกโปรไฟล์นักแข่งเท่านั้น ยังไม่ใช่การเปิดรับสมัครจริง และยังไม่มีระเบียบการแข่งขันแนบไว้</p>
            </details>
            <div class="event-actions">
              <button type="button" class="primary" :disabled="busy" @click="goToProfiles('pick')">
                <svg class="icon" aria-hidden="true"><use href="#plus"/></svg> สมัครนักแข่ง
              </button>
            </div>
            <p class="feature-note"><svg class="icon" aria-hidden="true"><use href="#info"/></svg>ระบบตรวจสอบรายชื่อยังไม่เปิดใช้ในงานชุดนี้</p>
          </div>
        </article>
      </div>
    </section>

    <section v-else-if="view === 'auth'" class="auth-layout">
      <div class="auth-intro">
        <img :src="logoPath" alt="" aria-hidden="true">
        <p class="eyebrow">บัญชีผู้ปกครอง</p>
        <h1 ref="pageHeading" tabindex="-1">{{ mode === 'signup' ? 'เริ่มสมัครให้นักแข่ง' : 'ยินดีต้อนรับกลับ' }}</h1>
        <p>{{ mode === 'signup' ? 'สร้างบัญชีครั้งเดียว แล้วบันทึกข้อมูลผู้ปกครองและโปรไฟล์ลูกไว้ใช้กับงานถัดไป' : 'เข้าสู่ระบบเพื่อเลือกโปรไฟล์ลูกที่บันทึกไว้ โดยไม่ต้องกรอกข้อมูลใหม่' }}</p>
        <ul class="benefit-list">
          <li><svg class="icon" aria-hidden="true"><use href="#check"/></svg>เพิ่มโปรไฟล์ลูกได้หลายคน</li>
          <li><svg class="icon" aria-hidden="true"><use href="#check"/></svg>ข้อมูลยังอยู่เมื่อกลับมาใช้งานใหม่</li>
          <li><svg class="icon" aria-hidden="true"><use href="#shield"/></svg>แต่ละบัญชีเข้าถึงเฉพาะข้อมูลของตนเอง</li>
        </ul>
      </div>
      <div class="panel auth-card">
        <p class="step-label">{{ mode === 'signup' ? 'สร้างบัญชี' : 'เข้าสู่ระบบ' }}</p>
        <h2>{{ mode === 'signup' ? 'ข้อมูลสำหรับเข้าใช้งาน' : 'กรอกข้อมูลบัญชีของคุณ' }}</h2>
        <p v-if="mode === 'signup'" class="muted">เริ่มใช้ได้ทันที ไม่ต้องยืนยันอีเมลหรือกรอก OTP</p>
        <form @submit.prevent="authenticate">
        <label><span>อีเมล <span class="required-mark" aria-hidden="true">*</span></span>
          <input v-model="credentials.email" type="email" autocomplete="username" required maxlength="254">
        </label>
        <label><span>รหัสผ่าน <span class="required-mark" aria-hidden="true">*</span></span>
          <input v-model="credentials.password" type="password" required maxlength="128"
            :minlength="mode === 'signup' ? 12 : undefined"
            :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'">
        </label>
        <p v-if="mode === 'signup'" class="muted">ใช้รหัสผ่านอย่างน้อย 12 อักขระ ยังไม่มีบริการกู้บัญชี</p>
        <div class="actions">
          <button type="submit" class="primary" :disabled="busy">
            <svg class="icon" aria-hidden="true"><use :href="mode === 'signup' ? '#plus' : '#enter'"/></svg>
            {{ mode === 'signup' ? 'สร้างบัญชี' : 'เข้าสู่ระบบ' }}
          </button>
          <button type="button" :disabled="busy" @click="openAuth(mode === 'signup' ? 'login' : 'signup', destination)">
            <svg class="icon" aria-hidden="true"><use :href="mode === 'signup' ? '#enter' : '#plus'"/></svg>
            {{ mode === 'signup' ? 'มีบัญชีแล้ว' : 'สมัครสมาชิก' }}
          </button>
        </div>
        </form>
      </div>
    </section>

    <section v-else-if="view === 'account'" class="page-section">
      <header class="page-heading compact">
        <div>
          <p class="eyebrow">บัญชีของฉัน</p>
          <h1 ref="pageHeading" tabindex="-1">ข้อมูลผู้ปกครอง</h1>
          <p class="lead">บันทึกครั้งเดียวเพื่อใช้ซ้ำในการสมัครครั้งถัดไป ไม่ต้องกรอกใหม่ทุกงาน</p>
        </div>
      </header>
      <form class="panel profile-form" novalidate @submit.prevent="saveAccount" @input="clearValidFieldError">
        <div class="form-section-heading wide">
          <span class="section-icon"><svg class="icon" aria-hidden="true"><use href="#user"/></svg></span>
          <div><h2>ข้อมูลติดต่อ</h2><p>ช่องที่มีเครื่องหมาย <span class="required-mark">*</span> จำเป็นต้องกรอก</p></div>
        </div>
        <div class="photo-upload wide">
          <div class="photo-preview square">
            <img v-if="photoPreview" :src="photoPreview" alt="รูปผู้ปกครอง">
            <svg v-else class="icon" aria-hidden="true"><use href="#user"/></svg>
          </div>
          <div class="photo-upload-copy">
            <label for="parent-photo">รูปผู้ปกครอง (ถ้ามี)</label>
            <p>รองรับ JPEG หรือ PNG ขนาดไม่เกิน 5 MB</p>
            <input id="parent-photo" name="photo" type="file" accept="image/jpeg,image/png"
              :aria-invalid="Boolean(fieldErrors.photo)" :aria-describedby="fieldErrors.photo ? 'parent-photo-error' : undefined"
              @change="selectPhoto">
            <p v-if="fieldErrors.photo" id="parent-photo-error" class="field-error" role="alert">{{ fieldErrors.photo }}</p>
            <button v-if="photoPreview" type="button" class="text-button" @click="removeParentPhoto">
              <svg class="icon" aria-hidden="true"><use href="#back"/></svg> ลบรูปผู้ปกครอง
            </button>
          </div>
        </div>
        <label>อีเมลสำหรับเข้าสู่ระบบ
          <input :value="account.email" type="email" readonly>
        </label>
        <label><span>เบอร์โทรศัพท์ <span class="required-mark" aria-hidden="true">*</span></span>
          <input v-model="parentForm.phone" name="phone" type="tel" autocomplete="tel" required minlength="8" maxlength="20"
            :aria-invalid="Boolean(fieldErrors.phone)" :aria-describedby="fieldErrors.phone ? 'parent-phone-error' : undefined">
          <span v-if="fieldErrors.phone" id="parent-phone-error" class="field-error" role="alert">{{ fieldErrors.phone }}</span>
        </label>
        <label><span>ชื่อจริง <span class="required-mark" aria-hidden="true">*</span></span>
          <input v-model="parentForm.firstName" name="firstName" autocomplete="given-name" required maxlength="80"
            :aria-invalid="Boolean(fieldErrors.firstName)" :aria-describedby="fieldErrors.firstName ? 'parent-first-name-error' : undefined">
          <span v-if="fieldErrors.firstName" id="parent-first-name-error" class="field-error" role="alert">{{ fieldErrors.firstName }}</span>
        </label>
        <label><span>นามสกุล <span class="required-mark" aria-hidden="true">*</span></span>
          <input v-model="parentForm.lastName" name="lastName" autocomplete="family-name" required maxlength="80"
            :aria-invalid="Boolean(fieldErrors.lastName)" :aria-describedby="fieldErrors.lastName ? 'parent-last-name-error' : undefined">
          <span v-if="fieldErrors.lastName" id="parent-last-name-error" class="field-error" role="alert">{{ fieldErrors.lastName }}</span>
        </label>
        <label>LINE ID (ถ้ามี)
          <input v-model="parentForm.lineId" maxlength="80">
        </label>
        <label class="wide">ที่อยู่ (ถ้ามี)
          <textarea v-model="parentForm.address" autocomplete="street-address" maxlength="500" rows="4"></textarea>
        </label>
        <div class="actions wide">
          <button type="submit" class="primary" :disabled="busy">
            <svg class="icon" aria-hidden="true"><use href="#check"/></svg> บันทึกข้อมูลผู้ปกครอง
          </button>
        </div>
      </form>
    </section>

    <section v-else class="page-section">
      <template v-if="form">
        <header class="page-heading compact">
          <div>
            <p class="eyebrow">โปรไฟล์นักแข่ง</p>
            <h1 ref="pageHeading" tabindex="-1">{{ form.id ? 'แก้ไขโปรไฟล์เด็ก' : 'เพิ่มโปรไฟล์เด็ก' }}</h1>
            <p class="lead">บันทึกข้อมูลให้ครบเพื่อเลือกใช้โปรไฟล์นี้กับรายการแข่งขันได้</p>
          </div>
        </header>
        <form class="panel profile-form" novalidate @submit.prevent="saveProfile" @input="clearValidFieldError">
          <div class="form-section-heading wide">
            <span class="section-icon"><svg class="icon" aria-hidden="true"><use href="#children"/></svg></span>
            <div><h2>ข้อมูลนักแข่ง</h2><p>ช่องที่มีเครื่องหมาย <span class="required-mark">*</span> จำเป็นต้องกรอก</p></div>
          </div>
          <div class="photo-upload wide">
            <div class="photo-preview square">
              <img v-if="photoPreview" :src="photoPreview" :alt="`รูปของ ${form.nickname || 'นักแข่ง'}`">
              <svg v-else class="icon" aria-hidden="true"><use href="#children"/></svg>
            </div>
            <div class="photo-upload-copy">
              <label for="child-photo">รูปเด็ก <span class="required-mark" aria-hidden="true">*</span></label>
              <p>จำเป็นสำหรับโปรไฟล์เด็ก รองรับ JPEG หรือ PNG ขนาดไม่เกิน 5 MB</p>
              <input id="child-photo" name="photo" type="file" accept="image/jpeg,image/png"
                :required="!form.hasPhoto && !photoFile"
                :aria-invalid="Boolean(fieldErrors.photo)" :aria-describedby="fieldErrors.photo ? 'child-photo-error' : undefined"
                @change="selectPhoto">
              <p v-if="fieldErrors.photo" id="child-photo-error" class="field-error" role="alert">{{ fieldErrors.photo }}</p>
            </div>
          </div>
          <label><span>ชื่อเล่น <span class="required-mark" aria-hidden="true">*</span></span>
            <input v-model="form.nickname" name="nickname" required maxlength="80"
              :aria-invalid="Boolean(fieldErrors.nickname)" :aria-describedby="fieldErrors.nickname ? 'child-nickname-error' : undefined">
            <span v-if="fieldErrors.nickname" id="child-nickname-error" class="field-error" role="alert">{{ fieldErrors.nickname }}</span>
          </label>
          <label><span>ชื่อจริง <span class="required-mark" aria-hidden="true">*</span></span>
            <input v-model="form.firstName" name="firstName" required maxlength="80"
              :aria-invalid="Boolean(fieldErrors.firstName)" :aria-describedby="fieldErrors.firstName ? 'child-first-name-error' : undefined">
            <span v-if="fieldErrors.firstName" id="child-first-name-error" class="field-error" role="alert">{{ fieldErrors.firstName }}</span>
          </label>
          <label><span>นามสกุล <span class="required-mark" aria-hidden="true">*</span></span>
            <input v-model="form.lastName" name="lastName" required maxlength="80"
              :aria-invalid="Boolean(fieldErrors.lastName)" :aria-describedby="fieldErrors.lastName ? 'child-last-name-error' : undefined">
            <span v-if="fieldErrors.lastName" id="child-last-name-error" class="field-error" role="alert">{{ fieldErrors.lastName }}</span>
          </label>
          <label><span>วันเกิด <span class="required-mark" aria-hidden="true">*</span></span>
            <input v-model="form.birthDate" name="birthDate" type="date" required
              :aria-invalid="Boolean(fieldErrors.birthDate)" :aria-describedby="fieldErrors.birthDate ? 'child-birth-date-error' : undefined">
            <span v-if="fieldErrors.birthDate" id="child-birth-date-error" class="field-error" role="alert">{{ fieldErrors.birthDate }}</span>
          </label>
          <fieldset class="radio-field" :aria-invalid="Boolean(fieldErrors.gender)"
            :aria-describedby="fieldErrors.gender ? 'child-gender-error' : undefined">
            <legend>เพศ <span class="required-mark" aria-hidden="true">*</span></legend>
            <div class="radio-options">
              <label v-for="(label, value) in genderLabels" :key="value" class="radio-option">
                <input v-model="form.gender" type="radio" name="gender" :value="value" required>
                <span>{{ label }}</span>
              </label>
            </div>
            <p v-if="fieldErrors.gender" id="child-gender-error" class="field-error" role="alert">{{ fieldErrors.gender }}</p>
          </fieldset>
          <label>ทีม (ถ้ามี)<input v-model="form.team" maxlength="80"></label>
          <div class="actions wide">
            <button type="submit" class="primary" :disabled="busy">
              <svg class="icon" aria-hidden="true"><use href="#check"/></svg> บันทึกโปรไฟล์
            </button>
            <button type="button" :disabled="busy" @click="closeForm">
              <svg class="icon" aria-hidden="true"><use href="#back"/></svg> ยกเลิก
            </button>
          </div>
        </form>
      </template>
      <template v-else-if="selected">
        <header class="page-heading compact">
          <div>
            <p class="eyebrow">สมัครนักแข่ง · เลือกโปรไฟล์แล้ว</p>
            <h1 ref="pageHeading" tabindex="-1">{{ eventName }}</h1>
            <p class="lead">ตรวจสอบนักแข่งที่เลือกก่อนดำเนินการต่อ</p>
          </div>
        </header>
        <div class="selection-layout">
          <article class="panel selected-profile">
            <div class="profile-avatar square">
              <img :src="photoUrl(selected, 'profile')" :alt="`รูปของ ${selected.nickname}`">
            </div>
            <div class="selected-copy">
              <p class="step-label">นักแข่งที่เลือก</p>
              <h2>{{ selected.nickname }}</h2>
              <dl class="profile-details">
                <dt>ชื่อจริง</dt><dd>{{ selected.firstName }} {{ selected.lastName }}</dd>
                <dt>วันเกิด</dt><dd>{{ displayDate(selected.birthDate) }}</dd>
                <dt>เพศ</dt><dd>{{ genderLabels[selected.gender] }}</dd>
                <dt v-if="selected.team">ทีม</dt><dd v-if="selected.team">{{ selected.team }}</dd>
              </dl>
            </div>
            <button type="button" class="secondary" :disabled="busy" @click="clearMessages(); changeView('pick')">
              <svg class="icon" aria-hidden="true"><use href="#back"/></svg> สลับนักแข่ง
            </button>
          </article>
          <aside class="next-step-card">
            <span class="section-icon"><svg class="icon" aria-hidden="true"><use href="#clock"/></svg></span>
            <div>
              <p class="step-label">ขั้นตอนถัดไป</p>
              <h2>รอเปิดระบบเลือกรุ่นแข่งขัน</h2>
              <p>งานชุดนี้ยังไม่สร้างใบสมัครหรือจองที่นั่ง และยังไม่กำหนดรุ่น ราคา หรือกติกาการแข่งขัน</p>
            </div>
          </aside>
        </div>
      </template>
      <template v-else>
        <header class="page-heading compact">
          <div>
            <p class="eyebrow">{{ view === 'pick' ? 'สมัครนักแข่ง · ขั้นตอนที่ 1' : 'บัญชีผู้ปกครอง' }}</p>
            <h1 ref="pageHeading" tabindex="-1">{{ view === 'pick' ? 'เลือกนักแข่ง' : 'โปรไฟล์เด็ก' }}</h1>
            <p class="lead">{{ view === 'pick' ? `เลือกโปรไฟล์สำหรับ ${eventName} หรือเพิ่มโปรไฟล์ใหม่ได้ทันที` : 'เก็บโปรไฟล์ลูกแต่ละคนแยกกัน เพื่อแก้ไขและใช้สมัครงานอื่นได้สะดวก' }}</p>
          </div>
          <button type="button" class="secondary heading-action" :disabled="busy" @click="openForm()">
            <svg class="icon" aria-hidden="true"><use href="#plus"/></svg> เพิ่มโปรไฟล์เด็ก
          </button>
        </header>
        <p v-if="!profiles.length" class="panel empty">
          <span class="section-icon"><svg class="icon" aria-hidden="true"><use href="#children"/></svg></span>
          <strong>ยังไม่มีโปรไฟล์เด็กในบัญชีนี้</strong>
          <span>เพิ่มโปรไฟล์ครั้งเดียว แล้วกลับมาเลือกใช้ได้ทุกครั้งที่เข้าสู่ระบบ</span>
        </p>
        <ul v-else class="profiles">
          <li v-for="profile in profiles" :key="profile.id">
            <div class="profile-avatar square">
              <img v-if="profile.hasPhoto" :src="photoUrl(profile, 'profile')" :alt="`รูปของ ${profile.nickname}`">
              <span v-else aria-hidden="true">{{ profile.nickname.slice(0, 1) }}</span>
            </div>
            <div class="profile-summary">
              <strong>{{ profile.nickname }}</strong>
              <span>{{ profile.firstName }} {{ profile.lastName }}</span>
              <span>{{ displayDate(profile.birthDate) }} · {{ genderLabels[profile.gender] }}</span>
              <span v-if="profile.team">ทีม {{ profile.team }}</span>
            </div>
            <button v-if="view === 'pick' && profile.hasPhoto" type="button" class="primary" :disabled="busy"
              :aria-label="`เลือก ${profile.nickname}`" @click="chooseProfile(profile.id)">
              <svg class="icon" aria-hidden="true"><use href="#check"/></svg> เลือก
            </button>
            <button v-else-if="view === 'pick'" type="button" class="secondary" :disabled="busy"
              :aria-label="`เพิ่มรูปให้ ${profile.nickname}`" @click="openForm(profile)">
              <svg class="icon" aria-hidden="true"><use href="#plus"/></svg> เพิ่มรูปก่อนเลือก
            </button>
            <button v-else type="button" :disabled="busy"
              :aria-label="`แก้ไข ${profile.nickname}`" @click="openForm(profile)">
              <svg class="icon" aria-hidden="true"><use href="#edit"/></svg> แก้ไข
            </button>
          </li>
        </ul>
      </template>
    </section>
  </main>
</template>
