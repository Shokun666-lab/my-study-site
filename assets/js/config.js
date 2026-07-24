// ตั้งค่ากลางของเว็บไซต์
// URL ของ Google Apps Script ที่รับ POST { name, ip } และตอบกลับ { status, message }
// status ที่รองรับ: "ok" (หรือค่าอื่นที่ไม่ใช่ blocked/rate_limited) = ผ่าน, "blocked", "rate_limited"
const CONFIG = {
  SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbygjYnsygsFLN76oCxMyqZyCb51pVcSfg76zDe3feY4Szniv6vf0MZqp0Maz_wTyIdKcA/exec',
  IP_API_URL: 'https://ipapi.co/json/',
  SESSION_KEY_NAME: 'study_site_name',
  SESSION_KEY_VERIFIED: 'study_site_verified',
  SESSION_KEY_ADMIN: 'study_site_admin',
  SESSION_KEY_ADMIN_PASSWORD: 'study_site_admin_password'
};
