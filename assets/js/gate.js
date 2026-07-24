(function () {
  const form = document.getElementById('gate-form');
  const nameInput = document.getElementById('name-input');
  const statusEl = document.getElementById('status-message');
  const submitBtn = document.getElementById('submit-btn');

  // ถ้าเคยผ่านการยืนยันแล้ว ให้ข้ามไปหน้าแรกเลย
  // ใช้ localStorage (ไม่ใช่ sessionStorage) เพราะแท็บใหม่ที่เปิดด้วย target="_blank" rel="noopener"
  // (เช่น ลิงก์คลิป/ไฟล์เอกสารในหน้าวิชา) จะไม่ได้รับ sessionStorage สืบทอดจากแท็บเดิม
  // ถ้าลิงก์นั้นดันชี้กลับมาที่โดเมนตัวเอง (เช่น ใส่ลิงก์ผิดพลาดไม่มี https://) จะโดนเด้งมาหน้านี้วนไม่รู้จบ
  if (localStorage.getItem(CONFIG.SESSION_KEY_VERIFIED) === '1') {
    window.location.replace('home.html');
    return;
  }

  function setStatus(message, type) {
    statusEl.textContent = message || '';
    statusEl.className = 'status-message' + (type ? ' status-' + type : '');
  }

  // ดึง IP จากบริการภายนอก (ipapi.co) เพื่อเอาไปเช็กบัญชีดำ/กันสแปมเท่านั้น
  // ถ้าดึงไม่ได้ (บริการล่ม, ถูกบล็อกโดยเครือข่ายโรงเรียน/มหาวิทยาลัย, หรือโดนจำกัดโควต้าฟรี)
  // ต้องไม่ปิดกั้นการเข้าเว็บทั้งหมด — ใช้ค่า "ไม่ทราบ IP" แทนแล้วให้เข้าเว็บต่อได้เลย
  async function getIP() {
    try {
      const res = await fetch(CONFIG.IP_API_URL);
      if (!res.ok) throw new Error('ไม่สามารถดึงข้อมูล IP ได้');
      const data = await res.json();
      if (!data.ip) throw new Error('ไม่พบข้อมูล IP');
      return data.ip;
    } catch (err) {
      console.error('getIP ล้มเหลว ใช้ค่า IP สำรองแทน (จะยังเข้าเว็บได้ปกติ):', err);
      return 'ไม่ทราบ IP';
    }
  }

  async function verify(name, ip) {
    // ใช้ text/plain เพื่อหลีกเลี่ยง CORS preflight ซึ่ง Google Apps Script จัดการได้ไม่ดี
    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ name, ip })
    });
    if (!res.ok) throw new Error('เซิร์ฟเวอร์ตรวจสอบข้อมูลไม่ตอบสนอง');
    return res.json();
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const name = nameInput.value.trim();

    if (!name) {
      setStatus('กรุณากรอกชื่อก่อนเข้าเว็บไซต์', 'error');
      return;
    }

    submitBtn.disabled = true;
    setStatus('กำลังตรวจสอบข้อมูล กรุณารอสักครู่...', 'loading');

    try {
      const ip = await getIP();
      const result = await verify(name, ip);
      const status = result && result.status;

      if (status === 'blocked') {
        setStatus(result.message || 'คุณถูกระงับการเข้าใช้งานเว็บไซต์นี้', 'error');
        submitBtn.disabled = false;
        return;
      }

      if (status === 'rate_limited') {
        setStatus(result.message || 'มีการเข้าใช้งานถี่เกินไป กรุณาลองใหม่อีกครั้งภายหลัง', 'error');
        submitBtn.disabled = false;
        return;
      }

      // สำเร็จ (status เป็น "ok" หรือค่าอื่นที่ไม่ใช่ blocked/rate_limited)
      localStorage.setItem(CONFIG.SESSION_KEY_NAME, name);
      localStorage.setItem(CONFIG.SESSION_KEY_VERIFIED, '1');
      window.location.href = 'home.html';
    } catch (err) {
      console.error(err);
      setStatus('เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง', 'error');
      submitBtn.disabled = false;
    }
  });
})();
