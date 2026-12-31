import { AppearancePrefs, GameMode, HighScoreRecord } from '../game/types';

const SCORES_KEY = 'gambit_match_high_scores_v1';
const MUTE_KEY = 'gambit_match_muted_v1';
const PREFS_KEY = 'gambit_match_prefs_v1';

const DEFAULT_RECORDS: HighScoreRecord = {
  classic: 0,
  blitz: 0,
  zen: 0,
  duel: 0,
  duelWins: 0,
  duelLosses: 0,
  bestCombo: 0,
  gamesPlayed: 0,
};

const DEFAULT_PREFS: AppearancePrefs = {
  pieceStyle: 'quirky',
  quirkyEyes: true,
  boardTheme: 'walnut',
  colorMode: 'six-color',
  moveMechanic: 'swap',
};

export function loadHighScores(): HighScoreRecord {
  try {
    const raw = window.localStorage.getItem(SCORES_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<HighScoreRecord>;
    return {
      classic: Number(parsed.classic) || 0,
      blitz: Number(parsed.blitz) || 0,
      zen: Number(parsed.zen) || 0,
      duel: Number(parsed.duel) || 0,
      duelWins: Number(parsed.duelWins) || 0,
      duelLosses: Number(parsed.duelLosses) || 0,
      bestCombo: Number(parsed.bestCombo) || 0,
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveGameResult(
  mode: GameMode,
  score: number,
  maxCombo: number
): HighScoreRecord {
  const current = loadHighScores();
  const updated: HighScoreRecord = {
    ...current,
    [mode]: Math.max(current[mode], score),
    bestCombo: Math.max(current.bestCombo, maxCombo),
    gamesPlayed: current.gamesPlayed + 1,
  };
  try {
    window.localStorage.setItem(SCORES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function saveDuelOutcome(
  outcome: 'victory' | 'defeat',
  score: number,
  maxCombo: number
): HighScoreRecord {
  const current = loadHighScores();
  const updated: HighScoreRecord = {
    ...current,
    duel: Math.max(current.duel, score),
    duelWins: current.duelWins + (outcome === 'victory' ? 1 : 0),
    duelLosses: current.duelLosses + (outcome === 'defeat' ? 1 : 0),
    bestCombo: Math.max(current.bestCombo, maxCombo),
    gamesPlayed: current.gamesPlayed + 1,
  };
  try {
    window.localStorage.setItem(SCORES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function updateLiveHighScore(
  mode: GameMode,
  score: number,
  maxCombo: number
): HighScoreRecord {
  const current = loadHighScores();
  const updated: HighScoreRecord = {
    ...current,
    [mode]: Math.max(current[mode], score),
    bestCombo: Math.max(current.bestCombo, maxCombo),
  };
  try {
    window.localStorage.setItem(SCORES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function loadMutedPreference(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMutedPreference(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function loadAppearancePrefs(): AppearancePrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<AppearancePrefs>;
    return {
      pieceStyle: parsed.pieceStyle === 'staunton' ? 'staunton' : 'quirky',
      quirkyEyes: typeof parsed.quirkyEyes === 'boolean' ? parsed.quirkyEyes : true,
      boardTheme:
        parsed.boardTheme === 'matcha' ||
        parsed.boardTheme === 'slate' ||
        parsed.boardTheme === 'coral' ||
        parsed.boardTheme === 'walnut'
          ? parsed.boardTheme
          : 'walnut',
      colorMode: parsed.colorMode === 'two-color' ? 'two-color' : 'six-color',
      moveMechanic: parsed.moveMechanic === 'capture' ? 'capture' : 'swap',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveAppearancePrefs(prefs: AppearancePrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
