// ============================================
// วางโค้ดทั้งหมดนี้ใน Extensions > Apps Script ของ Google Sheet
// แล้ว Deploy เป็น Web App (Execute as: Me, Access: Anyone)
// ทุกครั้งที่แก้โค้ดนี้ ต้องไปที่ Deploy > Manage deployments > แก้ไข (ไอคอนดินสอ)
// แล้วเลือก Version: New version ถึงจะมีผลจริงบน URL เดิม
// ============================================

// ---------- ส่วนที่ 1: ตั้งค่า (แก้ตรงนี้ได้เลยแม้ไม่มีความรู้เขียนโค้ด) ----------

// รายชื่อ IP ที่ถูกแบน (บัญชีดำ) — ใส่ IP เป็นข้อความในเครื่องหมาย "" คั่นด้วย comma
// ตัวอย่าง: ถ้าจะแบน IP 123.45.67.89 ให้พิมพ์ "123.45.67.89" ต่อจากอันล่าสุด
var BLOCKED_IPS = [
  //ip
];

// ต้องรอกี่วินาที ก่อนที่ IP เดิมจะบันทึกซ้ำได้อีกครั้ง (กันสแปม)
var RATE_LIMIT_SECONDS = 30;

// รหัสผ่านสำหรับเข้าสู่ระบบแอดมิน — เปลี่ยนเป็นรหัสของคุณเองก่อนใช้งานจริง
// ห้ามบอกรหัสนี้กับใคร เพราะใครก็ตามที่รู้รหัสนี้จะดูสถิติผู้เข้าใช้งานและแก้ไขเนื้อหาวิชาได้
var ADMIN_PASSWORD = "เปลี่ยนรหัสผ่านนี้ก่อนใช้งานจริง";


// ---------- ส่วนที่ 2: ตัวรับข้อมูลจากเว็บ ----------

function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var action = data.action;

  if (action === "admin_login") return handleAdminLogin_(data);
  if (action === "get_logs") return handleGetLogs_(data);
  if (action === "get_subjects") return handleGetSubjects_(data);
  if (action === "save_subject") return handleSaveSubject_(data);
  if (action === "delete_subject") return handleDeleteSubject_(data);
  if (action === "get_guide_entries") return handleGetGuideEntries_(data);
  if (action === "save_guide_entry") return handleSaveGuideEntry_(data);
  if (action === "delete_guide_entry") return handleDeleteGuideEntry_(data);
  if (action === "get_quizzes") return handleGetQuizzes_(data);
  if (action === "save_quiz") return handleSaveQuiz_(data);
  if (action === "delete_quiz") return handleDeleteQuiz_(data);
  if (action === "submit_feedback") return handleSubmitFeedback_(data);
  if (action === "get_feedback") return handleGetFeedback_(data);
  if (action === "set_feedback_status") return handleSetFeedbackStatus_(data);
  if (action === "delete_feedback") return handleDeleteFeedback_(data);

  // มี action มาแต่ไม่รู้จัก = เว็บฝั่งหน้าบ้านใหม่กว่าโค้ดชุดนี้ (ยังไม่ได้ Deploy เวอร์ชันใหม่)
  // ต้องตอบกลับว่าไม่รู้จักไปตรงๆ ห้ามตกไปที่ handleVerify_
  // ไม่งั้นทุกคำขอที่ไม่รู้จักจะถูกบันทึกเป็นแถวขยะในชีท Logs และหน้าบ้านจะเข้าใจผิดว่าสำเร็จ
  if (action) {
    return jsonResponse_({
      status: "unknown_action",
      message: "เซิร์ฟเวอร์ยังไม่รู้จักคำสั่ง '" + action + "' — กรุณา Deploy Apps Script เวอร์ชันใหม่"
    });
  }

  // ไม่มี action เลย = คำขอตรวจสอบชื่อ/IP แบบเดิม (จากหน้าแรกของเว็บ)
  return handleVerify_(data);
}

function doGet(e) {
  return ContentService.createTextOutput("Apps Script is running.");
}


// ---------- ส่วนที่ 3: ตรวจสอบชื่อ/IP ก่อนเข้าเว็บ (ของเดิม ไม่ได้แก้ logic) ----------

