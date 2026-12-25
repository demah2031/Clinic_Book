import {
  BellRing,
  BookOpen,
  Camera,
  ClipboardCheck,
  Stethoscope,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientMusicToggle } from './components/AmbientMusicToggle';
import { BookingModal } from './components/BookingModal';
import { ClinicGallerySection } from './components/ClinicGallerySection';
import { ClinicMapStrip } from './components/ClinicMapStrip';
import { ClinicUpdatesSection } from './components/ClinicUpdatesSection';
import { CollapsibleSection } from './components/CollapsibleSection';
import { Footer } from './components/Footer';
import { GrowthCalculatorSection } from './components/GrowthCalculatorSection';
import { Header } from './components/Header';
import { HealthAwarenessBoard } from './components/HealthAwarenessBoard';
import { HeroSection } from './components/HeroSection';
import { IncomingCallPreview } from './components/IncomingCallPreview';
import { KidsWaitingGame } from './components/KidsWaitingGame';
import { MedicalGuideSection } from './components/MedicalGuideSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PageHeaderBar } from './components/PageHeaderBar';
import { ParentReviewsSection } from './components/ParentReviewsSection';
import { PatientLookupSection } from './components/PatientLookupSection';
import { PriorityQueueSection } from './components/PriorityQueueSection';
import { QuickExploreHub } from './components/QuickExploreHub';
import { ReceptionDashboardModal } from './components/ReceptionDashboardModal';
import { ServicesSection } from './components/ServicesSection';
import { SitemapPage } from './components/SitemapPage';
import { VoiceReminderSection } from './components/VoiceReminderSection';
import { APP_ROUTES, parseRouteFromHash, type AppRoute } from './routes';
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
import { loadReminderAudio } from './utils/audioStore';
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
  issuePatientCodeInGas,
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
const GAS_SYNCED_STORAGE_KEY = 'radwan_pediatric_gas_synced_v1';
const SPEED_STORAGE_KEY = 'radwan_pediatric_audio_speed_v1';
const SETTINGS_STORAGE_KEY = 'radwan_pediatric_settings_v2';
const ANNOUNCEMENTS_STORAGE_KEY = 'radwan_pediatric_announcements_v2';
const PATIENT_CODE_STORAGE_KEY = 'radwan_clinic_patient_code_v1';
const PATIENT_CODES_BY_PHONE_KEY = 'radwan_clinic_patient_codes_by_phone_v1';
const TRACKED_PHONE_STORAGE_KEY = 'radwan_clinic_tracked_phone_v1';

