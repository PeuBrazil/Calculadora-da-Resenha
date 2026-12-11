import { Participant, TableSession } from '../types';

const LEGACY_STORAGE_KEY = 'point_p2_table_session_v1';
const STORAGE_KEY = 'point_p2_table_session_v2';

export const DEFAULT_SESSION: TableSession = {
  mode: 'live',
  beerLabel: 'Cerveja 600ml',
  beerPrice: 12.0,
  totalBeers: 0,
  includeServiceFee: true,
  participants: [],
  beerHistory: [],
  frequentFriends: [],
};

export function loadSession(): TableSession {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    const raw = rawV2 ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return DEFAULT_SESSION;

    const isMigratingFromV1 = !rawV2;
    const parsed = JSON.parse(raw) as Partial<TableSession>;

    const fallbackPrice =
      typeof parsed.beerPrice === 'number' && parsed.beerPrice >= 0
        ? parsed.beerPrice
        : DEFAULT_SESSION.beerPrice;

    const rawParticipants: Participant[] = Array.isArray(parsed.participants)
      ? parsed.participants.map((p) => ({
          ...p,
          extras: Array.isArray(p.extras) ? p.extras : [],
        }))
      : [];

    let frequentFriends: string[] = [];
    if (!isMigratingFromV1 && Array.isArray(parsed.frequentFriends)) {
      frequentFriends = parsed.frequentFriends;
    } else if (isMigratingFromV1) {
      // Remove legacy pre-seeded defaults on migration; keep only currently active non-demo participants
      frequentFriends = Array.from(
        new Set(
          rawParticipants
            .filter((p) => !p.id.startsWith('demo-'))
            .map((p) => p.name)
            .filter(Boolean)
        )
      );
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }

    return {
      ...DEFAULT_SESSION,
      mode: parsed.mode === 'quick' ? 'quick' : 'live',
      beerLabel: parsed.beerLabel || DEFAULT_SESSION.beerLabel,
      beerPrice: fallbackPrice,
      totalBeers: typeof parsed.totalBeers === 'number' ? parsed.totalBeers : 0,
      includeServiceFee:
        typeof parsed.includeServiceFee === 'boolean'
          ? parsed.includeServiceFee
          : true,
      participants: rawParticipants,
      beerHistory: Array.isArray(parsed.beerHistory) ? parsed.beerHistory : [],
      frequentFriends,
    };
  } catch {
    return DEFAULT_SESSION;
  }
}

export function saveSession(session: TableSession): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}
