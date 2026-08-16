(async function () {
  initSessionHeader();

  const app = document.getElementById('quiz-app');
  app.innerHTML = '<p class="empty-note">กำลังโหลด...</p>';

  const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ'];

  const [subjects, quizzes] = await Promise.all([loadSubjects(), loadQuizzes()]);

  const subjectsById = {};
  subjects.forEach(function (s) { subjectsById[s.id] = s; });

  const quizzesBySubject = {};
  quizzes.forEach(function (q) {
    if (!quizzesBySubject[q.subjectId]) quizzesBySubject[q.subjectId] = [];
    quizzesBySubject[q.subjectId].push(q);
  });

  const availableSubjects = Object.keys(quizzesBySubject)
    .map(function (id) { return subjectsById[id]; })
    .filter(Boolean);

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // สลับลำดับตัวเลือกของแต่ละโจทย์ แล้วคำนวณ index คำตอบที่ถูกต้องใหม่ให้ตรงกัน
  function shuffleQuestion(q) {
    const order = shuffle(q.choices.map(function (_, i) { return i; }));
    return {
      question: q.question,
      explanation: q.explanation,
      choices: order.map(function (i) { return q.choices[i]; }),
      answerIndex: order.indexOf(q.answerIndex)
    };
  }

  let session = null; // { subject, questions, index, score, answered, selected }

  // ชุดข้อสอบที่มีหน้าเฉพาะของตัวเอง (ไม่ได้เก็บในชีทหลังบ้าน เพราะมีทั้งการแบ่งบท
  // และเวลาอ้างอิงในคลิปติว ซึ่งโครงสร้างข้อมูลของแบบทดสอบทั่วไปเก็บไม่ได้)
  const STANDALONE_SETS = [
    {
      href: 'quiz-physics1.html',
      subjectId: 'physics-1',
      title: 'ฟิสิกส์ 1',
      icon: '⚛️',
      color: '#277da1',
      desc: '100 ข้อ · 6 บท · มีเฉลยพร้อมปุ่มย้อนดูคลิปติว'
    },
    {
      href: 'quiz-math-electronics.html',
      subjectId: 'math-smart-electronics',
      title: 'คณิตศาสตร์สำหรับวิศวกรรมอิเล็กทรอนิกส์อัจฉริยะ',
      icon: '🧮',
      color: '#3d5a80',
      desc: '100 ข้อ · 6 หัวข้อ · เมทริกซ์ ดีเทอร์มิแนนต์ เวกเตอร์ แคลคูลัสเวกเตอร์'
    },
    {
      href: 'quiz-calculus1.html',
      subjectId: 'engineering-calculus-1',
      title: 'แคลคูลัสวิศวกรรม 1',
      icon: '📐',
      color: '#f3722c',
      desc: '117 ข้อ · 6 บท · มีคำใบ้ก่อนเฉลย เก็บความคืบหน้าอัตโนมัติ'
    }
  ];

  function standaloneCardsHtml() {
    return STANDALONE_SETS.map(function (set) {
      const s = subjectsById[set.subjectId];
      const title = (s && s.title) || set.title;
      const icon = (s && s.icon) || set.icon;
      const color = (s && s.color) || set.color;
      return (
        '<a class="subject-card" style="--card-color: ' + color + '" href="' + set.href + '">' +
          '<div class="subject-icon">' + icon + '</div>' +
          '<div class="subject-title">' + title + '</div>' +
          '<div class="subject-desc">' + set.desc + '</div>' +
        '</a>'
      );
    }).join('');
  }

  function renderPicker() {
    if (availableSubjects.length === 0) {
      app.innerHTML =
        '<div class="subject-grid">' + standaloneCardsHtml() + '</div>' +
        '<p class="empty-note">ยังไม่มีแบบทดสอบอื่นในระบบ รอแอดมินเพิ่มโจทย์</p>';
      return;
    }

    app.innerHTML = '<div class="subject-grid">' + standaloneCardsHtml() + availableSubjects.map(function (s) {
      const count = quizzesBySubject[s.id].length;
      return (
        '<button type="button" class="subject-card quiz-subject-card" style="--card-color: ' + s.color + '" data-subject="' + s.id + '">' +
          '<div class="subject-icon">' + s.icon + '</div>' +
          '<div class="subject-title">' + s.title + '</div>' +
          '<div class="subject-desc">' + count + ' ข้อ</div>' +
        '</button>'
      );
    }).join('') + '</div>';
  }

  function startQuiz(subjectId) {
    const subject = subjectsById[subjectId];
    const questions = shuffle(quizzesBySubject[subjectId]).map(shuffleQuestion);
    session = { subject: subject, questions: questions, index: 0, score: 0, answered: false, selected: null };
    renderQuestion();
  }

  function renderQuestion() {
    const q = session.questions[session.index];
    const total = session.questions.length;
    const progressPct = Math.round((session.index / total) * 100);

    const choicesHtml = q.choices.map(function (choice, i) {
      let cls = 'quiz-choice';
      if (session.answered) {
        if (i === q.answerIndex) cls += ' is-correct';
        else if (i === session.selected) cls += ' is-incorrect';
        else cls += ' is-muted';
      }
      return (
        '<button type="button" class="' + cls + '" data-choice="' + i + '"' + (session.answered ? ' disabled' : '') + '>' +
          '<span class="quiz-choice-label">' + (CHOICE_LABELS[i] || (i + 1)) + '</span>' +
          '<span>' + choice + '</span>' +
        '</button>'
      );
    }).join('');

    const explanationHtml = session.answered ? (
      '<div class="quiz-explanation ' + (session.selected === q.answerIndex ? 'is-correct' : 'is-incorrect') + '">' +
        '<div class="quiz-explanation-title">' + (session.selected === q.answerIndex ? '✔ ตอบถูกต้อง' : '✘ ยังไม่ถูก') + '</div>' +
        (q.explanation ? '<p>' + q.explanation + '</p>' : '<p class="empty-note">ไม่มีคำอธิบายเพิ่มเติมสำหรับข้อนี้</p>') +
      '</div>'
    ) : '';

    const nextLabel = (session.index + 1 >= total) ? 'ดูผลสรุป →' : 'ข้อถัดไป →';

    app.innerHTML = (
      '<div class="quiz-header-row">' +
        '<button type="button" class="back-link quiz-back-btn" id="quiz-back-btn">← เลือกวิชาอื่น</button>' +
        '<div class="quiz-progress-text">ข้อที่ ' + (session.index + 1) + ' / ' + total + ' &nbsp;•&nbsp; คะแนน ' + session.score + '</div>' +
      '</div>' +
      '<div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:' + progressPct + '%"></div></div>' +

      '<div class="section quiz-card">' +
        '<div class="quiz-subject-tag">' + session.subject.icon + ' ' + session.subject.title + '</div>' +
        '<h2 class="quiz-question">' + q.question + '</h2>' +
        '<div class="quiz-choice-list">' + choicesHtml + '</div>' +
        explanationHtml +
        (session.answered ? '<div class="form-actions"><button type="button" class="btn-primary" id="quiz-next-btn">' + nextLabel + '</button></div>' : '') +
      '</div>'
    );

    document.getElementById('quiz-back-btn').addEventListener('click', function () {
      session = null;
      renderPicker();
    });

    if (!session.answered) {
      app.querySelectorAll('.quiz-choice').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const choiceIndex = parseInt(btn.dataset.choice, 10);
          const correct = choiceIndex === q.answerIndex;
          session.answered = true;
          session.selected = choiceIndex;
          if (correct) session.score++;
          renderQuestion();

          // SEER-01 เชียร์ตอนตอบถูก / เอียงคอตอนตอบผิด (ไม่มีตัวละครก็ข้ามไป)
          if (window.SeerMascot) {
            window.SeerMascot.react(correct ? 'correct' : 'wrong');
            window.SeerMascot.say(correct ? 'ถูกต้อง! ไปข้อต่อไปเลย' : 'ยังไม่ถูก อ่านเฉลยก่อนนะ');
          }

          // รุ่นพี่รินพูดเฉพาะตอนตอบผิด — ตอบถูกเธอปล่อยให้หุ่นชมไปคนเดียว
          if (window.SeerSenpai && !correct) window.SeerSenpai.react('wrong');
        });
      });
    } else {
      document.getElementById('quiz-next-btn').addEventListener('click', function () {
        session.index++;
        session.answered = false;
        session.selected = null;
        if (session.index >= total) {
          renderSummary();
        } else {
          renderQuestion();
        }
      });
    }
  }

  function renderSummary() {
    const total = session.questions.length;
    const score = session.score;
    const pct = Math.round((score / total) * 100);
    let message = 'ทบทวนเพิ่มอีกนิด สู้ๆ!';
    if (pct >= 80) message = 'เยี่ยมมาก พร้อมสอบแล้ว! 🎉';
    else if (pct >= 50) message = 'พอใช้ได้ ลองทบทวนจุดที่พลาดอีกรอบ';

    app.innerHTML = (
      '<div class="section quiz-summary">' +
        '<div class="quiz-subject-tag">' + session.subject.icon + ' ' + session.subject.title + '</div>' +
        '<div class="quiz-summary-score">' + score + ' / ' + total + '</div>' +
        '<div class="quiz-summary-pct">' + pct + '%</div>' +
        '<p>' + message + '</p>' +
        '<div class="form-actions">' +
          '<button type="button" class="btn-primary" id="quiz-retry-btn">ทำชุดนี้อีกครั้ง</button>' +
          '<button type="button" class="btn-secondary" id="quiz-pick-btn">เลือกวิชาอื่น</button>' +
        '</div>' +
      '</div>'
    );

    document.getElementById('quiz-retry-btn').addEventListener('click', function () {
      startQuiz(session.subject.id);
    });
    document.getElementById('quiz-pick-btn').addEventListener('click', function () {
      session = null;
      renderPicker();
    });
  }

  app.addEventListener('click', function (e) {
    const card = e.target.closest('[data-subject]');
    if (card) startQuiz(card.dataset.subject);
  });

  renderPicker();
})();
