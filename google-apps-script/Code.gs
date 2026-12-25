/**
 * Google Apps Script Backend — عيادة د. رضوان السيد رضوان لطب الأطفال
 *
 * المميزات:
 * - مزامنة موحدة ولحظية مع ورقة «تسجيل الكشف» (27 عمودًا A:AA)
 * - ورقة «الإعدادات» لتوحيد الأسعار، المحافظ، الحد الأقصى للأيام، التحديثات، ولوحة الشرف
 * - ورقة «أكواد_المرضى» لكود سري شخصي (4 أرقام) مرتبط برقم الهاتف وبصلاحية محددة وقابل للإيقاف
 * - ورقة «المتابعات_والتقييمات» لمتابعة الطفل بالصور والتسجيل الصوتي ورد الطبيب السري + التقييمات
 * - دعم خيار كشف جديد / إعادة عرض، الحضور في العيادة، تخطي الدور، المهلة، وترحيل يوم كامل
 */

const SHEET_NAME = 'تسجيل الكشف';
const SETTINGS_SHEET_NAME = 'الإعدادات';
const PATIENT_CODES_SHEET_NAME = 'أكواد_المرضى';
const FOLLOWUPS_SHEET_NAME = 'المتابعات_والتقييمات';

const RECEIPTS_FOLDER_NAME = 'إيصالات الدفع - عيادة د. رضوان';
const FOLLOWUP_MEDIA_FOLDER_NAME = 'مرفقات المتابعة - عيادة د. رضوان';

const HEADERS = [
  'كود العميل',            // 0  (A)
  'ساعة التسجيل',          // 1  (B)
  'الترتيب',               // 2  (C)
  'اسم الطفل',             // 3  (D)
  'عمر الطفل',             // 4  (E)
  'اسم ولي الأمر',         // 5  (F)
  'رقم الهاتف',            // 6  (G)
  'كود الخدمة',            // 7  (H)
  'نوع الخدمة',            // 8  (I)
  'تاريخ الكشف',           // 9  (J)
  'وقت الكشف',             // 10 (K)
  'الأولوية',              // 11 (L)
  'حالة الحجز',            // 12 (M)
  'سعر الكشف',             // 13 (N)
  'طريقة الدفع',           // 14 (O)
  'حالة الدفع',            // 15 (P)
  'رقم مرجع التحويل',      // 16 (Q)
  'ملاحظات',               // 17 (R)
  'عدد مرات التأجيل',      // 18 (S)
  'تم إرسال التذكير',      // 19 (T)
  'إثبات الدفع',           // 20 (U)
  'وقت الدخول',            // 21 (V)
  'وقت الانتهاء',          // 22 (W)
  'نوع الزيارة',            // 23 (X)
  'الحجز الأصلي',           // 24 (Y)
  'حالة الحضور',           // 25 (Z)
  'تفاصيل الحضور والمهلة', // 26 (AA)
];

const PATIENT_CODE_HEADERS = [
  'رقم الهاتف',
  'الكود السري',
  'تاريخ الإنشاء',
  'تاريخ الانتهاء',
  'الحالة',
];

const FOLLOWUP_HEADERS = [
  'معرف السجل',
  'معرف الحجز',
  'رقم الهاتف',
  'اسم الطفل',
  'اسم ولي الأمر',
  'الخدمة',
  'التاريخ والوقت',
  'حالة الطفل',
  'ملاحظة المتابعة',
  'رابط الصورة',
  'رابط التسجيل الصوتي',
  'التقييم',
  'ما رأيك في الخدمة',
  'رد الطبيب الخاص',
  'في لوحة الشرف',
];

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
  'إعادة عرض': 'followup',
  'followup': 'followup',
};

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

const ALLOWED_PAYMENT_METHODS = [
  'clinic',
  'vodafone_cash',
  'orange_cash',
  'etisalat_cash',
  'instapay',
];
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

const ARRIVAL_TO_AR = {
  waiting: 'في الطريق',
  present: 'حاضر في العيادة',
  skipped: 'تخطى دوره',
  arrived_after_grace: 'حضر بعد المهلة',
};
const AR_TO_ARRIVAL = {
  'في الطريق': 'waiting',
  'waiting': 'waiting',
  'حاضر في العيادة': 'present',
  'present': 'present',
  'تخطى دوره': 'skipped',
  'skipped': 'skipped',
  'حضر بعد المهلة': 'arrived_after_grace',
  'arrived_after_grace': 'arrived_after_grace',
};

const IMPROVEMENT_TO_AR = {
  improved: 'تحسن الطفل',
  no_change: 'لا يوجد تغيير',
  worsened: 'ساءت الحالة / صعوبة في الدواء',
};
const AR_TO_IMPROVEMENT = {
  'تحسن الطفل': 'improved',
  'improved': 'improved',
  'لا يوجد تغيير': 'no_change',
  'no_change': 'no_change',
  'ساءت الحالة / صعوبة في الدواء': 'worsened',
  'saaet': 'worsened',
  'worsened': 'worsened',
};

const DEFAULT_SERVER_SETTINGS = {
  bookingOpen: true,
  dailyCap: 25,
  maxAdvanceDays: 14,
  codeExpiryDays: 30,
  followupDurationMinutes: 12,
  showPrices: true,
  serviceFees: {
    'general-checkup': 350,
    'newborn-care': 400,
    'vaccinations': 250,
    'growth-tracking': 300,
    'nutrition': 320,
    'urgent-consult': 420,
    'followup': 150,
  },
  paymentEnabled: true,
  vodafoneCashNumber: '0100 555 2480',
  orangeCashNumber: '0120 555 2480',
  etisalatCashNumber: '0110 555 2480',
  instapayHandle: 'dr.radwan@instapay',
  dayOverrides: {},
  announcements: null,
  honorReviews: [],
};

function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  sheet.setRightToLeft(true);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet
    .getRange(1, 1, 1, HEADERS.length)
    .setFontWeight('bold')
    .setBackground('#0D9488')
    .setFontColor('#FFFFFF')
    .setHorizontalAlignment('center');
  sheet.setFrozenRows(1);

  let settingsSheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SETTINGS_SHEET_NAME);
    settingsSheet.setRightToLeft(true);
    settingsSheet.appendRow(['key', 'value']);
    settingsSheet
      .getRange(1, 1, 1, 2)
      .setFontWeight('bold')
      .setBackground('#0F2942')
      .setFontColor('#FFFFFF');
    settingsSheet.setFrozenRows(1);
  }

  let codesSheet = ss.getSheetByName(PATIENT_CODES_SHEET_NAME);
  if (!codesSheet) {
    codesSheet = ss.insertSheet(PATIENT_CODES_SHEET_NAME);
    codesSheet.setRightToLeft(true);
    codesSheet.getRange(1, 1, 1, PATIENT_CODE_HEADERS.length).setValues([PATIENT_CODE_HEADERS]);
    codesSheet
      .getRange(1, 1, 1, PATIENT_CODE_HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#0F2942')
      .setFontColor('#FFFFFF');
    codesSheet.setFrozenRows(1);
    codesSheet.getRange('A:B').setNumberFormat('@');
  }

  let followupsSheet = ss.getSheetByName(FOLLOWUPS_SHEET_NAME);
  if (!followupsSheet) {
    followupsSheet = ss.insertSheet(FOLLOWUPS_SHEET_NAME);
    followupsSheet.setRightToLeft(true);
    followupsSheet.getRange(1, 1, 1, FOLLOWUP_HEADERS.length).setValues([FOLLOWUP_HEADERS]);
    followupsSheet
      .getRange(1, 1, 1, FOLLOWUP_HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#0D9488')
      .setFontColor('#FFFFFF');
    followupsSheet.setFrozenRows(1);
  }

  return sheet;
}

function getOrCreateNamedSheet_(name, headers, bg) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    setupSheet();
    sheet = ss.getSheetByName(name);
  }
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.setRightToLeft(true);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground(bg || '#0F2942').setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (sheet) {
    if (sheet.getLastColumn() < HEADERS.length) {
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    }
    return sheet;
  }
  return setupSheet();
}

