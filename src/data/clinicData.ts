import {
  ArrivalStatus,
  Booking,
  BookingStatus,
  ClinicAnnouncement,
  ClinicSettings,
  CommonIllnessItem,
  EmergencyGuideItem,
  ImprovementStatus,
  PaymentMethod,
  PaymentStatus,
  PriorityLevel,
  QueueEntry,
  ServiceItem,
  WeeklyScheduleItem,
} from '../types/clinic';
import heroClinicImg from '../assets/images/hero_pediatric_clinic_1797995079548.jpg';
import newbornCareImg from '../assets/images/service_newborn_care_1797995078849.jpg';
import vaccinationsImg from '../assets/images/service_vaccinations_1797995079832.jpg';
import growthCheckupImg from '../assets/images/service_growth_checkup_1797995078922.jpg';
import galleryWaitingImg from '../assets/images/gallery_waiting_lounge.jpg';
import galleryFriendlyCheckupImg from '../assets/images/gallery_friendly_checkup.jpg';

export const CLINIC_IMAGES = {
  heroClinic: heroClinicImg,
  newbornCare: newbornCareImg,
  vaccinations: vaccinationsImg,
  growthCheckup: growthCheckupImg,
  galleryWaiting: galleryWaitingImg,
  galleryCheckup: galleryFriendlyCheckupImg,
};

export const CLINIC_GALLERY = [
  {
    id: 'gal-1',
    title: 'استقبال دافئ وابتسامة قبل الكشف',
    subtitle: 'بيئة هادئة تكسر رهبة الطفل من العيادة منذ اللحظة الأولى',
    badge: 'غرفة الكشف',
    image: galleryFriendlyCheckupImg,
  },
  {
    id: 'gal-2',
    title: 'صالة انتظار آمنة وركن ألعاب للأطفال',
    subtitle: 'مصممة لراحة الأهل والأطفال مع دخول منظم بأولوية الحجز',
    badge: 'صالة الانتظار',
    image: galleryWaitingImg,
  },
  {
    id: 'gal-3',
    title: 'فحص شامل ومحبب لكل الأعمار',
    subtitle: 'متابعة دقيقة للحرارة والصدر والأذن مع شرح مبسط لولي الأمر',
    badge: 'كشف عام',
    image: heroClinicImg,
  },
  {
    id: 'gal-4',
    title: 'رعاية خاصة لحديثي الولادة',
    subtitle: 'فحص الصفراء والرضاعة والوزن بعناية كاملة منذ اليوم الأول',
    badge: 'حديثو الولادة',
    image: newbornCareImg,
  },
  {
    id: 'gal-5',
    title: 'قياس النمو ومنحنيات الطول والوزن',
    subtitle: 'متابعة منتظمة لنمو طفلك البدني والحركي في كل مرحلة',
    badge: 'متابعة النمو',
    image: growthCheckupImg,
  },
  {
    id: 'gal-6',
    title: 'تطعيمات بدون قلق',
    subtitle: 'تجربة لطيفة وتشجيع للطفل مع تذكير بمواعيد الجرعات القادمة',
    badge: 'التطعيمات',
    image: vaccinationsImg,
  },
];

export const DEFAULT_REMINDER_AUDIO_URL = `${import.meta.env.BASE_URL}assets/sounds/02_reminder_1_hour.mp3`;

export const CLINIC_INFO = {
  brandShort: 'عيادة د. رضوان',
  doctorFullName: 'د. رضوان السيد رضوان',
  specialty: 'استشاري طب الأطفال وحديثي الولادة',
  whatsappDisplay: '0100 555 2480',
  whatsappE164: '201005552480',
  hoursSummary: 'السبت إلى الخميس · 4:00 مساءً حتى 10:00 مساءً',
  addressPlaceholder: 'نجع حمادي · شارع بورسعيد · محافظة قنا',
  googleMapsUrl:
    'https://www.google.com/maps/place/%D8%B9%D9%8A%D8%A7%D8%AF%D8%A9+%D8%A7%D9%84%D8%AF%D9%83%D8%AA%D9%88%D8%B1+%D8%B1%D8%B6%D9%88%D8%A7%D9%86+%D9%84%D8%B7%D8%A8+%D8%A7%D9%84%D8%A3%D8%B7%D9%81%D8%A7%D9%84%E2%80%AD/@26.0451551,32.2427609,817m/data=!3m2!1e3!4b1!4m6!3m5!1s0x1448d1324c81084d:0xd785310575540c32!8m2!3d26.0451551!4d32.2427609!16s%2Fg%2F11_2llltck!5m1!1e1?hl=en&entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D',
  googleMapsDirectionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=26.0451551,32.2427609',
  mapEmbedUrl:
    'https://maps.google.com/maps?q=%D8%B9%D9%8A%D8%A7%D8%AF%D8%A9+%D8%A7%D9%84%D8%AF%D9%83%D8%AA%D9%88%D8%B1+%D8%B1%D8%B6%D9%88%D8%A7%D9%86+%D9%84%D8%B7%D8%A8+%D8%A7%D9%84%D8%A3%D8%B7%D9%81%D8%A7%D9%84&ll=26.0451551,32.2427609&z=17&output=embed&hl=ar',
  emergencyHotline: '123',
  voiceReminderScript:
    'أهلاً بحضرتك من عيادة الدكتور رضوان السيد رضوان لطب الأطفال. حبينا نفكر حضرتك إنه متبقي ساعة واحدة بس على ميعاد كشف بطلنا الصغير. من فضلك استعد بهدوء، ويا ريت تشرفنا قبل ميعادك بخمس دقايق علشان يدخل في دوره براحة ومن غير أي انتظار. نتمنالكم دوام الصحة والسعادة، ونورتونا دايماً.',
};