function handleVerify_(data) {
  var sheet = getLogSheet_();
  var name = data.name || "ไม่ระบุ";
  var ip = data.ip || "ไม่ทราบ IP";

  // เช็คข้อ 1: IP นี้อยู่ในบัญชีดำหรือไม่
  if (BLOCKED_IPS.indexOf(ip) !== -1) {
    return jsonResponse_({ status: "blocked", message: "IP นี้ถูกระงับการใช้งาน" });
  }

  // เช็คข้อ 2: IP นี้เพิ่งบันทึกไปเมื่อไม่นานมานี้หรือไม่ (กันสแปม)
  if (isRateLimited(ip)) {
    return jsonResponse_({ status: "rate_limited", message: "กรุณารอสักครู่ก่อนลองใหม่" });
  }

  // ผ่านทุกเงื่อนไข → บันทึกลงชีท
  var timestamp = new Date();
  sheet.appendRow([name, ip, timestamp]);

  return jsonResponse_({ status: "success" });
}

// ใช้ CacheService (หน่วยความจำชั่วคราวของ Apps Script) แทนการอ่านทั้งชีท Logs ทุกครั้ง
// เดิมโค้ดนี้เรียก sheet.getRange(1, 1, lastRow, 3).getValues() ทุกครั้งที่มีคนเข้าเว็บ
// ซึ่งยิ่งชีท Logs มีแถวสะสมมากขึ้นเรื่อยๆ (ทุกครั้งที่มีคนเข้าเว็บจะถูกบันทึกเพิ่ม ไม่เคยลบ)
// การอ่านทั้งชีทก็จะยิ่งช้าลงเรื่อยๆ จนบางครั้งเกิน timeout ทำให้เว็บขึ้น "เกิดข้อผิดพลาดในการเชื่อมต่อ"
// CacheService เก็บแค่ ip -> timestamp ล่าสุด ไว้ในหน่วยความจำ เช็คได้แทบจะทันที ไม่ต้องอ่านชีทเลย
function isRateLimited(ip) {
  var cache = CacheService.getScriptCache();
  var key = "lastvisit_" + ip;
  if (cache.get(key)) return true;
  cache.put(key, "1", RATE_LIMIT_SECONDS);
  return false;
}


// ---------- ส่วนที่ 4: ระบบแอดมิน ----------

function handleAdminLogin_(data) {
  if (isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "ok" });
  }
  return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
}

// คืนสถิติผู้เข้าใช้งานล่าสุด (สูงสุด 200 แถว) ให้เฉพาะแอดมินที่ใส่รหัสถูก
function handleGetLogs_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var sheet = getLogSheet_();
  var lastRow = sheet.getLastRow();
  var logs = [];

  if (lastRow >= 1) {
    var values = sheet.getRange(1, 1, lastRow, 3).getValues();
    for (var i = values.length - 1; i >= 0; i--) {
      logs.push({
        name: String(values[i][0]),
        ip: String(values[i][1]),
        timestamp: new Date(values[i][2]).toISOString()
      });
    }
  }

  logs = logs.slice(0, 200);
  return jsonResponse_({ status: "ok", logs: logs });
}


// ---------- ส่วนที่ 5: จัดการข้อมูลวิชา (เก็บในชีทชื่อ "Subjects") ----------

// ใครก็เข้าดูได้ (หน้าเว็บหลักต้องใช้ข้อมูลนี้แสดงผลให้ทุกคน) ไม่ต้องใช้รหัสผ่าน
function handleGetSubjects_(data) {
  var sheet = getSubjectsSheet_();
  var lastRow = sheet.getLastRow();
  var subjects = [];

  if (lastRow >= 2) {
    var values = sheet.getRange(2, 1, lastRow - 1, 12).getValues();
    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      if (!row[0]) continue; // ข้ามแถวว่าง

      subjects.push({
        id: String(row[0]),
        title: String(row[1]),
        icon: String(row[2]),
        color: String(row[3]),
        description: String(row[4]),
        content: safeParseJson_(row[5], []),
        clips: safeParseJson_(row[6], []),
        files: safeParseJson_(row[7], []),
        examTips: safeParseJson_(row[8], []),
        term: String(row[10] || ""), // คอลัมน์ที่ 11 (K) = หมวดหมู่ ปี/เทอม เช่น "1-1" = ปี 1 เทอม 1
        prerequisites: safeParseJson_(row[11], []) // คอลัมน์ที่ 12 (L) = id วิชาที่ต้องเรียนก่อน (สำหรับหน้า Roadmap)
      });
    }
  }

  return jsonResponse_({ status: "ok", subjects: subjects });
}

