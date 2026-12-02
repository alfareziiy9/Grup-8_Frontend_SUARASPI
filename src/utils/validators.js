export const normalizePhoneInput = (raw = "") => {
  let digits = String(raw).replace(/[^0-9]/g, "");
  if (digits.startsWith("62")) {
    digits = `0${digits.slice(2)}`;
  }
  return digits;
};

export const isValidWaPhone = (raw = "") => {
  const normalized = normalizePhoneInput(raw);
  return /^08\d{8,13}$/.test(normalized);
};

export const validateReportForm = (values) => {
  const errors = {};
  const isAdministrasi = values.report_type === "administrasi";
  const isAnon = Boolean(values.is_anonymous) && !isAdministrasi;

  if (!isAnon && (!values.reporter_name || values.reporter_name.trim().length < 3)) {
    errors.reporter_name = "Nama pelapor wajib diisi (minimal 3 karakter).";
  }

  if (isAdministrasi && (!values.reporter_contact || values.reporter_contact.trim().length < 6)) {
    errors.reporter_contact = "Nomor WhatsApp / kontak aktif wajib diisi untuk laporan administrasi.";
  }

  if (!values.category_id) {
    errors.category_id = "Silakan pilih kategori laporan.";
  }

  if (isAdministrasi && !values.letter_type) {
    errors.letter_type = "Silakan pilih jenis keperluan surat.";
  }

  if (!values.title || values.title.trim().length < 5) {
    errors.title = "Judul laporan minimal 5 karakter.";
  } else if (values.title.trim().length > 200) {
    errors.title = "Judul laporan maksimal 200 karakter.";
  }

  if (!values.location || values.location.trim().length < 4) {
    errors.location = "Lokasi kejadian wajib diisi (contoh: Gang II Depan Rumah No. 14).";
  }

  if (!values.description || values.description.trim().length < 10) {
    errors.description = "Uraian laporan minimal 10 karakter agar mudah ditindaklanjuti.";
  }

  return errors;
};

export const validateWargaLogin = ({ phone, password }) => {
  const errors = {};
  if (!phone || !phone.trim()) {
    errors.phone = "Nomor WhatsApp wajib diisi.";
  } else if (!isValidWaPhone(phone)) {
    errors.phone = "Format Nomor WhatsApp tidak valid (contoh: 081234567890).";
  }

  if (!password || password.length < 6) {
    errors.password = "Password minimal 6 karakter.";
  }
  return errors;
};

export const validateWargaRegister = ({ name, phone, password }) => {
  const errors = validateWargaLogin({ phone, password });
  if (!name || name.trim().length < 3) {
    errors.name = "Nama lengkap minimal 3 karakter.";
  }
  return errors;
};

export const validateAdminStep1 = ({ email, password }) => {
  const errors = {};
  if (!email || !email.trim()) {
    errors.email = "Email Pengurus RT wajib diisi.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Format email tidak valid.";
  }

  if (!password || password.length < 6) {
    errors.password = "Password minimal 6 karakter.";
  }
  return errors;
};

export const validateAdminPin = ({ pin }) => {
  const errors = {};
  if (!pin || !/^\d{6}$/.test(String(pin).trim())) {
    errors.pin = "PIN keamanan harus terdiri dari 6 digit angka.";
  }
  return errors;
};
