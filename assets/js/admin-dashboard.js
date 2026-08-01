(function () {
  initSessionHeader();

  let currentSubjects = [];
  let currentGuideEntries = [];

  const termSelect = document.getElementById('field-term');
  termSelect.innerHTML = '<option value="">ยังไม่ระบุ</option>' +
    TERMS.map(function (t) { return '<option value="' + t.id + '">' + t.label + '</option>'; }).join('');

  const guideCategorySelect = document.getElementById('guide-field-category');
  guideCategorySelect.innerHTML = GUIDE_CATEGORIES.map(function (c) {
    return '<option value="' + c.id + '">' + c.icon + ' ' + c.label + '</option>';
  }).join('');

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

  // ---------- ข้อความจากผู้ใช้ ----------

  const FEEDBACK_TYPE_LABELS = {
    question: 'สอบถาม',
    suggest: 'แนะนำ',
    bug: 'แจ้งปัญหา'
  };

  // ตัวเลขบนแท็บ = จำนวนข้อความที่ยังไม่ได้จัดการ จะได้เห็นทันทีว่ามีของใหม่
  function updateUnreadBadge(items) {
    const badge = document.getElementById('feedback-unread');
    const unread = items.filter(function (f) { return f.status !== 'done'; }).length;
    badge.textContent = String(unread);
    badge.style.display = unread > 0 ? 'inline-block' : 'none';
  }

  async function loadFeedback() {
    const container = document.getElementById('feedback-list-container');
    container.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';

    try {
      const result = await adminApiCall('get_feedback');
      const items = result.items || [];
      updateUnreadBadge(items);

      if (items.length === 0) {
        container.innerHTML = '<p class="empty-note">ยังไม่มีข้อความจากผู้ใช้</p>';
        return;
      }

      container.innerHTML = '<div class="feedback-admin-list">' + items.map(function (f) {
        const done = f.status === 'done';
        return (
          '<div class="feedback-item' + (done ? ' is-done' : '') + '">' +
            '<div class="feedback-item-head">' +
              '<span class="feedback-tag feedback-tag-' + escapeHtml(f.type) + '">' +
                escapeHtml(FEEDBACK_TYPE_LABELS[f.type] || f.type) +
              '</span>' +
              '<strong>' + escapeHtml(f.name) + '</strong>' +
              '<span class="empty-note">' + escapeHtml(formatTimestamp(f.createdAt)) + '</span>' +
              (done ? '<span class="feedback-done-flag">จัดการแล้ว</span>' : '') +
            '</div>' +
            '<p class="feedback-item-body">' + escapeHtml(f.message) + '</p>' +
            (f.contact ? '<p class="feedback-item-contact">ติดต่อกลับ: ' + escapeHtml(f.contact) + '</p>' : '') +
            '<div class="admin-subject-actions">' +
              '<button type="button" class="btn-secondary" data-feedback-toggle="' + escapeHtml(f.id) + '" data-next="' + (done ? 'new' : 'done') + '">' +
                (done ? 'กลับเป็นยังไม่จัดการ' : 'ทำเสร็จแล้ว') +
              '</button>' +
              '<button type="button" class="btn-danger" data-feedback-delete="' + escapeHtml(f.id) + '">ลบ</button>' +
            '</div>' +
          '</div>'
        );
      }).join('') + '</div>';
    } catch (err) {
      console.error(err);
      container.innerHTML = '<p class="empty-note">โหลดข้อความไม่สำเร็จ: ' + escapeHtml(err.message || '') + '</p>';
    }
  }

  document.getElementById('refresh-feedback-btn').addEventListener('click', loadFeedback);

  document.getElementById('feedback-list-container').addEventListener('click', async function (e) {
    const toggleBtn = e.target.closest('[data-feedback-toggle]');
    const deleteBtn = e.target.closest('[data-feedback-delete]');

    if (toggleBtn) {
      toggleBtn.disabled = true;
      try {
        await adminApiCall('set_feedback_status', {
          id: toggleBtn.dataset.feedbackToggle,
          newStatus: toggleBtn.dataset.next
        });
        await loadFeedback();
      } catch (err) {
        console.error(err);
        toggleBtn.disabled = false;
      }
      return;
    }

    if (deleteBtn) {
      if (!window.confirm('ลบข้อความนี้ถาวร?')) return;
      deleteBtn.disabled = true;
      try {
        await adminApiCall('delete_feedback', { id: deleteBtn.dataset.feedbackDelete });
        await loadFeedback();
      } catch (err) {
        console.error(err);
        deleteBtn.disabled = false;
      }
    }
  });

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

    populateQuizSubjectFilter();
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

    const prereqIds = (subject && subject.prerequisites) || [];
    const prereqContainer = document.getElementById('prereq-checkboxes');
    const otherSubjects = currentSubjects.filter(function (s) { return !subject || s.id !== subject.id; });
    if (otherSubjects.length === 0) {
      prereqContainer.innerHTML = '<p class="empty-note">ยังไม่มีวิชาอื่นให้เลือก</p>';
    } else {
      prereqContainer.innerHTML = otherSubjects.map(function (s) {
        const checked = prereqIds.indexOf(s.id) !== -1 ? ' checked' : '';
        return (
          '<label class="prereq-checkbox-item"><input type="checkbox" class="prereq-checkbox" value="' + s.id + '"' + checked + '> ' +
            s.icon + ' ' + s.title +
          '</label>'
        );
      }).join('');
    }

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

    const prerequisites = Array.from(document.querySelectorAll('#prereq-checkboxes .prereq-checkbox:checked')).map(function (cb) {
      return cb.value;
    });

    return {
      id: document.getElementById('field-id').value.trim(),
      title: document.getElementById('field-title').value.trim(),
      icon: document.getElementById('field-icon').value.trim(),
      color: document.getElementById('field-color').value,
      description: document.getElementById('field-description').value.trim(),
      term: document.getElementById('field-term').value,
      prerequisites: prerequisites,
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

  // ---------- คู่มือเอาตัวรอด: รายการ ----------

  async function loadGuideList() {
    const container = document.getElementById('guide-list-container');
    container.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';
    currentGuideEntries = await loadGuideEntries();

    if (currentGuideEntries.length === 0) {
      container.innerHTML = '<p class="empty-note">ยังไม่มีหัวข้อในคู่มือเอาตัวรอด</p>';
      return;
    }

    container.innerHTML = '<div class="admin-subject-list">' + currentGuideEntries.map(function (entry) {
      return (
        '<div class="admin-subject-row">' +
          '<div class="admin-subject-info"><span>' + getGuideCategoryIcon(entry.category) + '</span> <strong>' + entry.title + '</strong> <span class="term-badge">' + getGuideCategoryLabel(entry.category) + '</span></div>' +
          '<div class="admin-subject-actions">' +
            '<button type="button" class="btn-secondary" data-edit-guide="' + entry.id + '">แก้ไข</button>' +
            '<button type="button" class="btn-danger" data-delete-guide="' + entry.id + '">ลบ</button>' +
          '</div>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  document.getElementById('guide-list-container').addEventListener('click', function (e) {
    const editBtn = e.target.closest('[data-edit-guide]');
    if (editBtn) {
      const entry = currentGuideEntries.find(function (en) { return en.id === editBtn.dataset.editGuide; });
      if (entry) openGuideForm(entry);
      return;
    }
    const delBtn = e.target.closest('[data-delete-guide]');
    if (delBtn) {
      deleteGuideEntryById(delBtn.dataset.deleteGuide);
    }
  });

  async function deleteGuideEntryById(id) {
    if (!window.confirm('ยืนยันลบหัวข้อนี้? การลบไม่สามารถย้อนกลับได้')) return;
    try {
      const result = await adminApiCall('delete_guide_entry', { id: id });
      if (result.status !== 'ok') {
        window.alert(result.message || 'ลบไม่สำเร็จ');
        return;
      }
      loadGuideList();
    } catch (err) {
      console.error(err);
      window.alert('เกิดข้อผิดพลาด: ' + (err.message || ''));
    }
  }

  document.getElementById('add-guide-entry-btn').addEventListener('click', function () {
    openGuideForm(null);
  });

  // ---------- คู่มือเอาตัวรอด: ฟอร์มเพิ่ม/แก้ไข ----------

  let editingGuideId = null;

  function openGuideForm(entry) {
    editingGuideId = entry ? entry.id : null;
    document.getElementById('guide-form-title').textContent = entry ? 'แก้ไขหัวข้อ: ' + entry.title : 'เพิ่มหัวข้อใหม่';
    document.getElementById('guide-field-category').value = entry ? entry.category : GUIDE_CATEGORIES[0].id;
    document.getElementById('guide-field-title').value = entry ? entry.title : '';
    document.getElementById('guide-field-body').value = entry ? (entry.body || '') : '';

    setStatus(document.getElementById('guide-form-status'), '', null);
    const formSection = document.getElementById('guide-form-section');
    formSection.style.display = 'block';
    formSection.scrollIntoView({ behavior: 'smooth' });
  }

  function closeGuideForm() {
    document.getElementById('guide-form-section').style.display = 'none';
    document.getElementById('guide-form').reset();
    editingGuideId = null;
  }

  document.getElementById('cancel-guide-form-btn').addEventListener('click', closeGuideForm);

  document.getElementById('guide-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const statusEl = document.getElementById('guide-form-status');
    const entry = {
      id: editingGuideId,
      category: document.getElementById('guide-field-category').value,
      title: document.getElementById('guide-field-title').value.trim(),
      body: document.getElementById('guide-field-body').value.trim()
    };

    if (!entry.title) {
      setStatus(statusEl, 'กรุณากรอกหัวข้อ', 'error');
      return;
    }

    setStatus(statusEl, 'กำลังบันทึก...', 'loading');

    try {
      const result = await adminApiCall('save_guide_entry', { entry: entry });
      if (result.status !== 'ok') {
        setStatus(statusEl, result.message || 'บันทึกไม่สำเร็จ', 'error');
        return;
      }
      setStatus(statusEl, 'บันทึกสำเร็จ', 'success');
      closeGuideForm();
      loadGuideList();
    } catch (err) {
      console.error(err);
      setStatus(statusEl, 'เกิดข้อผิดพลาด: ' + (err.message || ''), 'error');
    }
  });

  // ---------- แบบทดสอบ: รายการ ----------

  let allQuizzes = [];
  let editingQuizId = null;

  function populateQuizSubjectFilter() {
    const filter = document.getElementById('quiz-subject-filter');
    const previousValue = filter.value;
    filter.innerHTML = currentSubjects.map(function (s) {
      return '<option value="' + s.id + '">' + s.icon + ' ' + s.title + '</option>';
    }).join('');
    if (previousValue && currentSubjects.some(function (s) { return s.id === previousValue; })) {
      filter.value = previousValue;
    }
    renderQuizList();
  }

  async function loadAllQuizzesAndRender() {
    const container = document.getElementById('quiz-list-container');
    container.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';
    allQuizzes = await loadQuizzes();
    renderQuizList();
  }

  function renderQuizList() {
    const container = document.getElementById('quiz-list-container');
    const subjectId = document.getElementById('quiz-subject-filter').value;
    const items = allQuizzes.filter(function (q) { return q.subjectId === subjectId; });

    if (items.length === 0) {
      container.innerHTML = '<p class="empty-note">วิชานี้ยังไม่มีโจทย์</p>';
      return;
    }

    container.innerHTML = '<div class="admin-subject-list">' + items.map(function (q) {
      return (
        '<div class="admin-subject-row">' +
          '<div class="admin-subject-info"><strong>' + q.question + '</strong> <span class="term-badge">' + q.choices.length + ' ตัวเลือก</span></div>' +
          '<div class="admin-subject-actions">' +
            '<button type="button" class="btn-secondary" data-edit-quiz="' + q.id + '">แก้ไข</button>' +
            '<button type="button" class="btn-danger" data-delete-quiz="' + q.id + '">ลบ</button>' +
          '</div>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  document.getElementById('quiz-subject-filter').addEventListener('change', function () {
    renderQuizList();
  });

  document.getElementById('quiz-list-container').addEventListener('click', function (e) {
    const editBtn = e.target.closest('[data-edit-quiz]');
    if (editBtn) {
      const quiz = allQuizzes.find(function (q) { return q.id === editBtn.dataset.editQuiz; });
      if (quiz) openQuizForm(quiz);
      return;
    }
    const delBtn = e.target.closest('[data-delete-quiz]');
    if (delBtn) {
      deleteQuizById(delBtn.dataset.deleteQuiz);
    }
  });

  async function deleteQuizById(id) {
    if (!window.confirm('ยืนยันลบโจทย์นี้? การลบไม่สามารถย้อนกลับได้')) return;
    try {
      const result = await adminApiCall('delete_quiz', { id: id });
      if (result.status !== 'ok') {
        window.alert(result.message || 'ลบไม่สำเร็จ');
        return;
      }
      await loadAllQuizzesAndRender();
    } catch (err) {
      console.error(err);
      window.alert('เกิดข้อผิดพลาด: ' + (err.message || ''));
    }
  }

  document.getElementById('add-quiz-btn').addEventListener('click', function () {
    openQuizForm(null);
  });

  // ---------- แบบทดสอบ: ฟอร์มเพิ่ม/แก้ไข ----------

  function addChoiceRow(text, checked) {
    const container = document.getElementById('quiz-choices-rows');
    const row = document.createElement('div');
    row.className = 'dynamic-row';
    row.innerHTML =
      '<input type="radio" name="quiz-correct-radio" class="quiz-correct-radio"' + (checked ? ' checked' : '') + '>' +
      '<input type="text" class="quiz-choice-text" placeholder="ข้อความตัวเลือก" value="' + escapeHtml(text || '') + '">';
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove-row';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', function () { row.remove(); });
    row.appendChild(removeBtn);
    container.appendChild(row);
  }

  document.getElementById('quiz-add-choice-btn').addEventListener('click', function () {
    addChoiceRow('', false);
  });

  function openQuizForm(quiz) {
    editingQuizId = quiz ? quiz.id : null;
    document.getElementById('quiz-form-title').textContent = quiz ? 'แก้ไขโจทย์' : 'เพิ่มโจทย์ใหม่';
    document.getElementById('quiz-field-question').value = quiz ? quiz.question : '';
    document.getElementById('quiz-field-explanation').value = quiz ? (quiz.explanation || '') : '';

    document.getElementById('quiz-choices-rows').innerHTML = '';
    if (quiz && quiz.choices && quiz.choices.length > 0) {
      quiz.choices.forEach(function (choice, i) { addChoiceRow(choice, i === quiz.answerIndex); });
    } else {
      addChoiceRow('', true);
      addChoiceRow('', false);
    }

    setStatus(document.getElementById('quiz-form-status'), '', null);
    const formSection = document.getElementById('quiz-form-section');
    formSection.style.display = 'block';
    formSection.scrollIntoView({ behavior: 'smooth' });
  }

  function closeQuizForm() {
    document.getElementById('quiz-form-section').style.display = 'none';
    document.getElementById('quiz-form').reset();
    editingQuizId = null;
  }

  document.getElementById('cancel-quiz-form-btn').addEventListener('click', closeQuizForm);

  document.getElementById('quiz-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const statusEl = document.getElementById('quiz-form-status');

    const rows = Array.from(document.querySelectorAll('#quiz-choices-rows .dynamic-row'));
    const choices = rows.map(function (row) { return row.querySelector('.quiz-choice-text').value.trim(); }).filter(function (c) { return c; });
    const answerIndex = rows.findIndex(function (row) { return row.querySelector('.quiz-correct-radio').checked; });

    const quiz = {
      id: editingQuizId,
      subjectId: document.getElementById('quiz-subject-filter').value,
      question: document.getElementById('quiz-field-question').value.trim(),
      choices: choices,
      answerIndex: answerIndex,
      explanation: document.getElementById('quiz-field-explanation').value.trim()
    };

    if (!quiz.question || quiz.choices.length < 2) {
      setStatus(statusEl, 'กรุณากรอกโจทย์และตัวเลือกอย่างน้อย 2 ข้อ', 'error');
      return;
    }
    if (answerIndex === -1) {
      setStatus(statusEl, 'กรุณาติ๊กเลือกตัวเลือกที่ถูกต้อง', 'error');
      return;
    }

    setStatus(statusEl, 'กำลังบันทึก...', 'loading');

    try {
      const result = await adminApiCall('save_quiz', { quiz: quiz });
      if (result.status !== 'ok') {
        setStatus(statusEl, result.message || 'บันทึกไม่สำเร็จ', 'error');
        return;
      }
      setStatus(statusEl, 'บันทึกสำเร็จ', 'success');
      closeQuizForm();
      await loadAllQuizzesAndRender();
    } catch (err) {
      console.error(err);
      setStatus(statusEl, 'เกิดข้อผิดพลาด: ' + (err.message || ''), 'error');
    }
  });

  // ---------- เริ่มต้นโหลดข้อมูล ----------

  loadLogs();
  loadFeedback();
  loadSubjectsList();
  loadGuideList();
  loadAllQuizzesAndRender();
})();