// เพิ่มวิชาใหม่ หรือแก้ไขวิชาเดิม (ถ้า id ซ้ำ = แก้ไขแถวเดิม) ต้องใส่รหัสแอดมิน
function handleSaveSubject_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var subject = data.subject;
  if (!subject || !subject.id || !subject.title) {
    return jsonResponse_({ status: "error", message: "ข้อมูลวิชาไม่ครบ (ต้องมี id และ title)" });
  }

  var sheet = getSubjectsSheet_();
  var lastRow = sheet.getLastRow();
  var rowIndex = -1;

  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(subject.id)) {
        rowIndex = i + 2; // +2 เพราะแถวข้อมูลเริ่มที่แถว 2 (แถว 1 คือ header)
        break;
      }
    }
  }

  var targetRow = (rowIndex === -1) ? lastRow + 1 : rowIndex;

  var rowValues = [
    subject.id,
    subject.title || "",
    subject.icon || "",
    subject.color || "",
    subject.description || "",
    JSON.stringify(subject.content || []),
    JSON.stringify(subject.clips || []),
    JSON.stringify(subject.files || []),
    JSON.stringify(subject.examTips || []),
    new Date(),
    subject.term || "", // หมวดหมู่ ปี/เทอม เช่น "1-1" = ปี 1 เทอม 1 (ดู assets/js/terms.js)
    JSON.stringify(subject.prerequisites || []) // id วิชาที่ต้องเรียนก่อน (สำหรับหน้า Roadmap)
  ];

  var range = sheet.getRange(targetRow, 1, 1, rowValues.length);

  // บังคับทุกคอลัมน์เป็นข้อความล้วน (Plain text) ก่อนเขียนค่า ยกเว้นคอลัมน์ updatedAt (คอลัมน์ที่ 10 = Date จริง)
  // ถ้าไม่ทำแบบนี้ Google Sheets จะพยายามตีความค่าบางอย่างเป็นวันที่/ตัวเลขให้เองอัตโนมัติ
  // ปัญหาที่เจอจริง: ค่า term เช่น "1-1", "3-2" หน้าตาเหมือนวันที่แบบเดือน-วัน (1 ม.ค., 3 ก.พ.)
  // Sheets เลยแปลงเป็น Date ให้เองทุกครั้งที่บันทึก พออ่านกลับมาค่าที่ได้เลยไม่ตรงกับ id เทอมไหนใน terms.js เลย
  // กลายเป็น "ยังไม่ระบุหมวดหมู่" ทั้งที่แอดมินเลือกเทอมไว้ถูกต้องแล้วตอนบันทึก
  range.setNumberFormats([["@", "@", "@", "@", "@", "@", "@", "@", "@", "General", "@", "@"]]);
  range.setValues([rowValues]);

  return jsonResponse_({ status: "ok" });
}

// ลบวิชาตาม id ต้องใส่รหัสแอดมิน
function handleDeleteSubject_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var id = data.id;
  var sheet = getSubjectsSheet_();
  var lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.deleteRow(i + 2);
        break;
      }
    }
  }

  return jsonResponse_({ status: "ok" });
}


// ---------- ส่วนที่ 5.5: คู่มือเอาตัวรอด (เก็บในชีทชื่อ "GuideEntries") ----------

// ใครก็เข้าดูได้ ไม่ต้องใช้รหัสผ่าน (เหมือน handleGetSubjects_)
function handleGetGuideEntries_(data) {
  var sheet = getGuideSheet_();
  var lastRow = sheet.getLastRow();
  var entries = [];

  if (lastRow >= 2) {
    var values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      if (!row[0]) continue; // ข้ามแถวว่าง

      entries.push({
        id: String(row[0]),
        category: String(row[1]),
        title: String(row[2]),
        body: String(row[3]),
        updatedAt: row[4] ? new Date(row[4]).toISOString() : ""
      });
    }
  }

  return jsonResponse_({ status: "ok", entries: entries });
}

