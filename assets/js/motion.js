/* ===============================================================
   จังหวะการเคลื่อนไหวของทั้งเว็บ (anime.js v4)
   ---------------------------------------------------------------
   ไฟล์นี้ต้องวางไว้ใน <head> ต่อจาก anime.js เพราะบรรทัดแรกจะติดคลาส
   .motion-on ให้ <html> ก่อนหน้าเว็บวาด — CSS ถึงจะกล้าซ่อน [data-reveal]

   ถ้า anime.js โหลดไม่ได้ (CDN ล่ม) คลาสจะไม่ถูกติด กฎซ่อนก็ไม่ทำงาน
   เนื้อหาแสดงครบเหมือนเว็บธรรมดา และ SEER-01 ยังขึ้นอยู่ แค่ไม่ขยับ

   หน้าไหนจะให้ SEER-01 ทักว่าอะไร ใส่ที่ <body data-mascot-line="...">
   หน้าไหนอยากได้ตัวใหญ่ในการ์ด ใส่ data-mascot-slot ที่ตัวรับ
   =============================================================== */
(function (global) {
  'use strict';

  var a = global.anime;

  // เล่นจังหวะเข้าหน้าได้ก็ต่อเมื่อมี anime.js และผู้ใช้ไม่ได้ขอลดการเคลื่อนไหว
  var hasAnime = !!(a && a.animate);
  var reduce = global.matchMedia
    ? global.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
  var animating = hasAnime && !reduce;

  // ติดคลาสตั้งแต่ยังไม่วาดหน้า ไม่งั้นเนื้อหาจะแวบให้เห็นก่อนแล้วค่อยโดนซ่อน
  if (hasAnime) document.documentElement.classList.add('motion-on');

  var EASE = hasAnime ? a.cubicBezier(0.16, 1, 0.3, 1) : null;

  // กันเหนียว: ถ้าอะไรพังกลางทาง อย่างน้อยเนื้อหาต้องโผล่มา
  function revealAllNow() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-reveal]'), function (el) {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  }

  var safety = animating ? setTimeout(revealAllNow, 2600) : null;

  /* ---------- เข้าหน้าเว็บ ---------- */

  function introSequence() {
    var tl = a.createTimeline({ defaults: { ease: EASE } });

    var brand = document.querySelector('.page-header .brand');
    var navLinks = document.querySelectorAll('.page-nav a');
    var userInfo = document.querySelector('.page-header .user-info');

    if (brand) {
      tl.add(brand, { opacity: [0, 1], translateX: [-14, 0], duration: 460 }, 0);
    }
    if (navLinks.length) {
      tl.add(navLinks, {
        opacity: [0, 1],
        translateY: [-8, 0],
        duration: 420,
        delay: a.stagger(55)
      }, 90);
    }
    if (userInfo) {
      tl.add(userInfo, { opacity: [0, 1], translateX: [14, 0], duration: 440 }, 140);
    }

    // แผ่นป้ายหัวหน้า: ย่อเข้ามาแบบอนิเมะ — เข้าไว ออกช้า
    var hero = document.querySelectorAll('[data-reveal="hero"]');
    if (hero.length) {
      tl.add(hero, {
        opacity: [0, 1],
        translateY: [18, 0],
        scale: [0.965, 1],
        duration: 620
      }, 180);
    }

    var items = document.querySelectorAll('[data-reveal="item"]');
    if (items.length) {
      tl.add(items, {
        opacity: [0, 1],
        translateY: [14, 0],
        duration: 520,
        delay: a.stagger(60)
      }, 320);
    }

    tl.then(function () { clearTimeout(safety); });
  }

  /* ---------- การ์ดที่ JS หน้าอื่นสร้างทีหลัง ---------- */

  // การ์ดรายวิชา/คู่มือ/Roadmap ถูกวาดหลัง DOMContentLoaded จึงต้องรอดู
  function watchGrid(selector, childSelector) {
    var host = document.querySelector(selector);
    if (!host) return;

    var pending = null;

    var run = function () {
      var kids = host.querySelectorAll(childSelector + ':not([data-motion-done])');
      if (!kids.length) return;

      Array.prototype.forEach.call(kids, function (el) {
        el.setAttribute('data-motion-done', '');
        el.style.opacity = '0';
      });

      a.animate(kids, {
        opacity: [0, 1],
        translateY: [16, 0],
        scale: [0.94, 1],
        duration: 540,
        ease: EASE,
        delay: a.stagger(45)
      });
    };

    new MutationObserver(function () {
      clearTimeout(pending);
      pending = setTimeout(run, 30);
    }).observe(host, { childList: true, subtree: true });

    run();
  }

  /* ---------- SEER-01 ---------- */

  function mountMascot() {
    var M = global.SeerMascot;
    if (!M) return;

    var slot = document.querySelector('[data-mascot-slot]');
    M.mount(slot ? { mode: 'inline', target: slot } : { mode: 'float' });

    var line = document.body.getAttribute('data-mascot-line');
    if (!line) return;

    // ตัวลอยมุมจอ: รอให้หน้านิ่งก่อนค่อยทัก จะได้ไม่แย่งความสนใจตอนเนื้อหากำลังโผล่
    // ตัวใหญ่ในการ์ด: ป้ายคำพูดอยู่ในสายตาหลัก ต้องมาพร้อมการ์ด ไม่งั้นหน้าจะกระตุกทีหลัง
    var delay = slot ? 350 : 1100;

    setTimeout(function () {
      var name = '';
      try {
        // ชื่อเดียวกับที่หัวเว็บใช้ทักทาย
        // (CONFIG ประกาศด้วย const จึงไม่อยู่บน window — ต้องอ้างตรงๆ)
        var key = typeof CONFIG !== 'undefined' ? CONFIG.SESSION_KEY_NAME : 'study_site_name';
        name = localStorage.getItem(key) || '';
      } catch (err) { /* โหมดส่วนตัวอ่านไม่ได้ → ทักแบบไม่ระบุชื่อ */ }

      // เอาเฉพาะชื่อต้น ป้ายคำพูดแคบ ใส่ชื่อ-นามสกุลเต็มแล้วล้น
      name = name.trim().split(/\s+/)[0];

      M.say(line.replace('{name}', name || 'รุ่นน้อง'));
      M.wave();
    }, delay);
  }

  function mountSenpai() {
    var S = global.SeerSenpai;
    if (!S) return;

    S.mount();

    var line = document.body.getAttribute('data-senpai-line');
    if (!line) return;

    // พูดทีหลัง SEER-01 พอสมควร — สองคนพูดพร้อมกันจะอ่านไม่ทันทั้งคู่
    setTimeout(function () { S.say(line); }, 2600);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (animating) {
      introSequence();
      watchGrid('#subject-grid', '.subject-card');
      watchGrid('#guide-groups', '.guide-card');
      watchGrid('#roadmap-board', '.roadmap-column');
      watchGrid('#subject-content', '.section');
      watchGrid('#quiz-app', '.quiz-subject-card');
    } else {
      revealAllNow();
    }

    // ตัวละครขึ้นเสมอ ต่อให้ไม่มี anime.js ก็ยังเห็นทั้งคู่ (แค่ไม่ขยับ)
    mountCharacters();
  });

  // ปิดอยู่ตอนโหลด = ยังไม่สร้างตัวละครเลย (ไม่เปลืองแอนิเมชันที่ไม่มีใครเห็น)
  // พอผู้ใช้กดเปิดทีหลังค่อยสร้าง ส่วนการกดปิดให้ CSS ซ่อนไว้ กดเปิดซ้ำจะได้ทันที
  function mountCharacters() {
    if (global.SeerCharacters && !global.SeerCharacters.isOn()) return;
    mountMascot();
    mountSenpai();
  }

  global.addEventListener('seer:characters', function (e) {
    if (e.detail && e.detail.on) mountCharacters();
  });
})(window);
