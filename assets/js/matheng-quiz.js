// ตัวแสดงผลชุดข้อสอบ "คณิตศาสตร์สำหรับวิศวกรรมอิเล็กทรอนิกส์อัจฉริยะ — 100 ข้อ"
// (หน้า quiz-math-electronics.html) ข้อมูลอยู่ใน assets/js/matheng-bank.js
// ใช้โครงหน้าและคลาส .p1-* ร่วมกับชุดฟิสิกส์ 1 ผ่าน assets/css/practice-set.css
//
// ต่างจากชุดฟิสิกส์ตรงที่หัวข้ออ้างด้วยรหัส (t0…t5) ไม่ใช่เลขบท และไม่มีคลิปติวให้ย้อนดู
// แต่มีชิป "ทำข้อที่ผิดใหม่" ที่ล้างคำตอบเฉพาะข้อที่ตอบผิดแล้วให้ไล่ทำซ้ำ
(function () {
  initSessionHeader();

  const TOPICS = MATHENG_TOPICS;
  const QUESTIONS = MATHENG_QUESTIONS;

  const TH = ['ก', 'ข', 'ค', 'ง'];
  const state = QUESTIONS.map(function () { return null; });
  // ลำดับที่ใช้ "แสดง" ตัวเลือกของแต่ละข้อ เก็บเป็น index ของตัวเลือกต้นฉบับ
  // คำตอบใน state เก็บเป็น index ต้นฉบับเสมอ การสลับจึงไม่ทำให้เฉลยเพี้ยน
  const order = QUESTIONS.map(function (q) {
    return q.o.map(function (_, k) { return k; });
  });
  // ลำดับที่ใช้ "แสดง" ตัวข้อ การสลับทำภายในหัวข้อเดียวกัน เพราะหน้านี้จัดกลุ่มตามหัวข้อ
  const qOrder = QUESTIONS.map(function (_, i) { return i; });

  let filter = 'all';   // 'all' | รหัสหัวข้อ | 'retry'
  let retryList = null; // index ของข้อที่กดเข้าโหมดทำซ้ำไว้

  const el = function (t, c, h) {
    const n = document.createElement(t);
    if (c) n.className = c;
    if (h !== undefined) n.innerHTML = h;
    return n;
  };

  // โจทย์คณิตมีทั้ง < > และเครื่องหมายอื่นปนอยู่ในเนื้อความ จึงใส่ด้วย textContent เสมอ
  const txt = function (t, c, s) {
    const n = document.createElement(t);
    if (c) n.className = c;
    n.textContent = s;
    return n;
  };

  // ใช้ช่วงโค้ดยูนิโคดของอักษรไทยตรง ๆ กันไฟล์โดนบันทึกด้วยเอ็นโค้ดอื่นแล้วเพี้ยน
  const hasThai = function (s) { return /[\u0E00-\u0E7F]/.test(s); };
  const topicOf = function (code) {
    return TOPICS.filter(function (t) { return t.id === code; })[0];
  };

  const wrongNow = function () {
    return QUESTIONS
      .map(function (_, i) { return i; })
      .filter(function (i) { return state[i] !== null && state[i] !== QUESTIONS[i].a; });
  };

  // สับไพ่แบบ Fisher–Yates แล้วลองใหม่ถ้าบังเอิญได้ลำดับเดิม (กันกรณีกดแล้วเหมือนไม่มีอะไรเกิดขึ้น)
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

  function buildChips() {
    const box = document.getElementById('p1-chips');
    box.innerHTML = '';

    const all = el('button', 'p1-chip', 'ทั้งหมด <b>' + QUESTIONS.length + '</b>');
    all.type = 'button';
    all.setAttribute('role', 'tab');
    all.setAttribute('aria-selected', filter === 'all');
    all.onclick = function () { filter = 'all'; render(); };
    box.appendChild(all);

    TOPICS.forEach(function (t, k) {
      const n = QUESTIONS.filter(function (q) { return q.t === t.id; }).length;
      const b = el('button', 'p1-chip', '<b>' + k + '</b>' + t.short + ' <b>' + n + '</b>');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', filter === t.id);
      b.onclick = function () {
        filter = t.id;
        render();
        document.getElementById('p1-main').scrollIntoView({ block: 'start' });
      };
      box.appendChild(b);
    });

    // ชิปสุดท้าย: ล้างคำตอบเฉพาะข้อที่ตอบผิด แล้วแสดงเฉพาะข้อเหล่านั้นให้ไล่ทำใหม่
    const nWrong = wrongNow().length;
    const retry = el('button', 'p1-chip', 'ทำข้อที่ผิดใหม่' + (nWrong ? ' <b>' + nWrong + '</b>' : ''));
    retry.type = 'button';
    retry.setAttribute('role', 'tab');
    retry.setAttribute('aria-selected', filter === 'retry');
    if (!nWrong && filter !== 'retry') retry.disabled = true;
    retry.onclick = function () {
      const w = wrongNow();
      if (!w.length) return;
      retryList = w.slice();
      retryList.forEach(function (i) { state[i] = null; });
      filter = 'retry';
      render();
      document.getElementById('p1-main').scrollIntoView({ block: 'start' });
    };
    box.appendChild(retry);
  }

  function render() {
    buildChips();
    const main = document.getElementById('p1-main');
    main.innerHTML = '';

    if (filter === 'retry') {
      const idxs = (retryList || []).filter(function (i) {
        return qOrder.indexOf(i) !== -1;
      });
      // เรียงตาม qOrder เพื่อให้ปุ่มสลับข้อมีผลในโหมดนี้ด้วย
      const ordered = qOrder.filter(function (i) { return idxs.indexOf(i) !== -1; });

      const head = el('div', 'p1-chap');
      head.appendChild(el('span', 'p1-chap-n', 'ทำซ้ำ'));
      head.appendChild(txt('h2', null, 'ข้อที่เคยตอบผิด'));
      head.appendChild(el('span', null, ordered.length + ' ข้อ'));
      main.appendChild(head);

      ordered.forEach(function (i) { main.appendChild(card(QUESTIONS[i], i)); });
      updateStats();
      syncBarOffset();
      return;
    }

    const shown = TOPICS.filter(function (t) { return filter === 'all' || filter === t.id; });

    shown.forEach(function (topic, k) {
      const idxs = qOrder.filter(function (i) { return QUESTIONS[i].t === topic.id; });
      const num = TOPICS.indexOf(topic);

      const head = el('div', 'p1-chap');
      head.appendChild(el('span', 'p1-chap-n', num === 0 ? 'ตอนที่ 0' : 'หัวข้อ ' + num));
      head.appendChild(txt('h2', null, topic.name.replace(/^[^·]*·\s*/, '')));
      head.appendChild(el('span', null, idxs.length + ' ข้อ'));
      main.appendChild(head);

      idxs.forEach(function (i) { main.appendChild(card(QUESTIONS[i], i)); });
    });

    updateStats();
    syncBarOffset();
  }

  function card(q, i) {
    const c = el('div', 'p1-q');
    c.id = 'p1-q' + (i + 1);

    const head = el('div', 'p1-q-head');
    head.appendChild(txt('div', 'p1-q-n', String(i + 1).padStart(3, '0')));
    head.appendChild(txt('div', 'p1-q-text', q.q));
    c.appendChild(head);

    const opts = el('div', 'p1-opts');
    // k = ตำแหน่งที่แสดง (ก ข ค ง), orig = ตัวเลือกจริงในคลังข้อสอบ
    order[i].forEach(function (orig, k) {
      const b = el('button', 'p1-opt');
      b.type = 'button';
      b.appendChild(el('span', 'p1-box', TH[k]));
      // ตัวเลือกที่เป็นสัญลักษณ์ล้วนอ่านง่ายกว่าเมื่อใช้ฟอนต์โมโน
      b.appendChild(txt('span', hasThai(q.o[orig]) ? null : 'p1-mono', q.o[orig]));
      b.onclick = function () { choose(i, orig); };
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
      const orig = order[i][k];
      b.disabled = true;
      if (orig === picked) b.classList.add('marked', correct ? 'ok' : 'no');
      else if (orig === q.a) b.classList.add('reveal');
      else b.classList.add('dim');
    });

    if (cardEl.querySelector('.p1-why')) return;

    // ป้ายเฉลยต้องบอกตัวอักษรตามตำแหน่งที่แสดงอยู่จริง ไม่ใช่ตำแหน่งในคลัง
    const letter = TH[order[i].indexOf(q.a)];

    const w = el('div', 'p1-why');
    w.appendChild(el('span', 'p1-why-lbl', correct ? 'ถูกต้อง' : 'เฉลย · ข้อ ' + letter));
    w.appendChild(txt('div', null, q.w || ''));
    if (q.n) w.appendChild(txt('div', 'p1-why-note', q.n));

    cardEl.appendChild(w);
  }

  function choose(i, orig) {
    if (state[i] !== null) return;
    state[i] = orig;
    paint(document.getElementById('p1-q' + (i + 1)), QUESTIONS[i], i);
    buildChips();
    updateStats();

    // SEER-01 เชียร์ตอนตอบถูก / เอียงคอตอนตอบผิด
    // หน้านี้ทำได้ทีละหลายข้อรัวๆ จึงไม่ให้พูดทุกข้อ เดี๋ยวป้ายคำพูดกระพริบรบกวน
    const correct = orig === QUESTIONS[i].a;
    if (window.SeerMascot) window.SeerMascot.react(correct ? 'correct' : 'wrong');
    if (window.SeerSenpai && !correct) window.SeerSenpai.react('wrong');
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

    TOPICS.forEach(function (topic, k) {
      const ids = QUESTIONS
        .map(function (_, i) { return i; })
        .filter(function (i) { return QUESTIONS[i].t === topic.id; });
      const done = ids.filter(function (i) { return state[i] !== null; }).length;
      const good = ids.filter(function (i) { return state[i] === QUESTIONS[i].a; }).length;
      const pct = done ? (good / ids.length * 100) : 0;

      const r = el('div', 'p1-row');
      r.appendChild(txt('div', 'p1-row-name', topic.name));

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

  // หัวเว็บหลักเป็น sticky อยู่แล้ว แถบเลือกหัวข้อจึงต้องรู้ความสูงของมันเพื่อไม่ให้ทับกัน
  function syncBarOffset() {
    const header = document.querySelector('.page-header');
    if (!header) return;
    const root = document.documentElement.style;
    root.setProperty('--p1-bar-top', header.offsetHeight + 'px');
    const bar = document.querySelector('.p1-bar');
    if (bar) root.setProperty('--p1-bar-h', bar.offsetHeight + 'px');
  }
  syncBarOffset();
  window.addEventListener('resize', syncBarOffset);

  const shuffleBtn = document.getElementById('p1-shuffle');
  const shuffleQBtn = document.getElementById('p1-shuffle-q');

  // ไฟกระพริบสั้น ๆ บอกว่ากดติดแล้ว เพราะบางครั้งผลลัพธ์ใหม่ดูคล้ายของเดิม
  function flash(btn) {
    btn.classList.add('done');
    clearTimeout(btn._timer);
    btn._timer = setTimeout(function () { btn.classList.remove('done'); }, 700);
  }

  // สลับตำแหน่ง ก ข ค ง ของทุกข้อ โดยจำตำแหน่งเดิมบนจอไว้ ผู้ใช้จะได้ไม่ต้องเลื่อนหาข้อที่ค้างอยู่
  function shuffleOpts() {
    const y = window.pageYOffset;
    order.forEach(shuffleOne);
    render();
    window.scrollTo({ top: y });
    flash(shuffleBtn);
  }

  // สลับลำดับข้อ (สลับทั้ง qOrder แต่ตอนแสดงกรองรายหัวข้ออยู่แล้ว ผลคือสุ่มภายในหัวข้อ)
  // ที่นี่พาขึ้นต้นรายการให้เลย เพราะเนื้อหาทั้งหน้าย้ายที่หมด ค้างจุดเดิมจะงงกว่า
  function shuffleQuestions() {
    shuffleOne(qOrder);
    render();
    document.getElementById('p1-main').scrollIntoView({ block: 'start' });
    flash(shuffleQBtn);
  }

  shuffleBtn.onclick = shuffleOpts;
  shuffleQBtn.onclick = shuffleQuestions;

  // ปุ่มลัด: S = สลับตัวเลือก, Q = สลับข้อ (รับตัวอักษรแป้นไทยตำแหน่งเดียวกันด้วย)
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
    if (e.key === 's' || e.key === 'S' || e.key === 'ห') {
      e.preventDefault();
      shuffleOpts();
    } else if (e.key === 'q' || e.key === 'Q' || e.key === 'ๆ') {
      e.preventDefault();
      shuffleQuestions();
    }
  });

  document.getElementById('p1-reset').onclick = function () {
    state.fill(null);
    retryList = null;
    filter = 'all';
    render();
    window.scrollTo({ top: 0 });
  };

  render();
})();