function loadCodesByPhone(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PATIENT_CODES_BY_PHONE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

export default function App() {
  const [bookings, setBookings] = useState<Booking[]>(() => {
    const gasLive = isGasConfigured();
    try {
      const hasLiveSync = localStorage.getItem(GAS_SYNCED_STORAGE_KEY) === '1';
      if (!gasLive || hasLiveSync) {
        const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Booking[];
          if (Array.isArray(parsed) && (gasLive || parsed.length > 0)) {
            return parsed;
          }
        }
      }
    } catch {
      // Fall back below
    }
    return gasLive ? [] : createInitialBookings();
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
    } catch {
      // Use defaults
    }
    return DEFAULT_SETTINGS;
  });

  const [announcements, setAnnouncements] = useState<ClinicAnnouncement[]>(() => {
    try {
      const raw = localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ClinicAnnouncement[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Use defaults
    }
    return DEFAULT_ANNOUNCEMENTS;
  });

  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() =>
    loadNotificationPrefs()
  );

  const [lookupPhone, setLookupPhone] = useState<string>(() => {
    try {
      return localStorage.getItem(TRACKED_PHONE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [codesByPhone, setCodesByPhone] = useState<Record<string, string>>(() => loadCodesByPhone());
  const [savedPatientCode, setSavedPatientCode] = useState<string>(() => {
    try {
      const phone = normalizeEgyptianPhone(localStorage.getItem(TRACKED_PHONE_STORAGE_KEY) || '');
      const map = loadCodesByPhone();
      if (phone && map[phone]) return map[phone];
      return localStorage.getItem(PATIENT_CODE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const storeCodeForPhone = useCallback((phone: string, code: string) => {
    const cleanPhone = normalizeEgyptianPhone(phone);
    if (cleanPhone.length === 11 && code) {
      setCodesByPhone((prev) => {
        const next = { ...prev, [cleanPhone]: code };
        try {
          localStorage.setItem(PATIENT_CODES_BY_PHONE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
    setSavedPatientCode(code);
    try {
      if (code) localStorage.setItem(PATIENT_CODE_STORAGE_KEY, code);
      else localStorage.removeItem(PATIENT_CODE_STORAGE_KEY);
    } catch {}
  }, []);

  // Patient portal state
  const [portalBookings, setPortalBookings] = useState<Booking[]>([]);
  const [portalQueue, setPortalQueue] = useState<QueueEntry[]>([]);
  const [portalFeedbacks, setPortalFeedbacks] = useState<PatientFeedback[]>([]);
  const [codeStatus, setCodeStatus] = useState<'active' | 'blocked' | 'expired' | 'none'>('none');
  const [codeValid, setCodeValid] = useState(false);
  const [codeError, setCodeError] = useState<string | undefined>(undefined);
  const [codeExpiresAt, setCodeExpiresAt] = useState<number | undefined>(undefined);
  const [portalLoading, setPortalLoading] = useState(false);

  // Admin state (only loaded after PIN auth)
  const [adminPin, setAdminPin] = useState('');
  const [patientCodes, setPatientCodes] = useState<PatientCodeRecord[]>([]);
  const [feedbacks, setFeedbacks] = useState<PatientFeedback[]>([]);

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
  const [inAppAlert, setInAppAlert] = useState<{
    title: string;
    body: string;
    soundKey?: ClinicSoundKey;
    urgent?: boolean;
  } | null>(null);

  const firedAlertsRef = useRef<Set<string>>(new Set());
  const inFlightMutationsRef = useRef(0);
  const lastMutationAtRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [activeRoute, setActiveRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseRouteFromHash(window.location.hash) : 'home'
  );

  useEffect(() => {
    const syncHash = () => {
      setActiveRoute(parseRouteFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const navigateTo = useCallback((route: AppRoute) => {
    setActiveRoute(route);
    const targetHash = APP_ROUTES[route].hash;
    if (typeof window !== 'undefined') {
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Custom voice reminder audio file (stored in IndexedDB across refreshes)
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMeta, setAudioMeta] = useState<UploadedAudioMeta | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const [playbackSpeed] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(SPEED_STORAGE_KEY));
      if (!Number.isNaN(saved) && saved >= 0.9 && saved <= 1.6) return saved;
    } catch {
      // Ignore storage error
    }
    return 1.1;
  });

  // Incoming call simulation state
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

  // Persist local preferences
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

  const applyServerSettings = useCallback((incoming?: Partial<ClinicSettings> | null) => {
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

  const refreshPatientPortal = useCallback(async (phone: string, code?: string) => {
    const cleanPhone = normalizeEgyptianPhone(phone);
    if (!isGasConfigured() || cleanPhone.length !== 11) return;
    try {
      const res = await fetchPatientPortalFromGas(cleanPhone, code);
      if (!mountedRef.current) return;
      setPortalBookings(res.bookings || []);
      setPortalQueue(res.queue || []);
      setPortalFeedbacks(res.feedbacks || []);
      setCodeStatus(res.codeStatus || 'none');
      setCodeValid(Boolean(res.codeValid));
      setCodeError(res.codeError);
      setCodeExpiresAt(res.codeExpiresAt);
    } catch {
      // Keep last known portal data on transient error
    }
  }, []);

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
        if (dashboardOpen && adminPin) {
          const adminRes = await fetchAdminDataFromGas(adminPin);
          if (!mountedRef.current) return;
          if (adminRes.bookings) setBookings(adminRes.bookings);
          if (adminRes.patientCodes) setPatientCodes(adminRes.patientCodes);
          if (adminRes.feedbacks) setFeedbacks(adminRes.feedbacks);
          applyServerSettings(adminRes.settings);
        } else {
          const pubRes = await fetchPublicFromGas();
          if (!mountedRef.current || !pubRes) return;
          if (!options?.force && inFlightMutationsRef.current > 0) return;
          setBookings(pubRes.bookings);
          applyServerSettings(pubRes.settings);
        }

        try {
          localStorage.setItem(GAS_SYNCED_STORAGE_KEY, '1');
        } catch {}

        if (lookupPhone && normalizeEgyptianPhone(lookupPhone).length === 11) {
          await refreshPatientPortal(lookupPhone, savedPatientCode || undefined);
        }

        if (mountedRef.current) {
          setSyncStatus('online');
          setSyncError(null);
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
    [adminPin, applyServerSettings, dashboardOpen, lookupPhone, refreshPatientPortal, savedPatientCode]
  );

  // Initial fetch + periodic live sync + reconnect listeners
  useEffect(() => {
    if (!isGasConfigured()) return;
    syncFromGas({ force: true });

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromGas();
      }
    }, 10 * 1000);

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

  // Refresh when doctor opens dashboard
  useEffect(() => {
    if (dashboardOpen && isGasConfigured()) {
      syncFromGas({ force: true });
    }
  }, [dashboardOpen, syncFromGas]);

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

  // Keep dynamic queue ETAs fresh every 30s
  useEffect(() => {
    const id = window.setInterval(() => setQueueClockNow(Date.now()), 30 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const priorityQueue = useMemo(
    () => computePriorityQueue(bookings, queueClockNow, settings),
    [bookings, queueClockNow, settings]
  );

  // Instant turn / grace / reminder alerts for the tracked phone
  useEffect(() => {
    if (notifPrefs.mode === 'off') return;
    const cleanPhone = normalizeEgyptianPhone(notifPrefs.phone || lookupPhone);
    if (!cleanPhone || cleanPhone.length !== 11) return;

    const tracked = (portalQueue.length > 0 ? portalQueue : priorityQueue).find(
      (q) => !q.phone || normalizeEgyptianPhone(q.phone) === cleanPhone
    );
    if (!tracked) return;

    const computedFallback = priorityQueue.find((q) => q.id === tracked.id);
    const patientsAhead =
      typeof tracked.patientsAhead === 'number'
        ? tracked.patientsAhead
        : computedFallback?.patientsAhead;

    const fireAlert = (
      key: string,
      title: string,
      body: string,
      soundKey: ClinicSoundKey,
      urgent = false
    ) => {
      if (firedAlertsRef.current.has(key)) return;
      firedAlertsRef.current.add(key);
      setInAppAlert({ title, body, soundKey, urgent });
      triggerClinicVibration(urgent ? [300, 100, 300, 100, 400] : [200, 100, 220]);
      playClinicSound(soundKey, { vibrate: true, fallbackSpeech: body });
      showClinicNotification(title, body, { vibrate: true, tag: key });
    };

    if (
      tracked.graceUntil &&
      tracked.graceUntil > Date.now() &&
      tracked.arrivalStatus === 'waiting'
    ) {
      fireAlert(
        `grace-${tracked.id}-${tracked.graceUntil}`,
        `تنبيه عاجل: مهلة ${tracked.graceMinutes || 5} دقائق`,
        `أعطاك الطبيب مهلة ${tracked.graceMinutes || 5} دقائق. عند وصولك اضغط فورًا على "حاضر في العيادة".`,
        'almost_turn_2_ahead',
        true
      );
    }

    if (tracked.status === 'in_room') {
      fireAlert(
        `turn-now-${tracked.id}`,
        `جاء دورك الآن — ${tracked.childName}`,
        'تفضل بالدخول الآن إلى غرفة الكشف عند د. رضوان.',
        'your_turn_now',
        true
      );
    } else {
      if (patientsAhead === 2) {
        fireAlert(
          `2-ahead-${tracked.id}`,
          `أمامك حالتان فقط — ${tracked.childName}`,
          'استعد وتوجه للعيادة الآن، لم يتبق إلا حالتين أمام طفلك.',
          'almost_turn_2_ahead',
          true
        );
      } else if (patientsAhead === 1 && notifPrefs.mode === 'all') {
        fireAlert(
          `1-ahead-${tracked.id}`,
          'أنت التالي — أمامك حالة واحدة فقط',
          'اقترب من غرفة الكشف استعدادًا للدخول مباشرة.',
          'next_in_line_1_ahead',
          false
        );
      }

      if (tracked.date === getTodayIso()) {
        const now = new Date();
        const nowMins = now.getHours() * 60 + now.getMinutes();
        const diff = timeToMinutes(tracked.appointmentTime) - nowMins;
        if (diff >= 50 && diff <= 65) {
          fireAlert(
            `1h-${tracked.id}`,
            `باقي ساعة على ميعاد ${tracked.childName}`,
            `موعدكم الساعة ${tracked.appointmentTime} — استعدوا للتحرك بهدوء.`,
            'reminder_1_hour'
          );
        } else if (notifPrefs.mode === 'all' && diff >= 25 && diff <= 35) {
          fireAlert(
            `30m-${tracked.id}`,
            `باقي نصف ساعة على موعد ${tracked.childName}`,
            'الوقت المناسب للتحرك للعيادة الآن.',
            'reminder_30_min'
          );
        }
      }
    }
  }, [priorityQueue, portalQueue, notifPrefs, lookupPhone]);

  // Periodic reminder loop when mode === 'all'
  useEffect(() => {
    if (notifPrefs.mode !== 'all' || !notifPrefs.enabled) return;
    const cleanPhone = normalizeEgyptianPhone(notifPrefs.phone || lookupPhone);
    if (!cleanPhone) return;
    const ms = notifPrefs.intervalMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      const match = (portalQueue.length > 0 ? portalQueue : priorityQueue).find(
        (q) => !q.phone || normalizeEgyptianPhone(q.phone) === cleanPhone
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

  const runMutation = async <T,>(fn: () => Promise<T>): Promise<T> => {
    inFlightMutationsRef.current += 1;
    setSyncStatus('syncing');
    try {
      const res = await fn();
      if (mountedRef.current) {
        setSyncStatus('online');
        setSyncError(null);
      }
      return res;
    } catch (err) {
      const hasServerJson = Boolean(
        err && typeof err === 'object' && 'meta' in err && (err as { meta?: unknown }).meta
      );
      if (mountedRef.current) {
        if (hasServerJson) {
          setSyncStatus('online');
          setSyncError(null);
        } else {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'تعذر الحفظ على Google Sheets');
        }
      }
      throw err;
    } finally {
      inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
      lastMutationAtRef.current = Date.now();
    }
  };

  const generateFourDigitCode = (): string => {
    try {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return String(1000 + (arr[0] % 9000));
    } catch {
      return String(Math.floor(1000 + Math.random() * 9000));
    }
  };

  const handleCreateBooking = async (
    payload: Omit<Booking, 'id' | 'bookedAt' | 'status' | 'postponeCount'>,
    proof?: { base64: string; mimeType: string; fileName: string }
  ) => {
    await unlockAudioPlayback();
    const generatedCode = generateFourDigitCode();

    if (isGasConfigured()) {
      const res = await runMutation(() => createBookingInGas(payload, proof, generatedCode));
      if (res.bookings) setBookings(res.bookings);
      const issuedCode = res.patientCodeBlocked ? '' : res.patientCode || generatedCode;
      if (issuedCode) {
        storeCodeForPhone(payload.phone, issuedCode);
      }
      setLookupPhone(payload.phone);
      setNotifPrefs((prev) => ({ ...prev, phone: payload.phone, enabled: prev.mode !== 'off' }));
      playClinicSound('booking_confirmed', { vibrate: true });
      await refreshPatientPortal(payload.phone, issuedCode || undefined);
      const fallbackEntry: QueueEntry = {
        ...payload,
        id: `bk-${Date.now()}`,
        bookedAt: Date.now(),
        status: 'confirmed',
        postponeCount: 0,
        queueNumber: res.queue?.length || 1,
        reminderCallTime: shiftTime(payload.appointmentTime, -60),
        arriveByTime: shiftTime(payload.appointmentTime, -5),
        patientsAhead: Math.max(0, (res.queue?.length || 1) - 1),
        estimatedWaitMinutes: 20,
        estimatedEnterTime: payload.appointmentTime,
        isAlmostTurn: true,
        turnAlertLabel: 'تم تسجيل الحجز',
      };
      return {
        entry: res.entry || fallbackEntry,
        patientCode: issuedCode || undefined,
        patientCodeIsNew: res.patientCodeIsNew ?? true,
        patientCodeBlocked: res.patientCodeBlocked,
      };
    }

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
    const localCode = codesByPhone[normalizeEgyptianPhone(newBooking.phone)] || generatedCode;
    storeCodeForPhone(newBooking.phone, localCode);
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
      patientCode: localCode,
      patientCodeIsNew: true,
    };
  };

  const handleSearchPortal = async (phone: string, code?: string) => {
    const cleanPhone = normalizeEgyptianPhone(phone);
    setLookupPhone(cleanPhone);
    const rememberedCode = code || (cleanPhone.length === 11 ? codesByPhone[cleanPhone] : '') || '';
    setSavedPatientCode(rememberedCode);
    if (!isGasConfigured()) {
      const localMatch = codesByPhone[cleanPhone];
      if (!localMatch) {
        setCodeStatus('none');
        setCodeValid(false);
        setCodeError(undefined);
      } else if (rememberedCode === localMatch) {
        setCodeStatus('active');
        setCodeValid(true);
        setCodeError(undefined);
      } else {
        setCodeStatus('active');
        setCodeValid(false);
        setCodeError(rememberedCode ? 'الكود السري غير صحيح.' : undefined);
      }
      return;
    }
    setPortalLoading(true);
    try {
      await refreshPatientPortal(cleanPhone, rememberedCode || undefined);
    } finally {
      if (mountedRef.current) setPortalLoading(false);
    }
  };

  const handleSavePatientCode = async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;
    storeCodeForPhone(lookupPhone, trimmed);
    await handleSearchPortal(lookupPhone, trimmed);
  };

  const handleIssuePatientCode = async (): Promise<string | void> => {
    const cleanPhone = normalizeEgyptianPhone(lookupPhone);
    if (cleanPhone.length !== 11) {
      throw new Error('يرجى إدخال رقم هاتف مكون من 11 رقمًا أولًا.');
    }
    const generated = generateFourDigitCode();
    if (!isGasConfigured()) {
      storeCodeForPhone(cleanPhone, generated);
      setCodeStatus('active');
      setCodeValid(true);
      setCodeError(undefined);
      return generated;
    }
    try {
      const res = await runMutation(() => issuePatientCodeInGas(cleanPhone, generated));
      const issued = res.patientCode || generated;
      storeCodeForPhone(cleanPhone, issued);
      setCodeStatus('active');
      setCodeValid(true);
      setCodeError(undefined);
      setCodeExpiresAt(res.codeExpiresAt);
      await refreshPatientPortal(cleanPhone, issued);
      return issued;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('إجراء غير معروف')) {
        const localSaved = codesByPhone[cleanPhone];
        if (localSaved) {
          setSavedPatientCode(localSaved);
          setCodeError(undefined);
          await refreshPatientPortal(cleanPhone, localSaved);
          return localSaved;
        }
        throw new Error(
          'النسخة المنشورة من سكريبت الشيت قديمة ولا تدعم طلب الكود التلقائي بعد. يرجى تحديث وإعادة نشر ملف السكريبت كإصدار جديد في جوجل، أو إدخال الكود الذي وصلك عند الحجز.'
        );
      }
      throw err;
    }
  };

  const handleForgetPatientCode = () => {
    const cleanPhone = normalizeEgyptianPhone(lookupPhone);
    if (cleanPhone.length === 11) {
      setCodesByPhone((prev) => {
        const next = { ...prev };
        delete next[cleanPhone];
        try {
          localStorage.setItem(PATIENT_CODES_BY_PHONE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
    setSavedPatientCode('');
    setCodeValid(false);
    setPortalFeedbacks([]);
    try {
      localStorage.removeItem(PATIENT_CODE_STORAGE_KEY);
    } catch {}
  };

  const handlePatientCheckin = async (id: string) => {
    if (isGasConfigured()) {
      const res = await runMutation(() => patientCheckinInGas(id, false));
      if (res.bookings) setBookings(res.bookings);
      await refreshPatientPortal(lookupPhone, savedPatientCode || undefined);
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
      const res = await runMutation(() => patientSkipTurnInGas(id));
      if (res.bookings) setBookings(res.bookings);
      await refreshPatientPortal(lookupPhone, savedPatientCode || undefined);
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
      const res = await runMutation(() => respondTransferInGas(id, accept, newDate, newTime));
      if (res.bookings) setBookings(res.bookings);
      await refreshPatientPortal(lookupPhone, savedPatientCode || undefined);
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
      const res = await runMutation(() => submitFeedbackInGas(payload));
      if (res.feedbacks) setPortalFeedbacks(res.feedbacks);
    }
  };

  const handlePostponeBooking = async (id: string, deltaMinutes: number, pin?: string) => {
    if (isGasConfigured()) {
      const res = await runMutation(() => postponeBookingInGas(id, deltaMinutes, pin));
      if (res.bookings) setBookings(res.bookings);
      if (lookupPhone) await refreshPatientPortal(lookupPhone, savedPatientCode || undefined);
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
      const res = await runMutation(() => cancelBookingInGas(id, pin));
      if (res.bookings) setBookings(res.bookings);
      if (lookupPhone) await refreshPatientPortal(lookupPhone, savedPatientCode || undefined);
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b))
      );
    }
  };

  const handleAuthenticate = async (pin: string) => {
    if (!isGasConfigured()) {
      if (pin !== settings.staffPin) {
        throw new Error('الرمز السري غير صحيح.');
      }
      setAdminPin(pin);
      return;
    }
    const res = await fetchAdminDataFromGas(pin);
    setAdminPin(pin);
    if (res.bookings) setBookings(res.bookings);
    if (res.patientCodes) setPatientCodes(res.patientCodes);
    if (res.feedbacks) setFeedbacks(res.feedbacks);
    applyServerSettings(res.settings);
  };

  const handleUpdateSettings = async (next: ClinicSettings, pin: string) => {
    setSettings(next);
    if (isGasConfigured()) {
      const res = await runMutation(() => saveSettingsInGas(next, pin));
      applyServerSettings(res.settings);
    }
  };

  const handleUpdatePaymentStatus = async (
    id: string,
    nextStatus: PaymentStatus,
    pin: string
  ) => {
    if (isGasConfigured()) {
      const res = await runMutation(() => updatePaymentInGas(id, nextStatus, pin));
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
      const res = await runMutation(() => updateBookingStatusInGas(id, 'in_room', pin));
      if (res.bookings) setBookings(res.bookings);
    } else {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? { ...b, status: 'in_room', enteredAt: now, graceUntil: undefined }
            : b.status === 'in_room'
            ? { ...b, status: 'completed', completedAt: now }
            : b
        )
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
      const res = await runMutation(() => updateBookingStatusInGas(id, 'completed', pin));
      if (res.bookings) setBookings(res.bookings);
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'completed', completedAt: now } : b))
      );
    }
    setQueueClockNow(now);
    if (target) notifyQueueShift(target.childName, null, Math.max(0, priorityQueue.length - 1));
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
      const res = await runMutation(() =>
        createFollowupInGas(sourceId, date, time, pin, options)
      );
      if (res.bookings) setBookings(res.bookings);
    }
    playClinicSound('followup_booked');
  };

  const handleMarkPresentByStaff = async (id: string, pin: string) => {
    if (isGasConfigured()) {
      const res = await runMutation(() => patientCheckinInGas(id, true, pin));
      if (res.bookings) setBookings(res.bookings);
    }
  };

  const handleGrantGrace = async (id: string, minutes: number, pin: string) => {
    if (isGasConfigured()) {
      const res = await runMutation(() => grantGraceInGas(id, minutes, pin));
      if (res.bookings) setBookings(res.bookings);
    }
  };

  const handleTransferDay = async (
    fromDate: string,
    toDate: string,
    compressDay: boolean,
    pin: string
  ) => {
    const res = await runMutation(() => transferDayInGas(fromDate, toDate, compressDay, pin));
    if (res.bookings) setBookings(res.bookings);
    applyServerSettings(res.settings);
    return {
      movedCount: res.movedCount || 0,
      movedList: res.movedList || [],
    };
  };

  const handleReplyFeedback = async (feedbackId: string, reply: string, pin: string) => {
    const res = await runMutation(() => adminReplyFeedbackInGas(feedbackId, reply, pin));
    if (res.feedbacks) setFeedbacks(res.feedbacks);
  };

  const handleToggleHonorReview = async (
    feedbackId: string,
    showOnHonorBoard: boolean,
    pin: string
  ) => {
    const res = await runMutation(() =>
      toggleHonorReviewInGas(feedbackId, showOnHonorBoard, pin)
    );
    if (res.feedbacks) setFeedbacks(res.feedbacks);
    applyServerSettings(res.settings);
  };

  const handleTogglePatientCode = async (phone: string, blocked: boolean, pin: string) => {
    if (!isGasConfigured()) {
      setPatientCodes((prev) =>
        prev.map((pc) => (pc.phone === phone ? { ...pc, blocked } : pc))
      );
      if (normalizeEgyptianPhone(lookupPhone) === normalizeEgyptianPhone(phone)) {
        setCodeStatus(blocked ? 'blocked' : 'active');
        if (blocked) setCodeValid(false);
      }
      return;
    }
    const res = await runMutation(() => togglePatientCodeInGas(phone, blocked, pin));
    if (res.patientCodes) setPatientCodes(res.patientCodes);
    if (normalizeEgyptianPhone(lookupPhone) === normalizeEgyptianPhone(phone)) {
      setCodeStatus(blocked ? 'blocked' : 'active');
      if (blocked) {
        setCodeValid(false);
        setPortalFeedbacks([]);
      }
    }
  };

  const handleAddAnnouncement = async (
    ann: Omit<ClinicAnnouncement, 'id' | 'dateLabel'>,
    pin: string
  ) => {
    const nextList: ClinicAnnouncement[] = [
      { ...ann, id: `ann-${Date.now()}`, dateLabel: 'منشور الآن' },
      ...announcements,
    ];
    setAnnouncements(nextList);
    await handleUpdateSettings({ ...settings, announcements: nextList }, pin);
  };

  const handleDeleteAnnouncement = async (id: string, pin: string) => {
    const nextList = announcements.filter((a) => a.id !== id);
    setAnnouncements(nextList);
    await handleUpdateSettings({ ...settings, announcements: nextList }, pin);
  };

  const activeAudioUrl = audioUrl || DEFAULT_REMINDER_AUDIO_URL;

  const jumpToLookup = (prefillPhone?: string) => {
    if (prefillPhone) {
      const cleanPrefill = normalizeEgyptianPhone(prefillPhone);
      setLookupPhone(cleanPrefill);
      const remembered = cleanPrefill.length === 11 ? codesByPhone[cleanPrefill] || '' : '';
      setSavedPatientCode(remembered);
      refreshPatientPortal(cleanPrefill, remembered || undefined);
    }
    navigateTo('booking');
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

  const todayQueue = priorityQueue.filter((q) => q.date === getTodayIso());

  return (
    <div className="min-h-screen bg-[#F6FBFF] text-[#0F2942] overflow-x-clip">
      <Header
        activeRoute={activeRoute}
        onNavigate={navigateTo}
        onOpenBooking={() => handleOpenBooking()}
        onOpenDashboard={() => setDashboardOpen(true)}
      />

      {inAppAlert && (
        <div className="fixed inset-x-3 top-20 z-[70] mx-auto max-w-md rounded-3xl border-2 border-[#0D9488] bg-white p-5 shadow-2xl animate-soft-pop">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white ${
                  inAppAlert.urgent ? 'bg-[#EA580C] animate-pulse' : 'bg-[#0D9488]'
                }`}
              >
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-extrabold text-[#0F2942]">
                  {inAppAlert.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#35516B]">{inAppAlert.body}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInAppAlert(null)}
              aria-label="إغلاق التنبيه"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6FBFF] text-[#0F2942] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {inAppAlert.soundKey && (
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  playClinicSound(inAppAlert.soundKey!, {
                    vibrate: true,
                    fallbackSpeech: inAppAlert.body,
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
                  setInAppAlert(null);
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

      <main className="min-h-[65vh]">
        {activeRoute !== 'home' && (
          <PageHeaderBar route={activeRoute} onNavigate={navigateTo} />
        )}

        <div key={activeRoute} className="animate-page-enter">
          {activeRoute === 'home' && (
            <>
              <HeroSection
                onOpenBooking={() => handleOpenBooking()}
                onJumpToLookup={() => jumpToLookup()}
                onJumpToQueue={() => navigateTo('queue')}
                onTriggerDemoCall={() => openCallSimulation()}
                totalActiveToday={todayQueue.length}
              />

              <QuickExploreHub
                onNavigate={navigateTo}
                onOpenDashboard={() => setDashboardOpen(true)}
                totalActiveToday={todayQueue.length}
                reviewsCount={(settings.honorReviews || []).length}
              />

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
                onIssuePatientCode={handleIssuePatientCode}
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

              <ClinicGallerySection />

              <ClinicMapStrip onNavigate={navigateTo} />

              <div className="space-y-5 pb-14 pt-4">
                <CollapsibleSection
                  id="prep-checklist"
                  title="حقيبة الاستعداد قبل الكشف ورسالة التأكيد"
                  subtitle="قائمة تفاعلية عملية بما تحضره معك + معاينة رسالة واتساب ومكالمة التذكير"
                  icon={<ClipboardCheck className="h-6 w-6" />}
                  accentBg="bg-[#FFF1E8]"
                  accentText="text-[#EA580C]"
                  defaultOpen={true}
                >
                  <VoiceReminderSection
                    audioUrl={activeAudioUrl}
                    audioMeta={audioMeta}
                    playbackSpeed={playbackSpeed}
                    onSimulateCall={() => openCallSimulation()}
                  />
                </CollapsibleSection>

                <CollapsibleSection
                  id="services"
                  title="خدمات العيادة والأسعار"
                  subtitle="اضغط لعرض تخصصات الكشف والمتابعة وحجز الخدمة مباشرة"
                  icon={<Stethoscope className="h-6 w-6" />}
                  accentBg="bg-[#E6F7F5]"
                  accentText="text-[#0D9488]"
                  defaultOpen={false}
                >
                  <ServicesSection
                    settings={settings}
                    onSelectService={(srv) => handleOpenBooking(srv)}
                  />
                </CollapsibleSection>
              </div>
            </>
          )}

          {activeRoute === 'queue' && (
            <>
              <PriorityQueueSection
                queue={priorityQueue}
                bookingOpen={settings.bookingOpen}
                isRefreshing={isRefreshing}
                syncError={syncError}
                onRefresh={isGasConfigured() ? () => syncFromGas({ force: true }) : undefined}
                onOpenBooking={() => handleOpenBooking()}
                onQuickLookup={(phone) => jumpToLookup(phone)}
                onOpenDashboard={() => setDashboardOpen(true)}
              />
              <div className="pb-14">
                <CollapsibleSection
                  title="حقيبة الاستعداد قبل الكشف ورسالة التذكير"
                  subtitle="تأكد من تجهيز دفتر التطعيمات والأدوية قبل التحرك إلى العيادة"
                  icon={<ClipboardCheck className="h-6 w-6" />}
                  accentBg="bg-[#FFF1E8]"
                  accentText="text-[#EA580C]"
                  defaultOpen={false}
                >
                  <VoiceReminderSection
                    audioUrl={activeAudioUrl}
                    audioMeta={audioMeta}
                    playbackSpeed={playbackSpeed}
                    onSimulateCall={() => openCallSimulation()}
                  />
                </CollapsibleSection>
              </div>
            </>
          )}

          {activeRoute === 'booking' && (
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
              onIssuePatientCode={handleIssuePatientCode}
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
          )}

          {activeRoute === 'reviews' && (
            <ParentReviewsSection honorReviews={settings.honorReviews || []} />
          )}

          {activeRoute === 'growth' && (
            <GrowthCalculatorSection onOpenBooking={() => handleOpenBooking()} />
          )}

          {activeRoute === 'guide' && (
            <div className="pb-14">
              <MedicalGuideSection />
              <div className="mt-6">
                <CollapsibleSection
                  title="لوحة التوعية الصحية وجدول التطعيمات"
                  subtitle="الأمراض الموسمية، التسنين، أمراض الطفولة، وحاسبة مواعيد تطعيمات مصر"
                  icon={<BookOpen className="h-6 w-6" />}
                  accentBg="bg-[#E6F7F5]"
                  accentText="text-[#0D9488]"
                  defaultOpen={false}
                >
                  <HealthAwarenessBoard onOpenBooking={() => handleOpenBooking()} />
                </CollapsibleSection>
              </div>
            </div>
          )}

          {activeRoute === 'clinic' && (
            <div className="pb-14">
              <ClinicUpdatesSection announcements={announcements} />
              <div className="mt-6">
                <CollapsibleSection
                  title="جولة مصورة داخل العيادة"
                  subtitle="شاهد صور غرف الكشف والانتظار المجهزة لراحة طفلك"
                  icon={<Camera className="h-6 w-6" />}
                  accentBg="bg-[#E0F2FE]"
                  accentText="text-[#0284C7]"
                  defaultOpen={false}
                >
                  <ClinicGallerySection />
                </CollapsibleSection>
              </div>
            </div>
          )}

          {activeRoute === 'game' && <KidsWaitingGame onNavigate={navigateTo} />}

          {activeRoute === 'sitemap' && (
            <SitemapPage
              onNavigate={navigateTo}
              onOpenBooking={() => handleOpenBooking()}
              onOpenDashboard={() => setDashboardOpen(true)}
            />
          )}
        </div>
      </main>

      <Footer onNavigate={navigateTo} onOpenDashboard={() => setDashboardOpen(true)} />

      <AmbientMusicToggle />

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
        onAuthenticate={handleAuthenticate}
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
        feedbacks={feedbacks}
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
