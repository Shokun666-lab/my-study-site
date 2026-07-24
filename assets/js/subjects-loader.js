// ดึงรายวิชาจาก Google Apps Script (ชีท "Subjects") ตอนรันไทม์
// ถ้าเชื่อมต่อไม่ได้ (fetch พัง / เซิร์ฟเวอร์ตอบผิดรูปแบบ) จะ fallback กลับไปใช้ข้อมูลตัวอย่างที่อยู่ใน subjects-data.js แทน
// แต่ถ้าเชื่อมต่อได้ปกติแล้วชีทว่างจริง (ยังไม่เคยมีใครบันทึกวิชาผ่านแผงควบคุมเลย หรือแอดมินลบวิชาสุดท้ายไปแล้ว)
// จะคืน array ว่างตามจริง ไม่ fallback ไปโชว์ข้อมูลตัวอย่างปลอม ๆ ทับข้อมูลจริง
// (เดิมเช็ค subjects.length > 0 แล้ว fallback ถ้าเป็น 0 ทำให้พอชีทว่างจริง ๆ เว็บกลับไปโชว์ข้อมูลตัวอย่างเหมือนวิชาที่เคยลบไปแล้ว "เด้งกลับมา")
async function loadSubjects() {
  try {
    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'get_subjects' })
    });
    if (!res.ok) throw new Error('โหลดข้อมูลวิชาไม่สำเร็จ');
    const result = await res.json();

    if (result.status === 'ok' && Array.isArray(result.subjects)) {
      return result.subjects;
    }
    throw new Error(result.message || 'รูปแบบข้อมูลวิชาไม่ถูกต้อง');
  } catch (err) {
    console.error('loadSubjects: ใช้ข้อมูลสำรอง (subjects-data.js) เนื่องจาก', err);
    return SUBJECTS;
  }
}
