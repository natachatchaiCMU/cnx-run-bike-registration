<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { ApiError, api } from './api';
import InfoTip from './InfoTip.vue';

const logoPath = '/images/logos/836664241_986928794449085_2155958507637601610_n.jpg';
const sampleEvents = [
  {
    id: 'junior-pilot',
    name: 'JUNIOR PILOT BALANCE BIKE CUP',
    cover: '/images/events/junior-pilot-balance-bike-cup.jpg',
    coverAlt: 'ภาพปกรายการ Junior Pilot Balance Bike Cup',
    date: '9 มกราคม 2570',
    location: 'สนามบินเก่า ฝูงบิน 416 เชียงราย',
    registrationOpens: '29 ธันวาคม 2569 เวลา 09:00 น.',
    registrationCloses: '30 ธันวาคม 2569 เวลา 23:59 น.',
    registrationClosesAt: '2026-12-30T23:59:00+07:00',
    status: 'open',
    images: [
      { src: '/images/events/junior-pilot-balance-bike-cup.jpg', alt: 'โปสเตอร์รายการ Junior Pilot Balance Bike Cup' },
    ],
    detailsTitle: 'ฝูงบิน 416 🤝 โฮมสุขภัณฑ์',
    details: [
      '📣 เปิดรับสมัครแล้ววันนี้',
      '❄️ เช้านี้หนาวนะครับ รับหมีไปกอดสักตัวมั้ยยยย 💞',
      '🐻 ถ้วยรางวัลอันดับ 1–8 พร้อมมอบให้กับนักแข่งทุกคนแล้ว!',
      'หมีพร้อม 🐻 ถ้วยพร้อม 🏆 แล้วนักแข่งล่ะ พร้อมหรือยัง? ใครจับจองสีไหน ติดต่อผู้จัดได้เลย 🤭',
      '☃️ อย่ารอให้พี่หมีหนาวนาน',
      '🚩 ปิดรับสมัคร 30 ธันวาคม 2569 เวลา 23:59 น. แล้วมาเจอกันที่สนาม 🏁🔥',
    ],
  },
  {
    id: 'holeshot-2026',
    name: 'HOLESHOT 2026 ON TOUR!! X CNX RUN BIKE',
    cover: '/images/events/holeshot-on-tour-2026.png',
    coverAlt: 'ภาพปกรายการ Holeshot 2026 On Tour X CNX Run Bike',
    date: '19 ธันวาคม 2569',
    location: 'Chiang Rai Circuit Raceway',
    registrationOpens: '19 พฤศจิกายน 2569 เวลา 09:00 น.',
    registrationCloses: '10 ธันวาคม 2569 เวลา 23:59 น.',
    registrationClosesAt: '2026-12-10T23:59:00+07:00',
    status: 'closed',
    images: [
      { src: '/images/events/holeshot-on-tour-2026.png', alt: 'โปสเตอร์รายการ Holeshot 2026 On Tour X CNX Run Bike' },
    ],
    detailsTitle: '🏁 CNX RUN BIKE x HOLESHOT 🔥',
    details: [
      '“19 ธันวาคม 2569”',
      '🚴🏻‍♂️ พร้อมหรือยัง! มาปลุกสัญชาตญาณนักแข่งในตัวคุณ แล้วมาสนุกไปด้วยกันที่สนามแข่ง',
      '📣 เปิดรับสมัครแล้ววันนี้',
      '🎁 พิเศษ ผ้าห่มแสนอบอุ่นมีจำนวนจำกัด ใครสมัครก่อน มีสิทธิ์ก่อน อย่ารอช้า!',
      '🏆 จำนวน 12 รุ่นการแข่งขัน ถ้วยรางวัลลำดับ 1–8',
      '💰 ค่าสมัครรุ่นหลัก 390 บาท / เพิ่มรุ่น 250 บาท',
    ],
  },
];
const now = ref(Date.now());
let clockTimer;

function remainingLabel(event) {
  if (event.status !== 'open' || !event.registrationClosesAt) return '';
  const minutes = Math.floor((new Date(event.registrationClosesAt).getTime() - now.value) / 60000);
  if (minutes <= 0) return '';
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return hours > 0 ? `เหลือ ${days} วัน ${hours} ชั่วโมง` : `เหลือ ${days} วัน`;
  if (hours > 0) return `เหลือ ${hours} ชั่วโมง`;
  return `เหลือ ${minutes} นาที`;
}

