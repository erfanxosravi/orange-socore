import { createInitialClubManagement } from './clubOps';
import {
  DEFAULT_MATCH_SPEED_SETTINGS,
  normalizeMatchSpeedSettings,
} from './commentarySync';
import { assignSquadShirtNumbers, buildInitialHallOfFameAndRetired } from './hallOfFame';
import { ensurePlayerCareerProfile } from './retirement';
import { createStarterSponsorContract } from './sponsors';
import { DEFAULT_AUDIO_SETTINGS, normalizeAudioSettings } from './stadiumAudioLogic';
import type { AppLanguage, AudioSettings, CareerState, MatchSpeedSettings } from './types';

const CAREER_STORAGE_KEY = 'touchline26_career_v1';
const THEME_STORAGE_KEY = 'touchline26_theme_v1';
const AUDIO_STORAGE_KEY = 'touchline26_audio_v1';
const LANGUAGE_STORAGE_KEY = 'touchline26_lang_v1';
const SPEED_STORAGE_KEY = 'touchline26_speed_v1';

export function saveCareer(state: CareerState): void {
  try {
    localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadCareer(): CareerState | null {
  try {
    const raw = localStorage.getItem(CAREER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed || parsed.version !== 1 || !parsed.userClubId || !parsed.clubs) {
      return null;
    }

    if (!parsed.hallOfFame || !parsed.retiredNumbers) {
      const seeded = buildInitialHallOfFameAndRetired(parsed.clubs);
      parsed.hallOfFame = parsed.hallOfFame ?? seeded.hallOfFame;
      parsed.retiredNumbers = parsed.retiredNumbers ?? seeded.retiredNumbers;
    }

    for (const [clubId, club] of Object.entries(parsed.clubs)) {
      const normalized = club.squad.map((p) =>
        ensurePlayerCareerProfile({
          ...p,
          monthsAtClub: typeof p.monthsAtClub === 'number' ? p.monthsAtClub : 1,
          shirtNumber: typeof p.shirtNumber === 'number' ? p.shirtNumber : 0,
        })
      );
      club.squad = assignSquadShirtNumbers(normalized, parsed.retiredNumbers[clubId] ?? []);
    }

    const userClub = parsed.clubs[parsed.userClubId];
    if (!parsed.clubManagement && userClub) {
      parsed.clubManagement = createInitialClubManagement(userClub);
    } else if (parsed.clubManagement && !parsed.clubManagement.activeSponsor && userClub) {
      const starter = createStarterSponsorContract(userClub);
      parsed.clubManagement.sponsorId = starter.sponsorId;
      parsed.clubManagement.activeSponsor = starter;
    }

    if (typeof parsed.trophiesWon !== 'number') {
      parsed.trophiesWon = (parsed.history ?? []).filter((h) => h.finalRank === 1).length;
    }

    if (!Array.isArray(parsed.retirementNotifications)) {
      parsed.retirementNotifications = [];
    }
    if (!Array.isArray(parsed.retiredPlayers)) {
      parsed.retiredPlayers = [];
    }

    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedCareer(): void {
  try {
    localStorage.removeItem(CAREER_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(normalizeAudioSettings(settings)));
  } catch {
    // Ignore
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return normalizeAudioSettings(parsed);
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function loadLanguage(): AppLanguage | null {
  try {
    const val = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (val === 'fa' || val === 'en') return val;
    return null;
  } catch {
    return null;
  }
}

export function saveLanguage(lang: AppLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
}

export function loadMatchSpeedSettings(): MatchSpeedSettings {
  try {
    const raw = localStorage.getItem(SPEED_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MATCH_SPEED_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<MatchSpeedSettings>;
    return normalizeMatchSpeedSettings(parsed);
  } catch {
    return { ...DEFAULT_MATCH_SPEED_SETTINGS };
  }
}

export function saveMatchSpeedSettings(settings: MatchSpeedSettings): void {
  try {
    localStorage.setItem(
      SPEED_STORAGE_KEY,
      JSON.stringify(normalizeMatchSpeedSettings(settings))
    );
  } catch {
    // Ignore
  }
}