export const TIME_SLOTS = [
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
];

export const DEFAULT_SERVICE_FEES: Record<string, number> = {
  'general-checkup': 350,
  'newborn-care': 400,
  vaccinations: 250,
  'growth-tracking': 300,
  nutrition: 320,
  'urgent-consult': 420,
  followup: 150,
};

export const ARRIVAL_STATUS_LABEL: Record<ArrivalStatus, string> = {
  waiting: 'في الطريق',
  present: 'حاضر في العيادة',
  skipped: 'تخطى دوره',
  arrived_after_grace: 'حضر بعد المهلة',
};

export const IMPROVEMENT_STATUS_LABEL: Record<ImprovementStatus, string> = {
  improved: 'تحسن الطفل',
  no_change: 'لا يوجد تغيير',
  worsened: 'ساءت الحالة / صعوبة في الدواء',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  clinic: 'الدفع في العيادة',
  vodafone_cash: 'فودافون كاش',
  orange_cash: 'أورانج كاش',
  etisalat_cash: 'اتصالات كاش',
  instapay: 'إنستاباي (InstaPay)',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid_clinic: 'في العيادة',
  pending_verification: 'قيد المراجعة',
  paid: 'مدفوع ومؤكد',
};

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  confirmed: 'مؤكد',
  postponed: 'مؤجل',
  in_room: 'داخل الكشف',
  completed: 'تم الكشف',
  cancelled: 'ملغي',
};

export const DEFAULT_SETTINGS: ClinicSettings = {
  bookingOpen: true,
  dailyCap: 25,
  maxAdvanceDays: 14,
  codeExpiryDays: 30,
  followupDurationMinutes: 12,
  // Demo reception PIN — verified on server in production
  staffPin: '1234',
  showPrices: true,
  serviceFees: { ...DEFAULT_SERVICE_FEES },
  paymentEnabled: true,
  vodafoneCashNumber: '0100 555 2480',
  orangeCashNumber: '0120 555 2480',
  etisalatCashNumber: '0110 555 2480',
  instapayHandle: 'dr.radwan@instapay',
  dayOverrides: {},
  announcements: null,
  honorReviews: [],
};

export function getServiceFee(serviceId: string, settings?: ClinicSettings): number {
  const override = settings?.serviceFees?.[serviceId];
  if (typeof override === 'number' && !Number.isNaN(override) && override >= 0) {
    return override;
  }
  const srv = SERVICES.find((s) => s.id === serviceId);
  return srv?.feeEgp ?? DEFAULT_SERVICE_FEES[serviceId] ?? 0;
}

export const WEEKLY_SCHEDULE: WeeklyScheduleItem[] = [
  { dayIndex: 6, dayName: 'السبت', hours: '4:00 م – 10:00 م', note: 'كشوفات ومتابعة' },
  { dayIndex: 0, dayName: 'الأحد', hours: '4:00 م – 10:00 م', note: 'كشوفات وتطعيمات' },
  { dayIndex: 1, dayName: 'الاثنين', hours: '4:00 م – 10:00 م', note: 'كشوفات وحديثي الولادة' },
  { dayIndex: 2, dayName: 'الثلاثاء', hours: '4:00 م – 10:00 م', note: 'كشوفات ومتابعة نمو' },
  { dayIndex: 3, dayName: 'الأربعاء', hours: '4:00 م – 10:00 م', note: 'كشوفات وتطعيمات' },
  { dayIndex: 4, dayName: 'الخميس', hours: '4:00 م – 9:30 م', note: 'كشوفات واستشارات' },
  { dayIndex: 5, dayName: 'الجمعة', hours: 'إجازة أسبوعية', isClosed: true, note: 'للحالات الطارئة يرجى التوجه للطوارئ' },
];

export const DEFAULT_ANNOUNCEMENTS: ClinicAnnouncement[] = [
  {
    id: 'ann-1',
    title: 'توفر تطعيمات الموسم الإضافية',
    body: 'تتوفر الآن بالعيادة جميع جرعات التطعيمات الإضافية ومتابعة جدول التطعيمات من عمر شهرين.',
    dateLabel: 'تحديث اليوم',
    category: 'vaccine',
  },
  {
    id: 'ann-2',
    title: 'تذكير هام بشأن الحضور المبكر',
    body: 'يرجى الحضور قبل الموعد بـ 5 دقائق لضمان دخول طفلك في دوره دون أي انتظار، وتصلك رسالة صوتية قبل الموعد بساعة.',
    dateLabel: 'إشعار العيادة',
    category: 'notice',
  },
  {
    id: 'ann-3',
    title: 'مواعيد العيادة المسائية مستمرة',
    body: 'نستقبل أطفالكم يوميًا من السبت إلى الخميس من 4:00 مساءً حتى 10:00 مساءً بأولوية الحجز.',
    dateLabel: 'مواعيد العمل',
    category: 'hours',
  },
];

