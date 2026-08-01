/* ===============================================================
   รุ่นพี่ริน (RIN / 凛) — ผู้ช่วยคนที่สองประจำเว็บ
   ---------------------------------------------------------------
   คู่ตรงข้ามของ SEER-01 โดยตั้งใจ:
     SEER-01 อบอุ่น เด้งดึ๋ง ให้กำลังใจ
     ริน     เย็นชา นิ่ง พูดสั้น ตรง ไม่ปลอบ

   ความเย็นชาสื่อผ่าน "จังหวะ" ไม่ใช่แค่คำพูด — เธอขยับช้าและน้อย
   (ลอย 4.8 วิ ระยะ 2px) ส่วนหุ่นเด้ง 2.1 วิ ระยะ 5px

   ภาพตัวละครอยู่ที่ assets/img/rin.png — ครอปเฉพาะช่วงอกขึ้นไป
   ด้วยกรอบ overflow:hidden ไม่ให้ฉากหลัง (หน้าต่าง/กำแพง) หลุดเข้ามา

   โครงเรียกใช้:
     SeerSenpai.mount()                  ติดตั้งมุมซ้ายล่าง
     SeerSenpai.say('ข้อความ')            ป้ายคำพูด
     SeerSenpai.react('correct'|'wrong') ตอบถูก/ผิด
   =============================================================== */
