import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, CalendarPlus, Search, Volume2, X } from 'lucide-react';
import { BookingModal } from './components/BookingModal';
import { ClinicGallerySection } from './components/ClinicGallerySection';
import { ClinicUpdatesSection } from './components/ClinicUpdatesSection';
import { Footer } from './components/Footer';
import { GrowthCalculatorSection } from './components/GrowthCalculatorSection';
import { Header } from './components/Header';
import { HealthAwarenessBoard } from './components/HealthAwarenessBoard';
import { HeroSection } from './components/HeroSection';
import { IncomingCallPreview } from './components/IncomingCallPreview';
import { MedicalGuideSection } from './components/MedicalGuideSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParentReviewsSection } from './components/ParentReviewsSection';
import { PatientLookupSection } from './components/PatientLookupSection';
import { PriorityQueueSection } from './components/PriorityQueueSection';
import { ReceptionDashboardModal } from './components/ReceptionDashboardModal';
import { ServicesSection } from './components/ServicesSection';
import { VoiceReminderSection } from './components/VoiceReminderSection';
import {
  computePriorityQueue,
  createInitialBookings,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_REMINDER_AUDIO_URL,
  DEFAULT_SETTINGS,
  getTodayIso,
  normalizeEgyptianPhone,
  shiftTime,
  timeToMinutes,
} from './data/clinicData';
import {
  Booking,
  ClinicAnnouncement,
  ClinicSettings,
  ImprovementStatus,
  NotificationPrefs,
  PatientCodeRecord,
  PatientFeedback,
  PaymentStatus,
  QueueEntry,
  ServiceItem,
  UploadedAudioMeta,
} from './types/clinic';
import {
  clearReminderAudio,
  loadReminderAudio,
  saveReminderAudio,
} from './utils/audioStore';
import {
  adminReplyFeedbackInGas,
  cancelBookingInGas,
  createBookingInGas,
  createFollowupInGas,
  fetchAdminDataFromGas,
  fetchPatientPortalFromGas,
  fetchPublicFromGas,
  grantGraceInGas,
  isGasConfigured,
  patientCheckinInGas,
  patientSkipTurnInGas,
  postponeBookingInGas,
  respondTransferInGas,
  saveSettingsInGas,
  submitFeedbackInGas,
  toggleHonorReviewInGas,
  togglePatientCodeInGas,
  transferDayInGas,
  updateBookingStatusInGas,
  updatePaymentInGas,
} from './utils/gasApi';
import {
  buildPeriodicReminderBody,
  loadNotificationPrefs,
  playSoftReceptionChime,
  saveNotificationPrefs,
  showClinicNotification,
} from './utils/notificationReminder';
import {
  playClinicSound,
  triggerClinicVibration,
  unlockAudioPlayback,
  type ClinicSoundKey,
} from './utils/soundPlayer';

const BOOKINGS_STORAGE_KEY = 'radwan_pediatric_bookings_v2';
const SPEED_STORAGE_KEY = 'radwan_pediatric_audio_speed_v1';
const SETTINGS_STORAGE_KEY = 'radwan_pediatric_settings_v2';
const ANNOUNCEMENTS_STORAGE_KEY = 'radwan_pediatric_announcements_v2';
const PATIENT_CODE_STORAGE_KEY = 'radwan_clinic_patient_code_v1';
const TRACKED_PHONE_STORAGE_KEY = 'radwan_clinic_tracked_phone_v1';

interface AlertPopupState {
  title: string;
  body: string;
  soundKey?: ClinicSoundKey;
  urgent?: boolean;
}