// เพิ่มหัวข้อใหม่ หรือแก้ไขหัวข้อเดิม (ถ้ามี id ส่งมา = แก้ไขแถวเดิม, ถ้าไม่มี = สร้าง id ใหม่ให้) ต้องใส่รหัสแอดมิน
function handleSaveGuideEntry_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var entry = data.entry;
  if (!entry || !entry.title) {
    return jsonResponse_({ status: "error", message: "ข้อมูลไม่ครบ (ต้องมีหัวข้อ)" });
  }

  var sheet = getGuideSheet_();
  var lastRow = sheet.getLastRow();
  var rowIndex = -1;
  var id = entry.id;

  if (id && lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        rowIndex = i + 2; // +2 เพราะแถวข้อมูลเริ่มที่แถว 2 (แถว 1 คือ header)
        break;
      }
    }
  }

  if (!id) id = Utilities.getUuid();
  var targetRow = (rowIndex === -1) ? lastRow + 1 : rowIndex;

  var rowValues = [
    id,
    entry.category || "",
    entry.title || "",
    entry.body || "",
    new Date()
  ];

  var range = sheet.getRange(targetRow, 1, 1, rowValues.length);
  // บังคับเป็นข้อความล้วน (ยกเว้น updatedAt) ด้วยเหตุผลเดียวกับ handleSaveSubject_
  range.setNumberFormats([["@", "@", "@", "@", "General"]]);
  range.setValues([rowValues]);

  return jsonResponse_({ status: "ok", id: id });
}

// ลบหัวข้อตาม id ต้องใส่รหัสแอดมิน
function handleDeleteGuideEntry_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var id = data.id;
  var sheet = getGuideSheet_();
  var lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.deleteRow(i + 2);
        break;
      }
    }
  }

  return jsonResponse_({ status: "ok" });
}


// ---------- ส่วนที่ 5.6: แบบทดสอบ (เก็บในชีทชื่อ "Quizzes") ----------

// ใครก็เข้าดูได้ ไม่ต้องใช้รหัสผ่าน (คำตอบ/เฉลยส่งไปกับข้อมูลเลย เพราะเป็นเว็บ static ไม่มี backend ตรวจคำตอบฝั่งเซิร์ฟเวอร์
// เหมาะกับใช้ทบทวนส่วนตัว ไม่ใช่ระบบสอบจริงที่ต้องปิดบังเฉลยจนกว่าจะส่งคำตอบ)
function handleGetQuizzes_(data) {
  var sheet = getQuizSheet_();
  var lastRow = sheet.getLastRow();
  var quizzes = [];

  if (lastRow >= 2) {
    var values = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      if (!row[0]) continue; // ข้ามแถวว่าง

      quizzes.push({
        id: String(row[0]),
        subjectId: String(row[1]),
        question: String(row[2]),
        choices: safeParseJson_(row[3], []),
        answerIndex: parseInt(row[4], 10),
        explanation: String(row[5] || "")
      });
    }
  }

  return jsonResponse_({ status: "ok", quizzes: quizzes });
}

// เพิ่มโจทย์ใหม่ หรือแก้ไขโจทย์เดิม (ถ้ามี id ส่งมา = แก้ไขแถวเดิม, ถ้าไม่มี = สร้าง id ใหม่ให้) ต้องใส่รหัสแอดมิน
function handleSaveQuiz_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var quiz = data.quiz;
  if (!quiz || !quiz.subjectId || !quiz.question || !Array.isArray(quiz.choices) || quiz.choices.length < 2) {
    return jsonResponse_({ status: "error", message: "ข้อมูลไม่ครบ (ต้องมีวิชา โจทย์ และตัวเลือกอย่างน้อย 2 ข้อ)" });
  }

  var sheet = getQuizSheet_();
  var lastRow = sheet.getLastRow();
  var rowIndex = -1;
  var id = quiz.id;

  if (id && lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        rowIndex = i + 2; // +2 เพราะแถวข้อมูลเริ่มที่แถว 2 (แถว 1 คือ header)
        break;
      }
    }
  }

  if (!id) id = Utilities.getUuid();
  var targetRow = (rowIndex === -1) ? lastRow + 1 : rowIndex;

  var rowValues = [
    id,
    quiz.subjectId,
    quiz.question || "",
    JSON.stringify(quiz.choices || []),
    quiz.answerIndex,
    quiz.explanation || "",
    new Date()
  ];

  var range = sheet.getRange(targetRow, 1, 1, rowValues.length);
  range.setNumberFormats([["@", "@", "@", "@", "@", "@", "General"]]);
  range.setValues([rowValues]);

  return jsonResponse_({ status: "ok", id: id });
}

