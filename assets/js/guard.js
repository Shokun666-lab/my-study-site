// ป้องกันการเข้าหน้านี้โดยไม่ผ่านการยืนยันชื่อ/IP ที่หน้าแรกก่อน
// (เป็นการกันเบื้องต้นฝั่ง client เท่านั้น เพราะเป็น static site ไม่มี backend ของตัวเอง)
// ใช้ localStorage (ไม่ใช่ sessionStorage) เพราะแท็บใหม่ที่เปิดด้วย target="_blank" rel="noopener"
// จะไม่ได้รับ sessionStorage สืบทอดจากแท็บเดิม ต่อให้เพิ่งยืนยันตัวตนไปหมาดๆ ก็ตาม
(function () {
  if (localStorage.getItem(CONFIG.SESSION_KEY_VERIFIED) !== '1') {
    window.location.replace('index.html');
  }
})();
