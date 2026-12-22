import {
  EventItem,
  Seat,
  SeatBaseStatus,
  SeatStatus,
  TicketPass,
  TicketTypeLabel,
  VenueLayoutType,
  VenueMapData,
  VenueSectionMeta,
} from '../types/ticketing';

interface SeatGridConfig {
  sectionId: string;
  sectionName: string;
  tier: 'floor' | 'lower' | 'club' | 'upper';
  startX: number;
  startY: number;
  rows: string[];
  seatsPerRow: number;
  colGap: number;
  rowGap: number;
  basePrice: number;
  curveRadius?: number;
  centerX?: number;
  centerY?: number;
}

function deterministicHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function buildSectionSeats(
  eventId: string,
  cfg: SeatGridConfig,
  soldOutBias: number,
  forcedSoldKeys: Set<string>,
  forcedAvailableKeys: Set<string>
): { seats: Seat[]; meta: VenueSectionMeta } {
  const seats: Seat[] = [];
  const rowsCount = cfg.rows.length;
  const colsCount = cfg.seatsPerRow;

  const width = (colsCount - 1) * cfg.colGap;
  const height = (rowsCount - 1) * cfg.rowGap;
  const pad = 16;

  for (let r = 0; r < rowsCount; r += 1) {
    const rowLabel = cfg.rows[r];
    for (let c = 0; c < colsCount; c += 1) {
      const seatNumber = c + 1;
      const x = cfg.startX + c * cfg.colGap;
      const y = cfg.startY + r * cfg.rowGap;
      const key = `${cfg.sectionId}-${rowLabel}-${seatNumber}`;
      const h = deterministicHash(`${eventId}-${key}`);

      let baseStatus: SeatBaseStatus = 'available';
      let ticketType: TicketTypeLabel = 'Standard Admission';
      let price = cfg.basePrice + (rowsCount - 1 - r) * 18;

      if (cfg.tier === 'floor' || cfg.tier === 'club') {
        if (r === 0 || h % 5 === 0) {
          baseStatus = 'vip';
          ticketType = 'VIP / Special Offer';
          price = Math.round(price * 1.35);
        }
      } else if (h % 9 === 0) {
        baseStatus = 'vip';
        ticketType = 'VIP / Special Offer';
        price = Math.round(price * 1.25);
      } else if (h % 7 === 0) {
        baseStatus = 'resale';
        ticketType = 'Verified Resale';
        price = Math.round(price * 1.15);
      }

      const isAccessible =
        r === rowsCount - 1 && (c === 0 || c === colsCount - 1) && cfg.tier !== 'upper';

      let status: SeatStatus = baseStatus;
      if (forcedSoldKeys.has(key)) {
        status = 'sold';
      } else if (!forcedAvailableKeys.has(key) && (h % 100) < soldOutBias) {
        status = 'sold';
      }

      seats.push({
        id: `${eventId}__${key}`,
        sectionId: cfg.sectionId,
        sectionName: cfg.sectionName,
        row: rowLabel,
        seatNumber,
        x,
        y,
        price,
        status,
        baseStatus,
        ticketType,
        isAccessible,
      });
    }
  }

  const x0 = cfg.startX - pad;
  const y0 = cfg.startY - pad;
  const w = width + pad * 2;
  const hBox = height + pad * 2;

  const meta: VenueSectionMeta = {
    id: cfg.sectionId,
    name: cfg.sectionName,
    tier: cfg.tier,
    labelX: cfg.startX + width / 2,
    labelY: cfg.startY - 24,
    centerX: cfg.startX + width / 2,
    centerY: cfg.startY + height / 2,
    outlinePath: `M ${x0} ${y0} H ${x0 + w} V ${y0 + hBox} H ${x0} Z`,
  };

  return { seats, meta };
}

