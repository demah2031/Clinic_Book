/**
 * Google Apps Script Backend — عيادة د. رضوان السيد رضوان لطب الأطفال
 *
 * الاستخدام:
 * 1) افتح Google Sheets جديد -> الامتدادات -> Apps Script
 * 2) الصق هذا الكود بالكامل واحفظه
 * 3) شغّل الدالة setupSheet() مرة واحدة لإنشاء الأعمدة تلقائيًا
 * 4) اضغط Deploy -> New deployment -> Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5) انسخ رابط Web App وضعه في متغير البيئة VITE_GAS_WEB_APP_URL قبل البناء على GitHub Pages
 */

const SHEET_NAME = 'Bookings';
const HEADERS = [
  'id',
  'childName',
  'childAge',
  'parentName',
  'phone',
  'serviceId',
  'serviceTitle',
  'date',
  'appointmentTime',
  'priority',
  'bookedAt',
  'status',
  'notes',
  'postponeCount',
  'reminderSent',
];

const ALLOWED_PRIORITIES = { urgent: 0, standard: 1, followup: 2 };
const ALLOWED_STATUSES = ['confirmed', 'postponed', 'in_room', 'completed', 'cancelled'];

function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  return sheet || setupSheet();
}

function sanitizeCell(value) {
  const str = String(value == null ? '' : value).trim().slice(0, 500);
  // Prevent Google Sheets formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('20') && digits.length === 12) {
    return '0' + digits.slice(2);
  }
  return digits;
}

function timeToMinutes(hhmm) {
  const parts = String(hhmm || '16:00').split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (isNaN(h) || isNaN(m)) return 16 * 60;
  return h * 60 + m;
}

