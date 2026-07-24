// ใช้ร่วมกันในหน้า home / subject / admin-dashboard
// แสดงคำทักทาย, badge แอดมิน, ลิงก์แผงควบคุม และจัดการปุ่มออกจากระบบ
function initSessionHeader() {
  const isAdmin = sessionStorage.getItem(CONFIG.SESSION_KEY_ADMIN) === '1';
  const name = sessionStorage.getItem(CONFIG.SESSION_KEY_NAME);

  const greeting = document.getElementById('greeting');
  if (greeting) {
    greeting.textContent = isAdmin ? 'สวัสดี, แอดมิน' : (name ? 'สวัสดี, ' + name : '');
  }

  const adminBadge = document.getElementById('admin-badge');
  if (adminBadge) {
    adminBadge.style.display = isAdmin ? 'inline-block' : 'none';
  }

  const adminLink = document.getElementById('admin-dashboard-link');
  if (adminLink) {
    adminLink.style.display = isAdmin ? 'inline-block' : 'none';
  }

  const logoutLink = document.getElementById('logout-link');
  if (logoutLink) {
    logoutLink.addEventListener('click', function (e) {
      e.preventDefault();
      sessionStorage.removeItem(CONFIG.SESSION_KEY_NAME);
      sessionStorage.removeItem(CONFIG.SESSION_KEY_VERIFIED);
      sessionStorage.removeItem(CONFIG.SESSION_KEY_ADMIN);
      sessionStorage.removeItem(CONFIG.SESSION_KEY_ADMIN_PASSWORD);
      window.location.href = 'index.html';
    });
  }
}