function getSettingsSheet() {
  return getOrCreateNamedSheet_(SETTINGS_SHEET_NAME, ['key', 'value'], '#0F2942');
}

function getPatientCodesSheet() {
  return getOrCreateNamedSheet_(PATIENT_CODES_SHEET_NAME, PATIENT_CODE_HEADERS, '#0F2942');
}

function getFollowupsSheet() {
  return getOrCreateNamedSheet_(FOLLOWUPS_SHEET_NAME, FOLLOWUP_HEADERS, '#0D9488');
}

function getDoctorPin_() {
  const props = PropertiesService.getScriptProperties();
  return (
    String(props.getProperty('DOCTOR_PIN') || props.getProperty('DOCTOR_FOLLOWUP_PIN') || '1234').trim() ||
    '1234'
  );
}

function isDoctorPinValid_(pin) {
  return String(pin || '').trim() === getDoctorPin_();
}

function readSettingsFromSheet() {
  const sheet = getSettingsSheet();
  const lastRow = sheet.getLastRow();
  let stored = null;
  if (lastRow > 1) {
    const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === 'clinicSettings') {
        try {
          stored = JSON.parse(String(rows[i][1]));
        } catch (e) {
          stored = null;
        }
        break;
      }
    }
  }
  if (!stored) return Object.assign({}, DEFAULT_SERVER_SETTINGS);
  return Object.assign({}, DEFAULT_SERVER_SETTINGS, stored, {
    serviceFees: Object.assign({}, DEFAULT_SERVER_SETTINGS.serviceFees, stored.serviceFees || {}),
    dayOverrides: stored.dayOverrides || {},
    honorReviews: Array.isArray(stored.honorReviews) ? stored.honorReviews : [],
  });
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
  const str = String(value == null ? '' : value).trim().slice(0, 800);
  if (/^[=+\-@\t\r]/.test(str)) return "'" + str;
  return str;
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('20') && digits.length === 12) return '0' + digits.slice(2);
  return digits;
}

function timeToMinutes(hhmm) {
  const parts = String(hhmm || '16:00').split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (isNaN(h) || isNaN(m)) return 16 * 60;
  return h * 60 + m;
}

