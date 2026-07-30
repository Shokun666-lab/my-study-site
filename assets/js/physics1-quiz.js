// ตัวแสดงผลชุดข้อสอบ "ฟิสิกส์ 1 — 100 ข้อ" (หน้า quiz-physics1.html)
// ยกตรรกะมาจากไฟล์ต้นฉบับทั้งหมด รวมถึงปุ่ม "ฟังซ้ำ" ที่ลิงก์ไปยังวินาทีในคลิปติว
// ข้อมูลอยู่ใน assets/js/physics1-bank.js (PHYSICS1_VIDEO / PHYSICS1_CHAPTERS / PHYSICS1_QUESTIONS)
(function () {
  initSessionHeader();

  const VIDEO = PHYSICS1_VIDEO;
  const CHAPTERS = PHYSICS1_CHAPTERS;
  const QUESTIONS = PHYSICS1_QUESTIONS;

  const TH = ['ก', 'ข', 'ค', 'ง'];
  const state = QUESTIONS.map(function () { return null; });
  let filter = 0;

  const el = function (t, c, h) {
    const n = document.createElement(t);
    if (c) n.className = c;
    if (h !== undefined) n.innerHTML = h;
    return n;
  };

  // 3665 วินาที -> "1:01:05" (คลิปยาวเกินชั่วโมง จึงต้องมีหลักชั่วโมงด้วย)
  const hhmmss = function (s) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(sec).padStart(2, '0');
  };

  function buildChips() {
    const box = document.getElementById('p1-chips');
    box.innerHTML = '';

    const all = el('button', 'p1-chip', 'ทั้งหมด <b>' + QUESTIONS.length + '</b>');
    all.type = 'button';
    all.setAttribute('role', 'tab');
    all.setAttribute('aria-selected', filter === 0);
    all.onclick = function () { filter = 0; render(); };
    box.appendChild(all);

    CHAPTERS.forEach(function (c) {
      const n = QUESTIONS.filter(function (q) { return q.c === c.n; }).length;
      const b = el('button', 'p1-chip', '<b>' + c.n + '</b>' + c.short + ' <b>' + n + '</b>');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', filter === c.n);
      b.onclick = function () {
        filter = c.n;
        render();
        document.getElementById('p1-main').scrollIntoView({ block: 'start' });
      };
      box.appendChild(b);
    });
  }

  function render() {
    buildChips();
    const main = document.getElementById('p1-main');
    main.innerHTML = '';

    const shown = CHAPTERS.filter(function (c) { return filter === 0 || filter === c.n; });

    shown.forEach(function (ch) {
      const idxs = QUESTIONS
        .map(function (q, i) { return { q: q, i: i }; })
        .filter(function (o) { return o.q.c === ch.n; });

      const head = el('div', 'p1-chap');
      head.appendChild(el('span', 'p1-chap-n', 'บทที่ ' + ch.n));
      head.appendChild(el('h2', null, ch.name));
      head.appendChild(el('span', null, idxs.length + ' ข้อ'));
      main.appendChild(head);

      idxs.forEach(function (o) { main.appendChild(card(o.q, o.i)); });
    });

    updateStats();
  }

  function card(q, i) {
    const c = el('div', 'p1-q');
    c.id = 'p1-q' + (i + 1);

    const head = el('div', 'p1-q-head');
    head.appendChild(el('div', 'p1-q-n', String(i + 1).padStart(3, '0')));
    head.appendChild(el('div', 'p1-q-text', q.q));
    c.appendChild(head);

    const opts = el('div', 'p1-opts');
    q.o.forEach(function (text, k) {
      const b = el('button', 'p1-opt');
      b.type = 'button';
      b.innerHTML = '<span class="p1-box">' + TH[k] + '</span><span>' + text + '</span>';
      b.onclick = function () { choose(i, k); };
      opts.appendChild(b);
    });
    c.appendChild(opts);

    if (state[i] !== null) paint(c, q, i);
    return c;
  }

  function paint(cardEl, q, i) {
    const picked = state[i];
    const correct = picked === q.a;
    cardEl.classList.add(correct ? 'done-ok' : 'done-no');

    Array.prototype.slice.call(cardEl.querySelectorAll('.p1-opt')).forEach(function (b, k) {
      b.disabled = true;
      if (k === picked) b.classList.add('marked', correct ? 'ok' : 'no');
      else if (k === q.a) b.classList.add('reveal');
      else b.classList.add('dim');
    });

    if (cardEl.querySelector('.p1-why')) return;

    const w = el('div', 'p1-why');
    w.appendChild(el('span', 'p1-why-lbl', correct ? 'ถูกต้อง' : 'เฉลย · ข้อ ' + TH[q.a]));
    w.appendChild(el('div', null, q.e || ''));

    // ปุ่มกระโดดกลับไปยังนาทีที่อาจารย์อธิบายข้อนี้ในคลิป
    const a = document.createElement('a');
    a.className = 'p1-stamp';
    a.href = VIDEO + '?t=' + q.t;
    a.target = '_blank';
    a.rel = 'noopener';
    a.innerHTML = '<svg viewBox="0 0 10 10"><path d="M1 0 L9 5 L1 10 Z"/></svg> ฟังซ้ำ ' + hhmmss(q.t);
    w.appendChild(a);

    cardEl.appendChild(w);
  }

  function choose(i, k) {
    if (state[i] !== null) return;
    state[i] = k;
    paint(document.getElementById('p1-q' + (i + 1)), QUESTIONS[i], i);
    updateStats();
  }

  function updateStats() {
    let ok = 0;
    let no = 0;
    state.forEach(function (s, i) {
      if (s === null) return;
      if (s === QUESTIONS[i].a) ok++; else no++;
    });

    document.getElementById('p1-tally').innerHTML = 'ถูก <u>' + ok + '</u> / ผิด <s>' + no + '</s>';
    document.getElementById('p1-meter').style.width = ((ok + no) / QUESTIONS.length * 100) + '%';

    const rows = document.getElementById('p1-rows');
    rows.innerHTML = '';

    CHAPTERS.forEach(function (ch) {
      const ids = QUESTIONS
        .map(function (q, i) { return i; })
        .filter(function (i) { return QUESTIONS[i].c === ch.n; });
      const done = ids.filter(function (i) { return state[i] !== null; }).length;
      const good = ids.filter(function (i) { return state[i] === QUESTIONS[i].a; }).length;
      const pct = done ? (good / ids.length * 100) : 0;

      const r = el('div', 'p1-row');
      r.appendChild(el('div', 'p1-row-name', 'บทที่ ' + ch.n + ' · ' + ch.name));

      const bar = el('div', 'p1-row-bar');
      const fill = el('i');
      fill.style.width = pct + '%';
      if (done && good / done < 0.6) fill.style.background = 'var(--red)';
      bar.appendChild(fill);
      r.appendChild(bar);

      r.appendChild(el('div', 'p1-row-num', good + '/' + ids.length));
      rows.appendChild(r);
    });
  }

  // หัวเว็บหลักเป็น sticky อยู่แล้ว แถบเลือกบทจึงต้องรู้ความสูงของมันเพื่อไม่ให้ทับกัน
  function syncBarOffset() {
    const header = document.querySelector('.page-header');
    if (!header) return;
    document.documentElement.style.setProperty('--p1-bar-top', header.offsetHeight + 'px');
  }
  syncBarOffset();
  window.addEventListener('resize', syncBarOffset);

  document.getElementById('p1-reset').onclick = function () {
    state.fill(null);
    render();
    window.scrollTo({ top: 0 });
  };

  render();
})();
