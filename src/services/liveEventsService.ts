import { buildVenueMap, createInitialEvents } from '../data/seedData';
import { EventItem, LiveFeedMeta } from '../types/ticketing';

export const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const FEED_CACHE_KEY = 'ticketmaster_live_events_cache_v1';

interface CachedFeedPayload {
  events: EventItem[];
  meta: Omit<LiveFeedMeta, 'isSyncing'>;
}

interface EspnCompetitor {
  homeAway?: 'home' | 'away';
  team?: {
    shortDisplayName?: string;
    displayName?: string;
    abbreviation?: string;
    color?: string;
  };
}

interface EspnEvent {
  id: string;
  name?: string;
  date?: string;
  status?: {
    type?: {
      completed?: boolean;
      shortDetail?: string;
    };
  };
  competitions?: {
    venue?: {
      fullName?: string;
      address?: {
        city?: string;
        state?: string;
      };
    };
    competitors?: EspnCompetitor[];
  }[];
}

interface EspnScoreboardResponse {
  week?: { number?: number };
  season?: { type?: number };
  events?: EspnEvent[];
}

function hashToNumber(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatDateInfo(isoDate: string): {
  dateLabel: string;
  monthShort: string;
  dayNum: string;
  timeLabel: string;
  dateBucket: EventItem['dateBucket'];
} {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    return formatDateInfo(fallback.toISOString());
  }
  const monthShort = d
    .toLocaleDateString('en-US', { month: 'short' })
    .toUpperCase();
  const dayNum = String(d.getDate()).padStart(2, '0');
  const dateLabel = d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const timeLabel = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const diffDays = (d.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
  const dateBucket: EventItem['dateBucket'] =
    diffDays <= 7 ? 'This Week' : diffDays <= 30 ? 'Next 30 Days' : 'Later';

  return { dateLabel, monthShort, dayNum, timeLabel, dateBucket };
}

function toHexColor(raw?: string, fallback = '#026CDF'): string {
  if (!raw) return fallback;
  const cleaned = raw.replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? `#${cleaned}` : fallback;
}

function formatCompactYyyymmdd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchUpcomingNflFixtures(limit = 5): Promise<EventItem[]> {
  let data = await fetchJsonWithTimeout<EspnScoreboardResponse>(
    'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard'
  );
  let upcoming = (data.events ?? []).filter((e) => !e.status?.type?.completed);
  let weekNum = data.week?.number ?? 1;

  // If the current NFL week has wrapped up, automatically fetch the upcoming week
  if (upcoming.length < 3 && data.week?.number && data.week.number < 18) {
    const seasonType = data.season?.type ?? 2;
    const nextWeek = data.week.number + 1;
    const nextData = await fetchJsonWithTimeout<EspnScoreboardResponse>(
      `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=${seasonType}&week=${nextWeek}`
    );
    const nextUpcoming = (nextData.events ?? []).filter(
      (e) => !e.status?.type?.completed
    );
    if (nextUpcoming.length > 0) {
      upcoming = nextUpcoming;
      weekNum = nextData.week?.number ?? nextWeek;
    }
  }

  return upcoming.slice(0, limit).map((e) => {
    const comp = e.competitions?.[0];
    const home = comp?.competitors?.find((c) => c.homeAway === 'home');
    const away = comp?.competitors?.find((c) => c.homeAway === 'away');
    const homeName = (home?.team?.shortDisplayName ?? 'Home').toUpperCase();
    const awayName = (away?.team?.shortDisplayName ?? 'Away').toUpperCase();
    const homeAbbr = home?.team?.abbreviation ?? 'HM';
    const awayAbbr = away?.team?.abbreviation ?? 'AW';
    const homeColor = toHexColor(home?.team?.color, '#003594');
    const awayColor = toHexColor(away?.team?.color, '#AA0000');
    const venueName = comp?.venue?.fullName ?? 'NFL Stadium';
    const cityParts = [
      comp?.venue?.address?.city,
      comp?.venue?.address?.state,
    ].filter(Boolean);
    const cityLabel = cityParts.length > 0 ? cityParts.join(', ') : 'United States';
    const dateInfo = formatDateInfo(e.date ?? '');
    const seed = hashToNumber(`nfl-${e.id}`);
    const basePrice = 115 + (seed % 9) * 14;
    const soldOutBias = 28 + (seed % 26);

    const eventId = `live-nfl-${e.id}`;
    return {
      id: eventId,
      title: `${homeName} vs ${awayName}`,
      subtitle: `NFL Week ${weekNum} · Live Schedule`,
      category: 'Sports',
      leagueLabel: 'NFL',
      matchupColors: [homeColor, awayColor],
      homeAwayAbbr: [awayAbbr, homeAbbr],
      kickOffIso: e.date,
      isLiveSynced: true,
      ...dateInfo,
      venue: venueName,
      city: cityLabel,
      startingPrice: basePrice,
      isHighDemand: false,
      queueCount: 0,
      statusNote: `NFL Week ${weekNum} · Verified`,
      sectionSummary: 'Sideline 110 · Club 214 & Endzone',
      imageUrl: '',
      imageFallbackGradient: 'from-[#026CDF]/45 via-[#1a1b21] to-[#0d1117]',
      venueMap: buildVenueMap(
        eventId,
        'football',
        venueName,
        basePrice,
        soldOutBias,
        new Set(),
        new Set(['SEC-110-B-4', 'SEC-110-B-5', 'VIP-N-B-5', 'VIP-N-B-6'])
      ),
    };
  });
}

async function fetchUpcomingNbaFixtures(limit = 2): Promise<EventItem[]> {
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const candidates: EspnEvent[] = [];

  for (const day of [today, tomorrow]) {
    if (candidates.length >= limit) break;
    const dateParam = formatCompactYyyymmdd(day);
    const data = await fetchJsonWithTimeout<EspnScoreboardResponse>(
      `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${dateParam}`
    );
    const open = (data.events ?? []).filter((e) => !e.status?.type?.completed);
    candidates.push(...open);
  }

  return candidates.slice(0, limit).map((e) => {
    const comp = e.competitions?.[0];
    const home = comp?.competitors?.find((c) => c.homeAway === 'home');
    const away = comp?.competitors?.find((c) => c.homeAway === 'away');
    const homeName = (home?.team?.shortDisplayName ?? 'Home').toUpperCase();
    const awayName = (away?.team?.shortDisplayName ?? 'Away').toUpperCase();
    const homeAbbr = home?.team?.abbreviation ?? 'HM';
    const awayAbbr = away?.team?.abbreviation ?? 'AW';
    const homeColor = toHexColor(home?.team?.color, '#026CDF');
    const awayColor = toHexColor(away?.team?.color, '#ffba20');
    const venueName = comp?.venue?.fullName ?? 'NBA Arena';
    const cityParts = [
      comp?.venue?.address?.city,
      comp?.venue?.address?.state,
    ].filter(Boolean);
    const cityLabel = cityParts.length > 0 ? cityParts.join(', ') : 'United States';
    const dateInfo = formatDateInfo(e.date ?? '');
    const seed = hashToNumber(`nba-${e.id}`);
    const basePrice = 84 + (seed % 8) * 16;
    const soldOutBias = 30 + (seed % 25);

    const eventId = `live-nba-${e.id}`;
    return {
      id: eventId,
      title: `${homeName} vs ${awayName}`,
      subtitle: 'NBA Regular Season · Live Schedule',
      category: 'Sports',
      leagueLabel: 'NBA',
      matchupColors: [homeColor, awayColor],
      homeAwayAbbr: [awayAbbr, homeAbbr],
      kickOffIso: e.date,
      isLiveSynced: true,
      ...dateInfo,
      venue: venueName,
      city: cityLabel,
      startingPrice: basePrice,
      isHighDemand: false,
      queueCount: 0,
      statusNote: 'NBA · Live Feed',
      sectionSummary: 'Courtside · Lower & Club',
      imageUrl: '',
      imageFallbackGradient: 'from-[#ffba20]/30 via-[#1a1b21] to-[#026CDF]/35',
      venueMap: buildVenueMap(
        eventId,
        'sports',
        venueName,
        basePrice,
        soldOutBias,
        new Set(),
        new Set(['SEC-104-C-3', 'SEC-104-C-4', 'CLUB-210-B-4', 'CLUB-210-B-5'])
      ),
    };
  });
}

export function readCachedLiveFeed(): CachedFeedPayload | null {
  try {
    const raw = window.localStorage.getItem(FEED_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedFeedPayload;
    if (
      !Array.isArray(parsed.events) ||
      parsed.events.length === 0 ||
      typeof parsed.meta?.nextUpdateAt !== 'number' ||
      typeof parsed.meta?.lastUpdatedAt !== 'number'
    ) {
      window.localStorage.removeItem(FEED_CACHE_KEY);
      return null;
    }
    const allValid = parsed.events.every(
      (evt) =>
        evt &&
        typeof evt.id === 'string' &&
        typeof evt.title === 'string' &&
        Array.isArray(evt.venueMap?.seats) &&
        Array.isArray(evt.venueMap?.sections)
    );
    if (!allValid) {
      window.localStorage.removeItem(FEED_CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedLiveFeed(payload: CachedFeedPayload): void {
  try {
    window.localStorage.setItem(FEED_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function clearCachedLiveFeed(): void {
  try {
    window.localStorage.removeItem(FEED_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function syncLiveEventsAndSports(
  previousCycleCount = 0
): Promise<CachedFeedPayload> {
  const now = Date.now();
  const baseSeed = createInitialEvents();
  const concertsAndComedy = baseSeed.filter((e) => e.category !== 'Sports');

  let liveNfl: EventItem[] = [];
  let liveNba: EventItem[] = [];
  let usedLiveSource = false;

  try {
    const [nflRes, nbaRes] = await Promise.allSettled([
      fetchUpcomingNflFixtures(5),
      fetchUpcomingNbaFixtures(2),
    ]);
    if (nflRes.status === 'fulfilled' && nflRes.value.length > 0) {
      liveNfl = nflRes.value;
      usedLiveSource = true;
    }
    if (nbaRes.status === 'fulfilled' && nbaRes.value.length > 0) {
      liveNba = nbaRes.value;
      usedLiveSource = true;
    }
  } catch {
    usedLiveSource = false;
  }

  let mergedEvents: EventItem[];
  let liveSportsCount = 0;

  if (usedLiveSource) {
    const fallbackSports = baseSeed.filter((e) => e.category === 'Sports');
    const finalNfl =
      liveNfl.length > 0
        ? liveNfl
        : fallbackSports.filter((e) => e.leagueLabel === 'NFL');
    const finalNba =
      liveNba.length > 0
        ? liveNba
        : fallbackSports.filter((e) => e.leagueLabel === 'NBA');

    // Keep featured high-demand concert first, then fresh live NFL/NBA fixtures, then remaining tours & comedy
    const featured = concertsAndComedy.filter((e) => e.isHighDemand);
    const others = concertsAndComedy.filter((e) => !e.isHighDemand);
    mergedEvents = [...featured, ...finalNfl, ...finalNba, ...others];
    liveSportsCount = liveNfl.length + liveNba.length;
  } else {
    mergedEvents = baseSeed;
    liveSportsCount = 0;
  }

  const payload: CachedFeedPayload = {
    events: mergedEvents,
    meta: {
      lastUpdatedAt: now,
      nextUpdateAt: now + FOUR_HOURS_MS,
      source: usedLiveSource ? 'live' : 'fallback',
      liveSportsCount,
      cycleCount: previousCycleCount + 1,
    },
  };

  writeCachedLiveFeed(payload);
  return payload;
}

export function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  const remMin = diffMin % 60;
  return remMin > 0 ? `${diffHr}h ${remMin}m ago` : `${diffHr}h ago`;
}

export function formatTimeUntil(targetMs: number): string {
  const diffSec = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}
