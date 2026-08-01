// สลับโหมดสว่าง / มืด — โหลดไว้ใน <head> เพื่อให้ธีมถูกตั้งก่อนหน้าเว็บวาดครั้งแรก (ไม่มีอาการจอกะพริบขาว)
(function () {
  var KEY = 'seer-theme';
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function stored() {
    try {
      var v = localStorage.getItem(KEY);
      return v === 'dark' || v === 'light' ? v : null;
    } catch (err) {
      return null;
    }
  }

  function systemTheme() {
    return media && media.matches ? 'dark' : 'light';
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด');
      btn.setAttribute('title', theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด');
    }
  }

  apply(stored() || systemTheme());

  // ยังไม่เคยเลือกเอง → เดินตามค่าของเครื่องต่อไป
  if (media && media.addEventListener) {
    media.addEventListener('change', function () {
      if (!stored()) apply(systemTheme());
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    apply(root.getAttribute('data-theme'));
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch (err) { /* โหมดส่วนตัว: ใช้ได้แค่หน้านี้ */ }
      apply(next);
    });
  });
})();
