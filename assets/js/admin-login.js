(function () {
  const form = document.getElementById('admin-login-form');
  const passwordInput = document.getElementById('password-input');
  const statusEl = document.getElementById('status-message');
  const submitBtn = document.getElementById('submit-btn');

  if (sessionStorage.getItem(CONFIG.SESSION_KEY_ADMIN) === '1') {
    window.location.replace('admin-dashboard.html');
    return;
  }

  function setStatus(message, type) {
    statusEl.textContent = message || '';
    statusEl.className = 'status-message' + (type ? ' status-' + type : '');
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const password = passwordInput.value;

    if (!password) {
      setStatus('กรุณากรอกรหัสผ่าน', 'error');
      return;
    }

    submitBtn.disabled = true;
    setStatus('กำลังตรวจสอบ...', 'loading');

    try {
      const res = await fetch(CONFIG.SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'admin_login', password: password })
      });
      if (!res.ok) throw new Error('เซิร์ฟเวอร์ไม่ตอบสนอง');
      const result = await res.json();

      if (result.status !== 'ok') {
        setStatus(result.message || 'รหัสผ่านไม่ถูกต้อง', 'error');
        submitBtn.disabled = false;
        return;
      }

      // เก็บรหัสผ่านไว้ใน sessionStorage เพื่อแนบไปกับคำขอแอดมินครั้งถัดๆ ไป
      // (Apps Script ไม่มี session ฝั่งเซิร์ฟเวอร์ จึงต้องส่งรหัสซ้ำทุกครั้งที่เรียก endpoint แอดมิน)
      sessionStorage.setItem(CONFIG.SESSION_KEY_ADMIN, '1');
      sessionStorage.setItem(CONFIG.SESSION_KEY_ADMIN_PASSWORD, password);
      // SESSION_KEY_VERIFIED ใช้ localStorage (ดู guard.js) เพราะต้องคงอยู่ข้ามแท็บที่เปิดด้วย
      // target="_blank" rel="noopener" ได้ด้วย ไม่งั้นแอดมินเองก็จะโดนเด้งไปหน้ากรอกชื่อเวลากดลิงก์ไฟล์/คลิป
      localStorage.setItem(CONFIG.SESSION_KEY_VERIFIED, '1');
      window.location.href = 'admin-dashboard.html';
    } catch (err) {
      console.error(err);
      setStatus('เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง', 'error');
      submitBtn.disabled = false;
    }
  });
})();