export const EMERGENCY_SIGNS: EmergencyGuideItem[] = [
  {
    id: 'em-breathing',
    title: 'صعوبة التنفس',
    summary: 'ضيق التنفس يتصاعد سريعًا عند الأطفال وهو دائمًا الأولوية القصوى.',
    signs: [
      'ازرقاق أو رمادية حول الشفتين أو اللسان أو أطراف الأصابع.',
      'انسحاب الجلد والعضلات للداخل بين الأضلاع أو أسفل الرقبة مع كل نفس.',
      'تنفس سريع جدًا أو صوت حشرجة أو أزيز حاد أو توقف لحظي في النفس.',
      'عدم قدرة الطفل على الكلام أو الرضاعة أو البكاء بسبب ضيق النفس.',
    ],
    actionText: 'توجّه لأقرب قسم طوارئ فورًا أو اتصل بالإسعاف.',
  },
  {
    id: 'em-fever',
    title: 'علامات الخطر مع الحرارة',
    summary: 'درجة خطورة الحرارة تعتمد بشكل كبير على عمر الطفل والأعراض المصاحبة.',
    signs: [
      'أي رضيع أقل من 3 شهور حرارته 38°م أو أعلى (حالة طوارئ فورية).',
      'حرارة تتجاوز 40°م وتستمر أو حرارة تمتد لأكثر من 3 أيام متواصلة.',
      'تيبّس في الرقبة أو صداع شديد أو طفح جلدي بنفسجي لا يختفي بالضغط.',
      'تشنجات حرارية أو خمول شديد وصعوبة في إيقاظ الطفل.',
    ],
    actionText: 'لا تنتظر للصباح — راجع الطوارئ أو الطبيب فورًا.',
  },
  {
    id: 'em-dehydration',
    title: 'علامات الجفاف الشديد',
    summary: 'يفقد الأطفال السوائل بسرعة مع القيء المستمر أو الإسهال أو الحرارة العالية.',
    signs: [
      'للرضع: أقل من 4 حفاضات مبللة خلال 24 ساعة أو جفاف الحفاض لساعات طويلة.',
      'بكاء بدون دموع مع جفاف وتشقق واضح في الفم والشفتين.',
      'انخفاض اليافوخ (الجزء اللين أعلى رأس الرضيع).',
      'رفض تام للسوائل أو قيء مستمر يمنع إبقاء أي سائل في المعدة.',
    ],
    actionText: 'راجع الطوارئ فورًا لتعويض السوائل بأمان تحت إشراف طبي.',
  },
  {
    id: 'em-neuro',
    title: 'تغيّر الوعي أو الحساسية الشديدة',
    summary: 'أعراض تستدعي تدخلًا طبيًا فوريًا دون أي تأخير.',
    signs: [
      'تورم مفاجئ في الوجه أو الشفتين أو اللسان مع صعوبة في التنفس.',
      'تشنج يحدث لأول مرة أو تشنج يستمر أكثر من 5 دقائق.',
      'إغماء أو تشوش ذهني أو هبوط مفاجئ وحاد في النشاط.',
      'إصابة قوية في الرأس أو نزيف لا يتوقف أو حروق شديدة.',
    ],
    actionText: 'اتصل بالإسعاف (123) وتوجّه فورًا إلى أقرب مستشفى.',
  },
];

