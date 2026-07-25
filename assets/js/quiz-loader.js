// โหลดข้อมูลแบบทดสอบจากแบ็กเอนด์ (Google Apps Script)
// สำคัญ: ถ้าชีทว่างจริงๆ ต้องคืน array ว่าง ไม่ใช่ข้อมูลสำรอง เพื่อไม่ให้บังสถานะจริงของแบ็กเอนด์
// (ดูเหตุผลเดียวกันใน subjects-loader.js / guide-loader.js — เคยเป็นบั๊กมาก่อน)
async function loadQuizzes() {
  try {
    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'get_quizzes' })
    });
    if (!res.ok) throw new Error('โหลดข้อมูลแบบทดสอบไม่สำเร็จ');
    const result = await res.json();

    if (result.status === 'ok' && Array.isArray(result.quizzes)) {
      return result.quizzes;
    }
    throw new Error(result.message || 'รูปแบบข้อมูลแบบทดสอบไม่ถูกต้อง');
  } catch (err) {
    console.error('loadQuizzes: โหลดไม่สำเร็จ ใช้รายการว่างแทน เนื่องจาก', err);
    return [];
  }
}
