import React, { useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Clock,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { EventItem, Seat } from '../types/ticketing';

interface SeatMapViewProps {
  event: EventItem;
  heldSeats: Seat[];
  holdSecondsLeft: number | null;
  holdExpiredNotice: boolean;
  onToggleSeat: (seat: Seat) => void;
  onSelectBestAvailable: (
    quantity: number,
    maxPrice: number,
    accessibleOnly: boolean
  ) => void;
  onClearHeldSeats: () => void;
  onProceedToCheckout: () => void;
  onBackToDiscovery: () => void;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const SeatMapView: React.FC<SeatMapViewProps> = ({
  event,
  heldSeats,
  holdSecondsLeft,
  holdExpiredNotice,
  onToggleSeat,
  onSelectBestAvailable,
  onClearHeldSeats,
  onProceedToCheckout,
  onBackToDiscovery,
}) => {
  const [quantity, setQuantity] = useState<number>(2);
  const [maxPrice, setMaxPrice] = useState<number>(650);
  const [accessibleOnly, setAccessibleOnly] = useState<boolean>(false);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [hoveredSeat, setHoveredSeat] = useState<{
    seat: Seat;
    clientX: number;
    clientY: number;
  } | null>(null);

  const svgContainerRef = useRef<HTMLDivElement | null>(null);

  const priceBounds = useMemo(() => {
    const prices = event.venueMap.seats.map((s) => s.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }, [event]);

  const subtotal = useMemo(
    () => heldSeats.reduce((sum, s) => sum + s.price, 0),
    [heldSeats]
  );

  const handleZoomIn = () => setZoom((z) => Math.min(2.4, +(z + 0.25).toFixed(2)));
  const handleZoomOut = () => setZoom((z) => Math.max(0.8, +(z - 0.25).toFixed(2)));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActiveSectionId(null);
  };

  const handleSectionFocus = (sectionId: string, centerX: number, centerY: number) => {
    if (activeSectionId === sectionId) {
      handleResetView();
      return;
    }
    setActiveSectionId(sectionId);
    const targetZoom = 1.65;
    setZoom(targetZoom);
    const svgW = event.venueMap.viewBoxWidth;
    const svgH = event.venueMap.viewBoxHeight;
    setPan({
      x: (svgW / 2 - centerX) * 0.65,
      y: (svgH / 2 - centerY) * 0.65,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).dataset.seatButton === 'true') return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: Math.max(-280, Math.min(280, dragStartRef.current.panX + dx)),
      y: Math.max(-220, Math.min(220, dragStartRef.current.panY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const getSeatColors = (seat: Seat, matchesFilter: boolean) => {
    if (seat.status === 'held') {
      return {
        fill: '#10b981',
        stroke: '#f8f7ff',
        strokeWidth: 2,
        opacity: 1,
        cursor: 'pointer',
      };
    }
    if (seat.status === 'sold') {
      return {
        fill: '#292a2f',
        stroke: '#34343a',
        strokeWidth: 1,
        opacity: 0.45,
        cursor: 'not-allowed',
      };
    }
    if (seat.status === 'held-other') {
      return {
        fill: '#956a00',
        stroke: '#ffba20',
        strokeWidth: 1,
        opacity: 0.55,
        cursor: 'not-allowed',
      };
    }

    const dimOpacity = matchesFilter ? 1 : 0.22;

    if (seat.status === 'vip') {
      return {
        fill: '#ffba20',
        stroke: '#fff6ee',
        strokeWidth: 1.2,
        opacity: dimOpacity,
        cursor: matchesFilter ? 'pointer' : 'default',
      };
    }
    if (seat.status === 'resale') {
      return {
        fill: '#00daf3',
        stroke: '#00363d',
        strokeWidth: 1.4,
        opacity: dimOpacity,
        cursor: matchesFilter ? 'pointer' : 'default',
      };
    }
    return {
      fill: '#0066ff',
      stroke: '#b3c5ff',
      strokeWidth: 1,
      opacity: dimOpacity,
      cursor: matchesFilter ? 'pointer' : 'default',
    };
  };

  const isTimerUrgent = holdSecondsLeft !== null && holdSecondsLeft <= 60;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-5 flex flex-col gap-5">
      {/* Top Event Subheader */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-low rounded-xl border border-outline-variant/25 px-5 py-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBackToDiscovery}
            className="h-10 px-3.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Events</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-on-surface truncate">
              {event.title}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant truncate">
              {event.dateLabel} · {event.timeLabel} · {event.venue} · {event.city}
            </p>
          </div>
        </div>

        {/* Live Hold Countdown Pill */}
        {holdSecondsLeft !== null && heldSeats.length > 0 && (
          <div
            className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-lg border shrink-0 ${
              isTimerUrgent
                ? 'bg-error-container/50 border-error/50 text-on-error-container'
                : 'bg-surface-container-lowest border-secondary-fixed-dim/40 text-secondary-fixed-dim'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span className="text-xs font-medium uppercase tracking-wider">
              Seat Hold
            </span>
            <span className="font-mono text-base font-bold tabular-nums">
              {formatCountdown(holdSecondsLeft)}
            </span>
          </div>
        )}
      </div>

      {/* Hold Expired Alert */}
      {holdExpiredNotice && (
        <div
          role="alert"
          className="bg-error-container/40 border border-error/40 text-on-error-container rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3"
        >
          <span>
            Your 05:00 seat reservation hold expired and your held seats were released back to Available inventory.
          </span>
        </div>
      )}

      {/* Top Filter Bar */}
      <div className="bg-surface-container-low rounded-xl border border-outline-variant/25 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Quantity Selector 1-8 */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="ticket-qty-select"
              className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
            >
              Tickets
            </label>
            <select
              id="ticket-qty-select"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="h-10 px-3 bg-surface-container-high border border-outline-variant/30 rounded-lg text-sm font-semibold text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Ticket' : 'Tickets'}
                </option>
              ))}
            </select>
          </div>

          {/* Max Price Filter */}
          <div className="flex items-center gap-3">
            <label
              htmlFor="max-price-range"
              className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant whitespace-nowrap"
            >
              Max Price:{' '}
              <span className="text-secondary-fixed-dim font-mono tabular-nums">
                ${maxPrice}
              </span>
            </label>
            <input
              id="max-price-range"
              type="range"
              min={priceBounds.min}
              max={Math.max(priceBounds.max, 650)}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-32 sm:w-40 accent-[#00daf3] cursor-pointer"
            />
          </div>

          {/* Accessible Seats Toggle */}
          <button
            type="button"
            aria-pressed={accessibleOnly}
            onClick={() => setAccessibleOnly((prev) => !prev)}
            className={`h-10 px-3.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 border whitespace-nowrap transition-colors ${
              accessibleOnly
                ? 'bg-primary-container text-on-primary-container border-primary'
                : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface border-outline-variant/30'
            }`}
          >
            <Accessibility className="w-4 h-4" />
            <span>Accessible Seats</span>
          </button>
        </div>

        {/* Best Available CTA */}
        <button
          type="button"
          onClick={() => onSelectBestAvailable(quantity, maxPrice, accessibleOnly)}
          className="h-10 px-4 rounded-lg bg-secondary-fixed-dim hover:bg-secondary text-on-secondary text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors shadow-sm"
        >
          <Wand2 className="w-4 h-4" />
          <span>Best Available ({quantity})</span>
        </button>
      </div>

      {/* Main Workspace: 8-Col Interactive SVG Map + 4-Col Selected Tickets Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Interactive Venue Map */}
        <div className="xl:col-span-8 bg-surface-container-low rounded-xl border border-outline-variant/25 overflow-hidden flex flex-col">
          {/* Map Toolbar & Legend */}
          <div className="px-4 py-3 bg-surface-container-lowest/70 border-b border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#0066ff] border border-[#b3c5ff]" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm rotate-45 bg-[#ffba20] border border-[#fff6ee]" />
                VIP / Offer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#00daf3] ring-2 ring-[#00363d]" />
                Verified Resale
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#10b981] border-2 border-white" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#292a2f] border border-[#424656]" />
                Sold
              </span>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={handleZoomOut}
                className="w-8 h-8 rounded-lg bg-surface-container-high hover:bg-surface-container-highest flex items-center justify-center text-on-surface transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center font-mono text-xs text-on-surface-variant tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={handleZoomIn}
                className="w-8 h-8 rounded-lg bg-surface-container-high hover:bg-surface-container-highest flex items-center justify-center text-on-surface transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Reset map view"
                onClick={handleResetView}
                className="h-8 px-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-xs text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Interactive SVG Seating Chart */}
          <div
            ref={svgContainerRef}
            className="relative w-full h-[460px] sm:h-[540px] bg-surface-container-lowest overflow-hidden select-none"
          >
            <svg
              viewBox={`0 0 ${event.venueMap.viewBoxWidth} ${event.venueMap.viewBoxHeight}`}
              className={`w-full h-full ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                handlePointerUp();
                setHoveredSeat(null);
              }}
            >
              <g
                transform={`translate(${event.venueMap.viewBoxWidth / 2 + pan.x}, ${
                  event.venueMap.viewBoxHeight / 2 + pan.y
                }) scale(${zoom}) translate(${-event.venueMap.viewBoxWidth / 2}, ${
                  -event.venueMap.viewBoxHeight / 2
                })`}
              >
                {/* Arena Perimeter */}
                <rect
                  x={24}
                  y={20}
                  width={852}
                  height={550}
                  rx={36}
                  fill="#121318"
                  stroke="#292a2f"
                  strokeWidth={2}
                />

                {/* Venue-Specific Stage / Court Visual */}
                {event.venueMap.layoutType === 'concert' && (
                  <g>
                    <rect
                      x={290}
                      y={38}
                      width={320}
                      height={58}
                      rx={10}
                      fill="#1e1f25"
                      stroke="#00daf3"
                      strokeWidth={1.5}
                    />
                    <rect
                      x={420}
                      y={96}
                      width={60}
                      height={145}
                      rx={6}
                      fill="#1e1f25"
                      stroke="#0066ff"
                      strokeWidth={1.2}
                    />
                    <text
                      x={450}
                      y={72}
                      textAnchor="middle"
                      fill="#e3e1e9"
                      fontSize="13"
                      fontWeight="700"
                      letterSpacing="2"
                    >
                      {event.venueMap.stageLabel}
                    </text>
                  </g>
                )}

                {event.venueMap.layoutType === 'sports' && (
                  <g>
                    <rect
                      x={275}
                      y={220}
                      width={350}
                      height={130}
                      rx={8}
                      fill="#231c15"
                      stroke="#ffba20"
                      strokeWidth={1.8}
                    />
                    <line
                      x1={450}
                      y1={220}
                      x2={450}
                      y2={350}
                      stroke="#ffba20"
                      strokeOpacity={0.5}
                      strokeWidth={1.5}
                    />
                    <circle
                      cx={450}
                      cy={285}
                      r={28}
                      fill="none"
                      stroke="#ffba20"
                      strokeOpacity={0.6}
                      strokeWidth={1.5}
                    />
                    <text
                      x={450}
                      y={289}
                      textAnchor="middle"
                      fill="#ffdea8"
                      fontSize="11"
                      fontWeight="700"
                      letterSpacing="1.5"
                    >
                      {event.venueMap.stageLabel}
                    </text>
                  </g>
                )}

                {event.venueMap.layoutType === 'football' && (
                  <g>
                    <rect
                      x={248}
                      y={216}
                      width={404}
                      height={136}
                      rx={8}
                      fill="#0f291e"
                      stroke="#34d399"
                      strokeOpacity={0.55}
                      strokeWidth={1.6}
                    />
                    {/* Left & Right Endzones */}
                    <rect
                      x={248}
                      y={216}
                      width={38}
                      height={136}
                      rx={4}
                      fill="#003594"
                      fillOpacity={0.45}
                    />
                    <rect
                      x={614}
                      y={216}
                      width={38}
                      height={136}
                      rx={4}
                      fill="#0066ff"
                      fillOpacity={0.35}
                    />
                    {/* Yard Lines */}
                    {[316, 350, 383, 416, 450, 484, 517, 550, 584].map((xLine) => (
                      <line
                        key={xLine}
                        x1={xLine}
                        y1={216}
                        x2={xLine}
                        y2={352}
                        stroke="#e3e1e9"
                        strokeOpacity={xLine === 450 ? 0.55 : 0.22}
                        strokeWidth={xLine === 450 ? 1.6 : 1}
                      />
                    ))}
                    <circle
                      cx={450}
                      cy={284}
                      r={20}
                      fill="#0d0e13"
                      fillOpacity={0.75}
                      stroke="#34d399"
                      strokeOpacity={0.65}
                      strokeWidth={1.2}
                    />
                    <text
                      x={450}
                      y={288}
                      textAnchor="middle"
                      fill="#e3e1e9"
                      fontSize="11"
                      fontWeight="800"
                      letterSpacing="1"
                    >
                      50
                    </text>
                    <text
                      x={267}
                      y={288}
                      textAnchor="middle"
                      fill="#b3c5ff"
                      fontSize="9"
                      fontWeight="700"
                      letterSpacing="1.5"
                      transform="rotate(-90 267 284)"
                    >
                      ENDZONE
                    </text>
                    <text
                      x={633}
                      y={288}
                      textAnchor="middle"
                      fill="#b3c5ff"
                      fontSize="9"
                      fontWeight="700"
                      letterSpacing="1.5"
                      transform="rotate(90 633 284)"
                    >
                      ENDZONE
                    </text>
                  </g>
                )}

                {event.venueMap.layoutType === 'comedy' && (
                  <g>
                    <ellipse
                      cx={450}
                      cy={95}
                      rx={140}
                      ry={42}
                      fill="#1e1f25"
                      stroke="#ffba20"
                      strokeWidth={1.6}
                    />
                    <circle
                      cx={450}
                      cy={95}
                      r={14}
                      fill="#ffba20"
                      fillOpacity={0.25}
                    />
                    <text
                      x={450}
                      y={100}
                      textAnchor="middle"
                      fill="#ffdea8"
                      fontSize="12"
                      fontWeight="700"
                      letterSpacing="1.5"
                    >
                      {event.venueMap.stageLabel}
                    </text>
                  </g>
                )}

                {/* Section Containers (Click to Zoom/Focus) */}
                {event.venueMap.sections.map((sec) => {
                  const isFocused = activeSectionId === sec.id;
                  return (
                    <g key={sec.id}>
                      <path
                        d={sec.outlinePath}
                        fill={isFocused ? '#1e1f25' : '#1a1b21'}
                        stroke={isFocused ? '#00daf3' : '#2f323d'}
                        strokeWidth={isFocused ? 1.8 : 1}
                        className="cursor-pointer transition-colors"
                        onClick={() =>
                          handleSectionFocus(sec.id, sec.centerX, sec.centerY)
                        }
                      />
                      <text
                        x={sec.labelX}
                        y={sec.labelY}
                        textAnchor="middle"
                        fill={isFocused ? '#00daf3' : '#8c90a1'}
                        fontSize="10"
                        fontWeight="700"
                        className="cursor-pointer select-none"
                        onClick={() =>
                          handleSectionFocus(sec.id, sec.centerX, sec.centerY)
                        }
                      >
                        {sec.name}
                      </text>
                    </g>
                  );
                })}

                {/* Individual Interactive Seats */}
                {event.venueMap.seats.map((seat) => {
                  const matchesPrice = seat.price <= maxPrice;
                  const matchesAda = !accessibleOnly || seat.isAccessible;
                  const matchesFilter = matchesPrice && matchesAda;
                  const style = getSeatColors(seat, matchesFilter);
                  const isInteractive =
                    seat.status === 'held' ||
                    ((seat.status === 'available' ||
                      seat.status === 'vip' ||
                      seat.status === 'resale') &&
                      matchesFilter);

                  return (
                    <g key={seat.id}>
                      {seat.status === 'vip' ? (
                        <rect
                          data-seat-button="true"
                          x={seat.x - 6.5}
                          y={seat.y - 6.5}
                          width={13}
                          height={13}
                          rx={3}
                          transform={`rotate(45 ${seat.x} ${seat.y})`}
                          fill={style.fill}
                          stroke={style.stroke}
                          strokeWidth={style.strokeWidth}
                          opacity={style.opacity}
                          style={{ cursor: style.cursor }}
                          role="button"
                          tabIndex={isInteractive ? 0 : -1}
                          aria-label={`${seat.sectionName} Row ${seat.row} Seat ${seat.seatNumber}, ${seat.ticketType}, $${seat.price}, ${seat.status}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isInteractive) onToggleSeat(seat);
                          }}
                          onKeyDown={(e) => {
                            if (
                              isInteractive &&
                              (e.key === 'Enter' || e.key === ' ')
                            ) {
                              e.preventDefault();
                              onToggleSeat(seat);
                            }
                          }}
                          onMouseEnter={(e) =>
                            setHoveredSeat({
                              seat,
                              clientX: e.clientX,
                              clientY: e.clientY,
                            })
                          }
                          onMouseMove={(e) =>
                            setHoveredSeat({
                              seat,
                              clientX: e.clientX,
                              clientY: e.clientY,
                            })
                          }
                          onMouseLeave={() => setHoveredSeat(null)}
                        />
                      ) : (
                        <circle
                          data-seat-button="true"
                          cx={seat.x}
                          cy={seat.y}
                          r={seat.status === 'held' ? 7.5 : 6.5}
                          fill={style.fill}
                          stroke={style.stroke}
                          strokeWidth={style.strokeWidth}
                          opacity={style.opacity}
                          style={{ cursor: style.cursor }}
                          role="button"
                          tabIndex={isInteractive ? 0 : -1}
                          aria-label={`${seat.sectionName} Row ${seat.row} Seat ${seat.seatNumber}, ${seat.ticketType}, $${seat.price}, ${seat.status}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isInteractive) onToggleSeat(seat);
                          }}
                          onKeyDown={(e) => {
                            if (
                              isInteractive &&
                              (e.key === 'Enter' || e.key === ' ')
                            ) {
                              e.preventDefault();
                              onToggleSeat(seat);
                            }
                          }}
                          onMouseEnter={(e) =>
                            setHoveredSeat({
                              seat,
                              clientX: e.clientX,
                              clientY: e.clientY,
                            })
                          }
                          onMouseMove={(e) =>
                            setHoveredSeat({
                              seat,
                              clientX: e.clientX,
                              clientY: e.clientY,
                            })
                          }
                          onMouseLeave={() => setHoveredSeat(null)}
                        />
                      )}

                      {/* Accessible ADA Dot Marker */}
                      {seat.isAccessible && seat.status !== 'sold' && (
                        <circle
                          cx={seat.x + 5.5}
                          cy={seat.y - 5.5}
                          r={2.5}
                          fill="#f8f7ff"
                          stroke="#0066ff"
                          strokeWidth={0.8}
                          className="pointer-events-none"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Map Tip Overlay */}
            <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-surface-container-low/90 backdrop-blur-md border border-outline-variant/25 text-xs text-on-surface-variant pointer-events-none">
              Click any section label to zoom · Drag canvas to pan · Click seats to hold
            </div>

            {/* Hover Tooltip */}
            {hoveredSeat && (
              <div
                className="fixed z-50 pointer-events-none bg-surface-container-high/95 backdrop-blur-md border border-outline-variant/50 rounded-lg px-3.5 py-2.5 shadow-xl min-w-[200px]"
                style={{
                  left: Math.min(window.innerWidth - 230, hoveredSeat.clientX + 14),
                  top: Math.max(12, hoveredSeat.clientY - 88),
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-on-surface">
                    {hoveredSeat.seat.sectionName}
                  </span>
                  <span className="font-mono text-sm font-bold text-secondary-fixed-dim tabular-nums">
                    ${hoveredSeat.seat.price}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                  Row {hoveredSeat.seat.row} · Seat #{hoveredSeat.seat.seatNumber}
                </p>
                <div className="flex items-center justify-between gap-2 mt-1.5 pt-1.5 border-t border-outline-variant/30 text-[11px]">
                  <span className="text-primary font-medium">
                    {hoveredSeat.seat.status === 'sold'
                      ? 'Unavailable (Sold)'
                      : hoveredSeat.seat.status === 'held-other'
                        ? 'Held by Another Buyer'
                        : hoveredSeat.seat.ticketType}
                  </span>
                  {hoveredSeat.seat.isAccessible && (
                    <span className="text-secondary-fixed-dim">ADA</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Columns: Selected Tickets Drawer */}
        <aside className="xl:col-span-4 bg-surface-container-low rounded-xl border border-outline-variant/25 shadow-xl overflow-hidden flex flex-col xl:sticky xl:top-24">
          <div className="p-4 bg-surface-container-high border-b border-outline-variant/25 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-on-surface">
                Selected Tickets
              </h2>
              <p className="text-xs text-on-surface-variant tabular-nums">
                {heldSeats.length} {heldSeats.length === 1 ? 'seat' : 'seats'} held
              </p>
            </div>
            {heldSeats.length > 0 && (
              <button
                type="button"
                onClick={onClearHeldSeats}
                className="text-xs text-on-surface-variant hover:text-error inline-flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Release All</span>
              </button>
            )}
          </div>

          {heldSeats.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-surface-container-high flex items-center justify-center text-secondary-fixed-dim">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-on-surface">
                No seats selected yet
              </p>
              <p className="text-xs text-on-surface-variant">
                Click seats directly on the venue chart or use{' '}
                <strong className="text-on-surface">Best Available</strong> to lock contiguous seats for 05:00.
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 flex flex-col gap-2.5 max-h-[340px] overflow-y-auto">
                {heldSeats.map((seat) => (
                  <div
                    key={seat.id}
                    className="bg-surface-container-lowest rounded-lg border border-outline-variant/25 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {seat.sectionName}
                      </p>
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        Row {seat.row} · Seat {seat.seatNumber} ·{' '}
                        <span
                          className={
                            seat.baseStatus === 'vip'
                              ? 'text-tertiary'
                              : seat.baseStatus === 'resale'
                                ? 'text-secondary-fixed-dim'
                                : 'text-primary'
                          }
                        >
                          {seat.ticketType}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-sm font-bold text-on-surface tabular-nums">
                        ${seat.price}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${seat.sectionName} Row ${seat.row} Seat ${seat.seatNumber}`}
                        onClick={() => onToggleSeat(seat)}
                        className="w-7 h-7 rounded-md bg-surface-container-high hover:bg-error-container text-on-surface-variant hover:text-on-error-container flex items-center justify-center transition-colors"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-surface-container-lowest/80 border-t border-outline-variant/25 flex flex-col gap-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-on-surface-variant">Ticket Subtotal</span>
                  <span className="font-display text-xl font-extrabold text-on-surface tabular-nums">
                    ${subtotal.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant">
                  Service &amp; facility fees calculated at checkout.
                </p>
                <button
                  type="button"
                  onClick={onProceedToCheckout}
                  className="w-full h-11 rounded-lg bg-primary-container hover:bg-inverse-primary text-on-primary-container font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-md"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
};