export function buildVenueMap(
  eventId: string,
  layoutType: VenueLayoutType,
  venueName: string,
  basePrice: number,
  soldOutBias: number,
  forcedSoldKeys: Set<string>,
  forcedAvailableKeys: Set<string>
): VenueMapData {
  let configs: SeatGridConfig[] = [];
  let stageLabel = 'MAIN STAGE';

  if (layoutType === 'concert') {
    stageLabel = 'MAIN STAGE & RUNWAY';
    configs = [
      {
        sectionId: 'FLR-A',
        sectionName: 'Floor A (Left)',
        tier: 'floor',
        startX: 220,
        startY: 165,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 6,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 2.4,
      },
      {
        sectionId: 'FLR-B',
        sectionName: 'Floor B (Right)',
        tier: 'floor',
        startX: 550,
        startY: 165,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 6,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 2.4,
      },
      {
        sectionId: 'SEC-101',
        sectionName: 'Sec 101 (Lower West)',
        tier: 'lower',
        startX: 60,
        startY: 175,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 5,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 1.6,
      },
      {
        sectionId: 'SEC-102',
        sectionName: 'Sec 102 (Lower East)',
        tier: 'lower',
        startX: 730,
        startY: 175,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 5,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 1.6,
      },
      {
        sectionId: 'SEC-112',
        sectionName: 'Sec 112 (Center Bowl)',
        tier: 'lower',
        startX: 325,
        startY: 320,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 11,
        colGap: 23,
        rowGap: 24,
        basePrice: basePrice * 1.75,
      },
      {
        sectionId: 'CLUB-201',
        sectionName: 'Club 201 (VIP Terrace)',
        tier: 'club',
        startX: 90,
        startY: 345,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 2.0,
      },
      {
        sectionId: 'CLUB-202',
        sectionName: 'Club 202 (VIP Terrace)',
        tier: 'club',
        startX: 655,
        startY: 345,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 2.0,
      },
      {
        sectionId: 'SEC-301',
        sectionName: 'Sec 301 (Upper West)',
        tier: 'upper',
        startX: 120,
        startY: 475,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 8,
        colGap: 22,
        rowGap: 24,
        basePrice,
      },
      {
        sectionId: 'SEC-302',
        sectionName: 'Sec 302 (Upper Center)',
        tier: 'upper',
        startX: 345,
        startY: 475,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 9,
        colGap: 23,
        rowGap: 24,
        basePrice: Math.round(basePrice * 1.1),
      },
      {
        sectionId: 'SEC-303',
        sectionName: 'Sec 303 (Upper East)',
        tier: 'upper',
        startX: 615,
        startY: 475,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 8,
        colGap: 22,
        rowGap: 24,
        basePrice,
      },
    ];
  } else if (layoutType === 'sports') {
    stageLabel = 'CENTER COURT';
    configs = [
      {
        sectionId: 'CRT-N',
        sectionName: 'Courtside North',
        tier: 'floor',
        startX: 325,
        startY: 165,
        rows: ['A', 'B'],
        seatsPerRow: 11,
        colGap: 23,
        rowGap: 24,
        basePrice: basePrice * 3.1,
      },
      {
        sectionId: 'CRT-S',
        sectionName: 'Courtside South',
        tier: 'floor',
        startX: 325,
        startY: 380,
        rows: ['A', 'B'],
        seatsPerRow: 11,
        colGap: 23,
        rowGap: 24,
        basePrice: basePrice * 3.1,
      },
      {
        sectionId: 'SEC-104',
        sectionName: 'Sec 104 (Lower Sideline)',
        tier: 'lower',
        startX: 315,
        startY: 60,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 12,
        colGap: 23,
        rowGap: 23,
        basePrice: basePrice * 1.85,
      },
      {
        sectionId: 'SEC-118',
        sectionName: 'Sec 118 (Lower Baseline)',
        tier: 'lower',
        startX: 75,
        startY: 225,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 6,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 1.5,
      },
      {
        sectionId: 'SEC-109',
        sectionName: 'Sec 109 (Lower Baseline)',
        tier: 'lower',
        startX: 705,
        startY: 225,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 6,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 1.5,
      },
      {
        sectionId: 'CLUB-210',
        sectionName: 'Club 210 (Premier)',
        tier: 'club',
        startX: 315,
        startY: 470,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 12,
        colGap: 23,
        rowGap: 24,
        basePrice: basePrice * 2.1,
      },
      {
        sectionId: 'SEC-305',
        sectionName: 'Sec 305 (Upper West)',
        tier: 'upper',
        startX: 75,
        startY: 445,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 24,
        basePrice,
      },
      {
        sectionId: 'SEC-315',
        sectionName: 'Sec 315 (Upper East)',
        tier: 'upper',
        startX: 685,
        startY: 445,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 24,
        basePrice,
      },
    ];
  } else if (layoutType === 'football') {
    stageLabel = 'GRIDIRON FIELD · 50 YD';
    configs = [
      {
        sectionId: 'VIP-N',
        sectionName: 'Sideline VIP North (50 Yd)',
        tier: 'floor',
        startX: 315,
        startY: 160,
        rows: ['A', 'B'],
        seatsPerRow: 12,
        colGap: 23,
        rowGap: 23,
        basePrice: basePrice * 2.4,
      },
      {
        sectionId: 'VIP-S',
        sectionName: 'Sideline VIP South (50 Yd)',
        tier: 'floor',
        startX: 315,
        startY: 385,
        rows: ['A', 'B'],
        seatsPerRow: 12,
        colGap: 23,
        rowGap: 23,
        basePrice: basePrice * 2.4,
      },
      {
        sectionId: 'SEC-110',
        sectionName: 'Sec 110 (Lower Sideline)',
        tier: 'lower',
        startX: 315,
        startY: 58,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 12,
        colGap: 23,
        rowGap: 23,
        basePrice: basePrice * 1.65,
      },
      {
        sectionId: 'END-W',
        sectionName: 'Sec 124 (West Endzone)',
        tier: 'lower',
        startX: 65,
        startY: 220,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 6,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 1.25,
      },
      {
        sectionId: 'END-E',
        sectionName: 'Sec 136 (East Endzone)',
        tier: 'lower',
        startX: 710,
        startY: 220,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 6,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 1.25,
      },
      {
        sectionId: 'CLUB-214',
        sectionName: 'Club 214 (Midfield Suite)',
        tier: 'club',
        startX: 315,
        startY: 468,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 12,
        colGap: 23,
        rowGap: 23,
        basePrice: basePrice * 1.9,
      },
      {
        sectionId: 'SEC-310',
        sectionName: 'Sec 310 (Upper West)',
        tier: 'upper',
        startX: 75,
        startY: 445,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 24,
        basePrice,
      },
      {
        sectionId: 'SEC-320',
        sectionName: 'Sec 320 (Upper East)',
        tier: 'upper',
        startX: 685,
        startY: 445,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 24,
        basePrice,
      },
    ];
  } else {
    stageLabel = 'COMEDY IN-THE-ROUND STAGE';
    configs = [
      {
        sectionId: 'BOX-A',
        sectionName: 'Garden Box Front',
        tier: 'floor',
        startX: 315,
        startY: 185,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 12,
        colGap: 23,
        rowGap: 24,
        basePrice: basePrice * 1.65,
      },
      {
        sectionId: 'TER-L',
        sectionName: 'Terrace West',
        tier: 'club',
        startX: 90,
        startY: 220,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 25,
        basePrice: basePrice * 1.3,
      },
      {
        sectionId: 'TER-R',
        sectionName: 'Terrace East',
        tier: 'club',
        startX: 660,
        startY: 220,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 7,
        colGap: 22,
        rowGap: 25,
        basePrice: basePrice * 1.3,
      },
      {
        sectionId: 'PROM-C',
        sectionName: 'Super Promenade Center',
        tier: 'lower',
        startX: 295,
        startY: 320,
        rows: ['A', 'B', 'C', 'D'],
        seatsPerRow: 14,
        colGap: 22,
        rowGap: 24,
        basePrice: basePrice * 1.1,
      },
      {
        sectionId: 'BENCH-U',
        sectionName: 'Upper Amphitheater',
        tier: 'upper',
        startX: 230,
        startY: 470,
        rows: ['A', 'B', 'C'],
        seatsPerRow: 20,
        colGap: 22,
        rowGap: 24,
        basePrice,
      },
    ];
  }

  const allSeats: Seat[] = [];
  const allSections: VenueSectionMeta[] = [];

  for (const cfg of configs) {
    const { seats, meta } = buildSectionSeats(
      eventId,
      cfg,
      soldOutBias,
      forcedSoldKeys,
      forcedAvailableKeys
    );
    allSeats.push(...seats);
    allSections.push(meta);
  }

  return {
    layoutType,
    venueName,
    stageLabel,
    viewBoxWidth: 900,
    viewBoxHeight: 590,
    sections: allSections,
    seats: allSeats,
  };
}

