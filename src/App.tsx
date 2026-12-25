import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookingModal } from './components/BookingModal';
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
  normalizeEgyptianPhone,
  shiftTime,
} from './data/clinicData';
import {
  Booking,
  ClinicAnnouncement,
  ClinicSettings,
  NotificationPrefs,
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
  cancelBookingInGas,
  createBookingInGas,
  fetchAllFromGas,
  isGasConfigured,
  postponeBookingInGas,
  saveSettingsInGas,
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

const BOOKINGS_STORAGE_KEY = 'radwan_pediatric_bookings_v1';
const GAS_SYNCED_STORAGE_KEY = 'radwan_pediatric_gas_synced_v1';
const SPEED_STORAGE_KEY = 'radwan_pediatric_audio_speed_v1';
const SETTINGS_STORAGE_KEY = 'radwan_pediatric_settings_v1';
const ANNOUNCEMENTS_STORAGE_KEY = 'radwan_pediatric_announcements_v1';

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

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [lookupPhone, setLookupPhone] = useState('');
  const [lastQueueNotice, setLastQueueNotice] = useState<string | null>(null);
  const [queueClockNow, setQueueClockNow] = useState<number>(() => Date.now());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const lastAlertKeyRef = useRef<string>('');
  const inFlightMutationsRef = useRef(0);
  const lastMutationAtRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Custom voice reminder audio file (stored in IndexedDB across refreshes)
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMeta, setAudioMeta] = useState<UploadedAudioMeta | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(SPEED_STORAGE_KEY));
      if (!Number.isNaN(saved) && saved >= 0.9 && saved <= 1.6) return saved;
    } catch {
      // Ignore storage error
    }
    return 1.2;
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

  // Persist bookings, settings, announcements, and notification preferences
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

  const syncFromGas = useCallback(async (options?: { force?: boolean }) => {
    if (!isGasConfigured()) return;
    if (!options?.force) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (inFlightMutationsRef.current > 0) return;
      if (Date.now() - lastMutationAtRef.current < 4000) return;
    }
    if (options?.force && mountedRef.current) setIsRefreshing(true);
    try {
      const res = await fetchAllFromGas();
      if (!mountedRef.current || !res) return;
      if (!options?.force && inFlightMutationsRef.current > 0) return;
      setBookings(res.bookings);
      setSyncError(null);
      try {
        localStorage.setItem(GAS_SYNCED_STORAGE_KEY, '1');
      } catch {}
      if (res.settings) {
        setSettings((prev) => ({
          ...prev,
          ...res.settings,
          serviceFees: {
            ...prev.serviceFees,
            ...(res.settings?.serviceFees || {}),
          },
        }));
      }
      setQueueClockNow(Date.now());
    } catch (err) {
      if (mountedRef.current && options?.force) {
        setSyncError(
          err instanceof Error
            ? err.message
            : 'تعذر تحديث البيانات من الشيت، تحقق من الإنترنت أو رابط النشر.'
        );
      }
    } finally {
      if (options?.force && mountedRef.current) setIsRefreshing(false);
    }
  }, []);

  const runGasMutation = useCallback(
    (promise: Promise<{ bookings?: Booking[] }>) => {
      inFlightMutationsRef.current += 1;
      promise
        .then((res) => {
          if (mountedRef.current && res.bookings && Array.isArray(res.bookings)) {
            setBookings(res.bookings);
            setSyncError(null);
            try {
              localStorage.setItem(GAS_SYNCED_STORAGE_KEY, '1');
            } catch {}
          }
        })
        .catch((err) => {
          if (mountedRef.current) {
            setSyncError(
              err instanceof Error
                ? err.message
                : 'تعذر حفظ التحديث على Google Sheets، يرجى المحاولة مجددًا.'
            );
          }
        })
        .finally(() => {
          inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
          lastMutationAtRef.current = Date.now();
        });
    },
    []
  );

  // Initial fetch + periodic live sync every 20s + refresh when returning to tab/app
  useEffect(() => {
    if (!isGasConfigured()) return;
    syncFromGas({ force: true });

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromGas();
      }
    }, 20 * 1000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncFromGas();
    };
    const handleFocus = () => syncFromGas();
    const handleOnline = () => syncFromGas({ force: true });

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [syncFromGas]);

  // Refresh latest bookings whenever the doctor opens the dashboard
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

  // Keep dynamic queue ETAs fresh every minute
  useEffect(() => {
    const id = window.setInterval(() => setQueueClockNow(Date.now()), 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const priorityQueue = useMemo(
    () => computePriorityQueue(bookings, queueClockNow),
    [bookings, queueClockNow]
  );

  // Instant turn alert when the doctor advances the queue and tracked patient is <= 2 away
  useEffect(() => {
    if (!notifPrefs.enabled || !notifPrefs.phone) return;
    const targetPhone = normalizeEgyptianPhone(notifPrefs.phone);
    const match = priorityQueue.find(
      (q) => normalizeEgyptianPhone(q.phone) === targetPhone
    );
    if (!match || !match.isAlmostTurn) return;
    const key = `${match.id}-${match.patientsAhead}-${match.estimatedEnterTime}`;
    if (lastAlertKeyRef.current === key) return;
    lastAlertKeyRef.current = key;
    showClinicNotification(
      `تنبيه دورك — ${match.childName}`,
      `${match.turnAlertLabel} · الوقت المتوقع المحدّث الآن: ${match.estimatedEnterTime}`
    );
  }, [priorityQueue, notifPrefs]);

  // Periodic mobile/browser booking notification loop (every 15 / 30 / 60 min)
  useEffect(() => {
    if (!notifPrefs.enabled || !notifPrefs.phone) return;
    const ms = notifPrefs.intervalMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      const targetPhone = normalizeEgyptianPhone(notifPrefs.phone);
      const match = priorityQueue.find(
        (q) => normalizeEgyptianPhone(q.phone) === targetPhone
      );
      if (!match) return;
      const inRoom = priorityQueue.find((q) => q.status === 'in_room');
      const body = buildPeriodicReminderBody(
        match,
        inRoom?.queueNumber ?? null,
        notifPrefs.intervalMinutes
      );
      showClinicNotification('تذكير دوري — عيادة د. رضوان', body);
    }, ms);
    return () => window.clearInterval(timer);
  }, [notifPrefs, priorityQueue]);

  const handleOpenBooking = (service?: ServiceItem) => {
    setSelectedServiceId(service?.id || null);
    setBookingModalOpen(true);
  };

  const handleCreateBooking = (
    payload: Omit<Booking, 'id' | 'bookedAt' | 'status' | 'postponeCount'>,
    proof?: { base64: string; mimeType: string; fileName: string }
  ): QueueEntry => {
    const newBooking: Booking = {
      ...payload,
      id: `bk-${Date.now()}`,
      bookedAt: Date.now(),
      status: 'confirmed',
      postponeCount: 0,
    };
    const nextList = [...bookings, newBooking];
    setBookings(nextList);
    setLookupPhone(newBooking.phone);
    playSoftReceptionChime();

    if (isGasConfigured()) {
      runGasMutation(createBookingInGas(payload, proof));
    }

    const updatedQueue = computePriorityQueue(nextList, Date.now());
    return (
      updatedQueue.find((q) => q.id === newBooking.id) || {
        ...newBooking,
        queueNumber: updatedQueue.length,
        reminderCallTime: shiftTime(newBooking.appointmentTime, -60),
        arriveByTime: shiftTime(newBooking.appointmentTime, -5),
        patientsAhead: Math.max(0, updatedQueue.length - 1),
        estimatedWaitMinutes: 20,
        estimatedEnterTime: newBooking.appointmentTime,
        isAlmostTurn: updatedQueue.length <= 3,
        turnAlertLabel: `أمامك ${Math.max(0, updatedQueue.length - 1)} حالات`,
      }
    );
  };

  const handlePostponeBooking = (id: string, deltaMinutes: number) => {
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
    if (isGasConfigured()) {
      runGasMutation(postponeBookingInGas(id, deltaMinutes));
    }
  };

  const handleCancelBooking = (id: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b))
    );
    if (isGasConfigured()) {
      runGasMutation(cancelBookingInGas(id));
    }
  };

  const handleUpdateSettings = (next: ClinicSettings) => {
    setSettings(next);
    if (isGasConfigured()) {
      runGasMutation(saveSettingsInGas(next));
    }
  };

  const handleUpdatePaymentStatus = (id: string, nextStatus: PaymentStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, paymentStatus: nextStatus } : b))
    );
    if (isGasConfigured()) {
      runGasMutation(updatePaymentInGas(id, nextStatus));
    }
  };

  const notifyQueueShift = (previousName: string | null, nextName: string | null, remainingWaiting: number) => {
    const parts: string[] = [];
    if (previousName) parts.push(`تم شطب «${previousName}» (تم الكشف والانصراف)`);
    if (nextName) parts.push(`دخول «${nextName}» الآن`);
    parts.push(`وتم تحديث أوقات ${remainingWaiting} منتظرين بالخارج وتنبيه الأقرب للدخول`);
    setLastQueueNotice(parts.join(' · '));
  };

  const handleMarkInRoom = (id: string) => {
    const now = Date.now();
    const prevInRoom = bookings.find((b) => b.status === 'in_room' && b.id !== id) || null;
    const entering = bookings.find((b) => b.id === id) || null;

    const nextList = bookings.map((b) => {
      if (b.id === id) return { ...b, status: 'in_room' as const, enteredAt: now };
      if (b.status === 'in_room') {
        return { ...b, status: 'completed' as const, completedAt: now };
      }
      return b;
    });
    setBookings(nextList);
    setQueueClockNow(now);
    playSoftReceptionChime();

    const updatedQueue = computePriorityQueue(nextList, now);
    const waitingLeft = updatedQueue.filter((q) => q.status !== 'in_room').length;
    notifyQueueShift(prevInRoom?.childName ?? null, entering?.childName ?? null, waitingLeft);

    if (isGasConfigured()) {
      runGasMutation(updateBookingStatusInGas(id, 'in_room'));
    }
  };

  const handleMarkCompleted = (id: string) => {
    const now = Date.now();
    const target = bookings.find((b) => b.id === id) || null;
    const nextList = bookings.map((b) =>
      b.id === id ? { ...b, status: 'completed' as const, completedAt: now } : b
    );
    setBookings(nextList);
    setQueueClockNow(now);
    if (target) {
      const updatedQueue = computePriorityQueue(nextList, now);
      notifyQueueShift(target.childName, null, updatedQueue.filter((q) => q.status !== 'in_room').length);
    }
    if (isGasConfigured()) {
      runGasMutation(updateBookingStatusInGas(id, 'completed'));
    }
  };

  const handleCallNext = () => {
    const now = Date.now();
    const current = priorityQueue.find((q) => q.status === 'in_room') || null;
    const nextWaiting = priorityQueue.find((q) => q.status !== 'in_room') || null;

    const nextList = bookings.map((b) => {
      if (current && b.id === current.id) {
        return { ...b, status: 'completed' as const, completedAt: now };
      }
      if (nextWaiting && b.id === nextWaiting.id) {
        return { ...b, status: 'in_room' as const, enteredAt: now };
      }
      return b;
    });
    setBookings(nextList);
    setQueueClockNow(now);
    playSoftReceptionChime();

    const updatedQueue = computePriorityQueue(nextList, now);
    notifyQueueShift(
      current?.childName ?? null,
      nextWaiting?.childName ?? null,
      updatedQueue.filter((q) => q.status !== 'in_room').length
    );

    if (isGasConfigured()) {
      if (nextWaiting) {
        runGasMutation(updateBookingStatusInGas(nextWaiting.id, 'in_room'));
      } else if (current) {
        runGasMutation(updateBookingStatusInGas(current.id, 'completed'));
      }
    }
  };

  const handleAddAnnouncement = (ann: Omit<ClinicAnnouncement, 'id' | 'dateLabel'>) => {
    const created: ClinicAnnouncement = {
      ...ann,
      id: `ann-${Date.now()}`,
      dateLabel: 'منشور الآن',
    };
    setAnnouncements((prev) => [created, ...prev]);
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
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
    if (prefillPhone) setLookupPhone(prefillPhone);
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

  return (
    <div className="min-h-screen bg-[#F6FBFF] text-[#0F2942] overflow-x-clip">
      <Header
        onOpenBooking={() => handleOpenBooking()}
        onOpenDashboard={() => setDashboardOpen(true)}
      />

      <main>
        <HeroSection
          onOpenBooking={() => handleOpenBooking()}
          onJumpToLookup={() => jumpToLookup()}
          onTriggerDemoCall={() => openCallSimulation()}
          totalActiveToday={priorityQueue.length}
        />

        <ServicesSection settings={settings} onSelectService={(srv) => handleOpenBooking(srv)} />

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

        <MedicalGuideSection />

        <HealthAwarenessBoard onOpenBooking={() => handleOpenBooking()} />

        <GrowthCalculatorSection onOpenBooking={() => handleOpenBooking()} />

        <ParentReviewsSection />

        <PatientLookupSection
          allBookings={bookings}
          queue={priorityQueue}
          settings={settings}
          lookupPhone={lookupPhone}
          notifPrefs={notifPrefs}
          onUpdateNotifPrefs={setNotifPrefs}
          onLookupPhoneChange={setLookupPhone}
          onPostponeBooking={handlePostponeBooking}
          onCancelBooking={handleCancelBooking}
          onSimulateCallFor={(name, time, date) => openCallSimulation(name, time, date)}
          onOpenBooking={() => handleOpenBooking()}
        />
      </main>

      <Footer onOpenDashboard={() => setDashboardOpen(true)} />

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
        queue={priorityQueue}
        allBookings={bookings}
        settings={settings}
        announcements={announcements}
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

      <OfflineIndicator />
    </div>
  );
}
