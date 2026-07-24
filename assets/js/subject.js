(async function () {
  initSessionHeader();

  function getYouTubeEmbedUrl(url) {
    try {
      const u = new URL(url);
      let videoId = null;

      if (u.hostname.indexOf('youtu.be') !== -1) {
        videoId = u.pathname.slice(1);
      } else if (u.hostname.indexOf('youtube.com') !== -1) {
        if (u.pathname === '/watch') {
          videoId = u.searchParams.get('v');
        } else if (u.pathname.indexOf('/embed/') === 0) {
          return url; // already an embed link
        }
      }

      return videoId ? 'https://www.youtube.com/embed/' + videoId : null;
    } catch (err) {
      return null;
    }
  }

  function renderContent(subject) {
    if (!subject.content || subject.content.length === 0) {
      return '<p class="empty-note">ยังไม่มีเนื้อหาสำหรับวิชานี้</p>';
    }
    return subject.content.map(function (block) {
      return (
        '<div class="content-block">' +
          '<h3>' + block.heading + '</h3>' +
          '<p>' + block.body + '</p>' +
        '</div>'
      );
    }).join('');
  }

  function renderClips(subject) {
    if (!subject.clips || subject.clips.length === 0) {
      return '<p class="empty-note">ยังไม่มีคลิปวิดีโอสำหรับวิชานี้</p>';
    }
    return '<div class="clip-grid">' + subject.clips.map(function (clip) {
      const embedUrl = getYouTubeEmbedUrl(clip.url);
      if (embedUrl) {
        return (
          '<div class="clip-item">' +
            '<iframe src="' + embedUrl + '" title="' + clip.title + '" allowfullscreen loading="lazy"></iframe>' +
            '<p>' + clip.title + '</p>' +
          '</div>'
        );
      }
      return (
        '<div class="clip-item">' +
          '<a class="clip-link" href="' + clip.url + '" target="_blank" rel="noopener noreferrer">▶ ' + clip.title + '</a>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  function renderFiles(subject) {
    if (!subject.files || subject.files.length === 0) {
      return '<p class="empty-note">ยังไม่มีไฟล์เอกสารสำหรับวิชานี้</p>';
    }
    return '<ul class="file-list">' + subject.files.map(function (file) {
      return (
        '<li><a href="' + file.url + '" target="_blank" rel="noopener noreferrer">📄 ' + file.title + '</a></li>'
      );
    }).join('') + '</ul>';
  }

  function renderExamTips(subject) {
    if (!subject.examTips || subject.examTips.length === 0) {
      return '<p class="empty-note">ยังไม่มีคำแนะนำข้อสอบสำหรับวิชานี้</p>';
    }
    return '<ul class="tips-list">' + subject.examTips.map(function (tip) {
      return '<li>' + tip + '</li>';
    }).join('') + '</ul>';
  }

  function render(subject) {
    document.title = subject.title + ' - เว็บไซต์เก็บข้อมูลการเรียน';

    const container = document.getElementById('subject-content');
    container.innerHTML = (
      '<div class="subject-hero">' +
        '<div class="subject-icon-big">' + subject.icon + '</div>' +
        '<div>' +
          '<h1>' + subject.title + '</h1>' +
          '<p>' + (subject.description || '') + '</p>' +
        '</div>' +
      '</div>' +

      '<section class="section">' +
        '<h2>📖 เนื้อหา</h2>' +
        renderContent(subject) +
      '</section>' +

      '<section class="section">' +
        '<h2>🎬 คลิปวิดีโอ</h2>' +
        renderClips(subject) +
      '</section>' +

      '<section class="section">' +
        '<h2>📁 ไฟล์เอกสาร</h2>' +
        renderFiles(subject) +
      '</section>' +

      '<section class="section">' +
        '<h2>✅ คำแนะนำข้อสอบ</h2>' +
        renderExamTips(subject) +
      '</section>'
    );
  }

  function renderNotFound() {
    const container = document.getElementById('subject-content');
    container.innerHTML =
      '<div class="section">' +
        '<h2>ไม่พบวิชานี้</h2>' +
        '<p>วิชาที่คุณต้องการอาจถูกลบหรือไม่มีอยู่ในระบบ กรุณา<a href="home.html">กลับไปหน้ารายวิชา</a></p>' +
      '</div>';
  }

  const params = new URLSearchParams(window.location.search);
  const subjectId = params.get('id');

  document.getElementById('subject-content').innerHTML = '<p class="empty-note">กำลังโหลดข้อมูลวิชา...</p>';

  const subjects = await loadSubjects();
  const subject = subjects.find(function (s) { return s.id === subjectId; });

  if (subject) {
    render(subject);
  } else {
    renderNotFound();
  }
})();
