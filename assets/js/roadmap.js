(async function () {
  initSessionHeader();

  const board = document.getElementById('roadmap-board');
  board.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';

  const subjects = await loadSubjects();

  if (subjects.length === 0) {
    board.innerHTML = '<p class="empty-note">ยังไม่มีวิชาในระบบ</p>';
    return;
  }

  const byId = {};
  subjects.forEach(function (s) { byId[s.id] = s; });

  // dependents[id] = รายชื่อ id ของวิชาที่ระบุว่าต้องเรียน id นี้มาก่อน
  const dependents = {};
  subjects.forEach(function (s) {
    (s.prerequisites || []).forEach(function (prereqId) {
      if (!byId[prereqId]) return; // ข้าม id ที่อ้างถึงวิชาที่ถูกลบไปแล้ว
      if (!dependents[prereqId]) dependents[prereqId] = [];
      dependents[prereqId].push(s.id);
    });
  });

  function collectAncestors(id, seen) {
    seen = seen || {};
    (byId[id].prerequisites || []).forEach(function (prereqId) {
      if (!byId[prereqId] || seen[prereqId]) return;
      seen[prereqId] = true;
      collectAncestors(prereqId, seen);
    });
    return seen;
  }

  function collectDescendants(id, seen) {
    seen = seen || {};
    (dependents[id] || []).forEach(function (depId) {
      if (seen[depId]) return;
      seen[depId] = true;
      collectDescendants(depId, seen);
    });
    return seen;
  }

  // จัดกลุ่มวิชาตามเทอม เรียงตามลำดับใน TERMS แล้วต่อท้ายด้วยกลุ่ม "ยังไม่ระบุ" ถ้ามี
  const columns = TERMS.map(function (t) {
    return { id: t.id, label: t.label, subjects: subjects.filter(function (s) { return s.term === t.id; }) };
  }).filter(function (col) { return col.subjects.length > 0; });

  const unassigned = subjects.filter(function (s) { return !s.term; });
  if (unassigned.length > 0) {
    columns.push({ id: '', label: 'ยังไม่ระบุหมวดหมู่', subjects: unassigned });
  }

  board.innerHTML = columns.map(function (col) {
    return (
      '<div class="roadmap-column">' +
        '<div class="roadmap-column-title">' + col.label + '</div>' +
        '<div class="roadmap-column-body">' +
          col.subjects.map(function (s) {
            return (
              '<button type="button" class="roadmap-node" data-id="' + s.id + '" style="--card-color: ' + (s.color || '#3d5a80') + '">' +
                '<span class="roadmap-node-icon">' + s.icon + '</span>' +
                '<span class="roadmap-node-title">' + s.title + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }).join('');

  let selectedId = null;

  function applyHighlight() {
    const nodes = board.querySelectorAll('.roadmap-node');
    if (!selectedId) {
      nodes.forEach(function (node) {
        node.classList.remove('is-selected', 'is-prereq', 'is-dependent', 'is-dim');
      });
      return;
    }

    const ancestors = collectAncestors(selectedId);
    const descendants = collectDescendants(selectedId);

    nodes.forEach(function (node) {
      const id = node.dataset.id;
      node.classList.remove('is-selected', 'is-prereq', 'is-dependent', 'is-dim');
      if (id === selectedId) {
        node.classList.add('is-selected');
      } else if (ancestors[id]) {
        node.classList.add('is-prereq');
      } else if (descendants[id]) {
        node.classList.add('is-dependent');
      } else {
        node.classList.add('is-dim');
      }
    });
  }

  board.addEventListener('click', function (e) {
    const node = e.target.closest('.roadmap-node');
    if (!node) return;
    const id = node.dataset.id;
    selectedId = (selectedId === id) ? null : id;
    applyHighlight();
  });
})();
