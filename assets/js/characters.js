/* ===============================================================
   ปุ่มเปิด/ปิดตัวละครประจำเว็บ (SEER-01 + รุ่นพี่ริน)
   ---------------------------------------------------------------
   บางคนอ่านเนื้อหาอย่างเดียว ไม่อยากมีตัวละครลอยอยู่มุมจอ
   จึงต้องปิดได้ตลอดเวลา และต้องจำค่าไว้ข้ามหน้า/ข้ามวัน

   ต้องโหลดไว้ใน <head> เหมือน theme.js เพราะต้องติด data-characters
   ให้ <html> ก่อนหน้าเว็บวาด ไม่งั้นตัวละครจะแวบให้เห็นก่อนแล้วค่อยหาย

   สถานะเก็บที่ localStorage คีย์ 'seer-characters' ('on' | 'off')
   ค่าเริ่มต้นคือ "ปิด" — คนที่เพิ่งเข้าเว็บครั้งแรกจะไม่เจอตัวละครลอยมากวน
   และไม่ต้องมานั่งหาวิธีปิด ใครอยากได้ค่อยกดปุ่มเปิดเอง (แล้วระบบจะจำไว้ให้)
   =============================================================== */
(function (global) {
  'use strict';

  var KEY = 'seer-characters';
  var root = document.documentElement;

  function stored() {
    try {
      // ต้องเคยกดเปิดเองเท่านั้นถึงจะได้ 'on' — ไม่มีค่าเก็บไว้ = ปิด
      return localStorage.getItem(KEY) === 'on' ? 'on' : 'off';
    } catch (err) {
      return 'off'; // โหมดส่วนตัวอ่านไม่ได้ → ถือว่าปิด
    }
  }

  function isOn() {
    return root.getAttribute('data-characters') === 'on';
  }

  function apply(state) {
    root.setAttribute('data-characters', state);

    var btn = document.getElementById('characters-toggle');
    if (btn) {
      var on = state !== 'off';
      var label = on ? 'ซ่อนตัวละครประจำเว็บ' : 'แสดงตัวละครประจำเว็บ';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  // ตั้งค่าตั้งแต่ยังไม่วาดหน้า
  apply(stored());

  function set(on) {
    var state = on ? 'on' : 'off';
    try { localStorage.setItem(KEY, state); } catch (err) { /* ใช้ได้แค่หน้านี้ */ }
    apply(state);
    // motion.js รอฟังอยู่ ถ้าเพิ่งเปิดครั้งแรกจะได้สร้างตัวละครขึ้นมา
    global.dispatchEvent(new CustomEvent('seer:characters', { detail: { on: on } }));
  }

  // วางปุ่มเองแทนการไปแก้ HTML ทุกหน้า — ปุ่มนี้ทำงานได้ก็ต่อเมื่อมี JavaScript อยู่แล้ว
  function mountButton() {
    if (document.getElementById('characters-toggle')) return;

    var themeBtn = document.getElementById('theme-toggle');
    if (!themeBtn) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'characters-toggle';
    btn.className = 'theme-toggle characters-toggle';
    btn.innerHTML = '<span class="characters-toggle-icon" aria-hidden="true"></span>';

    // หน้าเข้าสู่ระบบใช้ปุ่มลอยมุมขวาบน ต้องลอยตามกันไป ไม่งั้นปุ่มจะไปกองอยู่มุมซ้ายบน
    if (themeBtn.classList.contains('theme-toggle-floating')) {
      btn.classList.add('theme-toggle-floating', 'characters-toggle-floating');
      themeBtn.parentNode.insertBefore(btn, themeBtn);
    } else {
      themeBtn.parentNode.insertBefore(btn, themeBtn);
    }

    btn.addEventListener('click', function () { set(!isOn()); });
    apply(isOn() ? 'on' : 'off');
  }

  document.addEventListener('DOMContentLoaded', mountButton);

  global.SeerCharacters = { isOn: isOn, set: set };
})(window);