export const COMMON_ILLNESSES: CommonIllnessItem[] = [
  {
    id: 'ill-fever',
    title: 'ارتفاع الحرارة',
    homeCare: [
      'راقب نشاط الطفل وراحته وليس الرقم فقط؛ إذا كان يلعب ويشرب طبيعيًا فالوضع مطمئن غالبًا.',
      'أكثر من السوائل الدافئة أو الرضاعة الطبيعية لمنع الجفاف.',
      'استخدم خافض حرارة مناسب للعمر والوزن الفعلي للطفل (باراسيتامول بعد 3 شهور أو إيبوبروفين بعد 6 شهور حسب إرشاد الطبيب).',
    ],
    avoidList: [
      'يُمنع تمامًا إعطاء الأسبرين للأطفال.',
      'تجنّب الكمادات بالماء المثلج أو الكحول لأنها تسبب رعشة وترفع الحرارة الداخلية.',
    ],
    seeDoctorWhen: 'إذا كان الرضيع أقل من 3 شهور، أو استمرت الحرارة أكثر من 3 أيام أو تجاوزت 40°م.',
  },
  {
    id: 'ill-cough',
    title: 'الكحة ونزلات البرد',
    homeCare: [
      'استخدم نقط أو بخاخ محلول ملحي للأنف مع شفاط الأنف بلطف قبل الرضاعة والنوم.',
      'شغّل مرطب هواء بارد في الغرفة لتخفيف الكحة الجافة وانسداد الصدر.',
      'قدّم سوائل دافئة ومريحة للحلق (العسل مسموح فقط بعد عمر سنة كاملة).',
    ],
    avoidList: [
      'يُمنع إعطاء العسل للرضع أقل من سنة واحدة.',
      'لا يُنصح بأدوية الكحة والبرد المتعددة بدون وصفة طبية للأطفال الصغار.',
      'المضاد الحيوي لا يعالج نزلات البرد الفيروسية.',
    ],
    seeDoctorWhen: 'عند صعوبة أو سرعة التنفس، صوت أزيز، أو استمرار الكحة لأكثر من أسبوعين.',
  },
  {
    id: 'ill-ear',
    title: 'ألم الأذن',
    homeCare: [
      'استخدم مسكنًا مناسبًا للوزن والعمر لتهدئة الألم مؤقتًا.',
      'ضع كمادة قماش دافئة وجافة على الأذن الخارجية للشعور بالراحة.',
    ],
    avoidList: [
      'تجنّب وضع أي قطرات أو زيوت داخل الأذن دون فحص الطبيب لطبلة الأذن.',
    ],
    seeDoctorWhen: 'إذا استمر الألم أكثر من يومين أو خرج أي سائل/صديد من الأذن أو صاحبته حرارة عالية.',
  },
  {
    id: 'ill-diarrhea',
    title: 'الإسهال البسيط',
    homeCare: [
      'قدّم رشفات صغيرة ومتكررة من محلول معالجة الجفاف (ORS) لتعويض الأملاح والسوائل.',
      'استمر في الرضاعة الطبيعية أو الصناعية بشكل طبيعي وقدّم أكلًا خفيفًا (أرز، موز، بطاطس مسلوقة، زبادي).',
      'استخدم كريم حاجز (أكسيد الزنك) بوفرة مع كل تغيير حفاض لمنع التسلخات.',
    ],
    avoidList: [
      'تجنّب العصائر السكرية والمشروبات الغازية لأنها تزيد الإسهال.',
    ],
    seeDoctorWhen: 'عند ظهور علامات جفاف، دم أو مخاط في البراز، أو حرارة مرتفعة ومغص شديد.',
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'general-checkup',
    orderLabel: '01',
    title: 'كشف عام ومتابعة أطفال',
    shortDesc: 'فحص شامل للحرارة، الصدر، الأذن، والحلق مع خطة علاج واضحة وبسيطة للأهل.',
    durationMinutes: 20,
    feeEgp: 350,
    image: heroClinicImg,
    accentBg: '#E6F7F5',
    accentColor: '#0D9488',
    illustrationKey: 'checkup',
    featured: true,
  },
  {
    id: 'newborn-care',
    orderLabel: '02',
    title: 'رعاية حديثي الولادة',
    shortDesc: 'متابعة الصفراء، الوزن، الرضاعة الطبيعية، وفحص العلامات الحيوية منذ اليوم الأول.',
    durationMinutes: 25,
    feeEgp: 400,
    image: newbornCareImg,
    accentBg: '#FFF1E8',
    accentColor: '#F97316',
    illustrationKey: 'newborn',
  },
  {
    id: 'vaccinations',
    orderLabel: '03',
    title: 'التطعيمات الإضافية والمتابعة',
    shortDesc: 'تجهيز جدول التطعيمات الخاصة بطفلك مع متابعة لطيفة وتذكير قبل كل جرعة.',
    durationMinutes: 15,
    feeEgp: 250,
    image: vaccinationsImg,
    accentBg: '#EAF4FF',
    accentColor: '#0284C7',
    illustrationKey: 'vaccine',
  },
  {
    id: 'growth-tracking',
    orderLabel: '04',
    title: 'متابعة النمو والطول والوزن',
    shortDesc: 'قياس منحنيات النمو العالمية بدقة لمتابعة تطور طفلك الجسدي والحركي.',
    durationMinutes: 20,
    feeEgp: 300,
    image: growthCheckupImg,
    accentBg: '#FFF9E6',
    accentColor: '#D97706',
    illustrationKey: 'growth',
  },
  {
    id: 'nutrition',
    orderLabel: '05',
    title: 'تغذية الأطفال والمناعة',
    shortDesc: 'برنامج غذائي متوازن يناسب عمر طفلك لمعالجة الأنيميا وفقدان الشهية ورفع المناعة.',
    durationMinutes: 25,
    feeEgp: 320,
    accentBg: '#EEF7EE',
    accentColor: '#15803D',
    illustrationKey: 'nutrition',
  },
  {
    id: 'urgent-consult',
    orderLabel: '06',
    title: 'حالة مستعجلة وسخونية',
    shortDesc: 'أولوية قصوى في ترتيب الحجز لحالات ارتفاع الحرارة أو ضيق التنفس المفاجئ.',
    durationMinutes: 20,
    feeEgp: 420,
    accentBg: '#FFEFEF',
    accentColor: '#DC2626',
    illustrationKey: 'emergency',
  },
];

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; rank: number; textColor: string; subtleBg: string; hint: string }
> = {
  urgent: {
    label: 'أولوية عاجلة',
    rank: 0,
    textColor: '#B91C1C',
    subtleBg: '#FEF2F2',
    hint: 'يدخل أولًا قبل الحجوزات العادية',
  },
  standard: {
    label: 'أولوية الحجز',
    rank: 1,
    textColor: '#0F766E',
    subtleBg: '#F0FDFA',
    hint: 'حسب أسبقية تسجيل الموعد',
  },
  followup: {
    label: 'استشارة ومتابعة',
    rank: 2,
    textColor: '#0369A1',
    subtleBg: '#F0F9FF',
    hint: 'مراجعة تحاليل أو متابعة حالة',
  },
};

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isClinicOpenNow(): { isOpen: boolean; label: string } {
  const now = new Date();
  const day = now.getDay(); // 5 = Friday
  if (day === 5) {
    return { isOpen: false, label: 'مغلق اليوم (الجمعة إجازة أسبوعية)' };
  }
  const mins = now.getHours() * 60 + now.getMinutes();
  const closeMins = day === 4 ? 21 * 60 + 30 : 22 * 60;
  if (mins >= 16 * 60 && mins <= closeMins) {
    return { isOpen: true, label: 'مفتوح الآن لاستقبال الحالات' };
  }
  if (mins < 16 * 60) {
    return { isOpen: false, label: 'يفتح اليوم الساعة 4:00 مساءً' };
  }
  return { isOpen: false, label: 'انتهت مواعيد اليوم · نفتح غدًا 4:00 م' };
}

export function isDateFriday(isoDate: string): boolean {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return false;
  return new Date(y, m - 1, d).getDay() === 5;
}

export function getWorkingHoursForDate(isoDate: string): {
  isClosed: boolean;
  openMinutes: number;
  lastSlotMinutes: number;
  closeMinutes: number;
  slots: string[];
} {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) {
    return {
      isClosed: false,
      openMinutes: 16 * 60,
      lastSlotMinutes: 21 * 60 + 30,
      closeMinutes: 22 * 60,
      slots: TIME_SLOTS,
    };
  }
  const day = new Date(y, m - 1, d).getDay();
  if (day === 5) {
    return { isClosed: true, openMinutes: 0, lastSlotMinutes: 0, closeMinutes: 0, slots: [] };
  }
  // Thursday closes at 21:30 (last booking slot 21:00)
  const isThursday = day === 4;
  const closeMinutes = isThursday ? 21 * 60 + 30 : 22 * 60;
  const lastSlotMinutes = isThursday ? 21 * 60 : 21 * 60 + 30;
  const slots = TIME_SLOTS.filter((slot) => timeToMinutes(slot) <= lastSlotMinutes);
  return {
    isClosed: false,
    openMinutes: 16 * 60,
    lastSlotMinutes,
    closeMinutes,
    slots,
  };
}