const statusLabels = { open: 'เปิดรับสมัคร', upcoming: 'เร็ว ๆ นี้', closed: 'ปิดรับสมัคร' };
const currentEvent = ref(sampleEvents[0]);
const eventName = computed(() => currentEvent.value.name);
const genderLabels = { boy: 'ชาย', girl: 'หญิง' };
const formatDate = new Intl.DateTimeFormat('th-TH', { dateStyle: 'long', timeZone: 'UTC' });
const displayDate = (date) => formatDate.format(new Date(`${date}T00:00:00Z`));
const emptyProfile = () => ({
  nickname: '', bibName: '', firstName: '', lastName: '', birthDate: '', gender: '', team: '',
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
const draggingPhoto = ref(false);
const photoPreview = ref('');
const removePhoto = ref(false);
const error = ref('');
const notice = ref('');
const toast = ref(null);
const toastPaused = ref(false);
const toastDuration = 3000;
let toastId = 0;
let toastRemaining = 0;
let toastStartedAt = 0;
const fieldErrors = ref({});
const busy = ref(false);
const saving = ref(false);
const profileLoadState = ref('idle');
const pageHeading = ref(null);
const lightboxImage = ref(null);
const lightboxDialog = ref(null);
let lightboxTrigger = null;
const accountMenuOpen = ref(false);
const accountMenu = ref(null);
const accountMenuButton = ref(null);
let toastTimer;

const fieldLabels = {
  photo: 'รูปนักแข่ง',
  phone: 'เบอร์โทรศัพท์',
  firstName: 'ชื่อจริง',
  lastName: 'นามสกุล',
  nickname: 'ชื่อเล่น',
  bibName: 'ชื่อติดป้าย',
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
  toastPaused.value = false;
  toast.value = null;
}

function startToastTimer(duration) {
  toastRemaining = duration;
  toastStartedAt = Date.now();
  toastTimer = setTimeout(clearToast, duration);
}

function showToast(title, detail = '') {
  clearToast();
  toastId += 1;
  toast.value = { id: toastId, title, detail };
  startToastTimer(toastDuration);
}

function pauseToast() {
  if (!toast.value || toastPaused.value) return;
  clearTimeout(toastTimer);
  toastRemaining -= Date.now() - toastStartedAt;
  toastPaused.value = true;
}

function resumeToast() {
  if (!toast.value || !toastPaused.value) return;
  toastPaused.value = false;
  startToastTimer(Math.max(toastRemaining, 0));
}

const bibNameMax = 12;
// Must match backend/validation.js: Thai combining vowels and tone marks are not counted.
const graphemeCount = (value = '') => [...value.trim().replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '')].length;

function checkBibName(element) {
  const value = element.value.trim();
  let message = '';
  if (value && graphemeCount(value) > bibNameMax) message = `ชื่อติดป้ายต้องไม่เกิน ${bibNameMax} ตัวอักษร`;
  else if (value && !/^[\u0E00-\u0E7FA-Za-z0-9 .-]+$/.test(value)) {
    message = 'ชื่อติดป้ายใช้ได้เฉพาะภาษาไทย ภาษาอังกฤษ ตัวเลข ช่องว่าง จุด และขีด';
  }
  element.setCustomValidity(message);
}

function validationMessage(element, emptyAfterTrim) {
  const label = fieldLabels[element.name] || 'ข้อมูล';
  if (element.validity.valueMissing || emptyAfterTrim) return `กรุณากรอก${label}`;
  if (element.validity.customError) return element.validationMessage;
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
    if (element.name === 'bibName') checkBibName(element);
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
  if (element.name === 'bibName') checkBibName(element);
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
  usePhotoFile(event.target.files[0], event.target);
}

function dropPhoto(event) {
  draggingPhoto.value = false;
  const input = event.currentTarget.querySelector('input[type="file"]');
  const { files } = event.dataTransfer;
  if (!files.length) return;
  input.files = files;
  usePhotoFile(files[0], input);
}

function usePhotoFile(file, input) {
  if (!file) return;
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    fieldErrors.value = { ...fieldErrors.value, photo: 'รูปต้องเป็นไฟล์ JPEG หรือ PNG เท่านั้น' };
    input.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    fieldErrors.value = { ...fieldErrors.value, photo: 'รูปต้องมีขนาดไม่เกิน 5 MB' };
    input.value = '';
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
  accountMenuOpen.value = false;
  account.value = null;
  profiles.value = [];
  profileLoadState.value = 'idle';
  parentForm.value = null;
  accountDestination.value = null;
  credentials.value = { email: '', password: '' };
}

async function run(action, options = {}) {
  if (busy.value) return;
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
      const next = ['pick', 'account', 'overview'].includes(view.value) ? view.value : 'profiles';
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

onMounted(() => {
  clockTimer = setInterval(() => { now.value = Date.now(); }, 60000);
});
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
  clearInterval(clockTimer);
});

async function showProfiles(next) {
  profileLoadState.value = 'loading';
  changeView(next);
  try {
    profiles.value = (await api('/profiles')).profiles;
    profileLoadState.value = 'loaded';
  } catch (failure) {
    profileLoadState.value = 'error';
    throw failure;
  }
}

function goToProfiles(next) {
  if (!account.value) return openAuth('login', next);
  return run(() => showProfiles(next));
}

function openOverview() {
  closeAccountMenu();
  clearMessages();
  return goToProfiles('overview');
}

function openLightbox(image, event) {
  lightboxTrigger = event?.currentTarget ?? null;
  lightboxImage.value = image;
  nextTick(() => lightboxDialog.value?.showModal());
}

function closeLightbox() {
  lightboxDialog.value?.close();
}

