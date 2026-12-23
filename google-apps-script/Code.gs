/**
 * Google Apps Script Backend — عيادة د. رضوان السيد رضوان لطب الأطفال
 *
 * متوافق مباشرة مع ورقة «تسجيل الكشف» العربية + ورقة «الإعدادات» (لإظهار/إخفاء الأسعار ووسائل الدفع).
 *
 * الاستخدام:
 * 1) افتح Google Sheets الخاص بك -> الإضافات -> Apps Script
 * 2) الصق هذا الكود بالكامل واحفظه (Ctrl+S)
 * 3) شغّل الدالة setupSheet() مرة واحدة لإنشاء/تحديث كل الأعمدة العربية وتنسيق الصف الأول تلقائيًا
 * 4) اضغط نشر (Deploy) -> نشر جديد (New deployment) -> تطبيق ويب (Web app)
 *    - التنفيذ باسم (Execute as): Me
 *    - من لديه حق الوصول (Who has access): Anyone
 * 5) انسخ رابط Web App وضعه في GitHub داخل:
 *    Settings -> Secrets and variables -> Actions -> Variables -> VITE_GAS_WEB_APP_URL
 */

const SHEET_NAME = 'تسجيل الكشف';
const SETTINGS_SHEET_NAME = 'الإعدادات';

const HEADERS = [
  'كود العميل',        // 0  (A)
  'ساعة التسجيل',      // 1  (B)
  'الترتيب',           // 2  (C)
  'اسم الطفل',         // 3  (D)
  'عمر الطفل',         // 4  (E)
  'اسم ولي الأمر',     // 5  (F)
  'رقم الهاتف',        // 6  (G)
  'كود الخدمة',        // 7  (H)
  'نوع الخدمة',        // 8  (I)
  'تاريخ الكشف',       // 9  (J)
  'وقت الكشف',         // 10 (K)
  'الأولوية',          // 11 (L)
  'حالة الحجز',        // 12 (M)
  'سعر الكشف',         // 13 (N)
  'طريقة الدفع',       // 14 (O)
  'حالة الدفع',        // 15 (P)
  'رقم مرجع التحويل',  // 16 (Q)
  'ملاحظات',           // 17 (R)
  'عدد مرات التأجيل',  // 18 (S)
  'تم إرسال التذكير',  // 19 (T)
  'إثبات الدفع',       // 20 (U) - رابط صورة الإيصال على Google Drive
  'وقت الدخول',        // 21 (V)
  'وقت الانتهاء',      // 22 (W)
];

const RECEIPTS_FOLDER_NAME = 'إيصالات الدفع - عيادة د. رضوان';

const ALLOWED_PRIORITIES = { urgent: 0, standard: 1, followup: 2 };
const PRIORITY_TO_AR = {
  urgent: 'عاجل',
  standard: 'أولوية الحجز',
  followup: 'متابعة',
};
const AR_TO_PRIORITY = {
  'عاجل': 'urgent',
  'أولوية عاجلة': 'urgent',
  'urgent': 'urgent',
  'أولوية الحجز': 'standard',
  'عادي': 'standard',
  'standard': 'standard',
  'متابعة': 'followup',
  'استشارة ومتابعة': 'followup',
  'followup': 'followup',
};

const ALLOWED_STATUSES = ['confirmed', 'postponed', 'in_room', 'completed', 'cancelled'];
const STATUS_TO_AR = {
  confirmed: 'مؤكد',
  postponed: 'مؤجل',
  in_room: 'داخل الكشف',
  completed: 'تم الكشف',
  cancelled: 'ملغي',
};
const AR_TO_STATUS = {
  'مؤكد': 'confirmed',
  'confirmed': 'confirmed',
  'مؤجل': 'postponed',
  'postponed': 'postponed',
  'داخل الكشف': 'in_room',
  'in_room': 'in_room',
  'تم الكشف': 'completed',
  'completed': 'completed',
  'ملغي': 'cancelled',
  'cancelled': 'cancelled',
};

