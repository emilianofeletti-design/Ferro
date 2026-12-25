import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  ClipboardList,
  Download,
  Dumbbell,
  Globe,
  LayoutDashboard,
  Moon,
  Play,
  Settings,
  Sun,
  Timer,
} from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import fallbackAvatarImg from './assets/images/athlete_chalk_avatar_1797771160498.jpg';
import { preloadAnatomyAtlas } from './biomechanics/anatomyAtlas3d';
import { BUILT_IN_EXERCISES } from './data/exercises';
import { BUILT_IN_PLACES } from './data/places';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { LANGUAGE_OPTIONS, type TranslationKey } from './i18n/translations';
import {
  buildBodyMeasurement,
  buildCustomExercise,
  buildGymPlace,
  buildMesocycle,
  buildWeeklyProgram,
  buildWorkoutSession,
  buildWorkoutTemplate,
  clearActiveDraft,
  exportDatabaseJson,
  loadActiveDraft,
  loadLocalDatabase,
  parseImportedDatabaseJson,
  saveActiveDraft,
  saveLocalDatabase,
  seedLocalStarterData,
  type LocalGymDatabase,
} from './lib/localStore';
import {
  APP_VERSION,
  checkGitHubApkUpdate,
  type GitHubReleaseUpdate,
} from './lib/updater';
import type {
  AppSection,
  BodyMeasurement,
  EquipmentType,
  Exercise,
  Mesocycle,
  ThemeMode,
  WeeklyProgram,
  WeightUnit,
  WorkoutTemplate,
} from './types/gym';
import { getLastExercisePerformance, getWeekStart } from './utils/analytics';
import { exportWorkoutsToCsv, parseExternalWorkoutsCsv } from './utils/csvTransfer';
import { ActiveWorkoutView, type ActiveSessionDraft } from './components/ActiveWorkoutView';
import { AnalyticsView } from './components/AnalyticsView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { PeriodizationView } from './components/PeriodizationView';
import { ProgramView } from './components/ProgramView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RestTimerBar } from './components/RestTimerBar';
import { SettingsUpdatesModal } from './components/SettingsUpdatesModal';
import { TemplatesView } from './components/TemplatesView';
import { useMobileLayout } from './hooks/useMobileLayout';

const NAV_ITEMS: {
  id: AppSection;
  labelKey: TranslationKey;
  shortKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', labelKey: 'nav_dashboard', shortKey: 'nav_dashboard_short', icon: LayoutDashboard },
  { id: 'workout', labelKey: 'nav_workout', shortKey: 'nav_workout_short', icon: Dumbbell },
  { id: 'templates', labelKey: 'nav_templates', shortKey: 'nav_templates_short', icon: ClipboardList },
  { id: 'program', labelKey: 'nav_program', shortKey: 'nav_program_short', icon: Calendar },
  { id: 'exercises', labelKey: 'nav_exercises', shortKey: 'nav_exercises_short', icon: BookOpen },
  { id: 'analytics', labelKey: 'nav_analytics', shortKey: 'nav_analytics_short', icon: BarChart3 },
  { id: 'periodization', labelKey: 'nav_periodization', shortKey: 'nav_periodization_short', icon: Activity },
];

const SECTION_BREADCRUMB_KEYS: Record<AppSection, TranslationKey> = {
  dashboard: 'bc_dashboard',
  workout: 'bc_workout',
  templates: 'bc_templates',
  program: 'bc_program',
  exercises: 'bc_exercises',
  analytics: 'bc_analytics',
  periodization: 'bc_periodization',
};

type PendingStartAction =
  | { type: 'template'; template: WorkoutTemplate; program?: WeeklyProgram }
  | { type: 'empty' };

function applyThemeToDocument(theme: ThemeMode) {
  const isDark = theme !== 'light';
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#08090C' : '#F4F5F7');
}