export function isSlotPastForToday(isoDate: string, slot: string): boolean {
  if (isoDate !== getTodayIso()) return false;
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  // Require at least 10 minutes buffer before a slot starts
  return timeToMinutes(slot) <= nowMinutes + 10;
}

export function isDatePast(isoDate: string): boolean {
  return isoDate < getTodayIso();
}

export function getNextOpenDateIso(fromIso?: string): string {
  const baseStr = fromIso || getTodayIso();
  const [y, m, d] = baseStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  for (let i = 0; i < 7; i++) {
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
    const info = getWorkingHoursForDate(iso);
    const hasOpenSlot = !info.isClosed && info.slots.some((s) => !isSlotPastForToday(iso, s));
    if (hasOpenSlot) return iso;
    dt.setDate(dt.getDate() + 1);
  }
  return getTodayIso();
}

export function getRemainingTimeArabic(isoDate: string, hhmm: string): {
  diffMinutes: number;
  text: string;
  spokenSentence: string;
} {
  const [y, m, d] = (isoDate || getTodayIso()).split('-').map(Number);
  const [h, min] = hhmm.split(':').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, h || 17, min || 0, 0);
  const now = new Date();
  const diffMinutes = Math.round((target.getTime() - now.getTime()) / 60000);

  if (diffMinutes <= 0) {
    return {
      diffMinutes,
      text: 'حان موعد الكشف أو مر وقته',
      spokenSentence:
        'أهلاً بحضرتك من عيادة الدكتور رضوان السيد رضوان لطب الأطفال. موعد كشف بطلنا الصغير الآن أو أوشك على البدء، يرجى التوجه للاستقبال فور وصولك.',
    };
  }
  if (diffMinutes <= 65 && diffMinutes >= 50) {
    return {
      diffMinutes,
      text: 'متبقي ساعة واحدة تقريبًا',
      spokenSentence: CLINIC_INFO.voiceReminderScript,
    };
  }
  const hours = Math.floor(diffMinutes / 60);
  const remMins = diffMinutes % 60;
  let timePhrase = '';
  if (hours === 0) {
    timePhrase = `${remMins} دقيقة`;
  } else if (hours === 1) {
    timePhrase = remMins > 0 ? `ساعة و${remMins} دقيقة` : 'ساعة واحدة';
  } else if (hours === 2) {
    timePhrase = remMins > 0 ? `ساعتان و${remMins} دقيقة` : 'ساعتين';
  } else {
    timePhrase = remMins > 0 ? `${hours} ساعات و${remMins} دقيقة` : `${hours} ساعات`;
  }
  return {
    diffMinutes,
    text: `متبقي ${timePhrase}`,
    spokenSentence: `أهلاً بحضرتك من عيادة الدكتور رضوان السيد رضوان لطب الأطفال. حبينا نفكر حضرتك إنه متبقي ${timePhrase} على ميعاد كشف بطلنا الصغير الساعة ${formatTimeArabic(hhmm)}. من فضلك استعد بهدوء، ويا ريت تشرفنا قبل ميعادك بخمس دقايق علشان يدخل في دوره براحة ومن غير أي انتظار.`,
  };
}