function onLightboxClosed() {
  lightboxImage.value = null;
  lightboxTrigger?.focus();
  lightboxTrigger = null;
}

const breadcrumbs = computed(() => {
  const toEvents = { label: 'รายการแข่งขัน', go: () => { clearMessages(); changeView('events'); } };
  const toEvent = { label: currentEvent.value.name, go: () => openEventDetails(currentEvent.value) };
  const toOverview = { label: 'บัญชีของฉัน', go: () => openOverview() };
  const formLabel = () => (form.value.id ? `แก้ไข ${form.value.nickname}` : 'เพิ่มโปรไฟล์นักแข่ง');
  let items = [];
  if (view.value === 'event-details') items = [toEvents, { label: currentEvent.value.name }];
  else if (view.value === 'auth') items = [toEvents, { label: mode.value === 'signup' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ' }];
  else if (view.value === 'overview') items = [{ label: 'บัญชีของฉัน' }];
  else if (view.value === 'account') items = [toOverview, { label: 'ข้อมูลผู้ปกครอง' }];
  else if (view.value === 'pick') {
    items = [toEvents, toEvent, { label: 'เลือกนักแข่ง', go: () => { clearMessages(); changeView('pick'); } }];
    if (selected.value) items.push({ label: selected.value.nickname });
    else if (form.value) items.push({ label: formLabel() });
  } else if (view.value === 'profiles') {
    items = [toOverview, { label: 'ข้อมูลนักแข่ง', go: () => { clearMessages(); changeView('profiles'); } }];
    if (form.value) items.push({ label: formLabel() });
  }
  return items.map((item, index) => (index === items.length - 1 ? { label: item.label } : item));
});

const canPick = (profile) => profile.hasPhoto && Boolean(profile.bibName);

function openEventDetails(event) {
  clearMessages();
  currentEvent.value = event;
  changeView('event-details');
}

function registerFor(event) {
  currentEvent.value = event;
  return goToProfiles('pick');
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
      notice.value = 'สร้างบัญชีสำเร็จ กรุณากรอกข้อมูลผู้ปกครองเพื่อเริ่มใช้งาน';
    } else if (destination.value === 'account') {
      openAccount();
    } else {
      await showProfiles(destination.value);
    }
  });
}

const accountName = computed(() => [account.value?.firstName, account.value?.lastName].filter(Boolean).join(' '));

function closeAccountMenu(restoreFocus = false) {
  if (!accountMenuOpen.value) return;
  accountMenuOpen.value = false;
  if (restoreFocus) accountMenuButton.value?.focus();
}

function onDocumentPointerDown(event) {
  if (accountMenu.value && !accountMenu.value.contains(event.target)) closeAccountMenu();
}

function onDocumentKeydown(event) {
  if (event.key === 'Escape') closeAccountMenu(true);
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown);
  document.addEventListener('keydown', onDocumentKeydown);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  document.removeEventListener('keydown', onDocumentKeydown);
});

function logout() {
  closeAccountMenu();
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
  form.value = profile ? { ...profile, team: profile.team ?? '', bibName: profile.bibName ?? '' } : emptyProfile();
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
    const { id, nickname, bibName, firstName, lastName, birthDate, gender, team } = form.value;
    const data = multipart({ nickname, bibName, firstName, lastName, birthDate, gender, team });
    const { profile } = await api(id ? `/profiles/${id}` : '/profiles', {
      method: id ? 'PUT' : 'POST',
      data,
    });
    profiles.value = id
      ? profiles.value.map((item) => item.id === id ? profile : item)
      : [...profiles.value, profile];
    closeForm();
    showToast('บันทึกสำเร็จ', `โปรไฟล์ ${profile.nickname}`);
  }, { saving: true });
}

