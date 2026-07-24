// ดึงรายวิชาจาก Google Apps Script (ชีท "Subjects") ตอนรันไทม์
// ถ้าเชื่อมต่อไม่ได้ หรือแอดมินยังไม่เคยเพิ่มวิชาผ่านแผงควบคุมเลย (ชีทว่าง)
// จะ fallback กลับไปใช้ข้อมูลตัวอย่างที่อยู่ใน subjects-data.js แทน
async function loadSubjects() {
  try {
    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'get_subjects' })
    });
    if (!res.ok) throw new Error('โหลดข้อมูลวิชาไม่สำเร็จ');
    const result = await res.json();

    if (result.status === 'ok' && Array.isArray(result.subjects) && result.subjects.length > 0) {
      return result.subjects;
    }
  } catch (err) {
    console.error('loadSubjects: ใช้ข้อมูลสำรอง (subjects-data.js) เนื่องจาก', err);
  }

  return SUBJECTS;
}
