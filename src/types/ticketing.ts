export type EventCategory = 'Concerts' | 'Sports' | 'Comedy';

export type VenueLayoutType = 'concert' | 'sports' | 'football' | 'comedy';

export type SeatStatus = 'available' | 'vip' | 'resale' | 'held' | 'sold' | 'held-other';

export type SeatBaseStatus = 'available' | 'vip' | 'resale';

export type TicketTypeLabel =
  | 'Standard Admission'
  | 'VIP / Special Offer'
  | 'Verified Resale';

export interface Seat {
  id: string;
  sectionId: string;
  sectionName: string;
  row: string;
  seatNumber: number;
  x: number;
  y: number;
  price: number;
  status: SeatStatus;
  baseStatus: SeatBaseStatus;
  ticketType: TicketTypeLabel;
  isAccessible: boolean;
  resaleSellerNote?: string;
}

export interface VenueSectionMeta {
  id: string;
  name: string;
  tier: 'floor' | 'lower' | 'club' | 'upper';
  labelX: number;
  labelY: number;
  centerX: number;
  centerY: number;
  outlinePath: string;
}

export interface VenueMapData {
  layoutType: VenueLayoutType;
  venueName: string;
  stageLabel: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  sections: VenueSectionMeta[];
  seats: Seat[];
}

export interface EventItem {
  id: string;
  title: string;
  subtitle: string;
  category: EventCategory;
  leagueLabel?: string;
  matchupColors?: [string, string];
  dateLabel: string;
  monthShort: string;
  dayNum: string;
  timeLabel: string;
  dateBucket: 'This Week' | 'Next 30 Days' | 'Later';
  kickOffIso?: string;
  isLiveSynced?: boolean;
  homeAwayAbbr?: [string, string];
  venue: string;
  city: string;
  startingPrice: number;
  isHighDemand: boolean;
  presaleCode?: string;
  presaleLabel?: string;
  queueCount: number;
  statusNote: string;
  sectionSummary: string;
  imageUrl: string;
  imageFallbackGradient: string;
  venueMap: VenueMapData;
}

export interface LiveFeedMeta {
  lastUpdatedAt: number;
  nextUpdateAt: number;
  source: 'live' | 'fallback';
  liveSportsCount: number;
  isSyncing: boolean;
  cycleCount: number;
}

export type DeliveryMethod = 'mobile' | 'willcall';

export type TicketPassStatus = 'active' | 'resale' | 'transferred';

export interface TicketPass {
  id: string;
  eventId: string;
  eventTitle: string;
  eventSubtitle: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  city: string;
  seatId: string;
  sectionName: string;
  row: string;
  seatNumber: number;
  ticketType: TicketTypeLabel;
  purchasePrice: number;
  resalePrice?: number;
  deliveryMethod: DeliveryMethod;
  status: TicketPassStatus;
  barcodeCode: string;
  purchasedAt: string;
  transferredTo?: {
    name: string;
    email: string;
    transferredAt: string;
  };
}

export type AppView = 'discovery' | 'seatmap' | 'checkout' | 'tickets';

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string;
}
