// ป้องกันหน้าแผงควบคุมแอดมิน ถ้ายังไม่ได้ login แอดมินจะเด้งกลับไปหน้า login แอดมิน
(function () {
  if (sessionStorage.getItem(CONFIG.SESSION_KEY_ADMIN) !== '1') {
    window.location.replace('admin.html');
  }
})();
