/* ===============================================================
   กล่องสอบถาม / แนะนำ — ผู้ใช้ทั่วไปส่งข้อความถึงแอดมินได้
   ---------------------------------------------------------------
   ข้อความถูกส่งไปเก็บในชีท "Feedback" ผ่าน Apps Script (action: submit_feedback)
   แอดมินอ่านได้ที่แผงควบคุม แท็บ "ข้อความจากผู้ใช้"

   ปุ่มถูกวางเองด้วย JS แทนการไปแก้ HTML ทุกหน้า
   (ฟีเจอร์นี้ต้องใช้ JavaScript อยู่แล้ว ถ้าปิด JS ก็ไม่มีปุ่มให้กด)

   หมายเหตุ: ต้อง deploy Apps Script เวอร์ชันใหม่ก่อน ปุ่มนี้ถึงจะส่งได้จริง
   =============================================================== */
(function (global) {
  'use strict';

  var TYPES = [
    { id: 'question', label: 'สอบถาม' },
    { id: 'suggest', label: 'แนะนำสิ่งที่อยากให้เพิ่ม' },
    { id: 'bug', label: 'แจ้งปัญหาการใช้งาน' }
  ];

  var MAX_LEN = 1000;
  var dialog = null;
  var els = {};

  function senderName() {
    try {
      var key = typeof CONFIG !== 'undefined' ? CONFIG.SESSION_KEY_NAME : 'study_site_name';
      return localStorage.getItem(key) || '';
    } catch (err) {
      return '';
    }
  }

  function setStatus(message, type) {
    els.status.textContent = message || '';
    els.status.className = 'status-message' + (type ? ' status-' + type : '');
  }

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'feedback-dialog';
    dialog.innerHTML =
      '<form method="dialog" class="feedback-form">' +
        '<div class="feedback-head">' +
          '<h2>ส่งข้อความถึงแอดมิน</h2>' +
          '<button type="button" class="feedback-close" aria-label="ปิด">&times;</button>' +
        '</div>' +
        '<p class="feedback-lead">อยากถามอะไร อยากให้เพิ่มอะไร หรือเจอปัญหาตรงไหน เขียนมาได้เลย</p>' +

        '<label>เรื่องที่ต้องการแจ้ง' +
          '<select id="feedback-type">' +
            TYPES.map(function (t) {
              return '<option value="' + t.id + '">' + t.label + '</option>';
            }).join('') +
          '</select>' +
        '</label>' +

        '<label>ข้อความ' +
          '<textarea id="feedback-message" rows="5" maxlength="' + MAX_LEN + '" required ' +
            'placeholder="เช่น อยากให้เพิ่มสรุปวิชาแคลคูลัส 1"></textarea>' +
        '</label>' +
        '<div class="feedback-count"><span id="feedback-count">0</span>/' + MAX_LEN + '</div>' +

        '<label>ช่องทางติดต่อกลับ (ไม่บังคับ)' +
          '<input type="text" id="feedback-contact" maxlength="120" placeholder="เช่น LINE ID หรืออีเมล">' +
        '</label>' +

        '<div id="feedback-status" class="status-message" role="status" aria-live="polite"></div>' +

        '<div class="form-actions">' +
          '<button type="button" id="feedback-submit" class="btn-primary">ส่งข้อความ</button>' +
          '<button type="button" id="feedback-cancel" class="btn-secondary">ยกเลิก</button>' +
        '</div>' +
      '</form>';

    document.body.appendChild(dialog);

    els.type = dialog.querySelector('#feedback-type');
    els.message = dialog.querySelector('#feedback-message');
    els.contact = dialog.querySelector('#feedback-contact');
    els.status = dialog.querySelector('#feedback-status');
    els.submit = dialog.querySelector('#feedback-submit');
    els.count = dialog.querySelector('#feedback-count');

    els.message.addEventListener('input', function () {
      els.count.textContent = String(els.message.value.length);
    });

    dialog.querySelector('#feedback-cancel').addEventListener('click', close);
    dialog.querySelector('.feedback-close').addEventListener('click', close);
    els.submit.addEventListener('click', submit);

    // คลิกพื้นที่มืดนอกกล่อง = ปิด
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) close();
    });
  }

  function open() {
    if (!dialog) build();
    setStatus('');
    els.submit.disabled = false;
    els.submit.textContent = 'ส่งข้อความ';
    dialog.showModal();
    els.message.focus();
  }

  function close() {
    if (dialog && dialog.open) dialog.close();
  }

  async function submit() {
    var message = els.message.value.trim();

    if (!message) {
      setStatus('กรุณาเขียนข้อความก่อนส่ง', 'error');
      els.message.focus();
      return;
    }
    if (message.length > MAX_LEN) {
      setStatus('ข้อความยาวเกิน ' + MAX_LEN + ' ตัวอักษร', 'error');
      return;
    }

    els.submit.disabled = true;
    els.submit.textContent = 'กำลังส่ง...';
    setStatus('กำลังส่งข้อความ...', 'loading');

    try {
      var res = await fetch(CONFIG.SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'submit_feedback',
          name: senderName(),
          type: els.type.value,
          message: message,
          contact: els.contact.value.trim()
        })
      });
      if (!res.ok) throw new Error('เซิร์ฟเวอร์ไม่ตอบสนอง');

      var result = await res.json();

      if (result.status === 'ok') {
        setStatus('ส่งเรียบร้อยแล้ว ขอบคุณที่ช่วยบอกนะ', 'success');
        els.message.value = '';
        els.contact.value = '';
        els.count.textContent = '0';
        els.submit.textContent = 'ส่งข้อความ';
        setTimeout(close, 1600);
        return;
      }

      // ส่งถี่เกินไป หรือฝั่งเซิร์ฟเวอร์ปฏิเสธด้วยเหตุผลอื่น
      setStatus(result.message || 'ส่งไม่สำเร็จ ลองใหม่อีกครั้ง', 'error');
      els.submit.disabled = false;
      els.submit.textContent = 'ส่งข้อความ';
    } catch (err) {
      setStatus('ส่งไม่สำเร็จ: ' + err.message, 'error');
      els.submit.disabled = false;
      els.submit.textContent = 'ส่งข้อความ';
    }
  }

  function mountButton() {
    var host = document.querySelector('.page-header .user-info');
    if (!host || document.getElementById('feedback-btn')) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'feedback-btn';
    btn.className = 'feedback-btn';
    btn.textContent = '💬 สอบถาม/แนะนำ';
    btn.title = 'ส่งข้อความถึงแอดมิน';

    host.insertBefore(btn, host.firstChild);
    btn.addEventListener('click', open);
  }

  document.addEventListener('DOMContentLoaded', mountButton);

  global.SeerFeedback = { open: open, close: close };
})(window);
