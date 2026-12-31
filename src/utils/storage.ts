import { GameMode, HighScoreRecord } from '../game/types';

const SCORES_KEY = 'gambit_match_high_scores_v1';
const MUTE_KEY = 'gambit_match_muted_v1';

const DEFAULT_RECORDS: HighScoreRecord = {
  classic: 0,
  blitz: 0,
  zen: 0,
  bestCombo: 0,
  gamesPlayed: 0,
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