function GymAppShell() {
  const { lang, locale, setLang, t, localizeExercise } = useI18n();
  const isMobile = useMobileLayout();
  const [store, setStore] = useState<LocalGymDatabase>(() => loadLocalDatabase());
  const [section, setSection] = useState<AppSection>('dashboard');
  const [toast, setToast] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Active Workout State (persisted to localStorage for crash/refresh recovery)
  const [activeDraft, setActiveDraft] = useState<ActiveSessionDraft | null>(() => loadActiveDraft());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pendingStart, setPendingStart] = useState<PendingStartAction | null>(null);

  // Drift-free Timestamp-Based Rest Timer State
  const [timerVisible, setTimerVisible] = useState(false);
  const [timerTotal, setTimerTotal] = useState(120);
  const [timerRemaining, setTimerRemaining] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerEndAtMs, setTimerEndAtMs] = useState<number | null>(null);
  const [timerLabel, setTimerLabel] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // GitHub APK + PWA Auto-Update State
  const [updateInfo, setUpdateInfo] = useState<GitHubReleaseUpdate | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [pwaUpdateReady, setPwaUpdateReady] = useState(false);
  const [applySwFn, setApplySwFn] = useState<(() => Promise<void>) | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const navigateTo = useCallback((nextSection: AppSection) => {
    setSection(nextSection);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const commitStore = useCallback(
    (updater: (prev: LocalGymDatabase) => LocalGymDatabase) => {
      setStore((prev) => {
        const next = updater(prev);
        const res = saveLocalDatabase(next);
        if (!res.ok) {
          showToast(t('toast_storage_error'));
        }
        return next;
      });
    },
    [showToast, t]
  );

  // Persist active workout draft continuously so page reloads / background kills never lose sets
  useEffect(() => {
    saveActiveDraft(activeDraft);
  }, [activeDraft]);

  // Register Offline PWA Service Worker with Auto-Update
  useEffect(() => {
    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setPwaUpdateReady(true);
        },
        onOfflineReady() {
          // Offline cache ready
        },
      });
      setApplySwFn(() => () => updateSW(true));
    } catch {
      // Ignore in environments without service workers
    }
  }, []);

  // Silently preload the compact 450 KB 3D anatomical atlas while idle so exercise demos open instantly
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => preloadAnatomyAtlas(), { timeout: 1200 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => preloadAnatomyAtlas(), 400);
    return () => window.clearTimeout(timer);
  }, []);

  const runUpdateCheck = useCallback(
    async (repoOverride?: string, silent = false) => {
      const targetRepo = (repoOverride ?? store.githubRepo).trim();
      if (!targetRepo) return;
      setCheckingUpdate(true);
      setUpdateError(null);
      try {
        const res = await checkGitHubApkUpdate(targetRepo, lang, { silent });
        if (res) {
          setUpdateInfo(res);
        }
      } catch (err) {
        if (!silent) {
          setUpdateError(
            err instanceof Error ? err.message : 'GitHub Releases check failed.'
          );
        }
      } finally {
        setCheckingUpdate(false);
      }
    },
    [lang, store.githubRepo]
  );

  // Automatic silent check for newer APK on GitHub Releases when online
  useEffect(() => {
    if (!store.autoCheckUpdates || !store.githubRepo.trim()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    runUpdateCheck(store.githubRepo, true);
  }, [store.autoCheckUpdates, store.githubRepo, runUpdateCheck]);

  // Workout elapsed stopwatch (timestamp-based, immune to mobile tab sleep)
  useEffect(() => {
    if (!activeDraft) {
      setElapsedSeconds(0);
      return;
    }
    const tick = () => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - activeDraft.startedAtMs) / 1000))
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [activeDraft?.startedAtMs]);

  // Drift-free rest timer countdown using wall-clock end timestamp
  useEffect(() => {
    if (!timerRunning || !timerEndAtMs) return;
    const syncRemaining = () => {
      const rem = Math.max(0, Math.ceil((timerEndAtMs - Date.now()) / 1000));
      setTimerRemaining(rem);
      if (rem <= 0) {
        setTimerRunning(false);
        setTimerEndAtMs(null);
      }
    };
    syncRemaining();
    const id = window.setInterval(syncRemaining, 250);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncRemaining();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [timerRunning, timerEndAtMs]);

  // Escape closes pending start confirmation modal
  useEffect(() => {
    if (!pendingStart) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingStart(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingStart]);

  const {
    profile,
    customExercises,
    templates,
    programs,
    workouts,
    mesocycles,
    measurements = [],
    customPlaces = [],
  } = store;

  // Sync Light/Dark theme class, data attribute, colorScheme, and theme-color on document root before paint
  useLayoutEffect(() => {
    applyThemeToDocument(profile.theme);
  }, [profile.theme]);

  const allPlaces = useMemo(
    () => [...BUILT_IN_PLACES, ...customPlaces],
    [customPlaces]
  );

  const allExercises = useMemo(
    () => [...customExercises, ...BUILT_IN_EXERCISES.map(localizeExercise)],
    [customExercises, localizeExercise]
  );

  const exerciseMap = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises]
  );

  const triggerRestTimer = useCallback((seconds: number, label: string) => {
    const cleanSec = Math.max(15, Math.min(600, Math.round(seconds || 120)));
    setTimerTotal(cleanSec);
    setTimerRemaining(cleanSec);
    setTimerEndAtMs(Date.now() + cleanSec * 1000);
    setTimerLabel(label);
    setTimerVisible(true);
    setTimerRunning(true);
  }, []);

  const resolveStartCycleWeek = useCallback(
    (activeMeso?: Mesocycle, linkedProg?: WeeklyProgram): number => {
      const progWeek = Math.max(1, Math.round(linkedProg?.currentWeek || 1));
      if (activeMeso && activeMeso.startDateIso) {
        const startDt = new Date(activeMeso.startDateIso);
        if (!Number.isNaN(startDt.getTime())) {
          const startMondayMs = getWeekStart(startDt).getTime();
          const nowMondayMs = getWeekStart(new Date()).getTime();
          const elapsedWeek = Math.floor((nowMondayMs - startMondayMs) / (7 * 86400 * 1000)) + 1;
          if (elapsedWeek >= 1 && elapsedWeek <= activeMeso.weeksCount) {
            return Math.max(progWeek, elapsedWeek);
          }
        }
      }
      return progWeek;
    },
    []
  );

  const executeStartFromTemplate = useCallback(
    (tpl: WorkoutTemplate, prog?: WeeklyProgram) => {
      const linkedProg = prog || programs.find((p) => p.isActive) || programs[0];
      const activeMeso = mesocycles.find((m) => m.status === 'active');

      const entries = tpl.items.map((item) => {
        const meta = exerciseMap.get(item.exerciseId);
        const last = getLastExercisePerformance(workouts, item.exerciseId);
        const isBodyweight = meta?.equipment === 'Corpo Libero';
        return {
          exerciseId: item.exerciseId,
          exerciseName: meta?.name ?? item.exerciseName,
          primaryMuscle: meta?.primaryMuscle ?? 'Petto',
          secondaryMuscles: meta?.secondaryMuscles ?? [],
          resistanceProfile: meta?.resistanceProfile ?? 'allungamento',
          restSeconds: item.restSeconds || profile.defaultRestSeconds || 120,
          notes: item.notes || '',
          supersetGroup: item.supersetGroup,
          sets: Array.from({ length: Math.max(1, item.targetSets) }, (_, i) => ({
            setNumber: i + 1,
            weightKg: last ? last.weightKg : isBodyweight ? 0 : 20,
            reps: last?.reps ?? item.repRangeMin,
            rir: item.targetRir ?? 2,
            setType: 'allenante' as const,
            completed: false,
            restSeconds: item.restSeconds || profile.defaultRestSeconds || 120,
          })),
        };
      });

      setActiveDraft({
        title: tpl.name,
        templateId: tpl.id,
        programId: linkedProg?.id || '',
        mesocycleId: activeMeso?.id || '',
        cycleWeek: resolveStartCycleWeek(activeMeso, linkedProg),
        startedAtMs: Date.now(),
        sessionRpe: 8,
        notes: '',
        entries,
      });
      navigateTo('workout');
    },
    [
      exerciseMap,
      mesocycles,
      navigateTo,
      profile.defaultRestSeconds,
      programs,
      resolveStartCycleWeek,
      workouts,
    ]
  );

  const executeStartEmpty = useCallback(() => {
    const linkedProg = programs.find((p) => p.isActive) || programs[0];
    const activeMeso = mesocycles.find((m) => m.status === 'active');
    setActiveDraft({
      title: `${t('nav_workout')} ${new Date().toLocaleDateString(locale, {
        day: '2-digit',
        month: 'short',
      })}`,
      templateId: '',
      programId: linkedProg?.id || '',
      mesocycleId: activeMeso?.id || '',
      cycleWeek: resolveStartCycleWeek(activeMeso, linkedProg),
      startedAtMs: Date.now(),
      sessionRpe: 8,
      notes: '',
      entries: [],
    });
    navigateTo('workout');
  }, [locale, mesocycles, navigateTo, programs, resolveStartCycleWeek, t]);

  // Guard against silently overwriting an active session in progress
  const handleStartFromTemplate = useCallback(
    (tpl: WorkoutTemplate, prog?: WeeklyProgram) => {
      if (activeDraft) {
        setPendingStart({ type: 'template', template: tpl, program: prog });
        return;
      }
      executeStartFromTemplate(tpl, prog);
    },
    [activeDraft, executeStartFromTemplate]
  );

  const handleStartEmpty = useCallback(() => {
    if (activeDraft) {
      setPendingStart({ type: 'empty' });
      return;
    }
    executeStartEmpty();
  }, [activeDraft, executeStartEmpty]);

  const handleSaveActiveSession = async (draftOverride?: ActiveSessionDraft) => {
    const draftToSave = draftOverride ?? activeDraft;
    if (!draftToSave) return;
    let totalVolumeKg = 0;
    let totalWorkingSets = 0;
    for (const e of draftToSave.entries) {
      for (const s of e.sets) {
        if (s.completed && s.setType !== 'riscaldamento' && s.reps > 0) {
          totalWorkingSets += 1;
          totalVolumeKg += Math.max(0, s.weightKg || 0) * (s.reps || 0);
        }
      }
    }

    const computedDurationSec = Math.max(
      0,
      Math.floor((Date.now() - draftToSave.startedAtMs) / 1000)
    );

    const saved = buildWorkoutSession({
      title: draftToSave.title.trim() || t('wrk_title'),
      templateId: draftToSave.templateId,
      programId: draftToSave.programId,
      mesocycleId: draftToSave.mesocycleId,
      cycleWeek: Math.max(1, Math.round(draftToSave.cycleWeek || 1)),
      performedAtIso: new Date().toISOString(),
      durationSeconds: computedDurationSec,
      sessionRpe: draftToSave.sessionRpe,
      notes: draftToSave.notes,
      totalVolumeKg: Math.round(totalVolumeKg),
      totalWorkingSets,
      entries: draftToSave.entries,
    });

    commitStore((prev) => ({
      ...prev,
      workouts: [saved, ...prev.workouts],
    }));
    clearActiveDraft();
    setActiveDraft(null);
    setTimerVisible(false);
    setTimerRunning(false);
    setTimerEndAtMs(null);
    navigateTo('analytics');
    showToast(t('toast_session_saved'));
  };

  // Local CRUD callbacks with relational integrity & exclusivity
  const handleSaveExercise = async (
    data: Omit<Exercise, 'id' | 'isCustom' | 'ownerId'>,
    existingId?: string
  ) => {
    const saved = buildCustomExercise(data, existingId);
    commitStore((prev) => ({
      ...prev,
      customExercises: existingId
        ? prev.customExercises.map((e) => (e.id === existingId ? saved : e))
        : [saved, ...prev.customExercises],
      // Sync exercise name across templates when edited
      templates: existingId
        ? prev.templates.map((tpl) => ({
            ...tpl,
            items: tpl.items.map((it) =>
              it.exerciseId === existingId ? { ...it, exerciseName: saved.name } : it
            ),
          }))
        : prev.templates,
    }));
    showToast(existingId ? t('toast_ex_updated') : t('toast_ex_saved'));
  };

  const handleDeleteExercise = async (exerciseId: string) => {
    commitStore((prev) => ({
      ...prev,
      customExercises: prev.customExercises.filter((e) => e.id !== exerciseId),
    }));
    showToast(t('toast_ex_deleted'));
  };

  const handleSaveTemplate = async (
    data: Omit<WorkoutTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    commitStore((prev) => {
      const existing = existingId ? prev.templates.find((tpl) => tpl.id === existingId) : undefined;
      const saved = buildWorkoutTemplate(
        data,
        existingId,
        typeof existing?.createdAt === 'string' ? existing.createdAt : undefined
      );
      return {
        ...prev,
        templates: existingId
          ? prev.templates.map((tpl) => (tpl.id === existingId ? saved : tpl))
          : [saved, ...prev.templates],
        // Sync updated template name in programs
        programs: existingId
          ? prev.programs.map((p) => ({
              ...p,
              days: p.days.map((d) =>
                d.templateId === existingId ? { ...d, templateName: saved.name } : d
              ),
            }))
          : prev.programs,
      };
    });
    showToast(existingId ? t('toast_tpl_updated') : t('toast_tpl_saved'));
  };

  const handleDeleteTemplate = async (templateId: string) => {
    commitStore((prev) => ({
      ...prev,
      templates: prev.templates.filter((tpl) => tpl.id !== templateId),
      // Clean up dangling references in programs so session count stays accurate
      programs: prev.programs.map((p) => ({
        ...p,
        days: p.days.map((d) =>
          d.templateId === templateId
            ? { ...d, templateId: '', templateName: '', isRestDay: true }
            : d
        ),
      })),
    }));
    showToast(t('toast_tpl_deleted'));
  };

  const handleSaveProgram = async (
    data: Omit<WeeklyProgram, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    commitStore((prev) => {
      const existing = existingId ? prev.programs.find((p) => p.id === existingId) : undefined;
      const saved = buildWeeklyProgram(
        data,
        existingId,
        typeof existing?.createdAt === 'string' ? existing.createdAt : undefined
      );
      const nextPrograms = (
        existingId
          ? prev.programs.map((p) => (p.id === existingId ? saved : p))
          : [saved, ...prev.programs]
      ).map((p) => (saved.isActive && p.id !== saved.id ? { ...p, isActive: false } : p));

      const activeProg = nextPrograms.find((p) => p.isActive);
      return {
        ...prev,
        programs: nextPrograms,
        profile: {
          ...prev.profile,
          activeProgramId: activeProg?.id || '',
          updatedAt: new Date().toISOString(),
        },
      };
    });
    showToast(t('toast_prg_saved'));
  };

  const handleAdvanceProgramWeek = async (prog: WeeklyProgram) => {
    const safeCycle = Math.max(1, prog.cycleWeeks || 1);
    const nextWeek = prog.currentWeek >= safeCycle ? 1 : prog.currentWeek + 1;
    const nowIso = new Date().toISOString();
    commitStore((prev) => ({
      ...prev,
      programs: prev.programs.map((p) =>
        p.id === prog.id ? { ...p, currentWeek: nextWeek, updatedAt: nowIso } : p
      ),
    }));
    showToast(t('prg_week_of', { cur: nextWeek, tot: safeCycle }));
  };

  const handleDeleteProgram = async (programId: string) => {
    commitStore((prev) => {
      const remaining = prev.programs.filter((p) => p.id !== programId);
      const activeProg = remaining.find((p) => p.isActive);
      return {
        ...prev,
        programs: remaining,
        profile: {
          ...prev.profile,
          activeProgramId: activeProg?.id || '',
          updatedAt: new Date().toISOString(),
        },
      };
    });
    showToast(t('toast_prg_deleted'));
  };

  const handleSaveMesocycle = async (
    data: Omit<Mesocycle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    commitStore((prev) => {
      const existing = existingId ? prev.mesocycles.find((m) => m.id === existingId) : undefined;
      const saved = buildMesocycle(
        data,
        existingId,
        typeof existing?.createdAt === 'string' ? existing.createdAt : undefined
      );
      const nextMesos = (
        existingId
          ? prev.mesocycles.map((m) => (m.id === existingId ? saved : m))
          : [saved, ...prev.mesocycles]
      ).map((m) =>
        saved.status === 'active' && m.id !== saved.id && m.status === 'active'
          ? { ...m, status: 'planned' as const }
          : m
      );

      const activeMeso = nextMesos.find((m) => m.status === 'active');
      return {
        ...prev,
        mesocycles: nextMesos,
        profile: {
          ...prev.profile,
          activeMesocycleId: activeMeso?.id || '',
          updatedAt: new Date().toISOString(),
        },
      };
    });
    showToast(t('toast_meso_saved'));
  };

  const handleDeleteMesocycle = async (mesocycleId: string) => {
    commitStore((prev) => {
      const remaining = prev.mesocycles.filter((m) => m.id !== mesocycleId);
      const activeMeso = remaining.find((m) => m.status === 'active');
      return {
        ...prev,
        mesocycles: remaining,
        profile: {
          ...prev.profile,
          activeMesocycleId: activeMeso?.id || '',
          updatedAt: new Date().toISOString(),
        },
      };
    });
    showToast(t('toast_meso_deleted'));
  };

  const handleUpdateSessionNotes = async (
    workoutId: string,
    notes: string,
    sessionRpe: number,
    title: string
  ) => {
    const cleanRpe = Math.max(1, Math.min(10, Number.isFinite(sessionRpe) ? sessionRpe : 8));
    const cleanTitle = title.trim().slice(0, 120);
    const cleanNotes = notes.trim().slice(0, 2000);
    commitStore((prev) => ({
      ...prev,
      workouts: prev.workouts.map((w) =>
        w.id === workoutId
          ? {
              ...w,
              notes: cleanNotes,
              sessionRpe: cleanRpe,
              title: cleanTitle || w.title,
              updatedAt: new Date().toISOString(),
            }
          : w
      ),
    }));
    showToast(t('toast_notes_updated'));
  };

  const handleDeleteSession = async (workoutId: string) => {
    commitStore((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== workoutId),
    }));
    showToast(t('toast_session_deleted'));
  };

  const handleLoadStarterPack = async () => {
    setStore((prev) => seedLocalStarterData(prev));
    showToast(t('toast_starter_loaded'));
  };

  const handleExportBackup = () => {
    const json = exportDatabaseJson(store);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ferro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(t('toast_backup_exported'));
  };

  const handleImportBackup = (jsonText: string) => {
    const imported = parseImportedDatabaseJson(jsonText, lang);
    applyThemeToDocument(imported.profile.theme);
    setStore(imported);
    showToast(t('toast_backup_imported'));
  };

  const handleSetTheme = (nextTheme: ThemeMode) => {
    applyThemeToDocument(nextTheme);
    commitStore((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: nextTheme,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleSetUnit = (nextUnit: WeightUnit) => {
    commitStore((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        unit: nextUnit,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleToggleAutoRestTimer = (enabled: boolean) => {
    commitStore((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        autoRestTimer: enabled,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleSelectActivePlace = (placeId: string) => {
    commitStore((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        activePlaceId: placeId,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleSavePlace = (name: string, equipment: EquipmentType[]) => {
    const created = buildGymPlace({ name, equipment });
    commitStore((prev) => ({
      ...prev,
      customPlaces: [...(prev.customPlaces || []), created],
      profile: {
        ...prev.profile,
        activePlaceId: created.id,
        updatedAt: new Date().toISOString(),
      },
    }));
    showToast(t('toast_settings_saved'));
  };

  const handleDeletePlace = (placeId: string) => {
    commitStore((prev) => ({
      ...prev,
      customPlaces: (prev.customPlaces || []).filter((p) => p.id !== placeId),
      profile: {
        ...prev.profile,
        activePlaceId:
          prev.profile.activePlaceId === placeId
            ? 'place_full_gym'
            : prev.profile.activePlaceId,
        updatedAt: new Date().toISOString(),
      },
    }));
    showToast(t('toast_settings_saved'));
  };

  const handleSaveMeasurement = async (data: Omit<BodyMeasurement, 'id'>) => {
    const entry = buildBodyMeasurement(data);
    commitStore((prev) => {
      const nextList = [entry, ...(prev.measurements || [])].sort((a, b) =>
        b.dateIso.localeCompare(a.dateIso)
      );
      const latestWithWeight = nextList.find(
        (m) => typeof m.weightKg === 'number' && m.weightKg > 0
      );
      return {
        ...prev,
        measurements: nextList,
        profile: latestWithWeight?.weightKg
          ? {
              ...prev.profile,
              bodyweightKg: latestWithWeight.weightKg,
              updatedAt: new Date().toISOString(),
            }
          : prev.profile,
      };
    });
    showToast(t('toast_settings_saved'));
  };

  const handleDeleteMeasurement = async (id: string) => {
    commitStore((prev) => ({
      ...prev,
      measurements: (prev.measurements || []).filter((m) => m.id !== id),
    }));
    showToast(t('toast_settings_saved'));
  };

  const handleExportCsv = () => {
    const csv = exportWorkoutsToCsv(workouts, exerciseMap, profile.unit || 'kg');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ferro-workouts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(t('set_csv_export_btn'));
  };

  const handleImportCsv = (csvText: string) => {
    const parsed = parseExternalWorkoutsCsv(csvText, allExercises);
    if (parsed.sessions.length === 0) return null;
    const builtSessions = parsed.sessions.map((s) => buildWorkoutSession(s));
    commitStore((prev) => ({
      ...prev,
      workouts: [...builtSessions, ...prev.workouts].sort((a, b) =>
        b.performedAtIso.localeCompare(a.performedAtIso)
      ),
    }));
    const feedback = {
      sessions: builtSessions.length,
      sets: parsed.rowsImported,
      source: parsed.detectedFormat,
    };
    showToast(t('set_csv_import_ok', feedback));
    return feedback;
  };

  const initials = (profile.displayName || 'A')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const isDarkTheme = profile.theme !== 'light';

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-canvas text-ink flex">
      {/* Desktop Sidebar (252px) — unmounted whenever mobile viewport or F12 mobile emulation is active */}
      {!isMobile && (
        <aside className="flex w-[252px] shrink-0 flex-col bg-surface-alt/95 border-r border-line sticky top-0 h-screen">
          {/* Clean Brand Lockup */}
          <div className="h-[68px] px-5 flex items-center justify-between gap-2 border-b border-line">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group min-w-0 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-surface border border-line-strong flex items-center justify-center shadow-sm group-hover:border-accent/50 transition-colors">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect x="2" y="7" width="3.5" height="10" rx="1" fill="var(--ferro-accent)" />
                  <rect x="18.5" y="7" width="3.5" height="10" rx="1" fill="var(--ferro-accent)" />
                  <rect x="6" y="4.5" width="2.5" height="15" rx="0.8" fill="currentColor" className="text-ink" />
                  <rect x="15.5" y="4.5" width="2.5" height="15" rx="0.8" fill="currentColor" className="text-ink" />
                  <rect x="8.5" y="10.75" width="7" height="2.5" rx="0.6" fill="currentColor" className="text-ink" />
                </svg>
              </div>
              <span className="font-display text-[26px] font-bold tracking-[0.14em] text-ink leading-none">
                FERRO
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSetTheme(isDarkTheme ? 'light' : 'dark')}
              aria-label={isDarkTheme ? t('set_theme_light') : t('set_theme_dark')}
              aria-pressed={!isDarkTheme}
              title={isDarkTheme ? t('set_theme_light') : t('set_theme_dark')}
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-elevated text-ink-muted hover:text-ink transition-colors shrink-0 cursor-pointer"
            >
              {isDarkTheme ? (
                <Sun className="w-4 h-4 text-accent-text" />
              ) : (
                <Moon className="w-4 h-4 text-ink-2" />
              )}
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav
            className="flex-1 px-3 py-5 space-y-5 overflow-y-auto"
            aria-label="Main navigation"
          >
            {[NAV_ITEMS.slice(0, 4), NAV_ITEMS.slice(4)].map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-1">
                {groupIdx === 1 && <div className="mx-3 mb-3 border-t border-line" />}
                {group.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-surface text-ink font-semibold border border-line ferro-panel'
                          : 'text-ink-muted font-medium border border-transparent hover:text-ink hover:bg-elevated/60'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-accent"
                        />
                      )}
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`w-[17px] h-[17px] transition-colors ${
                            active ? 'text-accent-text' : 'text-ink-muted'
                          }`}
                        />
                        {t(item.labelKey)}
                      </span>
                      {item.id === 'workout' && activeDraft && (
                        <span className="font-mono-tabular text-[10.5px] font-semibold text-accent-text">
                          {t('in_progress')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Streamlined Bottom Utility Dock */}
          <div className="p-3.5 border-t border-line space-y-2.5">
            <PWAInstallButton />

            {/* Compact Rest Timer Trigger */}
            <button
              type="button"
              onClick={() => {
                setTimerVisible((v) => !v);
                if (!timerVisible && timerRemaining === 0) {
                  setTimerRemaining(timerTotal);
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                timerRunning
                  ? 'bg-accent-soft border-accent/35 text-ink font-medium'
                  : 'bg-surface/75 hover:bg-surface border-line text-ink-2'
              }`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Timer className="w-3.5 h-3.5 text-accent-text shrink-0" />
                {t('rest_timer_btn')}
              </span>
              <span className="font-mono-tabular text-[11px] font-semibold text-ink-muted">
                {Math.floor(timerRemaining / 60)}:{String(timerRemaining % 60).padStart(2, '0')}
              </span>
            </button>

            {/* Quiet Inline Language Selector */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-canvas/80 border border-line">
              <Globe className="w-3.5 h-3.5 text-ink-muted ml-1.5 mr-0.5 shrink-0" />
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  title={opt.label}
                  className={`flex-1 py-1 text-[10.5px] font-mono-tabular font-semibold rounded-lg transition-all cursor-pointer ${
                    lang === opt.code
                      ? 'bg-surface text-ink shadow-sm border border-line'
                      : 'text-ink-muted hover:text-ink border border-transparent'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>

            {/* Athlete Profile & Settings Trigger */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full flex items-center justify-between gap-2.5 text-left rounded-xl p-2 hover:bg-surface border border-transparent hover:border-line transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {!avatarFailed ? (
                  <img
                    src={fallbackAvatarImg}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-9 h-9 rounded-xl object-cover border border-line shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent/30 text-accent-text font-display font-bold text-base flex items-center justify-center shrink-0">
                    {initials || 'F'}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-ink truncate leading-tight">
                    {profile.displayName}
                  </div>
                  <div className="text-[11px] text-ink-muted truncate mt-0.5">
                    {t('local_backup_apk')}
                  </div>
                </div>
              </div>
              <Settings className="w-4 h-4 text-ink-muted shrink-0" />
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full ferro-canvas-atmosphere">
        {/* Clean Contextual Top Bar */}
        <header
          className={`safe-pt border-b border-line bg-canvas/82 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-3 w-full max-w-full ${
            isMobile ? 'min-h-[56px] px-3 sm:px-5' : 'h-[68px] px-8'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isMobile ? (
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="flex items-center gap-2 shrink-0 min-h-[44px] pr-1"
              >
                <div className="w-7 h-7 rounded-lg bg-surface border border-line-strong flex items-center justify-center shrink-0">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <rect x="2" y="7" width="3.5" height="10" rx="1" fill="var(--ferro-accent)" />
                    <rect x="18.5" y="7" width="3.5" height="10" rx="1" fill="var(--ferro-accent)" />
                    <rect x="6" y="4.5" width="2.5" height="15" rx="0.8" fill="currentColor" className="text-ink" />
                    <rect x="15.5" y="4.5" width="2.5" height="15" rx="0.8" fill="currentColor" className="text-ink" />
                    <rect x="8.5" y="10.75" width="7" height="2.5" rx="0.6" fill="currentColor" className="text-ink" />
                  </svg>
                </div>
                <span className="font-display text-[21px] sm:text-[22px] font-bold tracking-[0.12em] text-ink leading-none">
                  FERRO
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium tracking-wide text-ink-muted truncate">
                  {t(SECTION_BREADCRUMB_KEYS[section])}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {isMobile && <PWAInstallButton compact />}
            {isMobile && (
              <button
                type="button"
                onClick={() => handleSetTheme(isDarkTheme ? 'light' : 'dark')}
                aria-label={isDarkTheme ? t('set_theme_light') : t('set_theme_dark')}
                aria-pressed={!isDarkTheme}
                title={isDarkTheme ? t('set_theme_light') : t('set_theme_dark')}
                className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-surface/90 hover:bg-elevated border border-line text-ink-2 hover:text-ink shrink-0 cursor-pointer transition-colors"
              >
                {isDarkTheme ? (
                  <Sun className="w-4 h-4 text-accent-text" />
                ) : (
                  <Moon className="w-4 h-4 text-ink-2" />
                )}
              </button>
            )}
            {isMobile && (
              <button
                type="button"
                onClick={() => {
                  setTimerVisible((v) => !v);
                  if (!timerVisible && timerRemaining === 0) {
                    setTimerRemaining(timerTotal);
                  }
                }}
                aria-label={t('rest_timer_btn')}
                className={`inline-flex items-center justify-center gap-1 h-9 sm:h-10 min-w-9 sm:min-w-10 px-2 sm:px-2.5 rounded-xl border text-[11px] sm:text-xs font-mono-tabular shrink-0 transition-colors ${
                  timerRunning
                    ? 'bg-accent-soft border-accent/40 text-accent-text font-semibold'
                    : 'bg-surface/90 border-line text-ink-2 hover:text-ink'
                }`}
              >
                <Timer className="w-4 h-4 shrink-0" />
                {timerRunning && (
                  <span>
                    {Math.floor(timerRemaining / 60)}:{String(timerRemaining % 60).padStart(2, '0')}
                  </span>
                )}
              </button>
            )}
            {isMobile && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label={t('set_title')}
                className="inline-flex items-center justify-center gap-1.5 min-w-9 sm:min-w-10 h-9 sm:h-10 sm:px-3 rounded-xl bg-surface/90 border border-line text-ink-2 hover:text-ink text-xs font-mono-tabular shrink-0 transition-colors"
              >
                <span className="hidden sm:inline">{lang.toUpperCase()}</span>
                <Settings className="w-4 h-4 shrink-0" />
              </button>
            )}
            <button
              type="button"
              onClick={() => navigateTo('workout')}
              className="ferro-btn-primary inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 h-9 sm:h-10 rounded-xl text-[11.5px] sm:text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span className="sm:hidden">
                {activeDraft ? t('in_progress') : t('nav_workout_short')}
              </span>
              <span className="hidden sm:inline">
                {activeDraft ? t('return_to_session') : t('start_workout_cta')}
              </span>
            </button>
          </div>
        </header>

        {/* Auto-Update Notification Banner (APK or PWA) */}
        {(updateInfo?.hasUpdate || pwaUpdateReady) && (
          <div className="bg-accent-soft border-b border-accent/30 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-medium text-ink">
              {updateInfo?.hasUpdate
                ? `${t('update_banner_apk')} v${updateInfo.latestVersion} (v${APP_VERSION})`
                : t('update_banner_pwa')}
            </div>
            <div className="flex items-center gap-2">
              {updateInfo?.hasUpdate && updateInfo.apkDownloadUrl ? (
                <a
                  href={updateInfo.apkDownloadUrl}
                  download={updateInfo.apkFileName || undefined}
                  className="ferro-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('update_apk_btn')}
                </a>
              ) : pwaUpdateReady && applySwFn ? (
                <button
                  type="button"
                  onClick={() => applySwFn()}
                  className="ferro-btn-primary px-3 py-1.5 rounded-lg text-xs whitespace-nowrap"
                >
                  {t('reload_update_btn')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="ferro-btn-primary px-3 py-1.5 rounded-lg text-xs whitespace-nowrap"
                >
                  {t('update_details_btn')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scrollable Workspace Body */}
        <main
          className={`flex-1 py-6 sm:py-8 max-w-[1380px] w-full mx-auto min-w-0 ${
            isMobile ? 'px-3.5 sm:px-6 pb-24' : 'px-8 pb-14'
          }`}
        >
          {section === 'dashboard' && (
            <DashboardView
              profile={profile}
              workouts={workouts}
              templates={templates}
              programs={programs}
              mesocycles={mesocycles}
              exercises={allExercises}
              onNavigate={navigateTo}
              onStartTemplate={handleStartFromTemplate}
              onStartEmpty={handleStartEmpty}
              onUpdateSessionNotes={handleUpdateSessionNotes}
              onDeleteSession={handleDeleteSession}
              onLoadStarterPack={handleLoadStarterPack}
            />
          )}

          {section === 'workout' && (
            <ActiveWorkoutView
              draft={activeDraft}
              elapsedSeconds={elapsedSeconds}
              exercises={allExercises}
              templates={templates}
              programs={programs}
              mesocycles={mesocycles}
              pastWorkouts={workouts}
              defaultRestSeconds={profile.defaultRestSeconds || 120}
              unit={profile.unit || 'kg'}
              autoRestTimer={profile.autoRestTimer ?? true}
              onToggleAutoRestTimer={handleToggleAutoRestTimer}
              places={allPlaces}
              activePlaceId={profile.activePlaceId || 'place_full_gym'}
              onStartFromTemplate={handleStartFromTemplate}
              onStartEmpty={handleStartEmpty}
              onUpdateDraft={(updater) =>
                setActiveDraft((prev) => (prev ? updater(prev) : prev))
              }
              onTriggerRestTimer={triggerRestTimer}
              onSaveSession={handleSaveActiveSession}
              onDiscardSession={() => {
                clearActiveDraft();
                setActiveDraft(null);
                setTimerVisible(false);
                setTimerRunning(false);
                setTimerEndAtMs(null);
              }}
            />
          )}

          {section === 'templates' && (
            <TemplatesView
              templates={templates}
              exercises={allExercises}
              places={allPlaces}
              activePlaceId={profile.activePlaceId || 'place_full_gym'}
              onSaveTemplate={handleSaveTemplate}
              onDeleteTemplate={handleDeleteTemplate}
              onStartTemplate={handleStartFromTemplate}
            />
          )}

          {section === 'program' && (
            <ProgramView
              programs={programs}
              templates={templates}
              workouts={workouts}
              exercises={allExercises}
              onSaveProgram={handleSaveProgram}
              onAdvanceWeek={handleAdvanceProgramWeek}
              onDeleteProgram={handleDeleteProgram}
              onStartTemplate={handleStartFromTemplate}
              onNavigateToTemplates={() => navigateTo('templates')}
            />
          )}

          {section === 'exercises' && (
            <ExerciseLibraryView
              exercises={allExercises}
              places={allPlaces}
              activePlaceId={profile.activePlaceId || 'place_full_gym'}
              onChangeActivePlace={handleSelectActivePlace}
              onSaveExercise={handleSaveExercise}
              onDeleteExercise={handleDeleteExercise}
            />
          )}

          {section === 'analytics' && (
            <AnalyticsView
              workouts={workouts}
              exercises={allExercises}
              unit={profile.unit || 'kg'}
              profile={profile}
              profileBodyweightKg={profile.bodyweightKg || 78}
              measurements={measurements}
              onSaveMeasurement={handleSaveMeasurement}
              onDeleteMeasurement={handleDeleteMeasurement}
              onOpenProfileSettings={() => setSettingsOpen(true)}
            />
          )}

          {section === 'periodization' && (
            <PeriodizationView
              mesocycles={mesocycles}
              workouts={workouts}
              exercises={allExercises}
              profile={profile}
              onSaveMesocycle={handleSaveMesocycle}
              onDeleteMesocycle={handleDeleteMesocycle}
            />
          )}
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation */}
      {isMobile && (
        <nav
          className="fixed bottom-0 inset-x-0 min-h-[58px] safe-pb bg-surface/94 backdrop-blur-xl border-t border-line z-30 grid grid-cols-7 px-0.5"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-0.5 pt-2 pb-1.5 min-w-0 text-[9px] sm:text-[10.5px] font-medium leading-tight tracking-tight transition-colors ${
                  active ? 'text-accent-text font-semibold' : 'text-ink-muted'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-1.5 sm:inset-x-3 h-[2px] rounded-b-full bg-accent"
                  />
                )}
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {item.id === 'workout' && activeDraft && (
                    <span className="absolute -top-0.5 -right-1.5 w-1.5 h-1.5 rounded-full bg-accent" />
                  )}
                </span>
                <span className="truncate max-w-full">{t(item.shortKey)}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Floating Rest Timer Bar */}
      {timerVisible && (
        <RestTimerBar
          isMobile={isMobile}
          remainingSeconds={timerRemaining}
          totalSeconds={timerTotal}
          isRunning={timerRunning}
          exerciseLabel={timerLabel}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          onToggleRun={() => {
            if (timerRunning) {
              setTimerRunning(false);
              setTimerEndAtMs(null);
            } else {
              const sec = timerRemaining > 0 ? timerRemaining : timerTotal || 120;
              setTimerRemaining(sec);
              setTimerEndAtMs(Date.now() + sec * 1000);
              setTimerRunning(true);
            }
          }}
          onAdjust={(delta) => {
            const next = Math.max(0, Math.min(600, timerRemaining + delta));
            setTimerRemaining(next);
            setTimerTotal((tot) => Math.max(tot, next));
            if (next === 0) {
              setTimerRunning(false);
              setTimerEndAtMs(null);
            } else if (timerRunning) {
              setTimerEndAtMs(Date.now() + next * 1000);
            }
          }}
          onPreset={(sec) => {
            setTimerTotal(sec);
            setTimerRemaining(sec);
            setTimerEndAtMs(Date.now() + sec * 1000);
            setTimerRunning(true);
          }}
          onDismiss={() => {
            setTimerVisible(false);
            setTimerRunning(false);
            setTimerEndAtMs(null);
          }}
        />
      )}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator isMobile={isMobile} />

      {/* Active Session Overwrite Guard Modal */}
      {pendingStart && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPendingStart(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-surface border border-line-strong rounded-2xl ferro-panel-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-accent-text">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-display text-2xl font-bold text-ink">
                {t('wrk_replace_title')}
              </h3>
            </div>
            <p className="text-sm text-ink-2 leading-relaxed">{t('wrk_replace_desc')}</p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingStart(null);
                  navigateTo('workout');
                }}
                className="ferro-btn-secondary px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {t('return_to_session')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingStart;
                  setPendingStart(null);
                  if (action.type === 'template') {
                    executeStartFromTemplate(action.template, action.program);
                  } else {
                    executeStartEmpty();
                  }
                }}
                className="ferro-btn-primary px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                {t('wrk_replace_confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings, Language, Places, CSV, Local Backup & GitHub APK Auto-Update Modal */}
      <SettingsUpdatesModal
        open={settingsOpen}
        profile={profile}
        githubRepo={store.githubRepo}
        autoCheckUpdates={store.autoCheckUpdates}
        places={allPlaces}
        updateInfo={updateInfo}
        checkingUpdate={checkingUpdate}
        updateError={updateError}
        pwaUpdateReady={pwaUpdateReady}
        onApplyPwaUpdate={() => {
          if (applySwFn) applySwFn();
        }}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={(updates) => {
          applyThemeToDocument(updates.theme);
          commitStore((prev) => ({
            ...prev,
            githubRepo: updates.githubRepo,
            autoCheckUpdates: updates.autoCheckUpdates,
            profile: {
              ...prev.profile,
              displayName: updates.displayName,
              bodyweightKg: updates.bodyweightKg,
              defaultRestSeconds: updates.defaultRestSeconds,
              unit: updates.unit,
              theme: updates.theme,
              autoRestTimer: updates.autoRestTimer,
              sex: updates.sex,
              age: updates.age,
              experienceLevel: updates.experienceLevel,
              nutritionPhase: updates.nutritionPhase,
              recoveryQuality: updates.recoveryQuality,
              updatedAt: new Date().toISOString(),
            },
          }));
          showToast(t('toast_settings_saved'));
        }}
        onQuickThemeChange={handleSetTheme}
        onQuickUnitChange={handleSetUnit}
        onSelectActivePlace={handleSelectActivePlace}
        onSavePlace={handleSavePlace}
        onDeletePlace={handleDeletePlace}
        onCheckUpdates={runUpdateCheck}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onExportCsv={handleExportCsv}
        onImportCsv={handleImportCsv}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed top-[72px] right-4 sm:right-6 z-50 bg-surface/95 backdrop-blur-md border border-accent/40 text-ink text-xs font-medium px-4 py-2.5 rounded-xl ferro-panel-lg max-w-[calc(100vw-2rem)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <GymAppShell />
      </I18nProvider>
    </ErrorBoundary>
  );
}