function saveAccount(event) {
  if (!validateForm(event.currentTarget)) return;
  return run(async () => {
    account.value = (await api('/account', { method: 'PUT', data: multipart(parentForm.value) })).account;
    resetPhoto(account.value, 'account');
    showToast('บันทึกสำเร็จ', 'ข้อมูลผู้ปกครอง');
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
    <symbol id="chevron" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
    <symbol id="edit" viewBox="0 0 24 24"><path d="m4 16 12-12 4 4L8 20H4zm9-9 4 4"/></symbol>
    <symbol id="location" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
    <symbol id="clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></symbol>
    <symbol id="children" viewBox="0 0 24 24"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20a6 6 0 0 1 12 0m0-5a4 4 0 0 1 6 3.5"/></symbol>
    <symbol id="close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
    <symbol id="upload" viewBox="0 0 24 24"><path d="M12 16V4m-5 5 5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></symbol>
    <symbol id="zoom" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></symbol>
    <symbol id="shield" viewBox="0 0 24 24"><path d="M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6z"/><path d="m9 12 2 2 4-5"/></symbol>
  </svg>

  <header class="site-header">
    <div class="header-inner">
      <button type="button" class="brand" :disabled="busy" aria-label="ไปหน้าแรก"
        @click="closeAccountMenu(); clearMessages(); changeView('events')">
        <img :src="logoPath" alt="" class="brand-logo">
        <div class="brand-copy">
          <strong>CNX RUN BIKE</strong>
          <span>ระบบสมัครแข่งขันจักรยานขาไถ</span>
        </div>
      </button>
      <nav aria-label="เมนูหลัก" class="actions">
        <button type="button" :disabled="busy" :aria-current="view === 'events' || view === 'event-details' ? 'page' : undefined"
          @click="clearMessages(); changeView('events')">
          <svg class="icon" aria-hidden="true"><use href="#calendar"/></svg> รายการแข่งขัน
        </button>
        <template v-if="account">
          <button type="button" :disabled="busy" :aria-current="view === 'profiles' ? 'page' : undefined"
            @click="goToProfiles('profiles')">
            <svg class="icon" aria-hidden="true"><use href="#children"/></svg> ข้อมูลนักแข่ง
          </button>
          <div ref="accountMenu" class="account-menu">
            <button ref="accountMenuButton" type="button" class="account-menu-button" :disabled="busy"
              aria-haspopup="true" :aria-expanded="accountMenuOpen" aria-controls="account-menu-panel"
              :aria-current="view === 'overview' || view === 'account' ? 'page' : undefined"
              @click="accountMenuOpen = !accountMenuOpen">
              <span class="account-avatar" aria-hidden="true">
                <img v-if="account.hasPhoto" :src="photoUrl(account, 'account')" alt="">
                <svg v-else class="icon"><use href="#user"/></svg>
              </span>
              บัญชีของฉัน
            </button>
            <div v-if="accountMenuOpen" id="account-menu-panel" class="account-menu-panel">
              <button type="button" class="account-menu-identity" :disabled="busy" @click="openOverview">
                <span class="account-menu-identity-copy">
                  <strong>{{ accountName || 'บัญชีของฉัน' }}</strong>
                  <span>{{ account.email }}</span>
                </span>
                <svg class="icon" aria-hidden="true"><use href="#chevron"/></svg>
              </button>
              <button type="button" class="account-menu-item" :disabled="busy" @click="closeAccountMenu(); openAccount()">
                <svg class="icon" aria-hidden="true"><use href="#edit"/></svg> แก้ไขข้อมูลผู้ปกครอง
              </button>
              <button type="button" class="account-menu-item" :disabled="busy" @click="logout">
                <svg class="icon" aria-hidden="true"><use href="#exit"/></svg> ออกจากระบบ
              </button>
            </div>
          </div>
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

  <dialog ref="lightboxDialog" class="lightbox" aria-label="รูปขนาดใหญ่"
    @close="onLightboxClosed" @click.self="closeLightbox">
    <template v-if="lightboxImage">
      <button type="button" class="lightbox-close" @click="closeLightbox">
        <svg class="icon" aria-hidden="true"><use href="#close"/></svg> ปิด
      </button>
      <img :src="lightboxImage.src" :alt="lightboxImage.alt">
    </template>
  </dialog>

  <div class="toast-region" role="status" aria-live="polite" aria-atomic="true">
    <Transition name="toast">
      <div v-if="toast" class="toast" :class="{ paused: toastPaused }"
        :style="{ '--toast-duration': `${toastDuration}ms` }"
        @mouseenter="pauseToast" @mouseleave="resumeToast" @focusin="pauseToast" @focusout="resumeToast">
        <span class="toast-icon" aria-hidden="true"><svg class="icon"><use href="#check"/></svg></span>
        <span class="toast-copy">
          <strong class="toast-title">{{ toast.title }}</strong>
          <span v-if="toast.detail" class="toast-detail">{{ toast.detail }}</span>
        </span>
        <button type="button" class="toast-close" aria-label="ปิดการแจ้งเตือน" @click="clearToast">
          <svg class="icon" aria-hidden="true"><use href="#close"/></svg>
        </button>
        <span :key="toast.id" class="toast-progress" aria-hidden="true"></span>
      </div>
    </Transition>
  </div>

  <main :aria-busy="busy">
    <nav v-if="breadcrumbs.length" class="breadcrumb" aria-label="ตำแหน่งปัจจุบัน">
      <ol>
        <li v-for="(crumb, index) in breadcrumbs" :key="index">
          <button v-if="crumb.go" type="button" class="crumb-link" :disabled="busy" @click="crumb.go()">{{ crumb.label }}</button>
          <span v-else-if="index === breadcrumbs.length - 1" class="crumb-current" aria-current="page">{{ crumb.label }}</span>
          <span v-else class="crumb-text">{{ crumb.label }}</span>
        </li>
      </ol>
    </nav>
    <div v-if="error || notice" class="message-shell">
      <p v-if="error" class="message error" role="alert">
        <svg class="icon" aria-hidden="true"><use href="#info"/></svg>{{ error }}
      </p>
      <p v-if="notice" class="message" role="status">
        <svg class="icon" aria-hidden="true"><use href="#check"/></svg>{{ notice }}
      </p>
    </div>

    <section v-if="view === 'events'" class="page-section">
      <header class="page-heading events-heading">
        <div class="title-row">
          <h1 ref="pageHeading" tabindex="-1">รายการแข่งขัน</h1>
          <InfoTip :text="'เลือกงานแข่งขัน แล้วใช้โปรไฟล์นักแข่งที่บันทึกไว้'"/>
        </div>
      </header>
      <div class="event-grid">
        <article v-for="event in sampleEvents" :key="event.id" class="event-card" :aria-labelledby="`event-title-${event.id}`">
          <div class="event-cover">
            <button type="button" class="image-button" :aria-label="`ขยายรูป ${event.coverAlt}`"
              @click="openLightbox({ src: event.cover, alt: event.coverAlt }, $event)">
              <img :src="event.cover" :alt="event.coverAlt">
              <span class="zoom-hint" aria-hidden="true"><svg class="icon"><use href="#zoom"/></svg> ขยายรูป</span>
            </button>
            <span class="status-badge" :class="event.status">{{ statusLabels[event.status] }}</span>
            <span v-if="remainingLabel(event)" class="remaining-badge">
              <svg class="icon" aria-hidden="true"><use href="#clock"/></svg>{{ remainingLabel(event) }}
            </span>
          </div>
          <div class="event-content">
            <div class="event-title">
              <h2 :id="`event-title-${event.id}`">{{ event.name }}</h2>
            </div>
            <div class="event-meta">
              <p class="event-date"><svg class="icon" aria-hidden="true"><use href="#calendar"/></svg><span class="event-meta-copy"><strong>วันแข่งขัน</strong><span>{{ event.date }}</span></span></p>
              <p><svg class="icon" aria-hidden="true"><use href="#location"/></svg><span>{{ event.location }}</span></p>
              <p>
                <svg class="icon" aria-hidden="true"><use href="#clock"/></svg>
                <span class="event-meta-copy"><strong>เริ่มรับสมัคร</strong><span>{{ event.registrationOpens }}</span></span>
              </p>
              <p>
                <svg class="icon" aria-hidden="true"><use href="#clock"/></svg>
                <span class="event-meta-copy"><strong>สิ้นสุดรับสมัคร</strong><span>{{ event.registrationCloses }}</span></span>
              </p>
            </div>
            <button type="button" class="event-details-link" :disabled="busy"
              :aria-label="`รายละเอียดรายการ ${event.name}`" @click="openEventDetails(event)">
              <svg class="icon" aria-hidden="true"><use href="#info"/></svg> รายละเอียดรายการ
            </button>
            <div v-if="event.status === 'open'" class="event-actions">
              <button type="button" class="primary" :disabled="busy" @click="registerFor(event)">
                <svg class="icon" aria-hidden="true"><use href="#plus"/></svg> สมัครนักแข่ง
              </button>
            </div>
            <p v-else-if="event.status === 'upcoming'" class="status-note upcoming"><svg class="icon" aria-hidden="true"><use href="#clock"/></svg>เปิดรับสมัคร {{ event.registrationOpens }}</p>
            <p v-else class="status-note closed"><svg class="icon" aria-hidden="true"><use href="#clock"/></svg>ปิดรับสมัครแล้ว</p>
          </div>
        </article>
      </div>
    </section>

    <section v-else-if="view === 'event-details'" class="page-section event-page">
      <header class="page-heading compact">
        <div>
          <h1 ref="pageHeading" tabindex="-1">{{ currentEvent.name }}</h1>
          <p class="lead">{{ currentEvent.date }} · {{ currentEvent.location }}</p>
        </div>
        <button type="button" class="secondary heading-action" :disabled="busy" @click="changeView('events')">
          <svg class="icon" aria-hidden="true"><use href="#back"/></svg> กลับไปรายการแข่งขัน
        </button>
      </header>

      <div class="event-detail-layout">
        <section class="event-gallery" aria-labelledby="event-gallery-heading">
          <h2 id="event-gallery-heading">รูปภาพรายการ</h2>
          <figure v-for="image in currentEvent.images" :key="image.src">
            <button type="button" class="image-button" :aria-label="`ขยายรูป ${image.alt}`"
              @click="openLightbox(image, $event)">
              <img :src="image.src" :alt="image.alt">
              <span class="zoom-hint" aria-hidden="true"><svg class="icon"><use href="#zoom"/></svg> ขยายรูป</span>
            </button>
          </figure>
        </section>

        <article class="panel event-information">
          <span class="event-page-status" :class="currentEvent.status">{{ statusLabels[currentEvent.status] }}</span>
          <div class="event-meta">
            <p class="event-date"><svg class="icon" aria-hidden="true"><use href="#calendar"/></svg><span class="event-meta-copy"><strong>วันแข่งขัน</strong><span>{{ currentEvent.date }}</span></span></p>
            <p><svg class="icon" aria-hidden="true"><use href="#location"/></svg><span>{{ currentEvent.location }}</span></p>
            <p>
              <svg class="icon" aria-hidden="true"><use href="#clock"/></svg>
              <span class="event-meta-copy"><strong>เริ่มรับสมัคร</strong><span>{{ currentEvent.registrationOpens }}</span></span>
            </p>
            <p>
              <svg class="icon" aria-hidden="true"><use href="#clock"/></svg>
              <span class="event-meta-copy"><strong>สิ้นสุดรับสมัคร</strong><span>{{ currentEvent.registrationCloses }}</span></span>
            </p>
          </div>
          <div class="event-details-content">
            <h2>รายละเอียดงาน</h2>
            <p class="event-details-title">{{ currentEvent.detailsTitle }}</p>
            <p v-for="line in currentEvent.details" :key="line">{{ line }}</p>
          </div>
          <button v-if="currentEvent.status === 'open'" type="button" class="primary" :disabled="busy" @click="registerFor(currentEvent)">
            <svg class="icon" aria-hidden="true"><use href="#plus"/></svg> สมัครนักแข่ง
          </button>
          <p v-else-if="currentEvent.status === 'upcoming'" class="status-note upcoming"><svg class="icon" aria-hidden="true"><use href="#clock"/></svg>เปิดรับสมัคร {{ currentEvent.registrationOpens }}</p>
          <p v-else class="status-note closed"><svg class="icon" aria-hidden="true"><use href="#clock"/></svg>ปิดรับสมัครแล้ว</p>
        </article>
      </div>
    </section>

    <section v-else-if="view === 'auth'" class="auth-layout">
      <div class="auth-intro">
        <img :src="logoPath" alt="" aria-hidden="true">
        <p class="eyebrow">บัญชีผู้ปกครอง</p>
        <h1 ref="pageHeading" tabindex="-1">{{ mode === 'signup' ? 'เริ่มสมัครให้นักแข่ง' : 'ยินดีต้อนรับกลับ' }}</h1>
        <p>{{ mode === 'signup' ? 'สร้างบัญชีครั้งเดียว แล้วบันทึกข้อมูลผู้ปกครองและโปรไฟล์นักแข่งไว้ใช้กับงานถัดไป' : 'เข้าสู่ระบบเพื่อเลือกโปรไฟล์นักแข่งที่บันทึกไว้ โดยไม่ต้องกรอกข้อมูลใหม่' }}</p>
        <ul class="benefit-list">
          <li><svg class="icon" aria-hidden="true"><use href="#check"/></svg>เพิ่มโปรไฟล์นักแข่งได้หลายคน</li>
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

    <section v-else-if="view === 'overview'" class="page-section">
      <header class="page-heading compact">
        <div>
          <div class="title-row">
            <h1 ref="pageHeading" tabindex="-1">บัญชีของฉัน</h1>
            <InfoTip :text="'ดูสรุปข้อมูลผู้ปกครองและนักแข่งที่บันทึกไว้ในบัญชีนี้'"/>
          </div>
        </div>
      </header>
      <div v-if="profileLoadState === 'loading'" class="panel list-state" role="status" aria-live="polite">
        <span class="loading-spinner" aria-hidden="true"></span>
        <strong>กำลังโหลดข้อมูลนักแข่ง…</strong>
      </div>
      <section v-else-if="profileLoadState === 'error'" class="panel list-state error-state"
        aria-labelledby="overview-load-error">
        <svg class="icon" aria-hidden="true"><use href="#info"/></svg>
        <strong id="overview-load-error">โหลดข้อมูลนักแข่งไม่สำเร็จ</strong>
        <span>ข้อมูลว่างและข้อผิดพลาดเป็นคนละสถานะ กรุณาลองโหลดอีกครั้ง</span>
        <button type="button" class="secondary" :disabled="busy" @click="goToProfiles('overview')">
          <svg class="icon" aria-hidden="true"><use href="#back"/></svg> ลองใหม่
        </button>
      </section>
      <div v-else class="overview-grid">
        <section class="panel overview-card" aria-labelledby="overview-parent-title">
          <div class="overview-card-heading">
            <div class="profile-avatar square">
              <img v-if="account.hasPhoto" :src="photoUrl(account, 'account')" alt="รูปผู้ปกครอง">
              <svg v-else class="icon" aria-hidden="true"><use href="#user"/></svg>
            </div>
            <div class="profile-summary">
              <h2 id="overview-parent-title">ข้อมูลผู้ปกครอง</h2>
              <strong>{{ accountName || 'ยังไม่ได้กรอกชื่อ' }}</strong>
            </div>
          </div>
          <dl class="profile-details">
            <dt>อีเมล</dt><dd>{{ account.email }}</dd>
            <dt>เบอร์โทรศัพท์</dt><dd>{{ account.phone || '-' }}</dd>
            <dt>LINE ID</dt><dd>{{ account.lineId || '-' }}</dd>
            <dt>ที่อยู่</dt><dd>{{ account.address || '-' }}</dd>
          </dl>
          <button type="button" class="secondary" :disabled="busy" @click="openAccount()">
            <svg class="icon" aria-hidden="true"><use href="#edit"/></svg> แก้ไขข้อมูลผู้ปกครอง
          </button>
        </section>
        <section class="panel overview-card" aria-labelledby="overview-racers-title">
          <div class="overview-card-heading">
            <span class="section-icon"><svg class="icon" aria-hidden="true"><use href="#children"/></svg></span>
            <div class="profile-summary">
              <h2 id="overview-racers-title">ข้อมูลนักแข่ง</h2>
              <span>{{ profiles.length ? `${profiles.length} คน` : 'ยังไม่มีนักแข่งในบัญชีนี้' }}</span>
            </div>
          </div>
          <ul v-if="profiles.length" class="overview-racers">
            <li v-for="profile in profiles" :key="profile.id">
              <div class="profile-avatar square">
                <img v-if="profile.hasPhoto" :src="photoUrl(profile, 'profile')" :alt="`รูปของ ${profile.nickname}`">
                <span v-else aria-hidden="true">{{ profile.nickname.slice(0, 1) }}</span>
              </div>
              <div class="profile-summary">
                <strong>{{ profile.nickname }}</strong>
                <span>{{ profile.firstName }} {{ profile.lastName }}</span>
              </div>
            </li>
          </ul>
          <button type="button" class="secondary" :disabled="busy" @click="changeView('profiles')">
            <svg class="icon" aria-hidden="true"><use href="#children"/></svg> จัดการข้อมูลนักแข่ง
          </button>
        </section>
      </div>
    </section>

    <section v-else-if="view === 'account'" class="page-section">
      <header class="page-heading compact">
        <div>
          <div class="title-row">
            <h1 ref="pageHeading" tabindex="-1">ข้อมูลผู้ปกครอง</h1>
          </div>
          <div class="heading-note">
            <svg class="icon" aria-hidden="true"><use href="#info"/></svg>
            <p>
              <strong>ใช้เป็นข้อมูลผู้ปกครองและผู้ติดต่อ</strong>
              <span>ข้อมูลของเจ้าของบัญชีนี้ใช้กับการสมัครแข่งขันทุกรายการ บันทึกครั้งเดียว ไม่ต้องกรอกใหม่ทุกงาน</span>
            </p>
          </div>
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
            <div class="photo-upload-heading">
              <label for="parent-photo">รูปผู้ปกครอง (ถ้ามี)</label>
              <p>รองรับ JPEG หรือ PNG ขนาดไม่เกิน 5 MB</p>
            </div>
            <div class="file-picker" :class="{ dragging: draggingPhoto }"
              @dragover.prevent="draggingPhoto = true" @dragleave="draggingPhoto = false" @drop.prevent="dropPhoto">
              <span class="file-button-wrap">
                <input id="parent-photo" class="file-input" name="photo" type="file" accept="image/jpeg,image/png"
                :aria-invalid="Boolean(fieldErrors.photo)" :aria-describedby="fieldErrors.photo ? 'parent-photo-error' : undefined"
                @change="selectPhoto">
                <span class="file-button" aria-hidden="true">
                  <svg class="icon"><use href="#upload"/></svg> {{ photoPreview ? 'เปลี่ยนรูป' : 'เลือกรูป' }}
                </span>
              </span>
              <span class="file-name">{{ photoFile?.name || (photoPreview ? 'ใช้รูปที่บันทึกไว้' : 'ยังไม่ได้เลือกรูป') }}</span>
              <span class="file-drop-hint">หรือลากรูปมาวางที่นี่</span>
            </div>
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
            <div class="title-row">
              <h1 ref="pageHeading" tabindex="-1">{{ form.id ? 'แก้ไขโปรไฟล์นักแข่ง' : 'เพิ่มโปรไฟล์นักแข่ง' }}</h1>
              <InfoTip :text="'บันทึกข้อมูลให้ครบเพื่อเลือกใช้โปรไฟล์นี้กับรายการแข่งขันได้'"/>
            </div>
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
              <div class="photo-upload-heading">
                <label for="child-photo"><span>รูปนักแข่ง <span class="required-mark" aria-hidden="true">*</span></span></label>
                <p>จำเป็นสำหรับโปรไฟล์นักแข่ง รองรับ JPEG หรือ PNG ขนาดไม่เกิน 5 MB</p>
              </div>
              <div class="file-picker" :class="{ dragging: draggingPhoto }"
                @dragover.prevent="draggingPhoto = true" @dragleave="draggingPhoto = false" @drop.prevent="dropPhoto">
                <span class="file-button-wrap">
                  <input id="child-photo" class="file-input" name="photo" type="file" accept="image/jpeg,image/png"
                  :required="!form.hasPhoto && !photoFile"
                  :aria-invalid="Boolean(fieldErrors.photo)" :aria-describedby="fieldErrors.photo ? 'child-photo-error' : undefined"
                  @change="selectPhoto">
                  <span class="file-button" aria-hidden="true">
                    <svg class="icon"><use href="#upload"/></svg> {{ photoPreview ? 'เปลี่ยนรูป' : 'เลือกรูป' }}
                  </span>
                </span>
                <span class="file-name">{{ photoFile?.name || (photoPreview ? 'ใช้รูปที่บันทึกไว้' : 'ยังไม่ได้เลือกรูป') }}</span>
                <span class="file-drop-hint">หรือลากรูปมาวางที่นี่</span>
              </div>
              <p v-if="fieldErrors.photo" id="child-photo-error" class="field-error" role="alert">{{ fieldErrors.photo }}</p>
            </div>
          </div>
          <label><span>ชื่อเล่น <span class="required-mark" aria-hidden="true">*</span></span>
            <input v-model="form.nickname" name="nickname" required maxlength="80"
              :aria-invalid="Boolean(fieldErrors.nickname)" :aria-describedby="fieldErrors.nickname ? 'child-nickname-error' : undefined">
            <span v-if="fieldErrors.nickname" id="child-nickname-error" class="field-error" role="alert">{{ fieldErrors.nickname }}</span>
          </label>
          <label><span>ชื่อติดป้ายนักแข่ง <span class="required-mark" aria-hidden="true">*</span></span>
            <input v-model="form.bibName" name="bibName" required autocomplete="off"
              :aria-invalid="Boolean(fieldErrors.bibName)"
              :aria-describedby="fieldErrors.bibName ? 'child-bib-name-hint child-bib-name-error' : 'child-bib-name-hint'">
            <span id="child-bib-name-hint" class="field-hint">
              <span>แสดงบนป้ายเหนือหมายเลข ภาษาไทยหรืออังกฤษ</span>
              <span :class="{ over: graphemeCount(form.bibName) > bibNameMax }">{{ graphemeCount(form.bibName) }}/{{ bibNameMax }}</span>
            </span>
            <span v-if="fieldErrors.bibName" id="child-bib-name-error" class="field-error" role="alert">{{ fieldErrors.bibName }}</span>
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
            <div class="title-row">
              <h1 ref="pageHeading" tabindex="-1">{{ eventName }}</h1>
              <InfoTip :text="'ตรวจสอบนักแข่งที่เลือกก่อนดำเนินการต่อ'"/>
            </div>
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
                <dt>ชื่อติดป้าย</dt><dd>{{ selected.bibName }}</dd>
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
            <div class="title-row">
              <h1 ref="pageHeading" tabindex="-1">{{ view === 'pick' ? 'เลือกนักแข่ง' : 'ข้อมูลนักแข่ง' }}</h1>
              <InfoTip :text="view === 'pick' ? `เลือกโปรไฟล์สำหรับ ${eventName} หรือเพิ่มโปรไฟล์ใหม่ได้ทันที` : 'เก็บโปรไฟล์นักแข่งแต่ละคนแยกกัน เพื่อแก้ไขและใช้สมัครงานอื่นได้สะดวก'"/>
            </div>
          </div>
          <button type="button" class="secondary heading-action" :disabled="busy" @click="openForm()">
            <svg class="icon" aria-hidden="true"><use href="#plus"/></svg> เพิ่มโปรไฟล์นักแข่ง
          </button>
        </header>
        <div v-if="profileLoadState === 'loading'" class="panel list-state" role="status" aria-live="polite">
          <span class="loading-spinner" aria-hidden="true"></span>
          <strong>กำลังโหลดข้อมูลนักแข่ง…</strong>
        </div>
        <section v-else-if="profileLoadState === 'error'" class="panel list-state error-state"
          aria-labelledby="profiles-load-error">
          <svg class="icon" aria-hidden="true"><use href="#info"/></svg>
          <strong id="profiles-load-error">โหลดข้อมูลนักแข่งไม่สำเร็จ</strong>
          <span>ยังสรุปไม่ได้ว่าบัญชีนี้มีนักแข่งหรือไม่ กรุณาลองโหลดอีกครั้ง</span>
          <button type="button" class="secondary" :disabled="busy" @click="goToProfiles(view)">
            <svg class="icon" aria-hidden="true"><use href="#back"/></svg> ลองใหม่
          </button>
        </section>
        <p v-else-if="!profiles.length" class="panel empty">
          <span class="section-icon"><svg class="icon" aria-hidden="true"><use href="#children"/></svg></span>
          <strong>ยังไม่มีโปรไฟล์นักแข่งในบัญชีนี้</strong>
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
              <span v-if="profile.bibName">ป้าย: {{ profile.bibName }}</span>
              <span>{{ profile.firstName }} {{ profile.lastName }}</span>
              <span>{{ displayDate(profile.birthDate) }} · {{ genderLabels[profile.gender] }}</span>
              <span v-if="profile.team">ทีม {{ profile.team }}</span>
            </div>
            <button v-if="view === 'pick' && canPick(profile)" type="button" class="primary" :disabled="busy"
              :aria-label="`เลือก ${profile.nickname}`" @click="chooseProfile(profile.id)">
              <svg class="icon" aria-hidden="true"><use href="#check"/></svg> เลือก
            </button>
            <button v-else-if="view === 'pick'" type="button" class="secondary" :disabled="busy"
              :aria-label="`เพิ่มข้อมูลให้ ${profile.nickname}`" @click="openForm(profile)">
              <svg class="icon" aria-hidden="true"><use href="#plus"/></svg> เพิ่มข้อมูลก่อนเลือก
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