export function createInitialEvents(): EventItem[] {
  const weekndForcedAvail = new Set([
    'SEC-112-B-4',
    'SEC-112-B-5',
    'SEC-112-B-6',
    'SEC-112-B-7',
    'FLR-A-B-2',
    'FLR-A-B-3',
    'FLR-A-B-4',
  ]);

  const lakersForcedSold = new Set(['SEC-104-B-6']);
  const lakersForcedAvail = new Set([
    'CRT-N-B-4',
    'CRT-N-B-5',
    'SEC-104-C-3',
    'SEC-104-C-4',
    'SEC-104-C-5',
    'CLUB-210-B-4',
    'CLUB-210-B-5',
  ]);

  const duaForcedSold = new Set(['SEC-112-C-5']);
  const duaForcedAvail = new Set([
    'SEC-112-A-3',
    'SEC-112-A-4',
    'SEC-112-A-5',
    'SEC-112-A-6',
    'FLR-B-C-2',
    'FLR-B-C-3',
  ]);

  const chappelleForcedAvail = new Set([
    'BOX-A-B-4',
    'BOX-A-B-5',
    'BOX-A-B-6',
    'PROM-C-B-5',
    'PROM-C-B-6',
    'PROM-C-B-7',
  ]);

  const ramsForcedAvail = new Set([
    'SEC-110-B-4',
    'SEC-110-B-5',
    'SEC-110-B-6',
    'VIP-N-B-5',
    'VIP-N-B-6',
  ]);

  const chiefsForcedAvail = new Set([
    'CLUB-214-A-4',
    'CLUB-214-A-5',
    'SEC-110-C-3',
    'SEC-110-C-4',
    'SEC-110-C-5',
  ]);

  const cowboysForcedAvail = new Set([
    'SEC-110-A-4',
    'SEC-110-A-5',
    'END-W-B-2',
    'END-W-B-3',
  ]);

  const formatUpcoming = (daysAhead: number, timeLabel: string) => {
    const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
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
    const dateBucket: EventItem['dateBucket'] =
      daysAhead <= 7 ? 'This Week' : daysAhead <= 30 ? 'Next 30 Days' : 'Later';
    return { dateLabel, monthShort, dayNum, timeLabel, dateBucket, kickOffIso: d.toISOString() };
  };

  return [
    {
      id: 'evt-weeknd',
      title: 'THE WEEKND',
      subtitle: 'After Hours Til Dawn · High-Demand Presale Tour',
      category: 'Concerts',
      ...formatUpcoming(5, '7:30 PM'),
      venue: 'Crypto.com Arena',
      city: 'Los Angeles, CA',
      startingPrice: 125,
      isHighDemand: true,
      presaleCode: 'ENCORE26',
      presaleLabel: 'Artist Fan Club & Priority Presale',
      queueCount: 842,
      statusNote: 'Presale Live',
      sectionSummary: 'Sec 101–303 · Floor A/B',
      imageUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCjW9kp8V4i0vbcSzIkAd0r3OPTk-OPSrmOq0G3eMjOFc1uotzvfsigRrSVu0cdMQ9fqueKysJQCJvIDY57jTTrE_MJY4rM2a4zGeVsa_I2O-to5UaqgL9KhC6ZM4tyYcuaMEWR7DcURmMCGMbUL73csL7HUuezQLCPDXCJa47bJsTF53nYMG8YJ0SBV71kw2YCfcK2oYgpZdOFgKQf6WBbSTlf1dT9NCe-Kj9t3w',
      imageFallbackGradient: 'from-[#0066ff]/40 via-[#1a1b21] to-[#00daf3]/20',
      venueMap: buildVenueMap(
        'evt-weeknd',
        'concert',
        'Crypto.com Arena',
        125,
        32,
        new Set(),
        weekndForcedAvail
      ),
    },
    {
      id: 'evt-rams-49ers',
      title: 'RAMS vs 49ERS',
      subtitle: 'NFL · NFC West Divisional Matchup',
      category: 'Sports',
      leagueLabel: 'NFL',
      matchupColors: ['#003594', '#AA0000'],
      homeAwayAbbr: ['SF', 'LAR'],
      ...formatUpcoming(3, '1:25 PM'),
      venue: 'SoFi Stadium',
      city: 'Inglewood, CA',
      startingPrice: 145,
      isHighDemand: false,
      queueCount: 0,
      statusNote: 'NFL · Verified Tickets',
      sectionSummary: 'Sideline 110 · Club 214 & Endzone',
      imageUrl: '',
      imageFallbackGradient: 'from-[#003594]/50 via-[#1a1b21] to-[#AA0000]/45',
      venueMap: buildVenueMap(
        'evt-rams-49ers',
        'football',
        'SoFi Stadium',
        145,
        30,
        new Set(),
        ramsForcedAvail
      ),
    },
    {
      id: 'evt-chiefs-bills',
      title: 'CHIEFS vs BILLS',
      subtitle: 'NFL · AFC Heavyweight Clash',
      category: 'Sports',
      leagueLabel: 'NFL',
      matchupColors: ['#E31837', '#00338D'],
      homeAwayAbbr: ['BUF', 'KC'],
      ...formatUpcoming(6, '4:25 PM'),
      venue: 'GEHA Field at Arrowhead',
      city: 'Kansas City, MO',
      startingPrice: 189,
      isHighDemand: false,
      queueCount: 0,
      statusNote: 'NFL · High Demand',
      sectionSummary: 'Sideline VIP · Lower Bowl & Club',
      imageUrl: '',
      imageFallbackGradient: 'from-[#E31837]/45 via-[#1a1b21] to-[#00338D]/50',
      venueMap: buildVenueMap(
        'evt-chiefs-bills',
        'football',
        'GEHA Field at Arrowhead',
        189,
        38,
        new Set(),
        chiefsForcedAvail
      ),
    },
    {
      id: 'evt-cowboys-eagles',
      title: 'COWBOYS vs EAGLES',
      subtitle: 'NFL · Sunday Night Football',
      category: 'Sports',
      leagueLabel: 'NFL',
      matchupColors: ['#003594', '#004C54'],
      homeAwayAbbr: ['PHI', 'DAL'],
      ...formatUpcoming(10, '7:20 PM'),
      venue: 'AT&T Stadium',
      city: 'Arlington, TX',
      startingPrice: 162,
      isHighDemand: false,
      queueCount: 0,
      statusNote: 'NFL · Prime Time',
      sectionSummary: '50-Yd Sideline · West & East Endzone',
      imageUrl: '',
      imageFallbackGradient: 'from-[#003594]/45 via-[#1a1b21] to-[#004C54]/50',
      venueMap: buildVenueMap(
        'evt-cowboys-eagles',
        'football',
        'AT&T Stadium',
        162,
        34,
        new Set(),
        cowboysForcedAvail
      ),
    },
    {
      id: 'evt-lakers',
      title: 'LAKERS vs WARRIORS',
      subtitle: 'Western Conference Rivalry · Arena Basketball',
      category: 'Sports',
      leagueLabel: 'NBA',
      ...formatUpcoming(4, '7:00 PM'),
      venue: 'Crypto.com Arena',
      city: 'Los Angeles, CA',
      startingPrice: 168,
      isHighDemand: false,
      queueCount: 0,
      statusNote: 'NBA · Limited Inventory',
      sectionSummary: 'Courtside · Lower & Club',
      imageUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuApxwjhnN183_O-E5jh6-XISVdziON6bKKZUXRHPf4w_r1_dsd2RBD62td1tuqU3rlsnwTF4eMG6_d3ZPuMhArBYIxFPh5ecUZ1qjzDIogRdBDNQHXaUfkVmKxe1ER92sdQnMmFRcX0orYGZivzCfxQaCvMScaGlcSNuEN1oMvfcCJUSvjGlfXJ1QXRLlrvBvjSJ9DRlPbZp94lz4CZyt_wzCaTkPgc4j3mUFpddw',
      imageFallbackGradient: 'from-[#ffba20]/30 via-[#1a1b21] to-[#0066ff]/30',
      venueMap: buildVenueMap(
        'evt-lakers',
        'sports',
        'Crypto.com Arena',
        168,
        52,
        lakersForcedSold,
        lakersForcedAvail
      ),
    },
    {
      id: 'evt-dualipa',
      title: 'DUA LIPA',
      subtitle: 'Radical Optimism World Tour · Full Stadium Seating',
      category: 'Concerts',
      ...formatUpcoming(14, '8:00 PM'),
      venue: 'Kia Forum',
      city: 'Inglewood, CA',
      startingPrice: 94,
      isHighDemand: false,
      queueCount: 0,
      statusNote: 'Resale & Standard Open',
      sectionSummary: 'Lower Bowl · Floor & Club',
      imageUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBGRIzr9brCA6pvVvb6Pap49xKk7aOGDGOGYuQLLu2IMXQ8tIQrB8FKwAWMWRQDpbzUERhrQn0NsjJIFmHA3U2h3rDstm1kO5A7t-YCjq31DxfJRmjIv-9QBHUP0cxmb16jO0ZAkl8wxn3c7p4d1UDSSY5n_NCRIJXxcYIRH63dLe3RWkaigsWWAi_jAbtVVujY5rouBNu1Rorde97vZqdEfJeYo8lYfQiyuPbdcg',
      imageFallbackGradient: 'from-[#00daf3]/30 via-[#1a1b21] to-[#0066ff]/30',
      venueMap: buildVenueMap(
        'evt-dualipa',
        'concert',
        'Kia Forum',
        94,
        24,
        duaForcedSold,
        duaForcedAvail
      ),
    },
    {
      id: 'evt-chappelle',
      title: 'DAVE CHAPPELLE',
      subtitle: 'Live in the Amphitheater · Comedy & Theater Special',
      category: 'Comedy',
      ...formatUpcoming(34, '8:30 PM'),
      venue: 'SF Masonic Auditorium',
      city: 'San Francisco, CA',
      startingPrice: 145,
      isHighDemand: false,
      queueCount: 0,
      statusNote: 'VIP Lounge Packages',
      sectionSummary: 'Garden Box · Terrace & Promenade',
      imageUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC6n3-RhGqOxe8qWFOiTygtFHrVXbTp_N8tpPz4FrJa-Ikzla8RAmtWDPjEIAaLJmZ9sw0COZQ8AZGm_DQjH4oB_U7J6YGVIO_QShGl7IZshugMBf211EmQBeGfDQ-d3348BOl-tr2wZgbSWcAlfW1bGM4ISLSFA3Psuu5C1DNCW8HHobB7Epzo24oXlvtpgMXQV0jPIdsQKDIMZOt3BzB-eNEVQbczrgxA26QZtw',
      imageFallbackGradient: 'from-[#ffba20]/35 via-[#1a1b21] to-[#292a2f]',
      venueMap: buildVenueMap(
        'evt-chappelle',
        'comedy',
        'SF Masonic Auditorium',
        145,
        28,
        new Set(),
        chappelleForcedAvail
      ),
    },
  ];
}

