import type { Exercise, SetType, WeightUnit, WorkoutExerciseLog, WorkoutSession } from '../types/gym';
import { normalizeSearchText } from './analytics';
import { displayToKg, kgToDisplay } from './units';

function escapeCsvCell(val: string | number | boolean): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports all workout sessions to a clean, Strong/Hevy-compatible UTF-8 CSV table.
 */
export function exportWorkoutsToCsv(
  workouts: WorkoutSession[],
  exerciseMap: Map<string, Exercise>,
  unit: WeightUnit = 'kg'
): string {
  const header = [
    'Date',
    'Workout Name',
    'Duration (sec)',
    'Exercise Name',
    'Set Order',
    'Set Type',
    `Weight (${unit})`,
    'Reps',
    'RIR',
    'Superset',
    'Exercise Notes',
    'Workout Notes',
  ];

  const rows: string[] = [header.map(escapeCsvCell).join(',')];
  const sorted = [...workouts].sort((a, b) => a.performedAtIso.localeCompare(b.performedAtIso));

  for (const w of sorted) {
    const dateStr = w.performedAtIso.slice(0, 19).replace('T', ' ');
    for (const entry of w.entries) {
      const exName = exerciseMap.get(entry.exerciseId)?.name ?? entry.exerciseName;
      for (const s of entry.sets) {
        if (!s.completed) continue;
        rows.push(
          [
            dateStr,
            w.title,
            w.durationSeconds || 0,
            exName,
            s.setNumber,
            s.setType,
            kgToDisplay(s.weightKg, unit),
            s.reps,
            s.rir,
            entry.supersetGroup || '',
            entry.notes || '',
            w.notes || '',
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      }
    }
  }

  return rows.join('\r\n');
}

/**
 * RFC-4180 compliant CSV parser supporting comma or semicolon delimiters.
 */
function parseCsvRows(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delim = semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      continue;
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim().length > 0)) rows.push(row);
  return rows;
}

function parseFlexibleDate(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return new Date().toISOString();
  const normalized = trimmed.replace(' ', 'T');
  const direct = new Date(normalized);
  if (!Number.isNaN(direct.getTime())) return direct.toISOString();
  const fallback = new Date(trimmed);
  if (!Number.isNaN(fallback.getTime())) return fallback.toISOString();
  return new Date().toISOString();
}

function mapImportedSetType(raw: string): SetType {
  const v = normalizeSearchText(raw);
  if (v.includes('warm') || v.includes('riscald') || v === 'w') return 'riscaldamento';
  if (v.includes('drop') || v === 'd') return 'drop';
  if (v.includes('myo')) return 'myo';
  if (v.includes('fail') || v.includes('cedim') || v === 'f') return 'cedimento';
  if (v.includes('rest') || v.includes('pause')) return 'rest_pause';
  if (v.includes('cluster')) return 'cluster';
  return 'allenante';
}

export interface CsvImportResult {
  sessions: Omit<WorkoutSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
  detectedFormat: 'FERRO' | 'Hevy' | 'Strong' | 'FitNotes' | 'CSV';
  rowsImported: number;
}

/**
 * Parses workouts exported from Hevy, Strong, FitNotes, or FERRO CSV.
 */