// ลบโจทย์ตาม id ต้องใส่รหัสแอดมิน
function handleDeleteQuiz_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var id = data.id;
  var sheet = getQuizSheet_();
  var lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.deleteRow(i + 2);
        break;
      }
    }
  }

  return jsonResponse_({ status: "ok" });
}


// ---------- ส่วนที่ 5.8: ข้อความจากผู้ใช้ (เก็บในชีทชื่อ "Feedback") ----------

// ความยาวข้อความสูงสุดที่ยอมรับ (ต้องตรงกับ MAX_LEN ใน assets/js/feedback.js)
var FEEDBACK_MAX_LEN = 1000;

// ต้องรอกี่วินาที ก่อนที่คนเดิมจะส่งข้อความใหม่ได้ (กันกดรัวและกันสแปม)
var FEEDBACK_COOLDOWN_SECONDS = 20;

// ใครก็ส่งได้ ไม่ต้องใช้รหัสผ่าน (เป็นช่องทางให้ผู้ใช้ทั่วไปคุยกับแอดมิน)
function handleSubmitFeedback_(data) {
  var message = String(data.message || "").trim();
  var name = String(data.name || "").trim() || "ไม่ระบุชื่อ";

  if (!message) {
    return jsonResponse_({ status: "error", message: "กรุณาเขียนข้อความก่อนส่ง" });
  }
  if (message.length > FEEDBACK_MAX_LEN) {
    return jsonResponse_({ status: "error", message: "ข้อความยาวเกิน " + FEEDBACK_MAX_LEN + " ตัวอักษร" });
  }

  // กันกดส่งรัว ๆ โดยดูจากชื่อผู้ส่ง (เว็บนี้ไม่มีระบบล็อกอินจริง จึงกันได้เท่านี้)
  var cache = CacheService.getScriptCache();
  var key = "feedback_" + name;
  if (cache.get(key)) {
    return jsonResponse_({ status: "error", message: "เพิ่งส่งไปเมื่อครู่ กรุณารอสักครู่ก่อนส่งใหม่" });
  }
  cache.put(key, "1", FEEDBACK_COOLDOWN_SECONDS);

  // รับเฉพาะประเภทที่รู้จัก ค่าอื่นถือเป็น "สอบถาม"
  // (คำขอถูกส่งมาจากหน้าเว็บได้โดยตรง จึงเชื่อค่าที่ส่งมาไม่ได้)
  var type = String(data.type || "");
  if (type !== "question" && type !== "suggest" && type !== "bug") type = "question";

  var sheet = getFeedbackSheet_();
  var id = Utilities.getUuid();

  var rowValues = [
    id,
    name,
    type,
    message,
    String(data.contact || "").slice(0, 120),
    "new",          // สถานะ: new = ยังไม่ได้อ่าน, done = จัดการแล้ว
    new Date()
  ];

  var targetRow = sheet.getLastRow() + 1;
  var range = sheet.getRange(targetRow, 1, 1, rowValues.length);
  // บังคับเป็นข้อความล้วน (ยกเว้น createdAt) กัน Sheets แปลงข้อความเป็นวันที่/สูตรเอง
  range.setNumberFormats([["@", "@", "@", "@", "@", "@", "General"]]);
  range.setValues([rowValues]);

  return jsonResponse_({ status: "ok", id: id });
}

// อ่านข้อความทั้งหมด (ใหม่สุดอยู่บน) เฉพาะแอดมิน
function handleGetFeedback_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var sheet = getFeedbackSheet_();
  var lastRow = sheet.getLastRow();
  var items = [];

  if (lastRow >= 2) {
    var values = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
    for (var i = values.length - 1; i >= 0; i--) {
      var row = values[i];
      if (!row[0]) continue;

      items.push({
        id: String(row[0]),
        name: String(row[1]),
        type: String(row[2]),
        message: String(row[3]),
        contact: String(row[4]),
        status: String(row[5] || "new"),
        createdAt: row[6] ? new Date(row[6]).toISOString() : ""
      });
    }
  }

  return jsonResponse_({ status: "ok", items: items });
}