function minutesToTime(totalMinutes) {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function shiftTime(hhmm, deltaMinutes) {
  return minutesToTime(timeToMinutes(hhmm) + deltaMinutes);
}

function formatDateCell(val) {
  if (val instanceof Date) {
    const tz = Session.getScriptTimeZone() || 'Africa/Cairo';
    return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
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

function parseMetaJson_(raw) {
  try {
    const obj = JSON.parse(String(raw || '{}'));
    return obj && typeof obj === 'object' ? obj : {};
  } catch (e) {
    return {};
  }
}

function buildPublicChildLabel_(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || 'طفل';
  return parts[0] + ' ' + parts[1];
}

function readAllRows() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const numCols = Math.min(HEADERS.length, Math.max(23, sheet.getLastColumn()));
  const values = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  return values
    .map(function (row, idx) {
      const id = String(row[0] || '').trim();
      if (!id) return null;
      const cleanPhone = normalizePhone(String(row[6] || '').replace(/^'/, ''));
      const rawPriority = String(row[11] || '').trim();
      const rawStatus = String(row[12] || '').trim();
      const rawPayMethod = String(row[14] || '').trim();
      const rawPayStatus = String(row[15] || '').trim();
      const rawVisitType = String(row[23] || '').trim();
      const rawArrival = String(row[25] || '').trim();
      const meta = parseMetaJson_(row[26]);
      return {
        rowIndex: idx + 2,
        id: id,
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
        visitType:
          rawVisitType === 'followup' || rawVisitType === 'إعادة عرض' ? 'followup' : 'exam',
        parentBookingId: String(row[24] || '').trim() || undefined,
        arrivalStatus: AR_TO_ARRIVAL[rawArrival] || 'waiting',
        meta: meta,
      };
    })
    .filter(Boolean);
}

function saveBase64ToDriveFolder_(folderName, base64Data, mimeType, fileName, allowedMimes, maxLen) {
  if (!base64Data || typeof base64Data !== 'string') return '';
  if (base64Data.length > (maxLen || 4500000)) return '';
  const safeMime = allowedMimes.indexOf(mimeType) >= 0 ? mimeType : allowedMimes[0];
  try {
    const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '');
    const decoded = Utilities.base64Decode(cleanBase64);
    const extMap = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'audio/webm': '.webm',
      'audio/ogg': '.ogg',
      'audio/mp4': '.m4a',
      'audio/mpeg': '.mp3',
      'audio/wav': '.wav',
    };
    const ext = extMap[safeMime] || '.bin';
    const safeName =
      sanitizeCell(fileName || 'file').replace(/[^\w\u0600-\u06FF.-]/g, '_') + ext;
    const blob = Utilities.newBlob(decoded, safeMime, safeName);
    const folders = DriveApp.getFoldersByName(folderName);
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getUrl();
  } catch (err) {
    Logger.log('Drive upload error: ' + String(err));
    return '';
  }
}

function getEffectiveSortKeys_(row) {
  const m = row.meta || {};
  const priorityRank =
    typeof m.sortPriorityRank === 'number'
      ? m.sortPriorityRank
      : ALLOWED_PRIORITIES[row.priority] != null
      ? ALLOWED_PRIORITIES[row.priority]
      : 1;
  const sortMinutes =
    typeof m.sortMinutes === 'number' ? m.sortMinutes : timeToMinutes(row.appointmentTime);
  const sortBookedAt = typeof m.sortBookedAt === 'number' ? m.sortBookedAt : row.bookedAt;
  return { priorityRank: priorityRank, sortMinutes: sortMinutes, sortBookedAt: sortBookedAt };
}

function sortQueueRows_(rows) {
  return rows
    .filter(function (b) {
      return b.status !== 'cancelled' && b.status !== 'completed';
    })
    .slice()
    .sort(function (a, b) {
      if (a.status === 'in_room' && b.status !== 'in_room') return -1;
      if (b.status === 'in_room' && a.status !== 'in_room') return 1;
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const ka = getEffectiveSortKeys_(a);
      const kb = getEffectiveSortKeys_(b);
      if (ka.priorityRank !== kb.priorityRank) return ka.priorityRank - kb.priorityRank;
      if (ka.sortMinutes !== kb.sortMinutes) return ka.sortMinutes - kb.sortMinutes;
      return ka.sortBookedAt - kb.sortBookedAt;
    });
}

function computePriorityQueue(rows, isPublic) {
  const active = sortQueueRows_(rows);
  const aheadByDate = {};
  return active.map(function (b, idx) {
    const ahead = aheadByDate[b.date] || 0;
    aheadByDate[b.date] = ahead + 1;
    const isInRoom = b.status === 'in_room';
    const clean = isPublic ? stripPublic(b) : stripInternal(b);
    const enterTime = b.appointmentTime || '16:00';
    clean.queueNumber = idx + 1;
    clean.estimatedEnterTime = enterTime;
    clean.patientsAhead = isInRoom ? 0 : ahead;
    clean.estimatedWaitMinutes = isInRoom ? 0 : ahead * 20;
    clean.isAlmostTurn = !isInRoom && ahead <= 2;
    clean.turnAlertLabel = isInRoom
      ? 'داخل الكشف الآن'
      : ahead === 0
      ? 'أنت التالي مباشرة — استعد للدخول!'
      : ahead === 1
      ? 'أمامك حالة واحدة — على وشك الدخول!'
      : ahead === 2
      ? 'أمامك حالتان — على وشك الدخول!'
      : 'أمامك ' + ahead + ' حالات';
    clean.reminderCallTime = shiftTime(enterTime, -60);
    clean.arriveByTime = shiftTime(enterTime, -5);
    return clean;
  });
}

function refreshQueueOrderColumn(sheet) {
  const rows = readAllRows();
  if (rows.length === 0) return [];
  const queue = computePriorityQueue(rows, false);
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

function stripPublic(row) {
  const m = row.meta || {};
  return {
    id: row.id,
    visitType: row.visitType || 'exam',
    childName: buildPublicChildLabel_(row.childName),
    childAge: row.childAge,
    parentName: '',
    phone: '',
    serviceId: row.serviceId,
    serviceTitle: row.serviceTitle,
    date: row.date,
    appointmentTime: row.appointmentTime,
    priority: row.priority,
    bookedAt: row.bookedAt,
    status: row.status,
    postponeCount: row.postponeCount,
    enteredAt: row.enteredAt || undefined,
    completedAt: row.completedAt || undefined,
    arrivalStatus: row.arrivalStatus || 'waiting',
    arrivedAt: m.arrivedAt || undefined,
    skipCount: Number(m.skipCount) || 0,
    graceUntil: m.graceUntil || undefined,
    graceMinutes: m.graceMinutes || undefined,
    transferPendingConfirm: Boolean(m.transferPendingConfirm),
    transferredFromDate: m.transferredFromDate || undefined,
    sortPriorityRank: typeof m.sortPriorityRank === 'number' ? m.sortPriorityRank : undefined,
    sortMinutes: typeof m.sortMinutes === 'number' ? m.sortMinutes : undefined,
    sortBookedAt: typeof m.sortBookedAt === 'number' ? m.sortBookedAt : undefined,
  };
}

function stripInternal(row) {
  const m = row.meta || {};
  return {
    id: row.id,
    visitType: row.visitType || 'exam',
    parentBookingId: row.parentBookingId,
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
    arrivalStatus: row.arrivalStatus || 'waiting',
    arrivedAt: m.arrivedAt || undefined,
    skipCount: Number(m.skipCount) || 0,
    graceUntil: m.graceUntil || undefined,
    graceMinutes: m.graceMinutes || undefined,
    transferPendingConfirm: Boolean(m.transferPendingConfirm),
    transferredFromDate: m.transferredFromDate || undefined,
    sortPriorityRank: typeof m.sortPriorityRank === 'number' ? m.sortPriorityRank : undefined,
    sortMinutes: typeof m.sortMinutes === 'number' ? m.sortMinutes : undefined,
    sortBookedAt: typeof m.sortBookedAt === 'number' ? m.sortBookedAt : undefined,
  };
}

function updateRowArrivalAndMeta_(sheet, row, nextArrivalStatus, nextMeta) {
  const arrivalToWrite = nextArrivalStatus || row.arrivalStatus || 'waiting';
  const metaObj = Object.assign({}, row.meta || {}, nextMeta || {});
  sheet.getRange(row.rowIndex, 26).setValue(ARRIVAL_TO_AR[arrivalToWrite] || 'في الطريق');
  sheet.getRange(row.rowIndex, 27).setValue(JSON.stringify(metaObj));
}

// =========================================================================
// Patient Secret Codes (1 unique 4-digit code per phone, expiry + block)
// =========================================================================

function listPatientCodes_() {
  const sheet = getPatientCodesSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, PATIENT_CODE_HEADERS.length).getDisplayValues();
  const nowMs = Date.now();
  return rows
    .map(function (r, idx) {
      const phone = normalizePhone(r[0]);
      if (!phone) return null;
      const code = String(r[1] || '').trim();
      const createdAt = Number(r[2]) || Date.parse(r[2]) || 0;
      const expiresAt = Number(r[3]) || Date.parse(r[3]) || 0;
      const blocked = String(r[4] || '').trim() === 'موقوف';
      const expired = expiresAt > 0 && nowMs > expiresAt;
      return {
        rowIndex: idx + 2,
        phone: phone,
        code: code,
        createdAt: createdAt,
        expiresAt: expiresAt,
        blocked: blocked,
        expired: expired,
      };
    })
    .filter(Boolean);
}

function getOrIssuePatientCode_(phone, settings, preferredCode) {
  const cleanPhone = normalizePhone(phone);
  const expiryDays = Math.max(1, Math.min(365, Number(settings && settings.codeExpiryDays) || 30));
  const now = Date.now();
  const nextExpiry = now + expiryDays * 24 * 60 * 60 * 1000;
  const sheet = getPatientCodesSheet();
  const list = listPatientCodes_();
  const existing = list.find(function (c) {
    return c.phone === cleanPhone;
  });

  if (existing) {
    if (existing.blocked) {
      return { code: '', isNew: false, blocked: true, expiresAt: existing.expiresAt };
    }
    // Extend expiry automatically on new clinic visit
    sheet.getRange(existing.rowIndex, 4).setValue(String(nextExpiry));
    return {
      code: existing.code,
      isNew: false,
      blocked: false,
      expiresAt: nextExpiry,
    };
  }

  const candidate = String(preferredCode || '').trim();
  const code = /^\d{4}$/.test(candidate)
    ? candidate
    : String(Math.floor(1000 + Math.random() * 9000));
  const nextRow = sheet.getLastRow() + 1;
  sheet.getRange(nextRow, 1, 1, 2).setNumberFormat('@');
  sheet.getRange(nextRow, 1, 1, 5).setValues([["'" + cleanPhone, code, String(now), String(nextExpiry), 'نشط']]);
  return { code: code, isNew: true, blocked: false, expiresAt: nextExpiry };
}

function verifyPatientCode_(phone, codeInput) {
  const cleanPhone = normalizePhone(phone);
  const cleanCode = String(codeInput || '').trim();
  const existing = listPatientCodes_().find(function (c) {
    return c.phone === cleanPhone;
  });
  if (!existing) {
    return { ok: false, status: 'none', error: 'لا يوجد كود مسجل لهذا الرقم بعد' };
  }
  if (existing.blocked) {
    return {
      ok: false,
      status: 'blocked',
      error: 'تم إيقاف خدمة المتابعة لهذا الرقم من قبل العيادة.',
    };
  }
  if (existing.expired) {
    return {
      ok: false,
      status: 'expired',
      error: 'انتهت صلاحية كود المتابعة الشخصي — يتجدد تلقائيًا في الكشف القادم.',
    };
  }
  if (!cleanCode || existing.code !== cleanCode) {
    return { ok: false, status: 'invalid', error: 'الكود السري غير صحيح.' };
  }
  return { ok: true, status: 'active', expiresAt: existing.expiresAt };
}

// =========================================================================
// Followups & Private Ratings
// =========================================================================

function readAllFeedbacks_() {
  const sheet = getFollowupsSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, FOLLOWUP_HEADERS.length).getValues();
  return rows
    .map(function (r, idx) {
      const id = String(r[0] || '').trim();
      if (!id) return null;
      return {
        rowIndex: idx + 2,
        id: id,
        bookingId: String(r[1] || '').trim(),
        phone: normalizePhone(String(r[2] || '').replace(/^'/, '')),
        childName: String(r[3] || '').replace(/^'/, ''),
        parentName: String(r[4] || '').replace(/^'/, ''),
        serviceTitle: String(r[5] || '').replace(/^'/, ''),
        createdAt: parseBookedAt(r[6]) || Date.now(),
        improvementStatus: AR_TO_IMPROVEMENT[String(r[7] || '').trim()] || undefined,
        followupNote: String(r[8] || '').replace(/^'/, ''),
        photoUrl: String(r[9] || '').replace(/^'/, ''),
        audioUrl: String(r[10] || '').replace(/^'/, ''),
        rating: Number(r[11]) || undefined,
        reviewComment: String(r[12] || '').replace(/^'/, ''),
        doctorReply: String(r[13] || '').replace(/^'/, ''),
        showOnHonorBoard: String(r[14] || '').trim() === 'نعم',
      };
    })
    .filter(Boolean);
}

function syncHonorReviewsInSettings_(settings, feedbacks) {
  const curated = feedbacks
    .filter(function (f) {
      return f.showOnHonorBoard && f.reviewComment;
    })
    .map(function (f) {
      return {
        id: f.id,
        parentName: f.parentName || 'ولي أمر',
        childAge: '',
        serviceTitle: f.serviceTitle || 'عيادة د. رضوان',
        rating: Math.min(5, Math.max(1, Number(f.rating) || 5)),
        comment: f.reviewComment,
        createdAt: f.createdAt,
      };
    });
  settings.honorReviews = curated;
  writeSettingsToSheet(settings);
  return settings;
}

// =========================================================================
// Capacity & Calendar Helpers
// =========================================================================

function getDateRules_(dateStr, settings) {
  const overrides = (settings && settings.dayOverrides) || {};
  const ov = overrides[dateStr] || {};
  const parts = dateStr.split('-').map(Number);
  const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  const isFriday = dt.getDay() === 5;
  const closed = Boolean(ov.closed) || isFriday;
  const baseCap = Math.max(5, Math.min(80, Number(settings && settings.dailyCap) || 25));
  const cap = Number(ov.cap) > 0 ? Number(ov.cap) : baseCap;
  return {
    closed: closed,
    cap: cap,
    compressed: Boolean(ov.compressed),
    reason: ov.reason || (isFriday ? 'إجازة أسبوعية' : ''),
    dayOfWeek: dt.getDay(),
  };
}

function getAllSlotsForDayOfWeek_(dayOfWeek) {
  const slots = [];
  const lastMins = dayOfWeek === 4 ? 21 * 60 : 21 * 60 + 30;
  for (var m = 16 * 60; m <= lastMins; m += 30) {
    slots.push(minutesToTime(m));
  }
  return slots;
}

function sanitizePublicSettings_(settings) {
  return {
    bookingOpen: Boolean(settings.bookingOpen),
    dailyCap: Number(settings.dailyCap) || 25,
    maxAdvanceDays: Number(settings.maxAdvanceDays) || 14,
    codeExpiryDays: Number(settings.codeExpiryDays) || 30,
    followupDurationMinutes: Number(settings.followupDurationMinutes) || 12,
    showPrices: Boolean(settings.showPrices),
    serviceFees: settings.serviceFees || {},
    paymentEnabled: Boolean(settings.paymentEnabled),
    vodafoneCashNumber: settings.vodafoneCashNumber || '',
    orangeCashNumber: settings.orangeCashNumber || '',
    etisalatCashNumber: settings.etisalatCashNumber || '',
    instapayHandle: settings.instapayHandle || '',
    dayOverrides: settings.dayOverrides || {},
    announcements: settings.announcements || null,
    honorReviews: settings.honorReviews || [],
  };
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// =========================================================================
// HTTP GET & POST
// =========================================================================

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'public';
    const rows = readAllRows();
    const settings = readSettingsFromSheet();

    if (action === 'admin_all' || (action === 'all' && isDoctorPinValid_(e && e.parameter && e.parameter.pin))) {
      return jsonResponse({
        ok: true,
        isAdmin: true,
        bookings: rows.map(stripInternal),
        queue: computePriorityQueue(rows, false),
        settings: sanitizePublicSettings_(settings),
        patientCodes: listPatientCodes_(),
        feedbacks: readAllFeedbacks_(),
      });
    }

    if (action === 'lookup') {
      const targetPhone = normalizePhone((e && e.parameter && e.parameter.phone) || '');
      if (targetPhone.length !== 11) {
        return jsonResponse({ ok: false, error: 'يرجى إدخال رقم هاتف مكون من 11 رقمًا.' });
      }
      const codeInput = String((e && e.parameter && e.parameter.code) || '').trim();
      const matches = rows
        .filter(function (r) {
          return r.phone === targetPhone;
        })
        .map(stripInternal);
      const queue = computePriorityQueue(rows, false).filter(function (q) {
        return q.phone === targetPhone;
      });
      const codeInfo = listPatientCodes_().find(function (c) {
        return c.phone === targetPhone;
      });
      const verification = codeInput ? verifyPatientCode_(targetPhone, codeInput) : null;
      const feedbacks =
        verification && verification.ok
          ? readAllFeedbacks_().filter(function (f) {
              return f.phone === targetPhone;
            })
          : [];
      return jsonResponse({
        ok: true,
        bookings: matches,
        queue: queue,
        codeStatus: !codeInfo
          ? 'none'
          : codeInfo.blocked
          ? 'blocked'
          : codeInfo.expired
          ? 'expired'
          : 'active',
        codeExpiresAt: codeInfo ? codeInfo.expiresAt : undefined,
        codeValid: Boolean(verification && verification.ok),
        codeError: verification && !verification.ok ? verification.error : undefined,
        feedbacks: feedbacks,
      });
    }

    // Default public state (privacy-safe: masks names/phones/notes)
    return jsonResponse({
      ok: true,
      bookings: rows.map(stripPublic),
      queue: computePriorityQueue(rows, true),
      settings: sanitizePublicSettings_(settings),
      serverNow: Date.now(),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(12000);

  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action || 'create';
    const sheet = getSheet();
    const settings = readSettingsFromSheet();

    if (action === 'admin_data') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const rows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: rows.map(stripInternal),
        queue: computePriorityQueue(rows, false),
        settings: sanitizePublicSettings_(settings),
        patientCodes: listPatientCodes_(),
        feedbacks: readAllFeedbacks_(),
      });
    }

    if (action === 'save_settings') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const s = body.settings || {};
      const nextSettings = Object.assign({}, settings, {
        bookingOpen: typeof s.bookingOpen === 'boolean' ? s.bookingOpen : settings.bookingOpen,
        dailyCap: Math.max(5, Math.min(80, Number(s.dailyCap) || settings.dailyCap)),
        maxAdvanceDays: Math.max(1, Math.min(90, Number(s.maxAdvanceDays) || settings.maxAdvanceDays)),
        codeExpiryDays: Math.max(1, Math.min(365, Number(s.codeExpiryDays) || settings.codeExpiryDays)),
        followupDurationMinutes: Math.max(
          10,
          Math.min(15, Number(s.followupDurationMinutes) || settings.followupDurationMinutes || 12)
        ),
        showPrices: typeof s.showPrices === 'boolean' ? s.showPrices : settings.showPrices,
        serviceFees: s.serviceFees || settings.serviceFees,
        paymentEnabled:
          typeof s.paymentEnabled === 'boolean' ? s.paymentEnabled : settings.paymentEnabled,
        vodafoneCashNumber:
          s.vodafoneCashNumber != null
            ? sanitizeCell(s.vodafoneCashNumber)
            : settings.vodafoneCashNumber,
        orangeCashNumber:
          s.orangeCashNumber != null
            ? sanitizeCell(s.orangeCashNumber)
            : settings.orangeCashNumber,
        etisalatCashNumber:
          s.etisalatCashNumber != null
            ? sanitizeCell(s.etisalatCashNumber)
            : settings.etisalatCashNumber,
        instapayHandle:
          s.instapayHandle != null ? sanitizeCell(s.instapayHandle) : settings.instapayHandle,
        dayOverrides: s.dayOverrides !== undefined ? s.dayOverrides : settings.dayOverrides,
        announcements: s.announcements !== undefined ? s.announcements : settings.announcements,
        honorReviews: s.honorReviews !== undefined ? s.honorReviews : settings.honorReviews,
      });
      if (body.newDoctorPin && String(body.newDoctorPin).trim().length >= 4) {
        PropertiesService.getScriptProperties().setProperty(
          'DOCTOR_PIN',
          String(body.newDoctorPin).trim()
        );
      }
      writeSettingsToSheet(nextSettings);
      return jsonResponse({ ok: true, settings: sanitizePublicSettings_(nextSettings) });
    }

    if (action === 'patient_portal') {
      const targetPhone = normalizePhone(body.phone || '');
      if (targetPhone.length !== 11) {
        return jsonResponse({ ok: false, error: 'يرجى إدخال رقم هاتف مكون من 11 رقمًا.' });
      }
      const rows = readAllRows();
      const matches = rows
        .filter(function (r) {
          return r.phone === targetPhone;
        })
        .map(stripInternal);
      const queue = computePriorityQueue(rows, false).filter(function (q) {
        return q.phone === targetPhone;
      });
      const codeInfo = listPatientCodes_().find(function (c) {
        return c.phone === targetPhone;
      });
      const codeInput = String(body.code || '').trim();
      const verification = codeInput ? verifyPatientCode_(targetPhone, codeInput) : null;
      const feedbacks =
        verification && verification.ok
          ? readAllFeedbacks_().filter(function (f) {
              return f.phone === targetPhone;
            })
          : [];
      return jsonResponse({
        ok: true,
        bookings: matches,
        queue: queue,
        codeStatus: !codeInfo
          ? 'none'
          : codeInfo.blocked
          ? 'blocked'
          : codeInfo.expired
          ? 'expired'
          : 'active',
        codeExpiresAt: codeInfo ? codeInfo.expiresAt : undefined,
        codeValid: Boolean(verification && verification.ok),
        codeError: verification && !verification.ok ? verification.error : undefined,
        feedbacks: feedbacks,
        serverNow: Date.now(),
      });
    }

    if (action === 'issue_patient_code') {
      const targetPhone = normalizePhone(body.phone || '');
      if (targetPhone.length !== 11) {
        return jsonResponse({ ok: false, error: 'يرجى إدخال رقم هاتف مكون من 11 رقمًا.' });
      }
      const rows = readAllRows();
      const hasBooking = rows.some(function (r) {
        return r.phone === targetPhone;
      });
      if (!hasBooking) {
        return jsonResponse({ ok: false, error: 'لا يوجد حجز مسجل بهذا الرقم لإصدار كود له.' });
      }
      const existing = listPatientCodes_().find(function (c) {
        return c.phone === targetPhone;
      });
      if (existing) {
        if (existing.blocked) {
          return jsonResponse({
            ok: false,
            error: 'تم إيقاف الكود السري لهذا الرقم من قِبل العيادة.',
          });
        }
        return jsonResponse({
          ok: true,
          patientCode: existing.code,
          codeStatus: 'active',
          codeValid: true,
          codeExpiresAt: existing.expiresAt,
        });
      }
      const codeObj = getOrIssuePatientCode_(targetPhone, settings, body.patientCode);
      return jsonResponse({
        ok: true,
        patientCode: codeObj.code,
        codeStatus: 'active',
        codeValid: true,
        codeExpiresAt: codeObj.expiresAt,
      });
    }

    if (action === 'create') {
      const phone = normalizePhone(body.phone);
      const childName = sanitizeCell(body.childName);
      const parentName = sanitizeCell(body.parentName);
      if (!childName || !parentName || phone.length !== 11) {
        return jsonResponse({ ok: false, error: 'بيانات الحجز غير مكتملة أو رقم الهاتف ليس 11 رقمًا' });
      }

      const visitType = body.visitType === 'followup' ? 'followup' : 'exam';
      const priority =
        visitType === 'followup'
          ? 'followup'
          : ALLOWED_PRIORITIES.hasOwnProperty(body.priority)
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

      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
        return jsonResponse({ ok: false, error: 'صيغة التاريخ أو الوقت غير صالحة' });
      }
      const rules = getDateRules_(dateStr, settings);
      if (rules.closed) {
        return jsonResponse({
          ok: false,
          error: rules.reason ? 'الحجز مغلق في هذا اليوم (' + rules.reason + ')' : 'يوم الجمعة إجازة أسبوعية للعيادة',
        });
      }
      const now = new Date();
      const todayStr = formatDateCell(now);
      if (dateStr < todayStr) {
        return jsonResponse({ ok: false, error: 'لا يمكن الحجز في تاريخ سابق' });
      }
      if (!settings.bookingOpen && dateStr === todayStr) {
        return jsonResponse({ ok: false, error: 'تم إغلاق استقبال حجوزات اليوم من قِبل العيادة' });
      }

      // Max advance booking days limit
      const maxAdv = Math.max(1, Math.min(90, Number(settings.maxAdvanceDays) || 14));
      const limitDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + maxAdv);
      const limitStr = formatDateCell(limitDate);
      if (dateStr > limitStr) {
        return jsonResponse({
          ok: false,
          error: 'الحجز متاح حاليًا حتى ' + maxAdv + ' يومًا قادمًا فقط.',
        });
      }

      const slotMins = timeToMinutes(timeStr);
      const lastSlotMins = rules.dayOfWeek === 4 ? 21 * 60 : 21 * 60 + 30;
      if (slotMins < 16 * 60 || slotMins > lastSlotMins || slotMins % 30 !== 0) {
        return jsonResponse({ ok: false, error: 'الوقت المختار خارج أوقات عمل العيادة' });
      }
      if (dateStr === todayStr && slotMins <= now.getHours() * 60 + now.getMinutes() + 10) {
        return jsonResponse({ ok: false, error: 'انتهى وقت هذا الموعد لليوم' });
      }

      const existingRows = readAllRows();
      const activeOnDay = existingRows.filter(function (r) {
        return r.date === dateStr && r.status !== 'cancelled' && r.status !== 'completed';
      });
      const allNonCancelledOnDay = existingRows.filter(function (r) {
        return r.date === dateStr && r.status !== 'cancelled';
      });
      if (allNonCancelledOnDay.length >= rules.cap) {
        return jsonResponse({ ok: false, error: 'اكتملت الطاقة الاستيعابية لهذا اليوم، اختر يومًا آخر' });
      }
      if (
        activeOnDay.some(function (r) {
          return r.appointmentTime === timeStr;
        })
      ) {
        return jsonResponse({ ok: false, error: 'هذا الموعد محجوز بالفعل، اختر وقتًا آخر' });
      }
      const samePhoneCount = activeOnDay.filter(function (r) {
        return r.phone === phone;
      }).length;
      if (samePhoneCount >= 2) {
        return jsonResponse({ ok: false, error: 'لا يمكن تسجيل أكثر من حجزين لنفس الرقم في اليوم' });
      }

      const paymentProofUrl = saveBase64ToDriveFolder_(
        RECEIPTS_FOLDER_NAME,
        body.paymentProofBase64,
        body.paymentProofMime,
        id + '-' + (body.paymentProofName || 'receipt'),
        ['image/jpeg', 'image/png', 'image/webp'],
        3500000
      );

      const serviceTitle =
        visitType === 'followup'
          ? 'إعادة عرض'
          : sanitizeCell(body.serviceTitle || 'كشف عام ومتابعة أطفال');

      sheet.appendRow([
        id,
        formatDateTimeArabic(bookedAt),
        '—',
        childName,
        sanitizeCell(body.childAge || 'غير محدد'),
        parentName,
        "'" + phone,
        sanitizeCell(visitType === 'followup' ? 'followup' : body.serviceId || 'general-checkup'),
        serviceTitle,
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
        visitType === 'followup' ? 'إعادة عرض' : 'كشف جديد',
        '',
        ARRIVAL_TO_AR.waiting,
        '{}',
      ]);

      const codeObj = getOrIssuePatientCode_(phone, settings, body.patientCode);
      const queue = refreshQueueOrderColumn(sheet);
      const rows = readAllRows();
      const created = queue.find(function (q) {
        return q.id === id;
      });
      return jsonResponse({
        ok: true,
        entry: created,
        patientCode: codeObj.blocked ? '' : codeObj.code,
        patientCodeIsNew: codeObj.isNew,
        patientCodeBlocked: codeObj.blocked,
        bookings: rows.map(stripPublic),
        queue: computePriorityQueue(rows, true),
      });
    }

    if (action === 'create_followup') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const sourceId = String(body.sourceId || '');
      const dateStr = String(body.date || '');
      const timeStr = String(body.appointmentTime || '').slice(0, 5);
      const allowOverride = Boolean(body.allowOverride);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
        return jsonResponse({ ok: false, error: 'التاريخ أو الساعة غير صالحين' });
      }
      const rules = getDateRules_(dateStr, settings);
      if (rules.closed && !allowOverride) {
        return jsonResponse({ ok: false, error: 'اليوم المختار مغلق — فعّل تجاوز الطبيب إذا لزم الأمر.' });
      }
      const today = formatDateCell(new Date());
      if (dateStr < today) {
        return jsonResponse({ ok: false, error: 'لا يمكن تحديد إعادة عرض في تاريخ سابق.' });
      }

      const rows = readAllRows();
      const source = rows.find(function (r) {
        return r.id === sourceId && r.status !== 'cancelled';
      });
      if (!source) {
        return jsonResponse({ ok: false, error: 'اختر حالة مريض مسجلة أولًا.' });
      }

      const existing = rows.filter(function (r) {
        return r.date === dateStr && r.status !== 'cancelled';
      });
      if (existing.length >= rules.cap && !allowOverride) {
        return jsonResponse({
          ok: false,
          code: 'DAY_FULL',
          error: 'اليوم مكتمل (' + existing.length + '/' + rules.cap + '). يمكنك اختيار يوم آخر أو تفعيل استثناء الطبيب.',
        });
      }
      if (
        existing.some(function (r) {
          return r.appointmentTime === timeStr && r.status !== 'completed';
        }) &&
        !allowOverride
      ) {
        return jsonResponse({ ok: false, error: 'هذه الساعة محجوزة بالفعل، اختر ساعة أخرى.' });
      }

      const id = 'bk-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100);
      const followupFee =
        Number((settings.serviceFees && settings.serviceFees.followup) || 150) || 0;

      sheet.appendRow([
        id,
        formatDateTimeArabic(Date.now()),
        '—',
        source.childName,
        source.childAge,
        source.parentName,
        "'" + source.phone,
        'followup',
        'إعادة عرض',
        dateStr,
        timeStr,
        PRIORITY_TO_AR.followup,
        STATUS_TO_AR.confirmed,
        followupFee,
        PAY_METHOD_TO_AR.clinic,
        PAY_STATUS_TO_AR.unpaid_clinic,
        '',
        sanitizeCell(body.notes || 'إعادة عرض محددة من الطبيب'),
        0,
        'لا',
        '',
        '',
        '',
        'إعادة عرض',
        sourceId,
        ARRIVAL_TO_AR.waiting,
        '{}',
      ]);
      getOrIssuePatientCode_(source.phone, settings);
      SpreadsheetApp.flush();
      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripInternal),
        queue: queue,
      });
    }

    if (action === 'patient_checkin') {
      const id = String(body.id || '');
      const byStaff = Boolean(body.byStaff);
      if (byStaff && !isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) return jsonResponse({ ok: false, error: 'الحجز غير موجود' });

      const m = target.meta || {};
      const nowMs = Date.now();
      const wasLateAfterGrace = Boolean(m.graceUntil && nowMs > Number(m.graceUntil));
      const nextArrival = wasLateAfterGrace ? 'arrived_after_grace' : 'present';

      updateRowArrivalAndMeta_(sheet, target, nextArrival, {
        arrivedAt: nowMs,
        graceUntil: undefined,
      });
      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        arrivalStatus: nextArrival,
        bookings: byStaff ? updatedRows.map(stripInternal) : updatedRows.map(stripPublic),
        queue: computePriorityQueue(updatedRows, !byStaff),
      });
    }

    if (action === 'patient_skip_turn') {
      const id = String(body.id || '');
      const rows = readAllRows();
      const sorted = sortQueueRows_(rows);
      const targetIdx = sorted.findIndex(function (r) {
        return r.id === id;
      });
      if (targetIdx < 0) return jsonResponse({ ok: false, error: 'الحجز غير نشط حاليًا' });
      const target = sorted[targetIdx];
      if (target.status === 'in_room') {
        return jsonResponse({ ok: false, error: 'الطفل داخل غرفة الكشف حاليًا' });
      }
      const prevSkips = Number((target.meta && target.meta.skipCount) || 0);
      if (prevSkips >= 2) {
        return jsonResponse({ ok: false, error: 'تم الوصول للحد الأقصى لتخطي الدور (مرتين).' });
      }

      // Find next waiting patient on the same date to step directly behind them
      var nextOnDay = null;
      for (var i = targetIdx + 1; i < sorted.length; i++) {
        if (sorted[i].date === target.date) {
          nextOnDay = sorted[i];
          break;
        }
      }
      if (!nextOnDay) {
        return jsonResponse({ ok: false, error: 'أنت بالفعل في نهاية قائمة اليوم.' });
      }
      const nextKeys = getEffectiveSortKeys_(nextOnDay);
      const curKeys = getEffectiveSortKeys_(target);
      updateRowArrivalAndMeta_(sheet, target, 'skipped', {
        skipCount: prevSkips + 1,
        sortPriorityRank: Math.max(curKeys.priorityRank, nextKeys.priorityRank),
        sortMinutes: Math.max(curKeys.sortMinutes, nextKeys.sortMinutes),
        sortBookedAt: nextKeys.sortBookedAt + 5,
      });

      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripPublic),
        queue: computePriorityQueue(updatedRows, true),
      });
    }

    if (action === 'grant_grace') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const id = String(body.id || '');
      const minutes = Math.max(1, Math.min(60, Number(body.minutes) || 5));
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) return jsonResponse({ ok: false, error: 'الحجز غير موجود' });

      const graceUntil = Date.now() + minutes * 60000;
      updateRowArrivalAndMeta_(sheet, target, target.arrivalStatus, {
        graceUntil: graceUntil,
        graceMinutes: minutes,
      });
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        graceUntil: graceUntil,
        bookings: updatedRows.map(stripInternal),
        queue: computePriorityQueue(updatedRows, false),
      });
    }

    if (action === 'transfer_day') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const fromDate = String(body.fromDate || '').trim();
      const toDate = String(body.toDate || '').trim();
      const compressDay = Boolean(body.compressDay);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate) || fromDate === toDate) {
        return jsonResponse({ ok: false, error: 'تاريخ المصدر أو الوجهة غير صالح.' });
      }

      const rows = readAllRows();
      const moving = rows.filter(function (r) {
        return r.date === fromDate && r.status !== 'cancelled' && r.status !== 'completed';
      });
      if (moving.length === 0) {
        return jsonResponse({ ok: false, error: 'لا توجد حجوزات نشطة في هذا اليوم لنقلها.' });
      }
      const targetActive = rows.filter(function (r) {
        return r.date === toDate && r.status !== 'cancelled' && r.status !== 'completed';
      });

      const toRules = getDateRules_(toDate, settings);
      const totalCombined = targetActive.length + moving.length;
      if (totalCombined > toRules.cap && !compressDay) {
        return jsonResponse({
          ok: false,
          code: 'NEEDS_COMPRESSION',
          fromCount: moving.length,
          toCount: targetActive.length,
          dailyCap: toRules.cap,
          totalCombined: totalCombined,
          error:
            'سيصبح إجمالي اليوم ' +
            totalCombined +
            ' حالة (أعلى من السقف ' +
            toRules.cap +
            '). أكد خيار ضغط اليوم للمتابعة.',
        });
      }

      const takenSlots = {};
      targetActive.forEach(function (r) {
        takenSlots[r.appointmentTime] = true;
      });
      const baseSlots = getAllSlotsForDayOfWeek_(toRules.dayOfWeek);
      var extraMinutes = toRules.dayOfWeek === 4 ? 21 * 60 + 30 : 22 * 60;

      const movedReport = [];
      moving.forEach(function (r) {
        var assignedSlot = '';
        if (!takenSlots[r.appointmentTime] && baseSlots.indexOf(r.appointmentTime) >= 0) {
          assignedSlot = r.appointmentTime;
        } else {
          for (var s = 0; s < baseSlots.length; s++) {
            if (!takenSlots[baseSlots[s]]) {
              assignedSlot = baseSlots[s];
              break;
            }
          }
          if (!assignedSlot) {
            assignedSlot = minutesToTime(extraMinutes);
            extraMinutes += 15;
          }
        }
        takenSlots[assignedSlot] = true;

        sheet.getRange(r.rowIndex, 10).setValue(toDate);
        sheet.getRange(r.rowIndex, 11).setValue(assignedSlot);
        sheet.getRange(r.rowIndex, 13).setValue(STATUS_TO_AR.postponed);
        updateRowArrivalAndMeta_(sheet, r, r.arrivalStatus, {
          transferPendingConfirm: true,
          transferredFromDate: fromDate,
        });
        movedReport.push({
          id: r.id,
          childName: r.childName,
          parentName: r.parentName,
          phone: r.phone,
          newDate: toDate,
          newTime: assignedSlot,
        });
      });

      const nextOverrides = Object.assign({}, settings.dayOverrides || {});
      nextOverrides[fromDate] = { closed: true, reason: 'تم نقل الحجوزات لـ ' + toDate };
      nextOverrides[toDate] = {
        cap: Math.max(toRules.cap, totalCombined),
        compressed: totalCombined > toRules.cap,
        closed: false,
      };
      settings.dayOverrides = nextOverrides;
      writeSettingsToSheet(settings);

      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        movedCount: movedReport.length,
        movedList: movedReport,
        settings: sanitizePublicSettings_(settings),
        bookings: updatedRows.map(stripInternal),
        queue: queue,
      });
    }

    if (action === 'respond_transfer') {
      const id = String(body.id || '');
      const accept = Boolean(body.accept);
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) return jsonResponse({ ok: false, error: 'الحجز غير موجود' });

      if (accept) {
        sheet.getRange(target.rowIndex, 13).setValue(STATUS_TO_AR.confirmed);
        updateRowArrivalAndMeta_(sheet, target, target.arrivalStatus, {
          transferPendingConfirm: false,
        });
      } else {
        const newDate = String(body.newDate || '').trim();
        const newTime = String(body.newTime || '').trim().slice(0, 5);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || !/^\d{2}:\d{2}$/.test(newTime)) {
          return jsonResponse({ ok: false, error: 'يرجى اختيار تاريخ وساعة صالحة.' });
        }
        const rules = getDateRules_(newDate, settings);
        if (rules.closed) return jsonResponse({ ok: false, error: 'هذا اليوم غير متاح.' });
        const conflict = rows.some(function (r) {
          return (
            r.id !== id &&
            r.date === newDate &&
            r.appointmentTime === newTime &&
            r.status !== 'cancelled' &&
            r.status !== 'completed'
          );
        });
        if (conflict) return jsonResponse({ ok: false, error: 'هذه الساعة محجوزة بالفعل.' });
        sheet.getRange(target.rowIndex, 10).setValue(newDate);
        sheet.getRange(target.rowIndex, 11).setValue(newTime);
        sheet.getRange(target.rowIndex, 13).setValue(STATUS_TO_AR.confirmed);
        updateRowArrivalAndMeta_(sheet, target, target.arrivalStatus, {
          transferPendingConfirm: false,
          transferredFromDate: undefined,
        });
      }

      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripPublic),
        queue: computePriorityQueue(updatedRows, true),
      });
    }

    if (action === 'submit_feedback') {
      const phone = normalizePhone(body.phone);
      const verification = verifyPatientCode_(phone, body.patientCode);
      if (!verification.ok) {
        return jsonResponse({ ok: false, error: verification.error });
      }
      const bookingId = String(body.bookingId || '');
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === bookingId && r.phone === phone;
      });
      if (!target) return jsonResponse({ ok: false, error: 'الحجز غير مطابق لرقم الهاتف.' });

      const fbId = 'fb-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100);
      const photoUrl = saveBase64ToDriveFolder_(
        FOLLOWUP_MEDIA_FOLDER_NAME,
        body.photoBase64,
        body.photoMime,
        fbId + '-photo',
        ['image/jpeg', 'image/png', 'image/webp'],
        3500000
      );
      const audioUrl = saveBase64ToDriveFolder_(
        FOLLOWUP_MEDIA_FOLDER_NAME,
        body.audioBase64,
        body.audioMime,
        fbId + '-voice',
        ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav'],
        4500000
      );

      const impKey = String(body.improvementStatus || '').trim();
      const impAr = IMPROVEMENT_TO_AR[impKey] || '';
      const ratingNum = Number(body.rating);
      const safeRating = ratingNum >= 1 && ratingNum <= 5 ? ratingNum : '';

      const fSheet = getFollowupsSheet();
      fSheet.appendRow([
        fbId,
        bookingId,
        "'" + phone,
        target.childName,
        target.parentName,
        target.serviceTitle,
        formatDateTimeArabic(Date.now()),
        impAr,
        sanitizeCell(body.followupNote || ''),
        photoUrl,
        audioUrl,
        safeRating,
        sanitizeCell(body.reviewComment || ''),
        '',
        'لا',
      ]);

      const feedbacks = readAllFeedbacks_().filter(function (f) {
        return f.phone === phone;
      });
      return jsonResponse({ ok: true, feedbacks: feedbacks });
    }

    if (action === 'admin_reply_feedback') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const feedbackId = String(body.feedbackId || '');
      const replyText = sanitizeCell(body.doctorReply || '');
      const fSheet = getFollowupsSheet();
      const allFb = readAllFeedbacks_();
      const target = allFb.find(function (f) {
        return f.id === feedbackId;
      });
      if (!target) return jsonResponse({ ok: false, error: 'السجل غير موجود' });
      fSheet.getRange(target.rowIndex, 14).setValue(replyText);
      return jsonResponse({ ok: true, feedbacks: readAllFeedbacks_() });
    }

    if (action === 'toggle_honor_review') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const feedbackId = String(body.feedbackId || '');
      const show = Boolean(body.showOnHonorBoard);
      const fSheet = getFollowupsSheet();
      const allFb = readAllFeedbacks_();
      const target = allFb.find(function (f) {
        return f.id === feedbackId;
      });
      if (!target) return jsonResponse({ ok: false, error: 'التقييم غير موجود' });
      fSheet.getRange(target.rowIndex, 15).setValue(show ? 'نعم' : 'لا');
      const updatedFb = readAllFeedbacks_();
      const updatedSettings = syncHonorReviewsInSettings_(settings, updatedFb);
      return jsonResponse({
        ok: true,
        feedbacks: updatedFb,
        settings: sanitizePublicSettings_(updatedSettings),
      });
    }

    if (action === 'toggle_patient_code') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const phone = normalizePhone(body.phone || '');
      const blocked = Boolean(body.blocked);
      const cSheet = getPatientCodesSheet();
      const list = listPatientCodes_();
      const target = list.find(function (c) {
        return c.phone === phone;
      });
      if (!target) return jsonResponse({ ok: false, error: 'لا يوجد كود لهذا الرقم' });
      cSheet.getRange(target.rowIndex, 5).setValue(blocked ? 'موقوف' : 'نشط');
      return jsonResponse({ ok: true, patientCodes: listPatientCodes_() });
    }

    if (action === 'update_payment') {
      if (!isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const id = String(body.id || '');
      const nextPayStatus =
        ALLOWED_PAYMENT_STATUSES.indexOf(body.paymentStatus) >= 0 ? body.paymentStatus : 'paid';
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) return jsonResponse({ ok: false, error: 'الحجز غير موجود' });
      sheet.getRange(target.rowIndex, 16).setValue(PAY_STATUS_TO_AR[nextPayStatus]);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: updatedRows.map(stripInternal),
        queue: computePriorityQueue(updatedRows, false),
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
      if (!target) return jsonResponse({ ok: false, error: 'الحجز غير موجود' });
      const nextTime = shiftTime(target.appointmentTime, delta);
      sheet.getRange(target.rowIndex, 11).setValue(nextTime);
      sheet.getRange(target.rowIndex, 13).setValue(STATUS_TO_AR.postponed);
      sheet.getRange(target.rowIndex, 19).setValue(target.postponeCount + 1);
      sheet.getRange(target.rowIndex, 20).setValue('لا');
      updateRowArrivalAndMeta_(sheet, target, target.arrivalStatus, {
        sortMinutes: timeToMinutes(nextTime),
      });

      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      return jsonResponse({
        ok: true,
        bookings: isDoctorPinValid_(body.pin)
          ? updatedRows.map(stripInternal)
          : updatedRows.map(stripPublic),
        queue: computePriorityQueue(updatedRows, !isDoctorPinValid_(body.pin)),
      });
    }

    if (action === 'cancel' || action === 'completed' || action === 'in_room') {
      const isStaffAction = action === 'completed' || action === 'in_room';
      if (isStaffAction && !isDoctorPinValid_(body.pin)) {
        return jsonResponse({ ok: false, error: 'رمز دخول الطبيب غير صحيح.' });
      }
      const id = String(body.id || '');
      const rows = readAllRows();
      const target = rows.find(function (r) {
        return r.id === id;
      });
      if (!target) return jsonResponse({ ok: false, error: 'الحجز غير موجود' });
      const nowFormatted = formatDateTimeArabic(Date.now());
      if (action === 'in_room') {
        rows.forEach(function (r) {
          if (r.status === 'in_room' && r.id !== id) {
            sheet.getRange(r.rowIndex, 13).setValue(STATUS_TO_AR.completed);
            sheet.getRange(r.rowIndex, 23).setValue(nowFormatted);
          }
        });
        sheet.getRange(target.rowIndex, 22).setValue(nowFormatted);
        updateRowArrivalAndMeta_(sheet, target, target.arrivalStatus, { graceUntil: undefined });
      }
      if (action === 'completed') {
        sheet.getRange(target.rowIndex, 23).setValue(nowFormatted);
      }
      const nextStatus = action === 'cancel' ? 'cancelled' : action;
      sheet.getRange(target.rowIndex, 13).setValue(STATUS_TO_AR[nextStatus]);

      const queue = refreshQueueOrderColumn(sheet);
      const updatedRows = readAllRows();
      const staff = isDoctorPinValid_(body.pin);
      return jsonResponse({
        ok: true,
        bookings: staff ? updatedRows.map(stripInternal) : updatedRows.map(stripPublic),
        queue: computePriorityQueue(updatedRows, !staff),
      });
    }

    return jsonResponse({ ok: false, error: 'إجراء غير معروف' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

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
