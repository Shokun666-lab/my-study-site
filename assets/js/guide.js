(async function () {
  initSessionHeader();

  const container = document.getElementById('guide-groups');
  container.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';

  const entries = await loadGuideEntries();

  function renderGroup(category) {
    const items = entries.filter(function (e) { return e.category === category.id; });
    if (items.length === 0) return '';

    return (
      '<section class="section">' +
        '<h2>' + category.icon + ' ' + category.label + '</h2>' +
        '<div class="guide-card-list">' +
          items.map(function (item) {
            return (
              '<div class="guide-card">' +
                '<h3>' + item.title + '</h3>' +
                '<p>' + (item.body || '') + '</p>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</section>'
    );
  }

  if (entries.length === 0) {
    container.innerHTML = '<p class="empty-note">ยังไม่มีข้อมูลในคู่มือเอาตัวรอด รอแอดมินเพิ่มเนื้อหา</p>';
    return;
  }

  const html = GUIDE_CATEGORIES.map(renderGroup).join('');
  container.innerHTML = html || '<p class="empty-note">ยังไม่มีข้อมูลในคู่มือเอาตัวรอด รอแอดมินเพิ่มเนื้อหา</p>';
})();