function shiftTime(hhmm, deltaMinutes) {
  const total = (((timeToMinutes(hhmm) + deltaMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function readAllRows() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  return values.map(function (row, idx) {
    const cleanPhone = normalizePhone(String(row[4] || '').replace(/^'/, ''));
    return {
      rowIndex: idx + 2,
      id: String(row[0] || ''),
      childName: String(row[1] || '').replace(/^'/, ''),
      childAge: String(row[2] || '').replace(/^'/, ''),
      parentName: String(row[3] || '').replace(/^'/, ''),
      phone: cleanPhone,
      serviceId: String(row[5] || ''),
      serviceTitle: String(row[6] || '').replace(/^'/, ''),
      date: formatDateCell(row[7]),
      appointmentTime: String(row[8] || '').slice(0, 5),
      priority: ALLOWED_PRIORITIES.hasOwnProperty(row[9]) ? row[9] : 'standard',
      bookedAt: Number(row[10]) || 0,
      status: ALLOWED_STATUSES.indexOf(row[11]) >= 0 ? row[11] : 'confirmed',
      notes: String(row[12] || '').replace(/^'/, ''),
      postponeCount: Number(row[13]) || 0,
      reminderSent: String(row[14] || ''),
    };
  });
}

function formatDateCell(val) {
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  return String(val || '').slice(0, 10);
}

function computePriorityQueue(rows) {
  const active = rows
    .filter(function (b) {
      return b.status !== 'cancelled' && b.status !== 'completed';
    })
    .slice()
    .sort(function (a, b) {
      if (a.status === 'in_room' && b.status !== 'in_room') return -1;
      if (b.status === 'in_room' && a.status !== 'in_room') return 1;
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const rankDiff =
        (ALLOWED_PRIORITIES[a.priority] ?? 1) - (ALLOWED_PRIORITIES[b.priority] ?? 1);
      if (rankDiff !== 0) return rankDiff;
      const timeDiff = timeToMinutes(a.appointmentTime) - timeToMinutes(b.appointmentTime);
      if (timeDiff !== 0) return timeDiff;
      return a.bookedAt - b.bookedAt;
    });

  return active.map(function (b, idx) {
    const clean = Object.assign({}, b);
    delete clean.rowIndex;
    delete clean.reminderSent;
    clean.queueNumber = idx + 1;
    clean.reminderCallTime = shiftTime(b.appointmentTime, -60);
    clean.arriveByTime = shiftTime(b.appointmentTime, -5);
    return clean;
  });
}

function stripInternal(row) {
  return {
    id: row.id,
    childName: row.childName,
    childAge: row.childAge,
    parentName: row.parentName,
    phone: row.phone,
    serviceId: row.serviceId,
    serviceTitle: row.serviceTitle,
    date: row.date,
    appointmentTime: row.appointmentTime,
    priority: row.priority,
    bookedAt: row.bookedAt,
    status: row.status,
    notes: row.notes,
    postponeCount: row.postponeCount,
  };
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'queue';
    const rows = readAllRows();

    if (action === 'lookup') {
      const targetPhone = normalizePhone(e.parameter.phone || '');
      if (targetPhone.length < 6) {
        return jsonResponse({ ok: false, error: 'رقم الهاتف غير صالح' });
      }
      const matches = rows
        .filter(function (r) {
          return r.phone === targetPhone;
        })
        .map(stripInternal);
      const queue = computePriorityQueue(rows).filter(function (q) {
        return q.phone === targetPhone;
      });
      return jsonResponse({ ok: true, bookings: matches, queue: queue });
    }

    if (action === 'all') {
      return jsonResponse({
        ok: true,
        bookings: rows.map(stripInternal),
        queue: computePriorityQueue(rows),
      });
    }

    return jsonResponse({ ok: true, queue: computePriorityQueue(rows) });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action || 'create';
    const sheet = getSheet();

    if (action === 'create') {
      const phone = normalizePhone(body.phone);
      const childName = sanitizeCell(body.childName);
      const parentName = sanitizeCell(body.parentName);
      if (!childName || !parentName || phone.length < 10) {
        return jsonResponse({ ok: false, error: 'بيانات الحجز غير مكتملة أو رقم الهاتف غير صحيح' });
      }

      const priority = ALLOWED_PRIORITIES.hasOwnProperty(body.priority)
        ? body.priority
        : 'standard';
      const id = 'bk-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100);
      const bookedAt = Date.now();
      const dateStr = sanitizeCell(body.date || formatDateCell(new Date()));
      const timeStr = sanitizeCell(body.appointmentTime || '18:00').slice(0, 5);

      // Server-side working hours validation
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
        return jsonResponse({ ok: false, error: 'صيغة التاريخ أو الوقت غير صالحة' });
      }
      const dateParts = dateStr.split('-').map(Number);
      const targetDay = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]).getDay();
      if (targetDay === 5) {
        return jsonResponse({ ok: false, error: 'يوم الجمعة إجازة أسبوعية للعيادة' });
      }
      const now = new Date();
      const todayStr = formatDateCell(now);
      if (dateStr < todayStr) {
        return jsonResponse({ ok: false, error: 'لا يمكن الحجز في تاريخ سابق' });
      }
      const slotMins = timeToMinutes(timeStr);
      const lastSlotMins = targetDay === 4 ? 21 * 60 : 21 * 60 + 30;
      if (slotMins < 16 * 60 || slotMins > lastSlotMins || slotMins % 30 !== 0) {
        return jsonResponse({ ok: false, error: 'الوقت المختار خارج أوقات عمل العيادة' });
      }
      if (dateStr === todayStr && slotMins <= now.getHours() * 60 + now.getMinutes() + 10) {
        return jsonResponse({ ok: false, error: 'انتهى وقت هذا الموعد لليوم' });
      }

      // Server-side conflict check & max 2 active bookings per phone per date
      const existingRows = readAllRows();
      const slotTaken = existingRows.some(function (r) {
        return (
          r.date === dateStr &&
          r.appointmentTime === timeStr &&
          r.status !== 'cancelled' &&
          r.status !== 'completed'
        );
      });
      if (slotTaken) {
        return jsonResponse({ ok: false, error: 'هذا الموعد محجوز بالفعل، اختر وقتًا آخر' });
      }
      const samePhoneCount = existingRows.filter(function (r) {
        return (
          r.date === dateStr &&
          r.phone === phone &&
          r.status !== 'cancelled' &&
          r.status !== 'completed'
        );
      }).length;
      if (samePhoneCount >= 2) {
        return jsonResponse({ ok: false, error: 'لا يمكن تسجيل أكثر من حجزين لنفس الرقم في اليوم' });
      }

      sheet.appendRow([
        id,
        childName,
        sanitizeCell(body.childAge || 'غير محدد'),
        parentName,
        "'" + phone, // keep leading zero in Egyptian phone numbers
        sanitizeCell(body.serviceId || 'general-checkup'),
        sanitizeCell(body.serviceTitle || 'كشف عام ومتابعة أطفال'),
        dateStr,
        timeStr,
        priority,
        bookedAt,
        'confirmed',
        sanitizeCell(body.notes || ''),
        0,
        'no',
      ]);

      const rows = readAllRows();
      const queue = computePriorityQueue(rows);
      const created = queue.find(function (q) {
        return q.id === id;
      });
      return jsonResponse({
        ok: true,
        entry: created,
        bookings: rows.map(stripInternal),
        queue: queue,
      });
    }

    if (action === 'postpone') {
      const id = String(body.id || '');
      const delta = Number(body.deltaMinutes) || 30;
      if (delta < 15 || delta > 360) {
        return jsonResponse({ ok: false, error: 'مدة التأخير غير مسموحة' });
      }
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) {
        return jsonResponse({ ok: false, error: 'الحجز غير موجود' });
      }
      const nextTime = shiftTime(target.appointmentTime, delta);
      sheet.getRange(target.rowIndex, 9).setValue(nextTime);
      sheet.getRange(target.rowIndex, 12).setValue('postponed');
      sheet.getRange(target.rowIndex, 14).setValue(target.postponeCount + 1);
      sheet.getRange(target.rowIndex, 15).setValue('no'); // re-arm reminder for the new time

      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripInternal),
        queue: computePriorityQueue(updatedRows),
      });
    }

    if (action === 'cancel' || action === 'completed' || action === 'in_room') {
      const id = String(body.id || '');
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) {
        return jsonResponse({ ok: false, error: 'الحجز غير موجود' });
      }
      if (action === 'in_room') {
        rows.forEach(function (r) {
          if (r.status === 'in_room' && r.id !== id) {
            sheet.getRange(r.rowIndex, 12).setValue('confirmed');
          }
        });
      }
      const nextStatus = action === 'cancel' ? 'cancelled' : action;
      sheet.getRange(target.rowIndex, 12).setValue(nextStatus);

      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripInternal),
        queue: computePriorityQueue(updatedRows),
      });
    }

    return jsonResponse({ ok: false, error: 'إجراء غير معروف' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Trigger اختياري: فعّله من Triggers ليعمل كل 5 دقائق
 * يبحث عن المواعيد المتبقي عليها ساعة (55 إلى 65 دقيقة) لإرسال التذكير الصوتي أو واتساب
 * اربطه بمزود الاتصال الصوتي (مثل Twilio) عبر Script Properties دون كتابة مفاتيح داخل الكود.
 */
function checkOneHourReminders() {
  const sheet = getSheet();
  const rows = readAllRows();
  const now = new Date();
  const todayStr = formatDateCell(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  rows.forEach(function (row) {
    if (row.status === 'cancelled' || row.reminderSent === 'yes') return;
    if (row.date !== todayStr) return;

    const diff = timeToMinutes(row.appointmentTime) - nowMinutes;
    if (diff >= 55 && diff <= 65) {
      // هنا يمكنك استدعاء UrlFetchApp لإرسال التذكير الصوتي / الواتساب باستخدام مفاتيح محفوظة في PropertiesService
      // مثال:
      // const twilioSid = PropertiesService.getScriptProperties().getProperty('TWILIO_SID');
      Logger.log(
        'Reminder due for: ' + row.childName + ' | phone: ' + row.phone + ' | at: ' + row.appointmentTime
      );
      sheet.getRange(row.rowIndex, 15).setValue('yes');
    }
  });
}