(function (global) {
  'use strict';

  var reduceMotion = global.matchMedia
    ? global.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  // เธอไม่ชม แค่รับรู้ — ตอบถูกก็ได้แค่ "อือ"
  var LINES = {
    correct: [
      'อือ. ก็แค่ข้อเดียว',
      'ยังเหลืออีกเยอะนะ',
      'อย่าเพิ่งดีใจ'
    ],
    wrong: [
      'เห็นไหม อ่านมาไม่พอ',
      'ข้อนี้ไม่ควรพลาด',
      'กลับไปดูเฉลยให้เข้าใจ ไม่ใช่ท่องไว้'
    ]
  };

  var state = {
    root: null,
    bubble: null,
    bubbleText: null,
    frame: null,
    rig: null,
    lids: [],
    bubbleTimer: null,
    lastLine: ''
  };

  function anime() {
    return global.anime || null;
  }

  /* ---------- ป้ายคำพูด ---------- */

  function say(text, holdMs) {
    if (!state.bubble || !text) return;
    clearTimeout(state.bubbleTimer);

    state.bubbleText.textContent = text;
    state.bubble.classList.add('is-on');

    var a = anime();
    if (a && !reduceMotion.matches) {
      // เข้าเรียบๆ ไม่มีเด้ง — ให้ต่างจากป้ายของ SEER-01 ที่เด้งเข้ามา
      a.animate(state.bubble, {
        opacity: [0, 1],
        translateX: [-8, 0],
        duration: 420,
        ease: 'outQuad'
      });
    }

    state.bubbleTimer = setTimeout(hideBubble, holdMs || 5200);
  }

  function hideBubble() {
    if (!state.bubble) return;
    var a = anime();
    if (a && !reduceMotion.matches) {
      a.animate(state.bubble, {
        opacity: 0,
        duration: 320,
        ease: 'outQuad',
        onComplete: function () { state.bubble.classList.remove('is-on'); }
      });
    } else {
      state.bubble.classList.remove('is-on');
    }
  }

  // ไม่พูดประโยคเดิมติดกัน จะดูเป็นบอทมากกว่าคน
  // เลื่อนไปตัวถัดไปแทนการสุ่มใหม่วนๆ — ถ้าลิสต์มีข้อความซ้ำกัน การสุ่มใหม่จะวนไม่รู้จบ
  function pick(list) {
    if (list.length < 2) return list[0];
    var i = Math.floor(Math.random() * list.length);
    if (list[i] === state.lastLine) i = (i + 1) % list.length;
    state.lastLine = list[i];
    return list[i];
  }

  function react(kind) {
    if (!state.root) return;
    var list = LINES[kind];
    if (!list) return;

    say(pick(list), 4200);

    var a = anime();
    if (!a || reduceMotion.matches) return;

    // ตอบผิด: เธอ "เอนเข้ามามอง" แล้วถอยกลับ — ไม่มีท่าดราม่า มีแค่การจ้อง
    if (kind === 'wrong') {
      a.animate(state.rig, {
        scale: [
          { to: 1.05, duration: 260, ease: 'outQuad' },
          { to: 1, duration: 760, ease: 'outQuad', delay: 420 }
        ],
        translateX: [
          { to: -3, duration: 260, ease: 'outQuad' },
          { to: 0, duration: 760, ease: 'outQuad', delay: 420 }
        ]
      });
      setTimeout(blink, 300);
    }
  }

  /* ---------- วนลูปตอนอยู่เฉย ---------- */

  // กะพริบตา: รูดเปลือกตาลงเร็ว เปิดขึ้นช้ากว่านิดหนึ่ง เหมือนตาจริง
  function blink() {
    var a = anime();
    if (!a || !state.lids.length || reduceMotion.matches) return;

    // ต้องระบุ from: 0 ให้ชัด — ถ้าปล่อยให้ anime เดาค่าเริ่มจาก CSS (scaleY(0))
    // มันอ่านได้เป็น 1 ทำให้กะพริบกลับด้าน คือเริ่มจากหลับตาแล้วค่อยลืม
    a.animate(state.lids, {
      scaleY: [
        { from: 0, to: 1, duration: 75, ease: 'inQuad' },
        { to: 0, duration: 105, ease: 'outQuad' }
      ]
    });
  }

  function scheduleBlink() {
    if (reduceMotion.matches) return;
    setTimeout(function () {
      blink();
      // นานๆ ทีจะกะพริบสองครั้งติด ให้ดูไม่เป็นเครื่องจักร
      if (Math.random() < 0.22) setTimeout(blink, 240);
      scheduleBlink();
    }, 3400 + Math.random() * 4200);
  }

  function startIdle() {
    var a = anime();
    if (!a || reduceMotion.matches) return;

    // สามจังหวะที่คาบไม่ลงตัวกัน จึงไม่ซ้ำรอยเดิม = ดูเหมือนหายใจจริง
    // ทุกค่าตั้งไว้ "น้อย" โดยตั้งใจ — เธอเย็นชา ไม่ใช่ร่าเริง
    a.animate(state.rig, {
      scaleY: [1, 1.014],
      duration: 4600,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });
    a.animate(state.rig, {
      translateX: [0, 1.8],
      duration: 7400,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });
    a.animate(state.rig, {
      rotate: [0, 0.5],
      duration: 9200,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });

    // กรอบลอยขึ้นลงช้ามาก คนละชั้นกับตัวเธอ ให้เกิดความรู้สึกมีระยะ
    a.animate(state.frame, {
      translateY: [0, -2],
      duration: 5600,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });

    scheduleBlink();
  }

  /* ---------- สร้าง DOM ---------- */

  function mount(opts) {
    opts = opts || {};
    if (state.root) return api;
    // เคารพปุ่มปิดตัวละคร (characters.js)
    if (document.documentElement.getAttribute('data-characters') === 'off') return api;

    var host = document.createElement('div');
    host.className = 'seer-senpai';
    host.innerHTML =
      '<div class="senpai-frame">' +
        '<div class="senpai-rig">' +
          '<img src="assets/img/rin.png" alt="รุ่นพี่ริน ผู้ช่วยประจำเว็บ" decoding="async">' +
          // เปลือกตา: กล่องนอกเอียงตามแนวตาที่หัวเอียงอยู่ กล่องในเป็นตัวรูดปิด
          '<span class="senpai-lid senpai-lid-l"><i></i></span>' +
          '<span class="senpai-lid senpai-lid-r"><i></i></span>' +
        '</div>' +
        '<span class="senpai-plate">รุ่นพี่ริน <i lang="ja">凛</i></span>' +
      '</div>' +
      '<div class="senpai-bubble" role="status" aria-live="polite">' +
        '<span class="senpai-bubble-text"></span>' +
      '</div>';

    document.body.appendChild(host);

    state.root = host;
    state.frame = host.querySelector('.senpai-frame');
    state.rig = host.querySelector('.senpai-rig');
    state.lids = Array.prototype.slice.call(host.querySelectorAll('.senpai-lid i'));
    state.bubble = host.querySelector('.senpai-bubble');
    state.bubbleText = host.querySelector('.senpai-bubble-text');

    startIdle();

    state.frame.addEventListener('click', function () {
      if (opts.onPoke) opts.onPoke(api);
    });

    return api;
  }

  var api = {
    mount: mount,
    say: say,
    hide: hideBubble,
    react: react,
    get mounted() { return !!state.root; }
  };

  global.SeerSenpai = api;
})(window);
