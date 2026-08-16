// ตัวแสดงผลชุดแบบฝึกหัด "แคลคูลัสวิศวกรรม 1 — 117 ข้อ"
// (หน้า quiz-calculus1.html) ข้อมูลอยู่ใน assets/js/calculus1-bank.js
// ใช้โครงหน้าและคลาส .p1-* ร่วมกับชุดฟิสิกส์ 1 และคณิตศาสตร์ฯ ผ่าน assets/css/practice-set.css
//
// ต่างจากสองชุดนั้นตรงที่ชุดนี้เป็นโจทย์เขียนตอบ ไม่มีตัวเลือกให้กด
// สถานะของแต่ละข้อจึงมีแค่ "ทำแล้ว/ยังไม่ทำ" ที่ผู้ใช้ติ๊กเอง และเก็บลง localStorage
// (ไฟล์ต้นฉบับเรียก window.storage ซึ่งมีเฉพาะตอนรันเป็น artifact ไม่มีบนเว็บจริง)
(function () {
  initSessionHeader();

  const P = CALC1_PROBLEMS;
  const CH = CALC1_CHAPTERS;
  const CHAPTERS = Object.keys(CH).map(Number).sort(function (a, b) { return a - b; });

  const DIFF = { easy: 'ง่าย', mid: 'ปานกลาง', hard: 'ยาก' };
  const TYPE = { calc: 'คำนวณ', word: 'โจทย์ปัญหา' };

  const STORE_KEY = 'calc1-done';

  let done = new Set();       // เก็บเลขข้อ (ฟิลด์ n) ไม่ใช่ index จะได้ไม่พังถ้าคลังข้อสอบสลับลำดับ
  let fCh = 0;                // 0 = ทุกบท
  let fDiff = 'all';
  let fType = 'all';
  let hideDone = false;

  // ลำดับที่ใช้ "แสดง" ตัวข้อ การสลับทำภายในบทเดียวกัน เพราะหน้านี้จัดกลุ่มตามบท
  const qOrder = P.map(function (_, i) { return i; });

  const el = function (t, c, h) {
    const n = document.createElement(t);
    if (c) n.className = c;
    if (h !== undefined) n.innerHTML = h;
    return n;
  };

  // เนื้อโจทย์ คำใบ้ และเฉลยในคลังเป็น HTML (มีแท็ก <m> <sup> <br>) จึงใส่ด้วย innerHTML
  // ข้อมูลทั้งหมดเป็นไฟล์ในโปรเจกต์เอง ไม่ได้รับจากผู้ใช้หรือแบ็กเอนด์

  /* ---------- เก็บความคืบหน้า ---------- */
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(Array.from(done))); } catch (e) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) done = new Set(JSON.parse(raw));
    } catch (e) {}
  }

  /* ---------- ตัวกรอง ---------- */
  function matches(p) {
    if (fCh && p.ch !== fCh) return false;
    if (fDiff !== 'all' && p.diff !== fDiff) return false;
    if (fType !== 'all' && p.type !== fType) return false;
    if (hideDone && done.has(p.n)) return false;
    return true;
  }

  function buildChips() {
    const box = document.getElementById('p1-chips');
    box.innerHTML = '';

    const all = el('button', 'p1-chip', 'ทั้งหมด <b>' + P.length + '</b>');
    all.type = 'button';
    all.setAttribute('role', 'tab');
    all.setAttribute('aria-selected', fCh === 0);
    all.onclick = function () { fCh = 0; render(); };
    box.appendChild(all);

    CHAPTERS.forEach(function (c) {
      const n = P.filter(function (p) { return p.ch === c; }).length;
      const b = el('button', 'p1-chip', '<b>' + c + '</b>' + CH[c].t + ' <b>' + n + '</b>');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', fCh === c);
      b.onclick = function () {
        fCh = c;
        render();
        document.getElementById('p1-main').scrollIntoView({ block: 'start' });
      };
      box.appendChild(b);
    });
  }

  // แถวที่สอง: ระดับความยากกับประเภทโจทย์ กรองซ้อนกับบทได้
  function buildFilters() {
    const box = document.getElementById('p1-filters');
    box.innerHTML = '';

    function group(label, map, current, apply) {
      box.appendChild(el('span', 'p1-flab', label));

      const opts = [['all', label === 'ระดับ' ? 'ทุกระดับ' : 'ทั้งสอง']].concat(
        Object.keys(map).map(function (k) { return [k, map[k]]; })
      );

      opts.forEach(function (pair) {
        const b = el('button', 'p1-chip', pair[1]);
        b.type = 'button';
        b.setAttribute('aria-selected', current === pair[0]);
        b.onclick = function () { apply(pair[0]); render(); };
        box.appendChild(b);
      });
    }

    group('ระดับ', DIFF, fDiff, function (v) { fDiff = v; });
    group('ประเภท', TYPE, fType, function (v) { fType = v; });
  }

  /* ---------- การ์ดโจทย์ ---------- */
  function card(p) {
    const c = el('div', 'p1-q');
    c.id = 'p1-q' + p.n;
    if (done.has(p.n)) c.classList.add('is-done', 'done-ok');

    const head = el('div', 'p1-q-head');
    head.appendChild(el('div', 'p1-q-n', String(p.n).padStart(3, '0')));

    const body = el('div', 'p1-q-text');
    const tags = el('div', 'p1-tags');
    tags.appendChild(el('span', 'p1-tag is-' + p.diff, DIFF[p.diff]));
    tags.appendChild(el('span', 'p1-tag', TYPE[p.type]));
    body.appendChild(tags);
    body.appendChild(el('div', null, p.q));
    head.appendChild(body);
    c.appendChild(head);

    const hint = el('div', 'p1-why is-hint');
    hint.appendChild(el('span', 'p1-why-lbl', 'คำใบ้'));
    hint.appendChild(el('div', null, p.hint));
    hint.hidden = true;

    const ans = el('div', 'p1-why');
    ans.appendChild(el('span', 'p1-why-lbl', 'เฉลย'));
    ans.appendChild(el('div', null, p.ans));
    ans.hidden = true;

    const acts = el('div', 'p1-acts');
    acts.appendChild(toggleBtn('คำใบ้', 'ปิดคำใบ้', hint, false));
    acts.appendChild(toggleBtn('เฉลย', 'ปิดเฉลย', ans, true));

    const chk = el('label', 'p1-check');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = done.has(p.n);
    box.onchange = function () {
      if (box.checked) done.add(p.n); else done.delete(p.n);
      save();
      c.classList.toggle('is-done', box.checked);
      c.classList.toggle('done-ok', box.checked);
      updateStats();

      // ซ่อนข้อที่ทำแล้วอยู่ ต้องเรนเดอร์ใหม่เพื่อให้ข้อที่เพิ่งติ๊กหายไปตามตัวกรอง
      if (hideDone && box.checked) render();

      if (box.checked && window.SeerMascot) window.SeerMascot.react('correct');
    };
    chk.appendChild(box);
    chk.appendChild(document.createTextNode('ทำแล้ว'));
    acts.appendChild(chk);

    c.appendChild(acts);
    c.appendChild(hint);
    c.appendChild(ans);
    return c;
  }

  function toggleBtn(labelClosed, labelOpen, panel, isAns) {
    const b = el('button', 'p1-act' + (isAns ? ' is-ans' : ''), labelClosed);
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.onclick = function () {
      const open = panel.hidden;
      panel.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? labelOpen : labelClosed;

      // เปิดเฉลยทั้งที่ยังไม่ได้ติ๊กว่าทำแล้ว รุ่นพี่มีอะไรจะพูดหน่อย
      if (open && isAns && window.SeerSenpai) window.SeerSenpai.react('wrong');
    };
    return b;
  }

  /* ---------- เรนเดอร์ ---------- */
  function render() {
    buildChips();
    buildFilters();

    const main = document.getElementById('p1-main');
    main.innerHTML = '';

    const shownChapters = CHAPTERS.filter(function (c) { return fCh === 0 || fCh === c; });
    let shownCount = 0;

    shownChapters.forEach(function (c) {
      const items = qOrder
        .map(function (i) { return P[i]; })
        .filter(function (p) { return p.ch === c && matches(p); });
      if (!items.length) return;
      shownCount += items.length;

      const head = el('div', 'p1-chap');
      head.appendChild(el('span', 'p1-chap-n', 'บทที่ ' + c));
      head.appendChild(el('h2', null, CH[c].t));
      head.appendChild(el('span', null, items.length + ' ข้อ'));
      main.appendChild(head);

      main.appendChild(el('p', 'p1-sub-note', CH[c].s));
      items.forEach(function (p) { main.appendChild(card(p)); });
    });

    if (!shownCount) {
      main.appendChild(el('div', 'p1-empty',
        hideDone ? 'ทำครบทุกข้อตามตัวกรองนี้แล้ว กด “แสดงทุกข้อ” เพื่อดูย้อนหลัง' : 'ไม่มีข้อที่ตรงกับตัวกรองนี้'));
    }

    updateStats();
    syncBarOffset();
  }

  function updateStats() {
    document.getElementById('p1-tally').innerHTML =
      'ทำแล้ว <u>' + done.size + '</u> / ' + P.length;
    document.getElementById('p1-meter').style.width = (done.size / P.length * 100) + '%';

    const rows = document.getElementById('p1-rows');
    rows.innerHTML = '';

    CHAPTERS.forEach(function (c) {
      const items = P.filter(function (p) { return p.ch === c; });
      const ok = items.filter(function (p) { return done.has(p.n); }).length;

      const r = el('div', 'p1-row');
      r.appendChild(el('div', 'p1-row-name', 'บทที่ ' + c + ' · ' + CH[c].t));

      const bar = el('div', 'p1-row-bar');
      const fill = el('i');
      fill.style.width = (ok / items.length * 100) + '%';
      bar.appendChild(fill);
      r.appendChild(bar);

      r.appendChild(el('div', 'p1-row-num', ok + '/' + items.length));
      rows.appendChild(r);
    });
  }

  // หัวเว็บหลักเป็น sticky อยู่แล้ว แถบเลือกบทจึงต้องรู้ความสูงของมันเพื่อไม่ให้ทับกัน
  function syncBarOffset() {
    const header = document.querySelector('.page-header');
    if (!header) return;
    const root = document.documentElement.style;
    root.setProperty('--p1-bar-top', header.offsetHeight + 'px');
    const bar = document.querySelector('.p1-bar');
    if (bar) root.setProperty('--p1-bar-h', bar.offsetHeight + 'px');
  }
  window.addEventListener('resize', syncBarOffset);

  /* ---------- ปุ่มบนแถบควบคุม ---------- */
  const shuffleQBtn = document.getElementById('p1-shuffle-q');

  function flash(btn) {
    btn.classList.add('done');
    clearTimeout(btn._timer);
    btn._timer = setTimeout(function () { btn.classList.remove('done'); }, 700);
  }

  function shuffleOne(arr) {
    const before = arr.join(',');
    let guard = 0;
    do {
      for (let k = arr.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        const t = arr[k];
        arr[k] = arr[j];
        arr[j] = t;
      }
    } while (arr.length > 1 && arr.join(',') === before && ++guard < 12);
  }

  // สลับลำดับข้อ (สลับทั้ง qOrder แต่ตอนแสดงจัดกลุ่มรายบทอยู่แล้ว ผลคือสุ่มภายในบท)
  function shuffleQuestions() {
    shuffleOne(qOrder);
    render();
    document.getElementById('p1-main').scrollIntoView({ block: 'start' });
    flash(shuffleQBtn);
  }

  shuffleQBtn.onclick = shuffleQuestions;

  // ปุ่มลัด: Q = สลับข้อ (รับตัวอักษรแป้นไทยตำแหน่งเดียวกันด้วย เหมือนอีกสองชุด)
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
    if (e.key === 'q' || e.key === 'Q' || e.key === 'ๆ') {
      e.preventDefault();
      shuffleQuestions();
    }
  });

  document.getElementById('p1-close').onclick = function () {
    document.querySelectorAll('#p1-main .p1-why').forEach(function (w) { w.hidden = true; });
    document.querySelectorAll('#p1-main .p1-act').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
      b.textContent = b.classList.contains('is-ans') ? 'เฉลย' : 'คำใบ้';
    });
  };

  const hideBtn = document.getElementById('p1-hide');
  hideBtn.onclick = function () {
    hideDone = !hideDone;
    hideBtn.setAttribute('aria-expanded', String(hideDone));
    // ครอบคำที่ตัดออกบนจอเล็กด้วย .p1-lbl-full เหมือนตอนเรนเดอร์ครั้งแรกในไฟล์ HTML
    hideBtn.innerHTML = hideDone ? 'แสดงทุกข้อ' : 'ซ่อน<span class="p1-lbl-full">ข้อ</span>ที่ทำแล้ว';
    render();
  };

  document.getElementById('p1-reset').onclick = function () {
    if (!done.size) return;
    if (!confirm('ล้างเครื่องหมายทุกข้อที่ทำแล้ว?')) return;
    done.clear();
    save();
    render();
    window.scrollTo({ top: 0 });
  };

  load();
  render();
})();