export function createInitialTickets(): TicketPass[] {
  return [
    {
      id: 'tkt-seed-1',
      eventId: 'evt-dualipa',
      eventTitle: 'DUA LIPA',
      eventSubtitle: 'Radical Optimism World Tour',
      dateLabel: 'Sat, Nov 14, 2026',
      timeLabel: '8:00 PM',
      venue: 'Kia Forum',
      city: 'Inglewood, CA',
      seatId: 'evt-dualipa__SEC-112-C-5',
      sectionName: 'Sec 112 (Center Bowl)',
      row: 'C',
      seatNumber: 5,
      ticketType: 'Standard Admission',
      purchasePrice: 183,
      deliveryMethod: 'mobile',
      status: 'active',
      barcodeCode: 'TM-8841-DL-112C5',
      purchasedAt: 'Nov 12, 2026',
    },
    {
      id: 'tkt-seed-2',
      eventId: 'evt-lakers',
      eventTitle: 'LAKERS vs WARRIORS',
      eventSubtitle: 'Western Conference Rivalry',
      dateLabel: 'Mon, Nov 02, 2026',
      timeLabel: '7:00 PM',
      venue: 'Crypto.com Arena',
      city: 'Los Angeles, CA',
      seatId: 'evt-lakers__SEC-104-B-6',
      sectionName: 'Sec 104 (Lower Sideline)',
      row: 'B',
      seatNumber: 6,
      ticketType: 'VIP / Special Offer',
      purchasePrice: 329,
      deliveryMethod: 'mobile',
      status: 'active',
      barcodeCode: 'TM-5520-LK-104B6',
      purchasedAt: 'Oct 28, 2026',
    },
  ];
}