export function parseExternalWorkoutsCsv(
  csvText: string,
  catalog: Exercise[]
): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV vuoto o non valido.');
  }

  const headers = rows[0].map((h) => normalizeSearchText(h));
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const dateCol = findCol(['start_time', 'date', 'data', 'performed']);
  const titleCol = findCol(['title', 'workout name', 'workout', 'session']);
  const exCol = findCol(['exercise_title', 'exercise name', 'exercise', 'esercizio']);
  const weightCol = findCol(['weight_kg', 'weight_lbs', 'weight', 'peso', 'load', 'carico']);
  const repsCol = findCol(['reps', 'rep', 'ripetizioni']);
  const rirCol = findCol(['rir']);
  const rpeCol = findCol(['rpe']);
  const typeCol = findCol(['set_type', 'set type', 'type', 'tipo']);
  const notesCol = findCol(['workout notes', 'description', 'session notes']);
  const exNotesCol = findCol(['exercise notes', 'exercise_notes', 'notes']);
  const supersetCol = findCol(['superset_id', 'superset']);
  const durCol = findCol(['duration', 'durata']);

  if (exCol === -1 || repsCol === -1) {
    throw new Error('Colonne esercizio/ripetizioni non trovate nel file CSV.');
  }

  // Detect format & source unit
  let detectedFormat: CsvImportResult['detectedFormat'] = 'CSV';
  if (headers.includes('rir') && headers.includes('superset')) detectedFormat = 'FERRO';
  else if (headers.includes('exercise_title') && headers.includes('start_time')) detectedFormat = 'Hevy';
  else if (headers.includes('workout name') && headers.includes('set order')) detectedFormat = 'Strong';
  else if (headers.includes('category') && headers.includes('weight (kgs)')) detectedFormat = 'FitNotes';

  const weightHeaderRaw = weightCol >= 0 ? headers[weightCol] : '';
  const sourceUnit: WeightUnit =
    weightHeaderRaw.includes('lb') || weightHeaderRaw.includes('pound') ? 'lb' : 'kg';

  // Build fuzzy lookup map for exercises
  const catalogByNorm = new Map<string, Exercise>();
  for (const ex of catalog) {
    catalogByNorm.set(normalizeSearchText(ex.name), ex);
  }

  const matchExercise = (rawName: string): Exercise | undefined => {
    const norm = normalizeSearchText(rawName);
    const exact = catalogByNorm.get(norm);
    if (exact) return exact;
    for (const [key, ex] of catalogByNorm.entries()) {
      if (key.includes(norm) || norm.includes(key)) return ex;
    }
    return undefined;
  };

  interface SessionBucket {
    title: string;
    dateIso: string;
    durationSeconds: number;
    notes: string;
    entries: Map<string, WorkoutExerciseLog>;
  }

  const buckets = new Map<string, SessionBucket>();
  let rowsImported = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const exNameRaw = (r[exCol] || '').trim();
    if (!exNameRaw) continue;

    const repsRaw = parseInt((r[repsCol] || '').replace(',', '.'), 10);
    if (!Number.isFinite(repsRaw) || repsRaw <= 0) continue;

    const weightRaw =
      weightCol >= 0 ? parseFloat((r[weightCol] || '0').replace(',', '.')) : 0;
    const weightKg = displayToKg(Number.isFinite(weightRaw) ? Math.max(0, weightRaw) : 0, sourceUnit);

    const dateIso = dateCol >= 0 ? parseFlexibleDate(r[dateCol] || '') : new Date().toISOString();
    const title = (titleCol >= 0 ? (r[titleCol] || '').trim() : '') || `Import ${dateIso.slice(0, 10)}`;
    const sessionKey = `${dateIso.slice(0, 10)}__${title.toLowerCase()}`;

    let bucket = buckets.get(sessionKey);
    if (!bucket) {
      const durVal = durCol >= 0 ? parseInt((r[durCol] || '0').replace(/[^\d]/g, ''), 10) : 0;
      bucket = {
        title: title.slice(0, 120),
        dateIso,
        durationSeconds: Number.isFinite(durVal) ? Math.min(43200, durVal) : 0,
        notes: notesCol >= 0 ? (r[notesCol] || '').trim().slice(0, 2000) : '',
        entries: new Map(),
      };
      buckets.set(sessionKey, bucket);
    }

    const matched = matchExercise(exNameRaw);
    const exId = matched?.id ?? `imp_${normalizeSearchText(exNameRaw).replace(/[^a-z0-9]+/g, '_').slice(0, 40)}`;

    let entry = bucket.entries.get(exId);
    if (!entry) {
      const supRaw = supersetCol >= 0 ? (r[supersetCol] || '').trim() : '';
      entry = {
        exerciseId: exId,
        exerciseName: matched?.name ?? exNameRaw.slice(0, 120),
        primaryMuscle: matched?.primaryMuscle ?? 'Petto',
        secondaryMuscles: matched?.secondaryMuscles ?? [],
        resistanceProfile: matched?.resistanceProfile ?? 'intermedio',
        restSeconds: 120,
        notes: exNotesCol >= 0 ? (r[exNotesCol] || '').trim().slice(0, 500) : '',
        supersetGroup: supRaw ? supRaw.slice(0, 4).toUpperCase() : undefined,
        sets: [],
      };
      bucket.entries.set(exId, entry);
    }

    let rir = 2;
    if (rirCol >= 0 && r[rirCol]?.trim()) {
      const p = parseFloat(r[rirCol].replace(',', '.'));
      if (Number.isFinite(p)) rir = Math.max(0, Math.min(6, p));
    } else if (rpeCol >= 0 && r[rpeCol]?.trim()) {
      const p = parseFloat(r[rpeCol].replace(',', '.'));
      if (Number.isFinite(p)) rir = Math.max(0, Math.min(6, Math.round((10 - p) * 2) / 2));
    }

    const setType = typeCol >= 0 ? mapImportedSetType(r[typeCol] || '') : 'allenante';

    entry.sets.push({
      setNumber: entry.sets.length + 1,
      weightKg,
      reps: Math.min(300, repsRaw),
      rir,
      setType,
      completed: true,
      restSeconds: 120,
    });
    rowsImported += 1;
  }

  const sessions: CsvImportResult['sessions'] = [];
  for (const b of buckets.values()) {
    const entries = Array.from(b.entries.values());
    let totalVolumeKg = 0;
    let totalWorkingSets = 0;
    for (const en of entries) {
      for (const s of en.sets) {
        if (s.setType !== 'riscaldamento' && s.reps > 0) {
          totalWorkingSets += 1;
          totalVolumeKg += s.weightKg * s.reps;
        }
      }
    }
    sessions.push({
      title: b.title,
      templateId: '',
      programId: '',
      mesocycleId: '',
      cycleWeek: 1,
      performedAtIso: b.dateIso,
      durationSeconds: b.durationSeconds,
      sessionRpe: 8,
      notes: b.notes,
      totalVolumeKg: Math.round(totalVolumeKg),
      totalWorkingSets,
      entries,
    });
  }

  if (sessions.length === 0) {
    throw new Error('Nessuna serie valida trovata nel CSV.');
  }

  return { sessions, detectedFormat, rowsImported };
}
