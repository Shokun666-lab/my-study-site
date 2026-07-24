(function () {
  initSessionHeader();

  let currentSubjects = [];

  const termSelect = document.getElementById('field-term');
  termSelect.innerHTML = '<option value="">ยังไม่ระบุ</option>' +
    TERMS.map(function (t) { return '<option value="' + t.id + '">' + t.label + '</option>'; }).join('');

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setStatus(el, message, type) {
    el.textContent = message || '';
    el.className = 'status-message' + (type ? ' status-' + type : '');
  }

  // เรียก endpoint ฝั่งแอดมิน แนบรหัสผ่านที่เก็บไว้ตอน login ไปด้วยทุกครั้ง
  // ถ้ารหัสผ่านผิด/หมดอายุ (status: invalid) จะเคลียร์เซสชันแล้วเด้งกลับไปหน้า login แอดมิน
  async function adminApiCall(action, payload) {
    const password = sessionStorage.getItem(CONFIG.SESSION_KEY_ADMIN_PASSWORD);
    const body = Object.assign({ action: action, password: password }, payload || {});

    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('เซิร์ฟเวอร์ไม่ตอบสนอง');

    const result = await res.json();
    if (result.status === 'invalid') {
      sessionStorage.removeItem(CONFIG.SESSION_KEY_ADMIN);
      sessionStorage.removeItem(CONFIG.SESSION_KEY_ADMIN_PASSWORD);
      window.location.href = 'admin.html';
      throw new Error('รหัสผ่านไม่ถูกต้องหรือหมดอายุ');
    }
    return result;
  }

  // ---------- แท็บสลับ ----------

  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.tab-panel').forEach(function (p) { p.style.display = 'none'; });
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).style.display = 'block';
    });
  });

  // ---------- สถิติผู้เข้าใช้งาน ----------

  function formatTimestamp(iso) {
    try {
      return new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (err) {
      return iso;
    }
  }

  async function loadLogs() {
    const container = document.getElementById('logs-container');
    container.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';
    try {
      const result = await adminApiCall('get_logs');
      if (!result.logs || result.logs.length === 0) {
        container.innerHTML = '<p class="empty-note">ยังไม่มีข้อมูลผู้เข้าใช้งาน</p>';
        return;
      }
      container.innerHTML =
        '<div class="table-wrapper"><table class="data-table"><thead><tr><th>ชื่อ</th><th>IP</th><th>เวลา</th></tr></thead><tbody>' +
        result.logs.map(function (log) {
          return '<tr><td>' + escapeHtml(log.name) + '</td><td>' + escapeHtml(log.ip) + '</td><td>' + escapeHtml(formatTimestamp(log.timestamp)) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>';
    } catch (err) {
      console.error(err);
      container.innerHTML = '<p class="empty-note">โหลดข้อมูลไม่สำเร็จ: ' + escapeHtml(err.message || '') + '</p>';
    }
  }

  document.getElementById('refresh-logs-btn').addEventListener('click', loadLogs);

  // ---------- จัดการวิชา: รายการวิชา ----------

  async function loadSubjectsList() {
    const container = document.getElementById('subjects-list-container');
    container.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';
    currentSubjects = await loadSubjects();

    if (currentSubjects.length === 0) {
      container.innerHTML = '<p class="empty-note">ยังไม่มีวิชาในระบบ</p>';
      return;
    }

    container.innerHTML = '<div class="admin-subject-list">' + currentSubjects.map(function (s) {
      return (
        '<div class="admin-subject-row">' +
          '<div class="admin-subject-info"><span>' + s.icon + '</span> <strong>' + s.title + '</strong> <span class="empty-note">(' + s.id + ')</span> <span class="term-badge">' + getTermLabel(s.term) + '</span></div>' +
          '<div class="admin-subject-actions">' +
            '<button type="button" class="btn-secondary" data-edit="' + s.id + '">แก้ไข</button>' +
            '<button type="button" class="btn-danger" data-delete="' + s.id + '">ลบ</button>' +
          '</div>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  document.getElementById('subjects-list-container').addEventListener('click', function (e) {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      const subject = currentSubjects.find(function (s) { return s.id === editBtn.dataset.edit; });
      if (subject) openSubjectForm(subject);
      return;
    }
    const delBtn = e.target.closest('[data-delete]');
    if (delBtn) {
      deleteSubjectById(delBtn.dataset.delete);
    }
  });

  async function deleteSubjectById(id) {
    if (!window.confirm('ยืนยันลบวิชานี้? การลบไม่สามารถย้อนกลับได้')) return;
    try {
      const result = await adminApiCall('delete_subject', { id: id });
      if (result.status !== 'ok') {
        window.alert(result.message || 'ลบไม่สำเร็จ');
        return;
      }
      loadSubjectsList();
    } catch (err) {
      console.error(err);
      window.alert('เกิดข้อผิดพลาด: ' + (err.message || ''));
    }
  }

  document.getElementById('add-subject-btn').addEventListener('click', function () {
    openSubjectForm(null);
  });

  // ---------- จัดการวิชา: ฟอร์มเพิ่ม/แก้ไข ----------

  function addRow(containerId, innerHtml) {
    const container = document.getElementById(containerId);
    const row = document.createElement('div');
    row.className = 'dynamic-row';
    row.innerHTML = innerHtml + '<button type="button" class="btn-remove-row">✕</button>';
    row.querySelector('.btn-remove-row').addEventListener('click', function () {
      row.remove();
    });
    container.appendChild(row);
  }

  function addContentRow(heading, body) {
    addRow('content-rows',
      '<input type="text" class="content-heading" placeholder="หัวข้อ" value="' + escapeHtml(heading) + '">' +
      '<textarea class="content-body" rows="2" placeholder="เนื้อหา">' + escapeHtml(body) + '</textarea>'
    );
  }

  function addClipRow(title, url) {
    addRow('clips-rows',
      '<input type="text" class="clip-title" placeholder="ชื่อคลิป" value="' + escapeHtml(title) + '">' +
      '<input type="text" class="clip-url" placeholder="ลิงก์ YouTube" value="' + escapeHtml(url) + '">'
    );
  }

  function addFileRow(title, url) {
    addRow('files-rows',
      '<input type="text" class="file-title" placeholder="ชื่อไฟล์" value="' + escapeHtml(title) + '">' +
      '<input type="text" class="file-url" placeholder="ลิงก์ไฟล์" value="' + escapeHtml(url) + '">'
    );
  }

  function addTipRow(text) {
    addRow('tips-rows',
      '<input type="text" class="tip-text" placeholder="คำแนะนำ" value="' + escapeHtml(text) + '">'
    );
  }

  document.querySelectorAll('.btn-add-row').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const type = btn.dataset.add;
      if (type === 'content') addContentRow('', '');
      if (type === 'clips') addClipRow('', '');
      if (type === 'files') addFileRow('', '');
      if (type === 'tips') addTipRow('');
    });
  });

  function clearRows(containerId) {
    document.getElementById(containerId).innerHTML = '';
  }

  function openSubjectForm(subject) {
    const isEdit = !!subject;
    document.getElementById('subject-form-title').textContent = isEdit ? 'แก้ไขวิชา: ' + subject.title : 'เพิ่มวิชาใหม่';

    const idField = document.getElementById('field-id');
    idField.value = subject ? subject.id : '';
    idField.disabled = isEdit;

    document.getElementById('field-title').value = subject ? subject.title : '';
    document.getElementById('field-icon').value = subject ? subject.icon : '📘';
    document.getElementById('field-color').value = (subject && subject.color) ? subject.color : '#3d5a80';
    document.getElementById('field-description').value = subject ? (subject.description || '') : '';
    document.getElementById('field-term').value = subject ? (subject.term || '') : '';

    clearRows('content-rows');
    clearRows('clips-rows');
    clearRows('files-rows');
    clearRows('tips-rows');

    const content = (subject && subject.content) || [];
    const clips = (subject && subject.clips) || [];
    const files = (subject && subject.files) || [];
    const examTips = (subject && subject.examTips) || [];

    if (content.length === 0) {
      addContentRow('', '');
    } else {
      content.forEach(function (c) { addContentRow(c.heading, c.body); });
    }
    clips.forEach(function (c) { addClipRow(c.title, c.url); });
    files.forEach(function (f) { addFileRow(f.title, f.url); });
    examTips.forEach(function (t) { addTipRow(t); });

    setStatus(document.getElementById('form-status'), '', null);
    const formSection = document.getElementById('subject-form-section');
    formSection.style.display = 'block';
    formSection.scrollIntoView({ behavior: 'smooth' });
  }

  function closeSubjectForm() {
    document.getElementById('subject-form-section').style.display = 'none';
    document.getElementById('subject-form').reset();
  }

  document.getElementById('cancel-form-btn').addEventListener('click', closeSubjectForm);

  function gatherFormSubject() {
    const content = Array.from(document.querySelectorAll('#content-rows .dynamic-row')).map(function (row) {
      return {
        heading: row.querySelector('.content-heading').value.trim(),
        body: row.querySelector('.content-body').value.trim()
      };
    }).filter(function (c) { return c.heading || c.body; });

    const clips = Array.from(document.querySelectorAll('#clips-rows .dynamic-row')).map(function (row) {
      return {
        title: row.querySelector('.clip-title').value.trim(),
        url: row.querySelector('.clip-url').value.trim()
      };
    }).filter(function (c) { return c.title && c.url; });

    const files = Array.from(document.querySelectorAll('#files-rows .dynamic-row')).map(function (row) {
      return {
        title: row.querySelector('.file-title').value.trim(),
        url: row.querySelector('.file-url').value.trim()
      };
    }).filter(function (f) { return f.title && f.url; });

    const examTips = Array.from(document.querySelectorAll('#tips-rows .dynamic-row')).map(function (row) {
      return row.querySelector('.tip-text').value.trim();
    }).filter(function (t) { return t; });

    return {
      id: document.getElementById('field-id').value.trim(),
      title: document.getElementById('field-title').value.trim(),
      icon: document.getElementById('field-icon').value.trim(),
      color: document.getElementById('field-color').value,
      description: document.getElementById('field-description').value.trim(),
      term: document.getElementById('field-term').value,
      content: content,
      clips: clips,
      files: files,
      examTips: examTips
    };
  }

  document.getElementById('subject-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const statusEl = document.getElementById('form-status');
    const subject = gatherFormSubject();

    if (!subject.id || !subject.title) {
      setStatus(statusEl, 'กรุณากรอกรหัสวิชาและชื่อวิชา', 'error');
      return;
    }

    setStatus(statusEl, 'กำลังบันทึก...', 'loading');

    try {
      const result = await adminApiCall('save_subject', { subject: subject });
      if (result.status !== 'ok') {
        setStatus(statusEl, result.message || 'บันทึกไม่สำเร็จ', 'error');
        return;
      }
      setStatus(statusEl, 'บันทึกสำเร็จ', 'success');
      closeSubjectForm();
      loadSubjectsList();
    } catch (err) {
      console.error(err);
      setStatus(statusEl, 'เกิดข้อผิดพลาด: ' + (err.message || ''), 'error');
    }
  });

  // ---------- เริ่มต้นโหลดข้อมูล ----------

  loadLogs();
  loadSubjectsList();
})();
