// หมวดหมู่ของ "คู่มือเอาตัวรอด" ทั้งหมด ใช้ร่วมกันทั้งหน้า guide (จัดกลุ่มการ์ด) และแผงควบคุมแอดมิน (ฟอร์มเลือกหมวดหมู่)
// ถ้าอยากเพิ่ม/ลดหมวดหมู่ แก้ไข array นี้ที่เดียวได้เลย
const GUIDE_CATEGORIES = [
  { id: 'teacher', label: 'สไตล์การสอนอาจารย์', icon: '🧑‍🏫' },
  { id: 'subject', label: 'วิชาไหนโหด ควรเตรียมตัวยังไง', icon: '🔥' },
  { id: 'location', label: 'ตึกเรียน / ห้องแล็บ', icon: '🏫' },
  { id: 'prep', label: 'ของที่ต้องเตรียม', icon: '🎒' },
  { id: 'other', label: 'อื่นๆ', icon: '💡' }
];

function getGuideCategoryLabel(categoryId) {
  const category = GUIDE_CATEGORIES.find(function (c) { return c.id === categoryId; });
  return category ? category.label : 'อื่นๆ';
}

function getGuideCategoryIcon(categoryId) {
  const category = GUIDE_CATEGORIES.find(function (c) { return c.id === categoryId; });
  return category ? category.icon : '💡';
}
