(async function () {
  initSessionHeader();

  const grid = document.getElementById('subject-grid');
  const tabsContainer = document.getElementById('term-tabs');
  grid.innerHTML = '<p class="empty-note">กำลังโหลดรายวิชา...</p>';

  const subjects = await loadSubjects();
  let activeTerm = 'all';

  function renderTabs() {
    const tabs = [{ id: 'all', label: 'ทั้งหมด' }].concat(TERMS);
    tabsContainer.innerHTML = tabs.map(function (tab) {
      return (
        '<button type="button" class="tab-btn' + (tab.id === activeTerm ? ' active' : '') + '" data-term="' + tab.id + '">' +
          tab.label +
        '</button>'
      );
    }).join('');
  }

  function renderGrid() {
    const filtered = activeTerm === 'all'
      ? subjects
      : subjects.filter(function (s) { return s.term === activeTerm; });

    if (filtered.length === 0) {
      grid.innerHTML = '<p class="empty-note">ยังไม่มีวิชาในหมวดหมู่นี้</p>';
      return;
    }

    grid.innerHTML = filtered.map(function (subject) {
      return (
        '<a class="subject-card" style="--card-color: ' + subject.color + '" href="subject.html?id=' + encodeURIComponent(subject.id) + '">' +
          '<div class="subject-icon">' + subject.icon + '</div>' +
          '<div class="subject-title">' + subject.title + '</div>' +
          '<div class="subject-desc">' + (subject.description || '') + '</div>' +
          (subject.term ? '<span class="subject-term">' + getTermLabel(subject.term) + '</span>' : '') +
        '</a>'
      );
    }).join('');
  }

  tabsContainer.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-term]');
    if (!btn) return;
    activeTerm = btn.dataset.term;
    renderTabs();
    renderGrid();
  });

  renderTabs();
  renderGrid();
})();
