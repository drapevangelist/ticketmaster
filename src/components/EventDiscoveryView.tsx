import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  DoorOpen,
  Heart,
  KeyRound,
  LockOpen,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  formatRelativeTime,
  formatTimeUntil,
} from '../services/liveEventsService';
import { EventCategory, EventItem, LiveFeedMeta } from '../types/ticketing';

interface EventDiscoveryViewProps {
  events: EventItem[];
  activeCategory: 'All' | EventCategory;
  watchlistIds: string[];
  queuePosition: number;
  peopleAhead: number;
  queueProgressPct: number;
  isPresaleUnlocked: boolean;
  liveFeedMeta: LiveFeedMeta;
  onRefreshFeed: () => void;
  onSelectCategory: (cat: 'All' | EventCategory) => void;
  onToggleWatchlist: (eventId: string) => void;
  onSelectEvent: (event: EventItem) => void;
  onOpenWaitingRoom: (event: EventItem) => void;
  onUnlockPresale: (code: string) => boolean;
}

export const EventDiscoveryView: React.FC<EventDiscoveryViewProps> = ({
  events,
  activeCategory,
  watchlistIds,
  queuePosition,
  peopleAhead,
  queueProgressPct,
  isPresaleUnlocked,
  liveFeedMeta,
  onRefreshFeed,
  onSelectCategory,
  onToggleWatchlist,
  onSelectEvent,
  onOpenWaitingRoom,
  onUnlockPresale,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [selectedDate, setSelectedDate] = useState<
    'All' | 'This Week' | 'Next 30 Days' | 'Later'
  >('All');
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [nflOnly, setNflOnly] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [inlineCode, setInlineCode] = useState('');
  const [inlineCodeError, setInlineCodeError] = useState('');
  const [, setTick] = useState(0);

  // Re-render relative timestamps every 15s while on Discovery view
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 15000);
    return () => window.clearInterval(id);
  }, []);

  const featuredEvent = useMemo(
    () => events.find((e) => e.isHighDemand) ?? events[0],
    [events]
  );

  const cities = useMemo(() => {
    const unique = Array.from(new Set(events.map((e) => e.city)));
    return ['All Cities', ...unique];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((evt) => {
      if (activeCategory !== 'All' && evt.category !== activeCategory) {
        return false;
      }
      if (nflOnly && evt.leagueLabel !== 'NFL') {
        return false;
      }
      if (selectedCity !== 'All Cities' && evt.city !== selectedCity) {
        return false;
      }
      if (selectedDate !== 'All' && evt.dateBucket !== selectedDate) {
        return false;
      }
      if (watchlistOnly && !watchlistIds.includes(evt.id)) {
        return false;
      }
      if (q) {
        const haystack = `${evt.title} ${evt.subtitle} ${evt.venue} ${evt.city} ${evt.category} ${evt.leagueLabel ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    events,
    activeCategory,
    nflOnly,
    selectedCity,
    selectedDate,
    watchlistOnly,
    watchlistIds,
    searchQuery,
  ]);

  const categories: ('All' | EventCategory)[] = [
    'All',
    'Concerts',
    'Sports',
    'Comedy',
  ];

  const handleInlineUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onUnlockPresale(inlineCode);
    if (!ok) {
      setInlineCodeError('Try code ENCORE26');
    } else {
      setInlineCodeError('');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 flex flex-col gap-6">
      {/* Discovery Search & Filter Bar */}
      <section
        aria-label="Event filters"
        className="bg-surface-container-low rounded-xl border border-outline-variant/25 p-4 flex flex-col gap-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search artists, teams, venues, or cities..."
              aria-label="Search events"
              className="w-full h-11 pl-10 pr-4 bg-surface-container-lowest border border-outline-variant/30 rounded-lg text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* City & Date & Watchlist Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex items-center">
              <MapPin className="w-4 h-4 text-secondary-fixed-dim absolute left-3 pointer-events-none" />
              <select
                aria-label="Filter by city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="h-10 pl-9 pr-8 bg-surface-container-high border border-outline-variant/30 rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-primary absolute left-3 pointer-events-none" />
              <select
                aria-label="Filter by date"
                value={selectedDate}
                onChange={(e) =>
                  setSelectedDate(
                    e.target.value as
                      | 'All'
                      | 'This Week'
                      | 'Next 30 Days'
                      | 'Later'
                  )
                }
                className="h-10 pl-9 pr-8 bg-surface-container-high border border-outline-variant/30 rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
              >
                <option value="All">All Dates</option>
                <option value="This Week">This Week</option>
                <option value="Next 30 Days">Next 30 Days</option>
                <option value="Later">Later</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setWatchlistOnly((prev) => !prev)}
              className={`h-10 px-3.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition-colors ${
                watchlistOnly
                  ? 'bg-tertiary/15 border-tertiary/50 text-tertiary-fixed'
                  : 'bg-surface-container-high border-outline-variant/30 text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${
                  watchlistOnly ? 'fill-tertiary text-tertiary' : ''
                }`}
              />
              <span>Watchlist</span>
              <span className="font-mono text-xs tabular-nums text-on-surface">
                {watchlistIds.length}
              </span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div
            role="tablist"
            aria-label="Event categories"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          >
            {categories.map((cat) => {
              const active = activeCategory === cat && !nflOnly;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setNflOnly(false);
                    onSelectCategory(cat);
                  }}
                  className={`h-9 px-4 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-primary-container text-on-primary-container shadow-sm'
                      : 'bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {cat === 'All' ? 'All Events' : cat}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={nflOnly}
              onClick={() => {
                const next = !nflOnly;
                setNflOnly(next);
                if (next) {
                  onSelectCategory('Sports');
                }
              }}
              className={`h-9 px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                nflOnly
                  ? 'bg-secondary-fixed-dim text-on-secondary shadow-sm'
                  : 'bg-surface-container-high hover:bg-surface-container-highest text-secondary-fixed-dim'
              }`}
            >
              NFL Fixtures
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant tabular-nums">
            <span>
              <strong className="text-on-surface font-semibold">
                {liveFeedMeta.source === 'live'
                  ? `Live Feed (${liveFeedMeta.liveSportsCount} games)`
                  : 'Scheduled Feed'}
              </strong>{' '}
              · Updated {formatRelativeTime(liveFeedMeta.lastUpdatedAt)} · Auto-updates every 4h (next in{' '}
              <span className="font-mono text-secondary-fixed-dim">
                {formatTimeUntil(liveFeedMeta.nextUpdateAt)}
              </span>
              )
            </span>
            <button
              type="button"
              onClick={onRefreshFeed}
              disabled={liveFeedMeta.isSyncing}
              className="h-8 px-2.5 rounded-md bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-secondary-fixed-dim ${
                  liveFeedMeta.isSyncing ? 'animate-spin' : ''
                }`}
              />
              <span>{liveFeedMeta.isSyncing ? 'Syncing…' : 'Refresh Now'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main 8-Col Events Mosaic + 4-Col Sticky Waiting Room */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* High-Demand Priority Banner */}
          {featuredEvent && (
            <div className="relative overflow-hidden bg-gradient-to-r from-primary-container/90 via-surface-container-high to-surface-container-low p-5 rounded-xl border border-primary/30 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-surface-container-lowest/90 flex items-center justify-center shrink-0">
                  <Radio className="w-6 h-6 text-secondary-fixed-dim" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Priority Queue Active · {featuredEvent.venue}
                  </p>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-on-surface mt-0.5">
                    {featuredEvent.title}: {featuredEvent.subtitle.split('·')[0].trim()}
                  </h1>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenWaitingRoom(featuredEvent)}
                className="h-11 px-5 bg-secondary-fixed-dim hover:bg-secondary text-on-secondary rounded-lg font-display text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors shadow-md"
              >
                <DoorOpen className="w-4 h-4" />
                <span>Enter Waiting Room</span>
              </button>
            </div>
          )}

          {/* Event Cards Grid */}
          {filteredEvents.length === 0 ? (
            <div className="bg-surface-container-low rounded-xl border border-outline-variant/25 p-12 text-center flex flex-col items-center gap-3">
              <Sparkles className="w-8 h-8 text-outline" />
              <h2 className="font-display text-lg font-bold text-on-surface">
                No matching events found
              </h2>
              <p className="text-sm text-on-surface-variant max-w-md">
                Try clearing your search query, switching cities, or disabling the Watchlist filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCity('All Cities');
                  setSelectedDate('All');
                  setWatchlistOnly(false);
                  setNflOnly(false);
                  onSelectCategory('All');
                }}
                className="mt-2 h-10 px-4 rounded-lg bg-primary-container hover:bg-inverse-primary text-on-primary-container text-sm font-semibold transition-colors"
              >
                Reset Discovery Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredEvents.map((event) => {
                const isSaved = watchlistIds.includes(event.id);
                const availCount = event.venueMap.seats.filter(
                  (s) =>
                    s.status === 'available' ||
                    s.status === 'vip' ||
                    s.status === 'resale'
                ).length;

                return (
                  <article
                    key={event.id}
                    className="group bg-surface-container-low hover:bg-surface-container rounded-xl border border-outline-variant/25 overflow-hidden shadow-md flex flex-col transition-colors duration-200"
                  >
                    {/* Media Header */}
                    <div
                      onClick={() => onSelectEvent(event)}
                      className="relative h-56 w-full overflow-hidden bg-surface-container-high cursor-pointer"
                    >
                      {event.imageUrl && !failedImages[event.id] ? (
                        <img
                          src={event.imageUrl}
                          alt={`${event.title} live event at ${event.venue}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [event.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : event.leagueLabel === 'NFL' ? (
                        <div className="relative w-full h-full bg-[#0d1117] overflow-hidden">
                          <div
                            className="absolute inset-0 opacity-85"
                            style={{
                              background: `linear-gradient(125deg, ${
                                event.matchupColors?.[0] ?? '#003594'
                              } 0%, #121318 48%, ${
                                event.matchupColors?.[1] ?? '#AA0000'
                              } 100%)`,
                            }}
                          />
                          <svg
                            viewBox="0 0 400 200"
                            className="relative w-full h-full opacity-55 group-hover:scale-105 transition-transform duration-300"
                            aria-hidden="true"
                          >
                            {/* Stadium Turf & Yard Lines */}
                            <rect
                              x="45"
                              y="35"
                              width="310"
                              height="130"
                              rx="10"
                              fill="#0e291d"
                              fillOpacity="0.65"
                              stroke="#34d399"
                              strokeOpacity="0.4"
                              strokeWidth="1.5"
                            />
                            {[80, 115, 150, 185, 200, 215, 250, 285, 320].map(
                              (xPos) => (
                                <line
                                  key={xPos}
                                  x1={xPos}
                                  y1="35"
                                  x2={xPos}
                                  y2="165"
                                  stroke="#ffffff"
                                  strokeOpacity={xPos === 200 ? 0.45 : 0.16}
                                  strokeWidth={xPos === 200 ? 1.5 : 1}
                                />
                              )
                            )}
                            <circle
                              cx="200"
                              cy="100"
                              r="22"
                              fill="#0d0e13"
                              fillOpacity="0.55"
                              stroke="#ffffff"
                              strokeOpacity="0.35"
                            />
                            <text
                              x="200"
                              y="105"
                              textAnchor="middle"
                              fill="#e3e1e9"
                              fontSize="12"
                              fontWeight="800"
                              letterSpacing="1.5"
                            >
                              NFL
                            </text>
                          </svg>
                        </div>
                      ) : event.leagueLabel === 'NBA' ? (
                        <div className="relative w-full h-full bg-[#0d1117] overflow-hidden">
                          <div
                            className="absolute inset-0 opacity-85"
                            style={{
                              background: `linear-gradient(125deg, ${
                                event.matchupColors?.[0] ?? '#026CDF'
                              } 0%, #121318 48%, ${
                                event.matchupColors?.[1] ?? '#ffba20'
                              } 100%)`,
                            }}
                          />
                          <svg
                            viewBox="0 0 400 200"
                            className="relative w-full h-full opacity-55 group-hover:scale-105 transition-transform duration-300"
                            aria-hidden="true"
                          >
                            <rect
                              x="55"
                              y="35"
                              width="290"
                              height="130"
                              rx="8"
                              fill="#261c12"
                              fillOpacity="0.7"
                              stroke="#ffba20"
                              strokeOpacity="0.45"
                              strokeWidth="1.5"
                            />
                            <line
                              x1="200"
                              y1="35"
                              x2="200"
                              y2="165"
                              stroke="#ffba20"
                              strokeOpacity="0.45"
                              strokeWidth="1.5"
                            />
                            <circle
                              cx="200"
                              cy="100"
                              r="22"
                              fill="#0d0e13"
                              fillOpacity="0.55"
                              stroke="#ffba20"
                              strokeOpacity="0.5"
                            />
                            <text
                              x="200"
                              y="105"
                              textAnchor="middle"
                              fill="#ffdea8"
                              fontSize="12"
                              fontWeight="800"
                              letterSpacing="1.5"
                            >
                              NBA
                            </text>
                          </svg>
                        </div>
                      ) : (
                        <div
                          className={`w-full h-full bg-gradient-to-br ${event.imageFallbackGradient} flex items-center justify-center`}
                        >
                          <span className="font-display text-2xl font-extrabold tracking-tight text-on-surface/40">
                            {event.title}
                          </span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-surface-container-low/30 to-transparent" />

                      {/* Date Box */}
                      <div className="absolute top-3.5 left-3.5 bg-surface-container-lowest/90 backdrop-blur-md px-3 py-1.5 rounded-lg flex flex-col items-center">
                        <span className="text-[11px] font-semibold tracking-wider text-secondary-fixed-dim uppercase">
                          {event.monthShort}
                        </span>
                        <span className="font-display text-lg font-extrabold text-on-surface leading-none tabular-nums">
                          {event.dayNum}
                        </span>
                      </div>

                      {/* Watchlist Heart Toggle */}
                      <button
                        type="button"
                        aria-label={
                          isSaved
                            ? `Remove ${event.title} from watchlist`
                            : `Save ${event.title} to watchlist`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatchlist(event.id);
                        }}
                        className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-surface-container-lowest/85 hover:bg-surface-container-highest backdrop-blur-md flex items-center justify-center transition-colors"
                      >
                        <Heart
                          className={`w-4 h-4 transition-colors ${
                            isSaved
                              ? 'fill-tertiary text-tertiary'
                              : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        />
                      </button>

                      {/* Title & Price Bottom Scrim */}
                      <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-secondary-fixed-dim truncate">
                            {event.category} · {event.statusNote}
                          </p>
                          <h2 className="font-display text-xl font-bold text-on-surface truncate mt-0.5">
                            {event.title}
                          </h2>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs text-on-surface-variant block">
                            From
                          </span>
                          <span className="font-display text-xl font-extrabold text-secondary-fixed-dim tabular-nums">
                            ${event.startingPrice}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
                      <div className="flex flex-col gap-1">
                        <p className="text-sm text-on-surface-variant line-clamp-1">
                          {event.subtitle}
                        </p>
                        <div className="flex items-center justify-between text-xs text-on-surface-variant pt-1">
                          <span className="truncate">
                            {event.venue} · {event.city}
                          </span>
                          <span
                            className={`font-medium shrink-0 tabular-nums ${
                              event.isHighDemand
                                ? 'text-tertiary'
                                : 'text-secondary-fixed-dim'
                            }`}
                          >
                            {event.isHighDemand
                              ? `${peopleAhead.toLocaleString()} in queue`
                              : `${availCount} seats open`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant/20">
                        <span className="text-xs text-outline truncate">
                          {event.sectionSummary}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectEvent(event)}
                          className={`h-9 px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                            event.isHighDemand && !isPresaleUnlocked
                              ? 'bg-primary-container hover:bg-inverse-primary text-on-primary-container'
                              : 'bg-surface-container-highest hover:bg-surface-bright text-on-surface'
                          }`}
                        >
                          {event.isHighDemand && !isPresaleUnlocked
                            ? 'Join Queue'
                            : 'Select Seats'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 4 Columns: Sticky Live Waiting Room Card */}
        {featuredEvent && (
          <aside className="xl:col-span-4 xl:sticky xl:top-24 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl border border-outline-variant/30 shadow-xl overflow-hidden">
              <div className="p-4 bg-surface-container-high border-b border-outline-variant/25">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold tracking-wider text-secondary-fixed-dim uppercase">
                    Active Waiting Room
                  </span>
                  <span className="text-on-surface-variant tabular-nums">
                    {isPresaleUnlocked ? 'Early Access Open' : 'Live Line'}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-on-surface">
                  {featuredEvent.title} · Presale
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {featuredEvent.venue} · {featuredEvent.dateLabel}
                </p>
              </div>

              <div className="p-4 flex flex-col gap-4">
                {/* Position Cluster */}
                <div className="bg-surface-container-lowest p-4 rounded-lg border border-outline-variant/20 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <span>Your Queue Position</span>
                    <span className="font-semibold text-primary">
                      {isPresaleUnlocked ? 'UNLOCKED' : 'RESERVED'}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-3xl font-extrabold text-secondary-fixed-dim tabular-nums">
                      #{queuePosition.toLocaleString()}
                    </span>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      Est. wait:{' '}
                      <strong className="text-on-surface">
                        {isPresaleUnlocked || peopleAhead === 0
                          ? 'Ready now'
                          : `~${Math.max(1, Math.ceil(peopleAhead / 280))} min`}
                      </strong>
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-surface-container-high rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-container to-secondary-fixed-dim transition-all duration-500 ease-out"
                      style={{
                        width: `${isPresaleUnlocked ? 100 : queueProgressPct}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-on-surface-variant inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-secondary-fixed-dim" />
                      People ahead of you
                    </span>
                    <span className="font-display text-sm font-bold text-on-surface tabular-nums">
                      {isPresaleUnlocked ? '0' : peopleAhead.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Inline Presale Unlock Form */}
                <form onSubmit={handleInlineUnlock} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="inline-presale-code"
                      className="font-medium text-on-surface-variant"
                    >
                      Presale Unlock Code
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setInlineCode('ENCORE26');
                        setInlineCodeError('');
                      }}
                      className="text-secondary-fixed-dim hover:underline"
                    >
                      Try ENCORE26
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="inline-presale-code"
                        type="text"
                        value={inlineCode}
                        onChange={(e) => {
                          setInlineCode(e.target.value.toUpperCase());
                          setInlineCodeError('');
                        }}
                        placeholder="ENCORE26"
                        disabled={isPresaleUnlocked}
                        className="w-full h-10 pl-9 pr-3 bg-surface-container-lowest border border-outline-variant/30 rounded-lg text-sm font-mono uppercase tracking-wider text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-70"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isPresaleUnlocked}
                      className={`h-10 px-3.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                        isPresaleUnlocked
                          ? 'bg-secondary-fixed-dim text-on-secondary'
                          : 'bg-primary-container hover:bg-inverse-primary text-on-primary-container'
                      }`}
                    >
                      {isPresaleUnlocked ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Verified</span>
                        </>
                      ) : (
                        <>
                          <LockOpen className="w-4 h-4" />
                          <span>Unlock</span>
                        </>
                      )}
                    </button>
                  </div>
                  {inlineCodeError && (
                    <p className="text-xs text-error">{inlineCodeError}</p>
                  )}
                </form>

                <button
                  type="button"
                  onClick={() => onOpenWaitingRoom(featuredEvent)}
                  className="w-full h-11 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-sm font-semibold transition-colors"
                >
                  {isPresaleUnlocked
                    ? 'Enter Seat Map Now'
                    : 'Open Full Waiting Room'}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
