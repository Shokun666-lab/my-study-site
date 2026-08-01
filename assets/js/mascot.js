/* ===============================================================
   SEER-01 (セア) — หุ่นผู้ช่วยประจำเว็บ
   ---------------------------------------------------------------
   ตัวละครวาดขึ้นเองทั้งหมดด้วย SVG ไม่ได้หยิบงานใครมา
   หน้าเป็น "จอ" ไม่ใช่ตา ทำให้สลับอารมณ์ได้ด้วยการเปิด/ปิดกลุ่มเดียว

   โครงเรียกใช้:
     SeerMascot.mount({ mode: 'float' })            ผู้ช่วยลอยมุมจอ
     SeerMascot.mount({ mode: 'inline', target })   ตัวใหญ่กลางการ์ด
     SeerMascot.say('ข้อความ')                       ป้ายคำพูด
     SeerMascot.express('happy' | 'sad' | 'think')  เปลี่ยนสีหน้าชั่วคราว
     SeerMascot.react('correct' | 'wrong')          ตอบถูก/ผิด (ท่า+คำพูด)

   ถ้า anime.js โหลดไม่สำเร็จ ตัวละครยังขึ้นครบ เพียงแต่ไม่ขยับ
   =============================================================== */
(function (global) {
  'use strict';

  var FACES = ['normal', 'happy', 'sad', 'think'];
  var reduceMotion = global.matchMedia
    ? global.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  // ตัวหุ่น: viewBox 120x150 — หัวโตกว่าตัว (สัดส่วนชิบิ) ให้ดูเป็นมิตร
  var SVG = [
    '<svg class="seer-bot" viewBox="0 0 120 150" role="img" aria-label="SEER-01 หุ่นผู้ช่วยประจำเว็บ">',

    // วงแหวนลอยตัว — แทนขา บอกว่าหุ่นตัวนี้บินได้
    '<g class="bot-hover">',
    '<ellipse class="bot-hover-ring" cx="60" cy="133" rx="27" ry="7"/>',
    '<ellipse class="bot-hover-glow" cx="60" cy="130" rx="19" ry="5"/>',
    '</g>',

    // เสาอากาศ + ไฟสัญญาณ
    '<g class="bot-antenna">',
    '<path class="bot-antenna-rod" d="M60 20 L60 8"/>',
    '<circle class="bot-antenna-bulb" cx="60" cy="6" r="5"/>',
    '</g>',

    // ตัว + แขน
    '<g class="bot-body">',
    // แขนวาดก่อนลำตัว ให้ลำตัวทับรอยต่อ — ไม่งั้นแขนจะดูหลุดลอยข้างตัว
    '<rect class="bot-arm bot-arm-l" x="33" y="95" width="12" height="24" rx="6"/>',
    '<rect class="bot-arm bot-arm-r" x="75" y="95" width="12" height="24" rx="6"/>',
    '<rect class="bot-torso" x="41" y="92" width="38" height="30" rx="13"/>',
    '<circle class="bot-core" cx="60" cy="107" r="7"/>',
    '<circle class="bot-core-dot" cx="60" cy="107" r="3"/>',
    '</g>',

    // หัว
    '<g class="bot-head">',
    '<circle class="bot-ear bot-ear-l" cx="21" cy="58" r="9"/>',
    '<circle class="bot-ear bot-ear-r" cx="99" cy="58" r="9"/>',
    '<rect class="bot-skull" x="20" y="20" width="80" height="70" rx="26"/>',
    '<rect class="bot-visor" x="28" y="34" width="64" height="42" rx="17"/>',

    // แก้มแดง — จุดที่ทำให้หุ่นดูน่ารักแทนที่จะดูเป็นเครื่องจักร
    '<ellipse class="bot-blush" cx="35" cy="68" rx="6" ry="3.4"/>',
    '<ellipse class="bot-blush" cx="85" cy="68" rx="6" ry="3.4"/>',

    // ---- สีหน้า: เปิดทีละกลุ่ม ----
    '<g class="bot-face bot-face-normal" data-face="normal">',
    '<ellipse class="bot-eye" cx="47" cy="52" rx="7" ry="9"/>',
    '<ellipse class="bot-eye" cx="73" cy="52" rx="7" ry="9"/>',
    '<circle class="bot-glint" cx="49.5" cy="48.5" r="2.4"/>',
    '<circle class="bot-glint" cx="75.5" cy="48.5" r="2.4"/>',
    '<path class="bot-mouth" d="M55 65 Q60 69 65 65"/>',
    '</g>',

    '<g class="bot-face bot-face-happy" data-face="happy">',
    '<path class="bot-eye-arc" d="M40 55 Q47 45 54 55"/>',
    '<path class="bot-eye-arc" d="M66 55 Q73 45 80 55"/>',
    '<path class="bot-mouth" d="M53 64 Q60 71 67 64"/>',
    '</g>',

    '<g class="bot-face bot-face-sad" data-face="sad">',
    '<path class="bot-eye-arc" d="M40 49 Q47 58 54 49"/>',
    '<path class="bot-eye-arc" d="M66 49 Q73 58 80 49"/>',
    '<path class="bot-mouth" d="M55 68 Q60 64 65 68"/>',
    '</g>',

    '<g class="bot-face bot-face-think" data-face="think">',
    '<ellipse class="bot-eye" cx="47" cy="49" rx="6.5" ry="8"/>',
    '<ellipse class="bot-eye" cx="73" cy="49" rx="6.5" ry="8"/>',
    '<circle class="bot-glint" cx="49" cy="45.5" r="2.2"/>',
    '<circle class="bot-glint" cx="75" cy="45.5" r="2.2"/>',
    '<path class="bot-mouth" d="M55 66 L64 66"/>',
    '</g>',

    '</g>',
    '</svg>'
  ].join('');

  var state = {
    root: null,
    bubble: null,
    bubbleText: null,
    svg: null,
    idle: null,
    faceTimer: null,
    bubbleTimer: null
  };

  function anime() {
    return global.anime || null;
  }

  function q(sel) {
    return state.svg ? state.svg.querySelector(sel) : null;
  }

  function qa(sel) {
    return state.svg ? Array.prototype.slice.call(state.svg.querySelectorAll(sel)) : [];
  }

  /* ---------- สีหน้า ---------- */

  function setFace(name) {
    if (FACES.indexOf(name) === -1) name = 'normal';
    qa('.bot-face').forEach(function (g) {
      g.classList.toggle('is-on', g.getAttribute('data-face') === name);
    });
  }

  // เปลี่ยนสีหน้าชั่วคราวแล้วกลับเป็นปกติเอง
  function express(name, holdMs) {
    if (!state.svg) return;
    clearTimeout(state.faceTimer);
    setFace(name);
    if (name !== 'normal') {
      state.faceTimer = setTimeout(function () { setFace('normal'); }, holdMs || 2600);
    }
  }

  /* ---------- ป้ายคำพูด ---------- */

  function say(text, holdMs) {
    if (!state.bubble || !text) return;
    clearTimeout(state.bubbleTimer);
    state.bubbleText.textContent = text;
    state.bubble.classList.add('is-on');

    var a = anime();
    if (a && !reduceMotion.matches) {
      a.animate(state.bubble, {
        opacity: [0, 1],
        translateY: [8, 0],
        scale: [0.9, 1],
        duration: 380,
        ease: a.cubicBezier(0.16, 1, 0.3, 1)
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
        translateY: 6,
        duration: 240,
        ease: 'outQuad',
        onComplete: function () { state.bubble.classList.remove('is-on'); }
      });
    } else {
      state.bubble.classList.remove('is-on');
    }
  }

  /* ---------- ท่าทาง ---------- */

  // เด้งดีใจ: กระโดดสองจังหวะ จังหวะสองเตี้ยกว่า ให้รู้สึกมีน้ำหนัก
  function cheer() {
    var a = anime();
    express('happy', 3000);
    // หน้าแบบทดสอบเรียก react() ทุกครั้งที่ตอบ ต่อให้ปิดตัวละครไว้ก็ตาม
    if (!state.svg || !a || reduceMotion.matches) return;

    a.animate(state.svg, {
      translateY: [
        { to: -22, duration: 260, ease: 'outQuad' },
        { to: 0, duration: 300, ease: 'outBounce' },
        { to: -10, duration: 190, ease: 'outQuad' },
        { to: 0, duration: 260, ease: 'outBounce' }
      ],
      rotate: [
        { to: -7, duration: 260 },
        { to: 7, duration: 300 },
        { to: 0, duration: 450 }
      ]
    });
  }

  // เอียงคอ: ท่า "อ้าว ผิดเหรอ" — ช้ากว่าเด้งดีใจ ไม่ให้รู้สึกโดนดุ
  function tilt() {
    var a = anime();
    express('sad', 2800);
    if (!state.svg || !a || reduceMotion.matches) return;

    a.animate(q('.bot-head'), {
      rotate: [
        { to: -13, duration: 340, ease: 'outBack' },
        { to: 0, duration: 620, ease: a.eases.outElastic(1, 0.55), delay: 900 }
      ]
    });
  }

  function wave() {
    var a = anime();
    if (!state.svg || !a || reduceMotion.matches) return;

    a.animate(q('.bot-arm-r'), {
      rotate: [
        { to: -46, duration: 220, ease: 'outQuad' },
        { to: -18, duration: 180 },
        { to: -46, duration: 180 },
        { to: 0, duration: 280, ease: 'outBack' }
      ]
    });
  }

  function react(kind) {
    if (kind === 'correct') cheer();
    else if (kind === 'wrong') tilt();
    else if (kind === 'wave') wave();
    else express(kind);
  }

  /* ---------- วนลูปตอนอยู่เฉย ---------- */

  function startIdle() {
    var a = anime();
    if (!a || reduceMotion.matches) return;

    var tl = a.createTimeline({ loop: true });

    // ลอยขึ้นลง
    a.animate(q('.bot-head'), {
      translateY: [0, -5],
      duration: 2100,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });
    a.animate(q('.bot-body'), {
      translateY: [0, -3],
      duration: 2100,
      delay: 120,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });
    a.animate(q('.bot-antenna'), {
      rotate: [-3, 3],
      duration: 2600,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });

    // ไฟสัญญาณบนเสาอากาศ + แกนกลางอก เต้นคนละจังหวะ ให้ดูเหมือนมีวงจรทำงานอยู่จริง
    a.animate(q('.bot-antenna-bulb'), {
      opacity: [1, 0.35],
      scale: [1, 0.78],
      duration: 900,
      ease: 'inOutQuad',
      loop: true,
      alternate: true
    });
    a.animate(q('.bot-core'), {
      opacity: [0.9, 0.4],
      scale: [1, 1.14],
      duration: 1400,
      ease: 'inOutQuad',
      loop: true,
      alternate: true
    });
    a.animate(q('.bot-hover-ring'), {
      scaleX: [1, 0.86],
      opacity: [0.55, 0.25],
      duration: 1800,
      ease: 'inOutSine',
      loop: true,
      alternate: true
    });

    state.idle = tl;
    scheduleBlink();
  }

  // กะพริบตาแบบสุ่ม — ระยะห่างคงที่จะดูเป็นหุ่นยนต์เกินไป
  function scheduleBlink() {
    if (reduceMotion.matches) return;
    var wait = 2400 + Math.random() * 4200;
    setTimeout(function () {
      blink();
      scheduleBlink();
    }, wait);
  }

  function blink() {
    var a = anime();
    var eyes = qa('.bot-face.is-on .bot-eye');
    if (!a || !eyes.length) return;

    a.animate(eyes, {
      scaleY: [
        { to: 0.08, duration: 70, ease: 'inQuad' },
        { to: 1, duration: 110, ease: 'outQuad' }
      ]
    });
  }

  /* ---------- สร้าง DOM ---------- */

  function mount(opts) {
    opts = opts || {};
    if (state.root) return api;

    // เคารพปุ่มปิดตัวละคร (characters.js)
    if (document.documentElement.getAttribute('data-characters') === 'off') return api;

    var mode = opts.mode === 'inline' ? 'inline' : 'float';
    var host = document.createElement('div');
    host.className = 'seer-mascot seer-mascot-' + mode;

    var bubbleFirst = mode === 'float';
    var bubbleHtml =
      '<div class="seer-bubble" role="status" aria-live="polite">' +
        '<span class="seer-bubble-text"></span>' +
      '</div>';
    var stageHtml = '<div class="seer-stage">' + SVG + '</div>';

    host.innerHTML = bubbleFirst ? bubbleHtml + stageHtml : stageHtml + bubbleHtml;

    var target = mode === 'inline' && opts.target ? opts.target : document.body;
    target.appendChild(host);

    state.root = host;
    state.svg = host.querySelector('.seer-bot');
    state.bubble = host.querySelector('.seer-bubble');
    state.bubbleText = host.querySelector('.seer-bubble-text');

    setFace('normal');
    startIdle();

    // โบกมือเมื่อเอาเมาส์ไปวาง / แตะบนมือถือ
    var stage = host.querySelector('.seer-stage');
    stage.addEventListener('mouseenter', wave);
    stage.addEventListener('click', function () {
      wave();
      if (opts.onPoke) opts.onPoke(api);
    });

    return api;
  }

  var api = {
    mount: mount,
    say: say,
    hide: hideBubble,
    express: express,
    react: react,
    wave: wave,
    cheer: cheer,
    tilt: tilt,
    get mounted() { return !!state.root; }
  };

  global.SeerMascot = api;
})(window);