const ALLOWED_PAYMENT_METHODS = ['clinic', 'vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay'];
const PAY_METHOD_TO_AR = {
  clinic: 'الدفع في العيادة',
  vodafone_cash: 'فودافون كاش',
  orange_cash: 'أورانج كاش',
  etisalat_cash: 'اتصالات كاش',
  instapay: 'إنستاباي',
};
const AR_TO_PAY_METHOD = {
  'الدفع في العيادة': 'clinic',
  'clinic': 'clinic',
  'فودافون كاش': 'vodafone_cash',
  'vodafone_cash': 'vodafone_cash',
  'أورانج كاش': 'orange_cash',
  'اورانج كاش': 'orange_cash',
  'orange_cash': 'orange_cash',
  'اتصالات كاش': 'etisalat_cash',
  'etisalat_cash': 'etisalat_cash',
  'إنستاباي': 'instapay',
  'انستاباي': 'instapay',
  'instapay': 'instapay',
};

const ALLOWED_PAYMENT_STATUSES = ['unpaid_clinic', 'pending_verification', 'paid'];
const PAY_STATUS_TO_AR = {
  unpaid_clinic: 'في العيادة',
  pending_verification: 'قيد المراجعة',
  paid: 'مدفوع ومؤكد',
};
const AR_TO_PAY_STATUS = {
  'في العيادة': 'unpaid_clinic',
  'unpaid_clinic': 'unpaid_clinic',
  'قيد المراجعة': 'pending_verification',
  'pending_verification': 'pending_verification',
  'مدفوع ومؤكد': 'paid',
  'مدفوع': 'paid',
  'paid': 'paid',
};

function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  sheet.setRightToLeft(true);
  // Write/refresh headers row cleanly (preserves rows 2+ if already present)
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet
    .getRange(1, 1, 1, HEADERS.length)
    .setFontWeight('bold')
    .setBackground('#0D9488')
    .setFontColor('#FFFFFF')
    .setHorizontalAlignment('center');
  sheet.setFrozenRows(1);

  // Also initialize Settings tab for clinic pricing & payment options
  let settingsSheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SETTINGS_SHEET_NAME);
    settingsSheet.setRightToLeft(true);
    settingsSheet.appendRow(['key', 'value']);
    settingsSheet.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#0F2942').setFontColor('#FFFFFF');
    settingsSheet.setFrozenRows(1);
  }
  return sheet;
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  return sheet || setupSheet();
}

function getSettingsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  if (!sheet) {
    setupSheet();
    sheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  }
  return sheet;
}

function readSettingsFromSheet() {
  const sheet = getSettingsSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === 'clinicSettings') {
      try {
        return JSON.parse(String(rows[i][1]));
      } catch (e) {
        return null;
      }
    }
  }
  return null;
}

function writeSettingsToSheet(settingsObj) {
  const sheet = getSettingsSheet();
  const jsonStr = JSON.stringify(settingsObj);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0]) === 'clinicSettings') {
        sheet.getRange(i + 2, 2).setValue(jsonStr);
        return;
      }
    }
  }
  sheet.appendRow(['clinicSettings', jsonStr]);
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

function formatDateCell(val) {
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  return String(val || '').slice(0, 10);
}

function formatDateTimeArabic(ms) {
  const d = new Date(ms);
  const tz = Session.getScriptTimeZone() || 'Africa/Cairo';
  return Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm');
}

function parseBookedAt(val) {
  if (val instanceof Date) return val.getTime();
  const num = Number(val);
  if (!isNaN(num) && num > 100000000000) return num;
  const parsed = Date.parse(String(val || '').replace(' ', 'T'));
  if (!isNaN(parsed)) return parsed;
  return 0;
}

function formatTimeCell(val) {
  if (val instanceof Date) {
    const tz = Session.getScriptTimeZone() || 'Africa/Cairo';
    return Utilities.formatDate(val, tz, 'HH:mm');
  }
  return String(val || '').slice(0, 5);
}