// เปลี่ยนสถานะข้อความเป็น new / done เฉพาะแอดมิน
function handleSetFeedbackStatus_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var newStatus = data.newStatus === "done" ? "done" : "new";
  var rowIndex = findFeedbackRow_(data.id);
  if (rowIndex === -1) {
    return jsonResponse_({ status: "error", message: "ไม่พบข้อความนี้" });
  }

  var sheet = getFeedbackSheet_();
  sheet.getRange(rowIndex, 6).setNumberFormat("@");
  sheet.getRange(rowIndex, 6).setValue(newStatus);

  return jsonResponse_({ status: "ok" });
}

// ลบข้อความ เฉพาะแอดมิน
function handleDeleteFeedback_(data) {
  if (!isValidAdminPassword_(data.password)) {
    return jsonResponse_({ status: "invalid", message: "รหัสผ่านไม่ถูกต้อง" });
  }

  var rowIndex = findFeedbackRow_(data.id);
  if (rowIndex !== -1) getFeedbackSheet_().deleteRow(rowIndex);

  return jsonResponse_({ status: "ok" });
}

// คืนเลขแถวจริงในชีทของข้อความ id นั้น (คืน -1 ถ้าไม่เจอ)
function findFeedbackRow_(id) {
  if (!id) return -1;

  var sheet = getFeedbackSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;

  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2; // +2 เพราะข้อมูลเริ่มแถว 2
  }
  return -1;
}


// ---------- ส่วนที่ 6: ฟังก์ชันช่วยเหลือทั่วไป ----------

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isValidAdminPassword_(password) {
  return typeof password === "string" && password.length > 0 && password === ADMIN_PASSWORD;
}

// ใช้ชีทแรกสุด (ตำแหน่งที่ 1) เป็นชีทบันทึก log เสมอ แทนการใช้ getActiveSheet()
// เพราะตอนนี้สเปรดชีทมีหลายแท็บ (Logs + Subjects) การใช้ getActiveSheet() อาจสลับไปบันทึก
// ผิดชีทได้ถ้ามีคนเปิดดูแท็บ Subjects ค้างไว้ตอนมีคนเข้าเว็บพอดี
function getLogSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
}

// หาแท็บชื่อ "Subjects" ถ้ายังไม่มีให้สร้างใหม่พร้อมหัวตาราง
function getSubjectsSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Subjects");
  if (!sheet) {
    sheet = ss.insertSheet("Subjects");
    sheet.appendRow(["id", "title", "icon", "color", "description", "content", "clips", "files", "examTips", "updatedAt", "term", "prerequisites"]);
  } else if (!sheet.getRange(1, 12).getValue()) {
    // ชีทเก่าที่สร้างไว้ก่อนมีคอลัมน์ prerequisites (คอลัมน์ที่ 12) — เติมหัวตารางให้อัตโนมัติ ไม่กระทบข้อมูลแถวอื่น
    sheet.getRange(1, 12).setValue("prerequisites");
  }
  return sheet;
}

// หาแท็บชื่อ "GuideEntries" (คู่มือเอาตัวรอด) ถ้ายังไม่มีให้สร้างใหม่พร้อมหัวตาราง
function getGuideSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("GuideEntries");
  if (!sheet) {
    sheet = ss.insertSheet("GuideEntries");
    sheet.appendRow(["id", "category", "title", "body", "updatedAt"]);
  }
  return sheet;
}

// หาแท็บชื่อ "Quizzes" (แบบทดสอบ) ถ้ายังไม่มีให้สร้างใหม่พร้อมหัวตาราง
function getQuizSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Quizzes");
  if (!sheet) {
    sheet = ss.insertSheet("Quizzes");
    sheet.appendRow(["id", "subjectId", "question", "choices", "answerIndex", "explanation", "updatedAt"]);
  }
  return sheet;
}

// หาแท็บชื่อ "Feedback" (ข้อความจากผู้ใช้) ถ้ายังไม่มีให้สร้างใหม่พร้อมหัวตาราง
function getFeedbackSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Feedback");
  if (!sheet) {
    sheet = ss.insertSheet("Feedback");
    sheet.appendRow(["id", "name", "type", "message", "contact", "status", "createdAt"]);
  }
  return sheet;
}

function safeParseJson_(text, fallback) {
  try {
    if (!text) return fallback;
    return JSON.parse(text);
  } catch (err) {
    return fallback;
  }
}