export default function App() {
  const [bookings, setBookings] = useState<Booking[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Booking[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return createInitialBookings();
  });

  const [settings, setSettings] = useState<ClinicSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ClinicSettings>;
        if (parsed && typeof parsed.bookingOpen === 'boolean') {
          return {
            ...DEFAULT_SETTINGS,
            ...parsed,
            serviceFees: {
              ...DEFAULT_SETTINGS.serviceFees,
              ...(parsed.serviceFees || {}),
            },
          };
        }
      }
    } catch {}
    return DEFAULT_SETTINGS;
  });

  const [announcements, setAnnouncements] = useState<ClinicAnnouncement[]>(() => {
    try {
      const raw = localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ClinicAnnouncement[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return DEFAULT_ANNOUNCEMENTS;
  });

  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [lookupPhone, setLookupPhone] = useState<string>(() => {
    try {
      return localStorage.getItem(TRACKED_PHONE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [savedPatientCode, setSavedPatientCode] = useState<string>(() => {
    try {
      return localStorage.getItem(PATIENT_CODE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  // Server-backed Patient Portal & Admin state
  const [portalBookings, setPortalBookings] = useState<Booking[]>([]);
  const [portalQueue, setPortalQueue] = useState<QueueEntry[]>([]);
  const [portalFeedbacks, setPortalFeedbacks] = useState<PatientFeedback[]>([]);
  const [codeStatus, setCodeStatus] = useState<'active' | 'blocked' | 'expired' | 'none'>('none');
  const [codeValid, setCodeValid] = useState(false);
  const [codeError, setCodeError] = useState<string | undefined>(undefined);
  const [codeExpiresAt, setCodeExpiresAt] = useState<number | undefined>(undefined);
  const [portalLoading, setPortalLoading] = useState(false);

  const [patientCodes, setPatientCodes] = useState<PatientCodeRecord[]>([]);
  const [allFeedbacks, setAllFeedbacks] = useState<PatientFeedback[]>([]);
  const [adminPinActive, setAdminPinActive] = useState<string>('');

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [lastQueueNotice, setLastQueueNotice] = useState<string | null>(null);
  const [queueClockNow, setQueueClockNow] = useState<number>(() => Date.now());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'online' | 'syncing' | 'error' | 'offline'>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<number | undefined>(undefined);

  // In-app Pop-up alert with sound + vibration
  const [alertPopup, setAlertPopup] = useState<AlertPopupState | null>(null);
  const triggeredAlertsRef = useRef<Set<string>>(new Set());

  const inFlightMutationsRef = useRef(0);
  const lastMutationAtRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Custom voice reminder audio file (stored in IndexedDB)
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMeta, setAudioMeta] = useState<UploadedAudioMeta | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(SPEED_STORAGE_KEY));
      if (!Number.isNaN(saved) && saved >= 0.9 && saved <= 1.6) return saved;
    } catch {}
    return 1.1;
  });

  const [callPreview, setCallPreview] = useState<{
    isOpen: boolean;
    childName: string;
    appointmentTime: string;
    appointmentDate?: string;
  }>({
    isOpen: false,
    childName: 'يوسف محمد علي',
    appointmentTime: '17:00',
  });

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
    } catch {}
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(announcements));
    } catch {}
  }, [announcements]);

  useEffect(() => {
    saveNotificationPrefs(notifPrefs);
  }, [notifPrefs]);

  useEffect(() => {
    try {
      if (lookupPhone) localStorage.setItem(TRACKED_PHONE_STORAGE_KEY, lookupPhone);
    } catch {}
  }, [lookupPhone]);

  const applySyncedSettings = useCallback((incoming?: Partial<ClinicSettings> | null) => {
    if (!incoming) return;
    setSettings((prev) => ({
      ...prev,
      ...incoming,
      serviceFees: {
        ...prev.serviceFees,
        ...(incoming.serviceFees || {}),
      },
    }));
    if (Array.isArray(incoming.announcements) && incoming.announcements.length > 0) {
      setAnnouncements(incoming.announcements);
    }
  }, []);

  const refreshPortalSilently = useCallback(
    async (phoneStr: string, codeStr?: string) => {
      const clean = normalizeEgyptianPhone(phoneStr);
      if (!isGasConfigured() || clean.length < 6) return;
      try {
        const res = await fetchPatientPortalFromGas(clean, codeStr);
        if (!mountedRef.current) return;
        setPortalBookings(res.bookings || []);
        setPortalQueue(res.queue || []);
        setPortalFeedbacks(res.feedbacks || []);
        setCodeStatus(res.codeStatus || 'none');
        setCodeValid(Boolean(res.codeValid));
        setCodeError(res.codeError);
        setCodeExpiresAt(res.codeExpiresAt);
      } catch {}
    },
    []
  );

  const syncFromGas = useCallback(
    async (options?: { force?: boolean }) => {
      if (!isGasConfigured()) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      if (!options?.force) {
        if (inFlightMutationsRef.current > 0) return;
        if (Date.now() - lastMutationAtRef.current < 2500) return;
      }
      if (options?.force && mountedRef.current) setIsRefreshing(true);
      try {
        if (dashboardOpen && adminPinActive) {
          const res = await fetchAdminDataFromGas(adminPinActive);
          if (!mountedRef.current) return;
          if (res.bookings) setBookings(res.bookings);
          if (res.patientCodes) setPatientCodes(res.patientCodes);
          if (res.feedbacks) setAllFeedbacks(res.feedbacks);
          applySyncedSettings(res.settings);
        } else {
          const res = await fetchPublicFromGas();
          if (!mountedRef.current || !res) return;
          if (!options?.force && inFlightMutationsRef.current > 0) return;
          setBookings(res.bookings);
          applySyncedSettings(res.settings);
        }

        if (lookupPhone && normalizeEgyptianPhone(lookupPhone).length >= 10) {
          await refreshPortalSilently(lookupPhone, savedPatientCode || undefined);
        }

        if (mountedRef.current) {
          setSyncStatus('online');
          setSyncError(null);
          setLastSyncAt(Date.now());
          setQueueClockNow(Date.now());
        }
      } catch (err) {
        if (mountedRef.current) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'تعذر مزامنة الشيت حاليًا');
        }
      } finally {
        if (options?.force && mountedRef.current) setIsRefreshing(false);
      }
    },
    [
      adminPinActive,
      applySyncedSettings,
      dashboardOpen,
      lookupPhone,
      refreshPortalSilently,
      savedPatientCode,
    ]
  );

  // Fast 6-second real-time sync + visibility/focus/online triggers
  useEffect(() => {
    if (!isGasConfigured()) return;
    syncFromGas({ force: true });

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromGas();
      }
    }, 6000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncFromGas({ force: true });
    };
    const handleFocus = () => syncFromGas({ force: true });
    const handleOnline = () => {
      setSyncStatus('online');
      syncFromGas({ force: true });
    };
    const handleOffline = () => setSyncStatus('offline');

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncFromGas]);

  useEffect(() => {
    let active = true;
    loadReminderAudio().then(({ blob, meta }) => {
      if (!active || !blob) return;
      const nextUrl = URL.createObjectURL(blob);
      audioUrlRef.current = nextUrl;
      setAudioUrl(nextUrl);
      setAudioMeta(meta);
    });
    return () => {
      active = false;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setQueueClockNow(Date.now()), 30 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const priorityQueue = useMemo(
    () => computePriorityQueue(bookings, queueClockNow, settings),
    [bookings, queueClockNow, settings]
  );

  // Trigger the 3 Core Alerts + Grace Alert + Optional Periodic Alerts
  useEffect(() => {
    if (notifPrefs.mode === 'off') return;
    const targetPhone = normalizeEgyptianPhone(notifPrefs.phone || lookupPhone);
    if (!targetPhone || targetPhone.length < 10) return;

    const trackedList = portalQueue.length > 0 ? portalQueue : priorityQueue;
    const match = trackedList.find(
      (q) => !q.phone || normalizeEgyptianPhone(q.phone) === targetPhone
    );
    if (!match) return;

    const triggerAlert = (
      uniqueKey: string,
      title: string,
      body: string,
      soundKey: ClinicSoundKey,
      urgent = false
    ) => {
      if (triggeredAlertsRef.current.has(uniqueKey)) return;
      triggeredAlertsRef.current.add(uniqueKey);
      setAlertPopup({ title, body, soundKey, urgent });
      triggerClinicVibration(urgent ? [300, 100, 300, 100, 400] : [200, 100, 220]);
      playClinicSound(soundKey, { vibrate: true, fallbackSpeech: body });
      showClinicNotification(title, body, { vibrate: true, tag: uniqueKey });
    };

    // Urgent Grace Period notification from Doctor
    if (match.graceUntil && match.graceUntil > Date.now() && match.arrivalStatus === 'waiting') {
      triggerAlert(
        `grace-${match.id}-${match.graceUntil}`,
        `تنبيه عاجل: مهلة ${match.graceMinutes || 5} دقائق`,
        `أعطاك الطبيب مهلة ${match.graceMinutes || 5} دقائق. عند وصولك اضغط فورًا على "حاضر في العيادة".`,
        'almost_turn_2_ahead',
        true
      );
    }

    // Core Alert 3: Your turn is now inside the exam room
    if (match.status === 'in_room') {
      triggerAlert(
        `turn-now-${match.id}`,
        `جاء دورك الآن — ${match.childName}`,
        'تفضل بالدخول الآن إلى غرفة الكشف عند د. رضوان.',
        'your_turn_now',
        true
      );
      return;
    }

    // Core Alert 2: 2 patients ahead
    if (match.patientsAhead === 2) {
      triggerAlert(
        `2-ahead-${match.id}`,
        `أمامك حالتان فقط — ${match.childName}`,
        'استعد وتوجه للعيادة الآن، لم يتبق إلا حالتين أمام طفلك.',
        'almost_turn_2_ahead',
        true
      );
    } else if (match.patientsAhead === 1 && notifPrefs.mode === 'all') {
      triggerAlert(
        `1-ahead-${match.id}`,
        `أنت التالي — أمامك حالة واحدة فقط`,
        'اقترب من غرفة الكشف استعدادًا للدخول مباشرة.',
        'next_in_line_1_ahead',
        true
      );
    }

    // Core Alert 1: ~1 hour before appointment
    if (match.date === getTodayIso()) {
      const nowD = new Date();
      const nowMins = nowD.getHours() * 60 + nowD.getMinutes();
      const diff = timeToMinutes(match.appointmentTime) - nowMins;
      if (diff >= 50 && diff <= 65) {
        triggerAlert(
          `1h-${match.id}`,
          `باقي ساعة على ميعاد ${match.childName}`,
          `موعدكم الساعة ${match.appointmentTime} — استعدوا للتحرك بهدوء.`,
          'reminder_1_hour'
        );
      } else if (notifPrefs.mode === 'all' && diff >= 25 && diff <= 35) {
        triggerAlert(
          `30m-${match.id}`,
          `باقي نصف ساعة على موعد ${match.childName}`,
          'الوقت المناسب للتحرك للعيادة الآن.',
          'reminder_30_min'
        );
      }
    }
  }, [priorityQueue, portalQueue, notifPrefs, lookupPhone]);

  // Periodic loop ONLY when user picks 'all' mode
  useEffect(() => {
    if (notifPrefs.mode !== 'all' || !notifPrefs.enabled) return;
    const targetPhone = normalizeEgyptianPhone(notifPrefs.phone || lookupPhone);
    if (!targetPhone) return;
    const ms = notifPrefs.intervalMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      const tracked = portalQueue.length > 0 ? portalQueue : priorityQueue;
      const match = tracked.find(
        (q) => !q.phone || normalizeEgyptianPhone(q.phone) === targetPhone
      );
      if (!match) return;
      const inRoom = priorityQueue.find((q) => q.status === 'in_room');
      const body = buildPeriodicReminderBody(
        match,
        inRoom?.queueNumber ?? null,
        notifPrefs.intervalMinutes
      );
      showClinicNotification('تذكير دوري — عيادة د. رضوان', body);
      playClinicSound('periodic_update', { fallbackSpeech: body });
    }, ms);
    return () => window.clearInterval(timer);
  }, [notifPrefs, priorityQueue, portalQueue, lookupPhone]);

  const handleOpenBooking = (service?: ServiceItem) => {
    setSelectedServiceId(service?.id || null);
    setBookingModalOpen(true);
  };

  const withMutationLock = async <T,>(fn: () => Promise<T>): Promise<T> => {
    inFlightMutationsRef.current += 1;
    setSyncStatus('syncing');
    try {
      const res = await fn();
      setSyncStatus('online');
      setSyncError(null);
      setLastSyncAt(Date.now());
      return res;
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'تعذر الحفظ على Google Sheets');
      throw err;
    } finally {
      inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
      lastMutationAtRef.current = Date.now();
    }
  };

  const handleCreateBooking = async (
    payload: Omit<Booking, 'id' | 'bookedAt' | 'status' | 'postponeCount'>,
    proof?: { base64: string; mimeType: string; fileName: string }
  ) => {
    await unlockAudioPlayback();
    if (isGasConfigured()) {
      const res = await withMutationLock(() => createBookingInGas(payload, proof));
      if (res.bookings) setBookings(res.bookings);
      if (res.patientCode) {
        setSavedPatientCode(res.patientCode);
        try {
          localStorage.setItem(PATIENT_CODE_STORAGE_KEY, res.patientCode);
        } catch {}
      }
      setLookupPhone(payload.phone);
      setNotifPrefs((prev) => ({
        ...prev,
        phone: payload.phone,
        enabled: prev.mode !== 'off',
      }));
      playClinicSound('booking_confirmed', { vibrate: true });
      await refreshPortalSilently(payload.phone, res.patientCode || savedPatientCode || undefined);

      const fallbackEntry: QueueEntry =
        res.entry || {
          ...payload,
          id: `bk-${Date.now()}`,
          bookedAt: Date.now(),
          status: 'confirmed',
          postponeCount: 0,
          queueNumber: (res.queue?.length || 1),
          reminderCallTime: shiftTime(payload.appointmentTime, -60),
          arriveByTime: shiftTime(payload.appointmentTime, -5),
          patientsAhead: Math.max(0, (res.queue?.length || 1) - 1),
          estimatedWaitMinutes: 20,
          estimatedEnterTime: payload.appointmentTime,
          isAlmostTurn: true,
          turnAlertLabel: 'تم تسجيل الحجز',
        };
      return {
        entry: fallbackEntry,
        patientCode: res.patientCode,
        patientCodeIsNew: res.patientCodeIsNew,
        patientCodeBlocked: res.patientCodeBlocked,
      };
    }

    // Demo local fallback if VITE_GAS_WEB_APP_URL is not set
    const newBooking: Booking = {
      ...payload,
      id: `bk-${Date.now()}`,
      bookedAt: Date.now(),
      status: 'confirmed',
      postponeCount: 0,
      arrivalStatus: 'waiting',
    };
    const nextList = [...bookings, newBooking];
    setBookings(nextList);
    setLookupPhone(newBooking.phone);
    const demoCode = savedPatientCode || String(Math.floor(1000 + Math.random() * 9000));
    setSavedPatientCode(demoCode);
    setCodeValid(true);
    setCodeStatus('active');
    playClinicSound('booking_confirmed', { vibrate: true });
    const updatedQueue = computePriorityQueue(nextList, Date.now(), settings);
    return {
      entry:
        updatedQueue.find((q) => q.id === newBooking.id) || {
          ...newBooking,
          queueNumber: updatedQueue.length,
          reminderCallTime: shiftTime(newBooking.appointmentTime, -60),
          arriveByTime: shiftTime(newBooking.appointmentTime, -5),
          patientsAhead: Math.max(0, updatedQueue.length - 1),
          estimatedWaitMinutes: 20,
          estimatedEnterTime: newBooking.appointmentTime,
          isAlmostTurn: true,
          turnAlertLabel: `أمامك ${Math.max(0, updatedQueue.length - 1)} حالات`,
        },
      patientCode: demoCode,
      patientCodeIsNew: true,
    };
  };

  const handleSearchPortal = async (phoneStr: string, codeStr?: string) => {
    setLookupPhone(phoneStr);
    if (!isGasConfigured()) return;
    setPortalLoading(true);
    try {
      await refreshPortalSilently(phoneStr, codeStr || savedPatientCode || undefined);
    } finally {
      setPortalLoading(false);
    }
  };

  const handleSavePatientCode = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setSavedPatientCode(clean);
    try {
      localStorage.setItem(PATIENT_CODE_STORAGE_KEY, clean);
    } catch {}
    await handleSearchPortal(lookupPhone, clean);
  };

  const handleForgetPatientCode = () => {
    setSavedPatientCode('');
    setCodeValid(false);
    setPortalFeedbacks([]);
    try {
      localStorage.removeItem(PATIENT_CODE_STORAGE_KEY);
    } catch {}
  };

  const handlePatientCheckin = async (id: string) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => patientCheckinInGas(id, false));
      if (res.bookings) setBookings(res.bookings);
      await refreshPortalSilently(lookupPhone, savedPatientCode || undefined);
    } else {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                arrivalStatus:
                  b.graceUntil && Date.now() > b.graceUntil ? 'arrived_after_grace' : 'present',
                arrivedAt: Date.now(),
                graceUntil: undefined,
              }
            : b
        )
      );
    }
  };

  const handlePatientSkipTurn = async (id: string) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => patientSkipTurnInGas(id));
      if (res.bookings) setBookings(res.bookings);
      await refreshPortalSilently(lookupPhone, savedPatientCode || undefined);
    } else {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                arrivalStatus: 'skipped',
                skipCount: (b.skipCount || 0) + 1,
                sortBookedAt: Date.now(),
              }
            : b
        )
      );
    }
  };

  const handleRespondTransfer = async (
    id: string,
    accept: boolean,
    newDate?: string,
    newTime?: string
  ) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() =>
        respondTransferInGas(id, accept, newDate, newTime)
      );
      if (res.bookings) setBookings(res.bookings);
      await refreshPortalSilently(lookupPhone, savedPatientCode || undefined);
    }
  };

  const handleSubmitFeedback = async (payload: {
    bookingId: string;
    phone: string;
    patientCode: string;
    improvementStatus?: ImprovementStatus;
    followupNote?: string;
    rating?: number;
    reviewComment?: string;
    photo?: { base64: string; mimeType: string; fileName: string };
    audio?: { base64: string; mimeType: string; fileName: string };
  }) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => submitFeedbackInGas(payload));
      if (res.feedbacks) setPortalFeedbacks(res.feedbacks);
    }
  };

  const handlePostponeBooking = async (id: string, deltaMinutes: number, pin?: string) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => postponeBookingInGas(id, deltaMinutes, pin));
      if (res.bookings) setBookings(res.bookings);
      if (lookupPhone) await refreshPortalSilently(lookupPhone, savedPatientCode || undefined);
    } else {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                appointmentTime: shiftTime(b.appointmentTime, deltaMinutes),
                status: 'postponed',
                postponeCount: b.postponeCount + 1,
              }
            : b
        )
      );
    }
    playClinicSound('postponed_notice');
  };

  const handleCancelBooking = async (id: string, pin?: string) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => cancelBookingInGas(id, pin));
      if (res.bookings) setBookings(res.bookings);
      if (lookupPhone) await refreshPortalSilently(lookupPhone, savedPatientCode || undefined);
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b))
      );
    }
  };

  // Admin handlers
  const handleAdminAuthenticate = async (pin: string) => {
    if (!isGasConfigured()) {
      if (pin !== settings.staffPin) throw new Error('الرمز السري غير صحيح.');
      setAdminPinActive(pin);
      return;
    }
    const res = await fetchAdminDataFromGas(pin);
    setAdminPinActive(pin);
    if (res.bookings) setBookings(res.bookings);
    if (res.patientCodes) setPatientCodes(res.patientCodes);
    if (res.feedbacks) setAllFeedbacks(res.feedbacks);
    applySyncedSettings(res.settings);
  };

  const handleUpdateSettings = async (next: ClinicSettings, pin: string) => {
    setSettings(next);
    if (isGasConfigured()) {
      const res = await withMutationLock(() => saveSettingsInGas(next, pin));
      applySyncedSettings(res.settings);
    }
  };

  const handleUpdatePaymentStatus = async (
    id: string,
    nextStatus: PaymentStatus,
    pin: string
  ) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => updatePaymentInGas(id, nextStatus, pin));
      if (res.bookings) setBookings(res.bookings);
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, paymentStatus: nextStatus } : b))
      );
    }
  };

  const notifyQueueShift = (
    previousName: string | null,
    nextName: string | null,
    remainingWaiting: number
  ) => {
    const parts: string[] = [];
    if (previousName) parts.push(`تم شطب «${previousName}» (تم الكشف)`);
    if (nextName) parts.push(`دخول «${nextName}» الآن`);
    parts.push(`تم تحديث مواعيد ${remainingWaiting} منتظرين`);
    setLastQueueNotice(parts.join(' · '));
  };

  const handleMarkInRoom = async (id: string, pin: string) => {
    const now = Date.now();
    const prevInRoom = bookings.find((b) => b.status === 'in_room' && b.id !== id) || null;
    const entering = bookings.find((b) => b.id === id) || null;

    if (isGasConfigured()) {
      const res = await withMutationLock(() => updateBookingStatusInGas(id, 'in_room', pin));
      if (res.bookings) setBookings(res.bookings);
    } else {
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id === id) return { ...b, status: 'in_room', enteredAt: now, graceUntil: undefined };
          if (b.status === 'in_room') return { ...b, status: 'completed', completedAt: now };
          return b;
        })
      );
    }
    setQueueClockNow(now);
    playClinicSound('reception_next_chime');
    notifyQueueShift(
      prevInRoom?.childName ?? null,
      entering?.childName ?? null,
      Math.max(0, priorityQueue.length - 1)
    );
  };

  const handleMarkCompleted = async (id: string, pin: string) => {
    const now = Date.now();
    const target = bookings.find((b) => b.id === id) || null;
    if (isGasConfigured()) {
      const res = await withMutationLock(() => updateBookingStatusInGas(id, 'completed', pin));
      if (res.bookings) setBookings(res.bookings);
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'completed', completedAt: now } : b))
      );
    }
    setQueueClockNow(now);
    if (target) {
      notifyQueueShift(target.childName, null, Math.max(0, priorityQueue.length - 1));
    }
  };

  const handleCallNext = async (pin: string) => {
    const current = priorityQueue.find((q) => q.status === 'in_room') || null;
    const nextWaiting = priorityQueue.find((q) => q.status !== 'in_room') || null;
    if (nextWaiting) {
      await handleMarkInRoom(nextWaiting.id, pin);
    } else if (current) {
      await handleMarkCompleted(current.id, pin);
    }
  };

  const handleFollowupSaved = async (
    sourceId: string,
    date: string,
    time: string,
    pin: string,
    options?: { allowOverride?: boolean; notes?: string }
  ) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() =>
        createFollowupInGas(sourceId, date, time, pin, options)
      );
      if (res.bookings) setBookings(res.bookings);
    }
    playClinicSound('followup_booked');
  };

  const handleMarkPresentByStaff = async (id: string, pin: string) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => patientCheckinInGas(id, true, pin));
      if (res.bookings) setBookings(res.bookings);
    }
  };

  const handleGrantGrace = async (id: string, minutes: number, pin: string) => {
    if (isGasConfigured()) {
      const res = await withMutationLock(() => grantGraceInGas(id, minutes, pin));
      if (res.bookings) setBookings(res.bookings);
    }
  };

  const handleTransferDay = async (
    fromDate: string,
    toDate: string,
    compressDay: boolean,
    pin: string
  ) => {
    const res = await withMutationLock(() =>
      transferDayInGas(fromDate, toDate, compressDay, pin)
    );
    if (res.bookings) setBookings(res.bookings);
    applySyncedSettings(res.settings);
    return { movedCount: res.movedCount || 0, movedList: res.movedList || [] };
  };

  const handleReplyFeedback = async (feedbackId: string, reply: string, pin: string) => {
    const res = await withMutationLock(() => adminReplyFeedbackInGas(feedbackId, reply, pin));
    if (res.feedbacks) setAllFeedbacks(res.feedbacks);
  };

  const handleToggleHonorReview = async (
    feedbackId: string,
    showOnHonorBoard: boolean,
    pin: string
  ) => {
    const res = await withMutationLock(() =>
      toggleHonorReviewInGas(feedbackId, showOnHonorBoard, pin)
    );
    if (res.feedbacks) setAllFeedbacks(res.feedbacks);
    applySyncedSettings(res.settings);
  };

  const handleTogglePatientCode = async (phone: string, blocked: boolean, pin: string) => {
    const res = await withMutationLock(() => togglePatientCodeInGas(phone, blocked, pin));
    if (res.patientCodes) setPatientCodes(res.patientCodes);
  };

  const handleAddAnnouncement = async (
    ann: Omit<ClinicAnnouncement, 'id' | 'dateLabel'>,
    pin: string
  ) => {
    const created: ClinicAnnouncement = {
      ...ann,
      id: `ann-${Date.now()}`,
      dateLabel: 'منشور الآن',
    };
    const nextAnn = [created, ...announcements];
    setAnnouncements(nextAnn);
    await handleUpdateSettings({ ...settings, announcements: nextAnn }, pin);
  };

  const handleDeleteAnnouncement = async (id: string, pin: string) => {
    const nextAnn = announcements.filter((a) => a.id !== id);
    setAnnouncements(nextAnn);
    await handleUpdateSettings({ ...settings, announcements: nextAnn }, pin);
  };

  const activeAudioUrl = audioUrl || DEFAULT_REMINDER_AUDIO_URL;

  const handleSpeedChange = (nextSpeed: number) => {
    setPlaybackSpeed(nextSpeed);
    try {
      localStorage.setItem(SPEED_STORAGE_KEY, String(nextSpeed));
    } catch {}
  };

  const handleUploadAudio = async (file: File) => {
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    audioUrlRef.current = nextUrl;
    setAudioUrl(nextUrl);
    const meta = await saveReminderAudio(file);
    setAudioMeta(meta);
  };

  const handleRemoveAudio = async () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setAudioUrl(null);
    setAudioMeta(null);
    await clearReminderAudio();
  };

  const jumpToLookup = (prefillPhone?: string) => {
    if (prefillPhone) {
      setLookupPhone(prefillPhone);
      refreshPortalSilently(prefillPhone, savedPatientCode || undefined);
    }
    const el = document.getElementById('my-booking');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const openCallSimulation = (
    childName?: string,
    appointmentTime?: string,
    appointmentDate?: string
  ) => {
    const fallback = priorityQueue[0];
    setCallPreview({
      isOpen: true,
      childName: childName || fallback?.childName || 'يوسف محمد علي',
      appointmentTime: appointmentTime || fallback?.appointmentTime || '17:00',
      appointmentDate: appointmentDate || fallback?.date,
    });
  };

  const todayAll = priorityQueue.filter((q) => q.date === getTodayIso());
  const inRoomNow = todayAll.find((q) => q.status === 'in_room');

  return (
    <div className="min-h-screen bg-[#F6FBFF] text-[#0F2942] overflow-x-clip pb-16 md:pb-0">
      <Header
        onOpenBooking={() => handleOpenBooking()}
        onOpenDashboard={() => setDashboardOpen(true)}
      />

      {/* In-App Live Alert Pop-up Modal */}
      {alertPopup && (
        <div className="fixed inset-x-3 top-20 z-[70] mx-auto max-w-md rounded-3xl border-2 border-[#0D9488] bg-white p-5 shadow-2xl animate-soft-pop">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white ${
                  alertPopup.urgent ? 'bg-[#EA580C] animate-pulse' : 'bg-[#0D9488]'
                }`}
              >
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-extrabold text-[#0F2942]">
                  {alertPopup.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#35516B]">{alertPopup.body}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAlertPopup(null)}
              aria-label="إغلاق التنبيه"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6FBFF] text-[#0F2942] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {alertPopup.soundKey && (
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  playClinicSound(alertPopup.soundKey!, {
                    vibrate: true,
                    fallbackSpeech: alertPopup.body,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1E8] px-3.5 py-1.5 text-xs font-bold text-[#EA580C] cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>تشغيل الرسالة الصوتية</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAlertPopup(null);
                  jumpToLookup();
                }}
                className="rounded-full bg-[#0D9488] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                فتح حجزي
              </button>
            </div>
          )}
        </div>
      )}

      <main>
        <HeroSection
          onOpenBooking={() => handleOpenBooking()}
          onJumpToLookup={() => jumpToLookup()}
          onTriggerDemoCall={() => openCallSimulation()}
          totalActiveToday={todayAll.length}
        />

        <ServicesSection settings={settings} onSelectService={(srv) => handleOpenBooking(srv)} />

        <PriorityQueueSection
          queue={priorityQueue}
          bookingOpen={settings.bookingOpen}
          isRefreshing={isRefreshing}
          syncStatus={syncStatus}
          lastSyncAt={lastSyncAt}
          onRefresh={isGasConfigured() ? () => syncFromGas({ force: true }) : undefined}
          onOpenBooking={() => handleOpenBooking()}
          onQuickLookup={() => jumpToLookup()}
          onOpenDashboard={() => setDashboardOpen(true)}
        />

        <VoiceReminderSection
          audioUrl={activeAudioUrl}
          audioMeta={audioMeta}
          playbackSpeed={playbackSpeed}
          onPlaybackSpeedChange={handleSpeedChange}
          onUploadAudio={handleUploadAudio}
          onRemoveAudio={handleRemoveAudio}
          onSimulateCall={() => openCallSimulation()}
        />

        <ClinicUpdatesSection announcements={announcements} />

        <ClinicGallerySection />

        <MedicalGuideSection />

        <HealthAwarenessBoard onOpenBooking={() => handleOpenBooking()} />

        <GrowthCalculatorSection onOpenBooking={() => handleOpenBooking()} />

        <ParentReviewsSection honorReviews={settings.honorReviews || []} />

        <PatientLookupSection
          allBookings={bookings}
          queue={priorityQueue}
          portalBookings={portalBookings}
          portalQueue={portalQueue}
          portalFeedbacks={portalFeedbacks}
          codeStatus={codeStatus}
          codeValid={codeValid}
          codeError={codeError}
          codeExpiresAt={codeExpiresAt}
          portalLoading={portalLoading}
          savedPatientCode={savedPatientCode}
          settings={settings}
          lookupPhone={lookupPhone}
          notifPrefs={notifPrefs}
          onUpdateNotifPrefs={setNotifPrefs}
          onLookupPhoneChange={setLookupPhone}
          onSearchPortal={handleSearchPortal}
          onSavePatientCode={handleSavePatientCode}
          onForgetPatientCode={handleForgetPatientCode}
          onPatientCheckin={handlePatientCheckin}
          onPatientSkipTurn={handlePatientSkipTurn}
          onRespondTransfer={handleRespondTransfer}
          onSubmitFeedback={handleSubmitFeedback}
          onPostponeBooking={handlePostponeBooking}
          onCancelBooking={handleCancelBooking}
          onSimulateCallFor={(name, time, date) => openCallSimulation(name, time, date)}
          onOpenBooking={() => handleOpenBooking()}
        />
      </main>

      <Footer onOpenDashboard={() => setDashboardOpen(true)} />

      {/* Mobile Quick Action Bar */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[#0F2942]/10 bg-white/95 backdrop-blur-md px-3 py-2 flex items-center justify-between gap-2 shadow-lg">
        <a
          href="#priority"
          className="flex flex-col items-center justify-center rounded-xl bg-[#F0F9F8] px-3 py-1.5 text-[11px] font-bold text-[#0F2942] tabular-nums"
        >
          <span className="text-[10px] text-[#0D9488]">الدور الآن</span>
          <span>{inRoomNow ? `#${inRoomNow.queueNumber}` : `${todayAll.length} انتظار`}</span>
        </a>
        <button
          type="button"
          onClick={() => handleOpenBooking()}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0D9488] py-2.5 text-xs font-extrabold text-white shadow-sm cursor-pointer"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>احجز الآن</span>
        </button>
        <button
          type="button"
          onClick={() => jumpToLookup()}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0F2942]/15 bg-white px-4 py-2.5 text-xs font-extrabold text-[#0F2942] cursor-pointer"
        >
          <Search className="h-3.5 w-3.5 text-[#0D9488]" />
          <span>حجزي</span>
        </button>
      </div>

      <BookingModal
        isOpen={bookingModalOpen}
        initialServiceId={selectedServiceId}
        allBookings={bookings}
        settings={settings}
        onClose={() => setBookingModalOpen(false)}
        onCreateBooking={handleCreateBooking}
        onSimulateCallFor={(name, time, date) => openCallSimulation(name, time, date)}
        onOpenLookup={(phone) => jumpToLookup(phone)}
      />

      <ReceptionDashboardModal
        isOpen={dashboardOpen}
        onClose={() => setDashboardOpen(false)}
        onAuthenticate={handleAdminAuthenticate}
        onFollowupSaved={handleFollowupSaved}
        onMarkPresentByStaff={handleMarkPresentByStaff}
        onGrantGrace={handleGrantGrace}
        onTransferDay={handleTransferDay}
        onReplyFeedback={handleReplyFeedback}
        onToggleHonorReview={handleToggleHonorReview}
        onTogglePatientCode={handleTogglePatientCode}
        queue={priorityQueue}
        allBookings={bookings}
        settings={settings}
        announcements={announcements}
        patientCodes={patientCodes}
        feedbacks={allFeedbacks}
        lastQueueNotice={lastQueueNotice}
        onUpdateSettings={handleUpdateSettings}
        onCallNext={handleCallNext}
        onMarkInRoom={handleMarkInRoom}
        onMarkCompleted={handleMarkCompleted}
        onUpdatePaymentStatus={handleUpdatePaymentStatus}
        onPostpone={handlePostponeBooking}
        onCancel={handleCancelBooking}
        onAddAnnouncement={handleAddAnnouncement}
        onDeleteAnnouncement={handleDeleteAnnouncement}
      />

      <IncomingCallPreview
        isOpen={callPreview.isOpen}
        childName={callPreview.childName}
        appointmentTime={callPreview.appointmentTime}
        appointmentDate={callPreview.appointmentDate}
        audioUrl={activeAudioUrl}
        playbackSpeed={playbackSpeed}
        hasCustomAudio={Boolean(audioMeta)}
        onClose={() => setCallPreview((prev) => ({ ...prev, isOpen: false }))}
      />

      <OfflineIndicator
        syncStatus={syncStatus}
        syncError={syncError}
        isRetrying={isRefreshing}
        onRetry={() => syncFromGas({ force: true })}
      />
    </div>
  );
}