function readAllRows() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  return values.map(function (row, idx) {
    const cleanPhone = normalizePhone(String(row[6] || '').replace(/^'/, ''));
    const rawPriority = String(row[11] || '').trim();
    const rawStatus = String(row[12] || '').trim();
    const rawPayMethod = String(row[14] || '').trim();
    const rawPayStatus = String(row[15] || '').trim();
    return {
      rowIndex: idx + 2,
      id: String(row[0] || ''),
      bookedAt: parseBookedAt(row[1]),
      queueNumberSaved: Number(row[2]) || 0,
      childName: String(row[3] || '').replace(/^'/, ''),
      childAge: String(row[4] || '').replace(/^'/, ''),
      parentName: String(row[5] || '').replace(/^'/, ''),
      phone: cleanPhone,
      serviceId: String(row[7] || ''),
      serviceTitle: String(row[8] || '').replace(/^'/, ''),
      date: formatDateCell(row[9]),
      appointmentTime: formatTimeCell(row[10]),
      priority: AR_TO_PRIORITY[rawPriority] || 'standard',
      status: AR_TO_STATUS[rawStatus] || 'confirmed',
      feeEgp: Number(row[13]) || 0,
      paymentMethod: AR_TO_PAY_METHOD[rawPayMethod] || 'clinic',
      paymentStatus: AR_TO_PAY_STATUS[rawPayStatus] || 'unpaid_clinic',
      paymentRef: String(row[16] || '').replace(/^'/, ''),
      notes: String(row[17] || '').replace(/^'/, ''),
      postponeCount: Number(row[18]) || 0,
      reminderSent: String(row[19] || ''),
      paymentProofUrl: String(row[20] || '').replace(/^'/, ''),
      enteredAt: parseBookedAt(row[21]) || 0,
      completedAt: parseBookedAt(row[22]) || 0,
    };
  });
}

function savePaymentProofToDrive(base64Data, mimeType, fileName, bookingId) {
  if (!base64Data || typeof base64Data !== 'string') return '';
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  const safeMime = allowedMimes.indexOf(mimeType) >= 0 ? mimeType : 'image/jpeg';
  // Reject suspiciously large uploads (> ~2.5 MB encoded)
  if (base64Data.length > 3500000) return '';
  try {
    const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const decoded = Utilities.base64Decode(cleanBase64);
    const ext = safeMime === 'image/png' ? '.png' : safeMime === 'image/webp' ? '.webp' : '.jpg';
    const safeName =
      sanitizeCell(bookingId + '-' + (fileName || 'receipt')).replace(/[^\w\u0600-\u06FF.-]/g, '_') +
      ext;
    const blob = Utilities.newBlob(decoded, safeMime, safeName);

    const folders = DriveApp.getFoldersByName(RECEIPTS_FOLDER_NAME);
    const folder = folders.hasNext()
      ? folders.next()
      : DriveApp.createFolder(RECEIPTS_FOLDER_NAME);
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getUrl();
  } catch (err) {
    Logger.log('Receipt upload error: ' + String(err));
    return '';
  }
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
    const clean = stripInternal(b);
    clean.queueNumber = idx + 1;
    clean.reminderCallTime = shiftTime(b.appointmentTime, -60);
    clean.arriveByTime = shiftTime(b.appointmentTime, -5);
    return clean;
  });
}

function refreshQueueOrderColumn(sheet) {
  const rows = readAllRows();
  if (rows.length === 0) return [];
  const queue = computePriorityQueue(rows);
  const rankById = {};
  queue.forEach(function (q) {
    rankById[q.id] = q.queueNumber;
  });
  const colValues = rows.map(function (r) {
    return [rankById[r.id] || '—'];
  });
  sheet.getRange(2, 3, colValues.length, 1).setValues(colValues);
  return queue;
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
    feeEgp: row.feeEgp,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    paymentRef: row.paymentRef,
    paymentProofUrl: row.paymentProofUrl || '',
    enteredAt: row.enteredAt || undefined,
    completedAt: row.completedAt || undefined,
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
        settings: readSettingsFromSheet(),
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

    if (action === 'save_settings') {
      const s = body.settings || {};
      const safeSettings = {
        bookingOpen: Boolean(s.bookingOpen),
        dailyCap: Math.max(5, Math.min(80, Number(s.dailyCap) || 25)),
        showPrices: Boolean(s.showPrices),
        serviceFees: s.serviceFees || {},
        paymentEnabled: Boolean(s.paymentEnabled),
        vodafoneCashNumber: sanitizeCell(s.vodafoneCashNumber || ''),
        instapayHandle: sanitizeCell(s.instapayHandle || ''),
      };
      writeSettingsToSheet(safeSettings);
      return jsonResponse({ ok: true, settings: safeSettings });
    }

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
      const paymentMethod =
        ALLOWED_PAYMENT_METHODS.indexOf(body.paymentMethod) >= 0 ? body.paymentMethod : 'clinic';
      const paymentStatus =
        paymentMethod === 'clinic' ? 'unpaid_clinic' : 'pending_verification';
      const feeEgp = Math.max(0, Number(body.feeEgp) || 0);
      const paymentRef = sanitizeCell(body.paymentRef || '');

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

      const paymentProofUrl = savePaymentProofToDrive(
        body.paymentProofBase64,
        body.paymentProofMime,
        body.paymentProofName,
        id
      );

      sheet.appendRow([
        id,
        formatDateTimeArabic(bookedAt),
        '—', // updated immediately by refreshQueueOrderColumn
        childName,
        sanitizeCell(body.childAge || 'غير محدد'),
        parentName,
        "'" + phone, // keep leading zero in Egyptian phone numbers
        sanitizeCell(body.serviceId || 'general-checkup'),
        sanitizeCell(body.serviceTitle || 'كشف عام ومتابعة أطفال'),
        dateStr,
        timeStr,
        PRIORITY_TO_AR[priority],
        STATUS_TO_AR.confirmed,
        feeEgp,
        PAY_METHOD_TO_AR[paymentMethod],
        PAY_STATUS_TO_AR[paymentStatus],
        paymentRef,
        sanitizeCell(body.notes || ''),
        0,
        'لا',
        paymentProofUrl,
        '',
        '',
      ]);

      const queue = refreshQueueOrderColumn(sheet);
      const rows = readAllRows();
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

    if (action === 'update_payment') {
      const id = String(body.id || '');
      const nextPayStatus =
        ALLOWED_PAYMENT_STATUSES.indexOf(body.paymentStatus) >= 0 ? body.paymentStatus : 'paid';
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) {
        return jsonResponse({ ok: false, error: 'الحجز غير موجود' });
      }
      sheet.getRange(target.rowIndex, 16).setValue(PAY_STATUS_TO_AR[nextPayStatus]);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripInternal),
        queue: computePriorityQueue(updatedRows),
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
      sheet.getRange(target.rowIndex, 11).setValue(nextTime);
      sheet.getRange(target.rowIndex, 13).setValue(STATUS_TO_AR.postponed);
      sheet.getRange(target.rowIndex, 19).setValue(target.postponeCount + 1);
      sheet.getRange(target.rowIndex, 20).setValue('لا'); // re-arm reminder

      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripInternal),
        queue: queue,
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
      const nowFormatted = formatDateTimeArabic(Date.now());
      if (action === 'in_room') {
        // Auto cross off the previous in-room patient as completed when the doctor moves to a new patient
        rows.forEach(function (r) {
          if (r.status === 'in_room' && r.id !== id) {
            sheet.getRange(r.rowIndex, 13).setValue(STATUS_TO_AR.completed);
            sheet.getRange(r.rowIndex, 23).setValue(nowFormatted);
          }
        });
        sheet.getRange(target.rowIndex, 22).setValue(nowFormatted);
      }
      if (action === 'completed') {
        sheet.getRange(target.rowIndex, 23).setValue(nowFormatted);
      }
      const nextStatus = action === 'cancel' ? 'cancelled' : action;
      sheet.getRange(target.rowIndex, 13).setValue(STATUS_TO_AR[nextStatus]);

      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripInternal),
        queue: queue,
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
 */
function checkOneHourReminders() {
  const sheet = getSheet();
  const rows = readAllRows();
  const now = new Date();
  const todayStr = formatDateCell(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  rows.forEach(function (row) {
    if (row.status === 'cancelled' || row.reminderSent === 'نعم' || row.reminderSent === 'yes') {
      return;
    }
    if (row.date !== todayStr) return;

    const diff = timeToMinutes(row.appointmentTime) - nowMinutes;
    if (diff >= 55 && diff <= 65) {
      Logger.log(
        'Reminder due for: ' +
          row.childName +
          ' | phone: ' +
          row.phone +
          ' | at: ' +
          row.appointmentTime
      );
      sheet.getRange(row.rowIndex, 20).setValue('نعم');
    }
  });
}