export function exportBookingsToCsv(bookings: Booking[]): void {
  const headers = [
    'كود العميل',
    'ساعة التسجيل',
    'اسم الطفل',
    'عمر الطفل',
    'اسم ولي الأمر',
    'رقم الهاتف',
    'نوع الخدمة',
    'تاريخ الكشف',
    'وقت الكشف',
    'الأولوية',
    'حالة الحجز',
    'سعر الكشف (جنيه)',
    'طريقة الدفع',
    'حالة الدفع',
    'رقم مرجع التحويل',
    'رابط إثبات الدفع',
    'وقت الدخول',
    'وقت الانتهاء',
    'عدد مرات التأجيل',
    'ملاحظات',
  ];
  const escape = (val: unknown) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const formatRegistered = (ts?: number) => {
    if (!ts) return '';
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  };
  const rows = bookings.map((b) => [
    b.id,
    formatRegistered(b.bookedAt),
    b.childName,
    b.childAge,
    b.parentName,
    `'${b.phone}`,
    b.serviceTitle,
    b.date,
    formatTimeArabic(b.appointmentTime),
    PRIORITY_META[b.priority]?.label || b.priority,
    BOOKING_STATUS_LABEL[b.status] || b.status,
    b.feeEgp ?? getServiceFee(b.serviceId),
    PAYMENT_METHOD_LABEL[b.paymentMethod || 'clinic'],
    PAYMENT_STATUS_LABEL[b.paymentStatus || 'unpaid_clinic'],
    b.paymentRef || '',
    b.paymentProofUrl || (b.paymentProofDataUrl ? 'مرفق محليًا' : ''),
    formatRegistered(b.enteredAt),
    formatRegistered(b.completedAt),
    b.postponeCount ?? 0,
    b.notes || '',
  ]);
  // Add UTF-8 BOM so Microsoft Excel displays Arabic cleanly without garbled text
  const csv =
    '\uFEFF' +
    [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `حجوزات-عيادة-د-رضوان-${getTodayIso()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function createInitialBookings(): Booking[] {
  const today = getTodayIso();
  const base = Date.now() - 1000 * 60 * 90;
  return [
    {
      id: 'bk-101',
      childName: 'يوسف محمد علي',
      childAge: '3 سنوات',
      parentName: 'محمد علي حسن',
      phone: '01012345678',
      serviceId: 'general-checkup',
      serviceTitle: 'كشف عام ومتابعة أطفال',
      date: today,
      appointmentTime: '17:00',
      priority: 'standard',
      bookedAt: base,
      status: 'confirmed',
      notes: 'كحة خفيفة منذ يومين بدون ارتفاع حرارة',
      postponeCount: 0,
      feeEgp: 350,
      paymentMethod: 'clinic',
      paymentStatus: 'unpaid_clinic',
    },
    {
      id: 'bk-102',
      childName: 'ليان أحمد محمود',
      childAge: '8 شهور',
      parentName: 'سارة إبراهيم',
      phone: '01198765432',
      serviceId: 'urgent-consult',
      serviceTitle: 'حالة مستعجلة وسخونية',
      date: today,
      appointmentTime: '16:30',
      priority: 'urgent',
      bookedAt: base + 1000 * 60 * 14,
      status: 'in_room',
      notes: 'ارتفاع درجة الحرارة إلى 39 درجة منذ الصباح',
      postponeCount: 0,
      feeEgp: 420,
      paymentMethod: 'vodafone_cash',
      paymentStatus: 'paid',
      paymentRef: 'VF-8421',
    },
    {
      id: 'bk-103',
      childName: 'آدم كريم سامي',
      childAge: '5 سنوات',
      parentName: 'كريم سامي',
      phone: '01234567890',
      serviceId: 'growth-tracking',
      serviceTitle: 'متابعة النمو والطول والوزن',
      date: today,
      appointmentTime: '17:30',
      priority: 'standard',
      bookedAt: base + 1000 * 60 * 28,
      status: 'confirmed',
      notes: 'متابعة دورية قبل دخول المدرسة',
      postponeCount: 0,
      feeEgp: 300,
      paymentMethod: 'instapay',
      paymentStatus: 'pending_verification',
      paymentRef: 'IP-5519',
    },
    {
      id: 'bk-104',
      childName: 'مريم طارق فؤاد',
      childAge: '1 شهر',
      parentName: 'دينا طارق',
      phone: '01551122334',
      serviceId: 'newborn-care',
      serviceTitle: 'رعاية حديثي الولادة',
      date: today,
      appointmentTime: '18:00',
      priority: 'followup',
      bookedAt: base + 1000 * 60 * 42,
      status: 'confirmed',
      notes: 'فحص وزن الأسبوع الرابع ومتابعة الرضاعة',
      postponeCount: 0,
      feeEgp: 400,
      paymentMethod: 'clinic',
      paymentStatus: 'unpaid_clinic',
    },
  ];
}

export function getSampleChildHistory(phone: string): {
  lastVisit: string;
  nextVaccineOrFollowup: string;
  doctorNote: string;
} | null {
  const clean = normalizeEgyptianPhone(phone);
  const map: Record<string, { lastVisit: string; nextVaccineOrFollowup: string; doctorNote: string }> = {
    '01012345678': {
      lastVisit: 'قبل 3 أسابيع — فحص صدر وحرارة',
      nextVaccineOrFollowup: 'جرعة منشّطة للإنفلونزا الموسمية الشهر القادم',
      doctorNote: 'نمو الطفل طبيعي جدًا ومطابق لمنحنى الوزن والطول لعمره.',
    },
    '01198765432': {
      lastVisit: 'قبل شهر — تطعيم الشهر الثامن',
      nextVaccineOrFollowup: 'متابعة عمر 9 شهور + فحص هيموجلوبين بسيط',
      doctorNote: 'يُفضل زيادة السوائل والرضاعة ومراقبة الحرارة كل 4 ساعات.',
    },
    '01234567890': {
      lastVisit: 'قبل شهرين — متابعة تغذية ومناعة',
      nextVaccineOrFollowup: 'قياس طول ووزن سنوي قبل بداية العام الدراسي',
      doctorNote: 'استمر على النظام الغذائي الغني بالحديد والفاكهة الطازجة.',
    },
  };
  return map[clean] || null;
}

export function normalizeEgyptianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('20') && digits.length === 12) {
    return '0' + digits.slice(2);
  }
  return digits;
}

export function timeToMinutes(hhmm?: string | null): number {
  if (!hhmm || typeof hhmm !== 'string') return 16 * 60;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 16 * 60;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const wrapped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function shiftTime(hhmm: string, deltaMinutes: number): string {
  return minutesToTime(timeToMinutes(hhmm) + deltaMinutes);
}

export function formatTimeArabic(hhmm?: string | null): string {
  if (!hhmm || typeof hhmm !== 'string') return '';
  const [hStr, mStr] = hhmm.split(':');
  let h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'م' : 'ص';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${String(m).padStart(2, '0')} ${period}`;
}

export function getBookedSlotsForDate(bookings: Booking[], date: string): Set<string> {
  const set = new Set<string>();
  bookings.forEach((b) => {
    if (b.date === date && b.status !== 'cancelled' && b.status !== 'completed') {
      set.add(b.appointmentTime);
    }
  });
  return set;
}

export function getServiceDurationMinutes(
  serviceId: string,
  visitType?: 'exam' | 'followup',
  settings?: ClinicSettings
): number {
  if (visitType === 'followup' || serviceId === 'followup') {
    const d = Number(settings?.followupDurationMinutes);
    return d >= 10 && d <= 15 ? d : 12;
  }
  return SERVICES.find((s) => s.id === serviceId)?.durationMinutes ?? 20;
}

export function getMaxBookingDateIso(settings?: ClinicSettings): string {
  const maxAdv = Math.max(1, Math.min(90, Number(settings?.maxAdvanceDays) || 14));
  const now = new Date();
  const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + maxAdv);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function getDateEffectiveRules(isoDate: string, settings?: ClinicSettings): {
  closed: boolean;
  cap: number;
  compressed: boolean;
  reason?: string;
} {
  const ov = settings?.dayOverrides?.[isoDate];
  const baseCap = Math.max(5, Math.min(80, Number(settings?.dailyCap) || 25));
  const closed = Boolean(ov?.closed) || isDateFriday(isoDate);
  const cap = ov?.cap && ov.cap > 0 ? ov.cap : baseCap;
  return {
    closed,
    cap,
    compressed: Boolean(ov?.compressed),
    reason: ov?.reason,
  };
}

export function computePriorityQueue(
  bookings: Booking[],
  nowMs = Date.now(),
  settings?: ClinicSettings
): QueueEntry[] {
  const active = bookings
    .filter((b) => b.status !== 'cancelled' && b.status !== 'completed')
    .slice()
    .sort((a, b) => {
      if (a.status === 'in_room' && b.status !== 'in_room') return -1;
      if (b.status === 'in_room' && a.status !== 'in_room') return 1;
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const rankA =
        typeof a.sortPriorityRank === 'number' ? a.sortPriorityRank : PRIORITY_META[a.priority].rank;
      const rankB =
        typeof b.sortPriorityRank === 'number' ? b.sortPriorityRank : PRIORITY_META[b.priority].rank;
      if (rankA !== rankB) return rankA - rankB;
      const minsA =
        typeof a.sortMinutes === 'number' ? a.sortMinutes : timeToMinutes(a.appointmentTime);
      const minsB =
        typeof b.sortMinutes === 'number' ? b.sortMinutes : timeToMinutes(b.appointmentTime);
      if (minsA !== minsB) return minsA - minsB;
      const baA = typeof a.sortBookedAt === 'number' ? a.sortBookedAt : a.bookedAt;
      const baB = typeof b.sortBookedAt === 'number' ? b.sortBookedAt : b.bookedAt;
      return baA - baB;
    });

  const nowDate = new Date(nowMs);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const todayIso = getTodayIso();

  const cumulativeByDate: Record<string, { baseMinutes: number; aheadCount: number }> = {};

  return active.map((entry, idx) => {
    const duration = getServiceDurationMinutes(entry.serviceId, entry.visitType, settings);
    const isInRoom = entry.status === 'in_room';

    if (!cumulativeByDate[entry.date]) {
      const startBase =
        entry.date === todayIso
          ? Math.max(nowMinutes, Math.min(timeToMinutes(entry.appointmentTime), nowMinutes + 15))
          : timeToMinutes(entry.appointmentTime);
      cumulativeByDate[entry.date] = { baseMinutes: startBase, aheadCount: 0 };
    }

    const tracker = cumulativeByDate[entry.date];
    const patientsAhead = isInRoom ? 0 : tracker.aheadCount;
    const estStartMinutes = isInRoom ? nowMinutes : tracker.baseMinutes;
    const estimatedWaitMinutes = isInRoom
      ? 0
      : entry.date === todayIso
      ? Math.max(0, estStartMinutes - nowMinutes)
      : Math.max(0, estStartMinutes - timeToMinutes(active[0]?.appointmentTime || entry.appointmentTime));

    let remainingForCurrent = duration;
    if (isInRoom && entry.enteredAt) {
      const elapsedMins = Math.max(0, Math.round((nowMs - entry.enteredAt) / 60000));
      remainingForCurrent = Math.max(5, duration - elapsedMins);
    }

    // Advance tracker for the next waiting patient on the same date
    tracker.baseMinutes = estStartMinutes + (isInRoom ? remainingForCurrent : duration);
    tracker.aheadCount += 1;

    const isAlmostTurn = !isInRoom && patientsAhead <= 2;
    let turnAlertLabel = `أمامك ${patientsAhead} حالات`;
    if (isInRoom) {
      turnAlertLabel = 'داخل الكشف الآن';
    } else if (patientsAhead === 0) {
      turnAlertLabel = 'أنت التالي مباشرة — استعد للدخول!';
    } else if (patientsAhead === 1) {
      turnAlertLabel = 'أمامك حالة واحدة — على وشك الدخول!';
    } else if (patientsAhead === 2) {
      turnAlertLabel = 'أمامك حالتان — على وشك الدخول!';
    }

    const estimatedEnterTime = isInRoom
      ? minutesToTime(nowMinutes)
      : minutesToTime(estStartMinutes);

    return {
      ...entry,
      queueNumber: idx + 1,
      reminderCallTime: shiftTime(estimatedEnterTime, -60),
      arriveByTime: shiftTime(estimatedEnterTime, -5),
      patientsAhead,
      estimatedWaitMinutes,
      estimatedEnterTime,
      isAlmostTurn,
      turnAlertLabel,
    };
  });
}

export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface ClinicSummaryReport {
  periodLabel: string;
  totalBookings: number;
  completedCount: number;
  waitingCount: number;
  inRoomCount: number;
  cancelledCount: number;
  paidRevenueEgp: number;
  expectedRevenueEgp: number;
  byPaymentMethod: Record<PaymentMethod, { count: number; totalEgp: number }>;
  topServices: { serviceId: string; title: string; count: number; totalEgp: number }[];
}

export function computeClinicSummary(
  bookings: Booking[],
  period: ReportPeriod,
  settings: ClinicSettings
): ClinicSummaryReport {
  const now = new Date();
  const todayIso = getTodayIso();

  const matchesPeriod = (isoDate: string): boolean => {
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return false;
    const dt = new Date(y, m - 1, d);
    if (period === 'daily') return isoDate === todayIso;
    if (period === 'weekly') {
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = (startOfToday.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays >= -1 && diffDays < 7;
    }
    if (period === 'monthly') {
      return y === now.getFullYear() && m === now.getMonth() + 1;
    }
    return y === now.getFullYear();
  };

  const labelMap: Record<ReportPeriod, string> = {
    daily: `ملخص اليوم (${todayIso})`,
    weekly: 'ملخص آخر 7 أيام (الأسبوعي)',
    monthly: `ملخص شهر ${now.getMonth() + 1} / ${now.getFullYear()}`,
    yearly: `ملخص سنة ${now.getFullYear()}`,
  };

  const scoped = bookings.filter((b) => matchesPeriod(b.date));
  const byPaymentMethod: Record<PaymentMethod, { count: number; totalEgp: number }> = {
    clinic: { count: 0, totalEgp: 0 },
    vodafone_cash: { count: 0, totalEgp: 0 },
    orange_cash: { count: 0, totalEgp: 0 },
    etisalat_cash: { count: 0, totalEgp: 0 },
    instapay: { count: 0, totalEgp: 0 },
  };
  const serviceMap: Record<string, { serviceId: string; title: string; count: number; totalEgp: number }> = {};

  let completedCount = 0;
  let waitingCount = 0;
  let inRoomCount = 0;
  let cancelledCount = 0;
  let paidRevenueEgp = 0;
  let expectedRevenueEgp = 0;

  scoped.forEach((b) => {
    const fee = b.feeEgp ?? getServiceFee(b.serviceId, settings);
    if (b.status === 'cancelled') {
      cancelledCount += 1;
      return;
    }
    if (b.status === 'completed') completedCount += 1;
    else if (b.status === 'in_room') inRoomCount += 1;
    else waitingCount += 1;

    expectedRevenueEgp += fee;
    if (b.paymentStatus === 'paid' || b.status === 'completed') {
      paidRevenueEgp += fee;
    }

    const pm = b.paymentMethod || 'clinic';
    byPaymentMethod[pm].count += 1;
    byPaymentMethod[pm].totalEgp += fee;

    if (!serviceMap[b.serviceId]) {
      serviceMap[b.serviceId] = {
        serviceId: b.serviceId,
        title: b.serviceTitle,
        count: 0,
        totalEgp: 0,
      };
    }
    serviceMap[b.serviceId].count += 1;
    serviceMap[b.serviceId].totalEgp += fee;
  });

  const topServices = Object.values(serviceMap).sort((a, b) => b.count - a.count);

  return {
    periodLabel: labelMap[period],
    totalBookings: scoped.length,
    completedCount,
    waitingCount,
    inRoomCount,
    cancelledCount,
    paidRevenueEgp,
    expectedRevenueEgp,
    byPaymentMethod,
    topServices,
  };
}

export async function compressReceiptImage(file: File): Promise<{
  dataUrl: string;
  base64: string;
  mimeType: string;
  fileName: string;
}> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('يرجى رفع صورة بصيغة JPG أو PNG أو WebP فقط.');
  }
  if (file.size > 6 * 1024 * 1024) {
    throw new Error('حجم الصورة كبير جدًا. الحد الأقصى 6 ميجابايت.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('الملف المختار ليس صورة صالحة.'));
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر ضغط الصورة في المتصفح.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({
          dataUrl,
          base64,
          mimeType: 'image/jpeg',
          fileName: `${file.name.replace(/\.[^.]+$/, '') || 'receipt'}.jpg`,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function buildWhatsappMessage(entry: QueueEntry, showPrice = true): string {
  const method = entry.paymentMethod || 'clinic';
  const payStatus = entry.paymentStatus || 'unpaid_clinic';
  const lines = [
    `مرحباً ${entry.parentName}،`,
    `تم تأكيد حجز الطفل (${entry.childName}) في عيادة ${CLINIC_INFO.doctorFullName} لطب الأطفال.`,
    ``,
    `رقم الأولوية في الدور: #${entry.queueNumber}`,
    `الخدمة: ${entry.serviceTitle}`,
    `التاريخ: ${entry.date}`,
    `موعد الكشف المتوقع: ${formatTimeArabic(entry.appointmentTime)}`,
    `موعد رسالة التذكير الصوتية: ${formatTimeArabic(entry.reminderCallTime)}`,
    `الحضور المطلوب قبل الموعد بـ 5 دقائق: ${formatTimeArabic(entry.arriveByTime)}`,
  ];
  if (showPrice && typeof entry.feeEgp === 'number' && entry.feeEgp > 0) {
    lines.push(`قيمة الكشف: ${entry.feeEgp} جنيه`);
  }
  lines.push(`طريقة الدفع: ${PAYMENT_METHOD_LABEL[method]} (${PAYMENT_STATUS_LABEL[payStatus]})`);
  if (entry.paymentRef) {
    lines.push(`رقم مرجع التحويل: ${entry.paymentRef}`);
  }
  if (method !== 'clinic' && payStatus === 'pending_verification') {
    lines.push(`ملاحظة: يرجى إرسال صورة إيصال التحويل في هذه المحادثة لتأكيد الدفع فورًا.`);
  }
  lines.push(
    ``,
    `لتأجيل أو إلغاء الحجز في أي وقت، أدخل رقم هاتفك (${entry.phone}) على تطبيق العيادة.`,
    `مع تمنياتنا بالصحة والسعادة لطفلكم.`
  );
  return lines.join('\n');
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const clean = normalizeEgyptianPhone(phone);
  const e164 = clean.startsWith('0') ? `20${clean.slice(1)}` : clean;
  return `https://wa.me/${e164}?text=${encodeURIComponent(message)}`;
}
