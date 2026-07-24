// ป้องกันการเข้าหน้านี้โดยไม่ผ่านการยืนยันชื่อ/IP ที่หน้าแรกก่อน
// (เป็นการกันเบื้องต้นฝั่ง client เท่านั้น เพราะเป็น static site ไม่มี backend ของตัวเอง)
(function () {
  if (sessionStorage.getItem(CONFIG.SESSION_KEY_VERIFIED) !== '1') {
    window.location.replace('index.html');
  }
})();
