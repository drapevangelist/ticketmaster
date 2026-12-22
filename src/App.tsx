import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Landmark, ShieldCheck, Verified } from 'lucide-react';
import { CheckoutView } from './components/CheckoutView';
import { DemoControlsBar } from './components/DemoControlsBar';
import { EventDiscoveryView } from './components/EventDiscoveryView';
import { MyTicketsView } from './components/MyTicketsView';
import { Navbar } from './components/Navbar';
import { SeatMapView } from './components/SeatMapView';
import { TicketmasterLogo } from './components/TicketmasterLogo';
import { WaitingRoomModal } from './components/WaitingRoomModal';
import { createInitialEvents, createInitialTickets } from './data/seedData';
import {
  clearCachedLiveFeed,
  FOUR_HOURS_MS,
  readCachedLiveFeed,
  syncLiveEventsAndSports,
} from './services/liveEventsService';
import {
  AppView,
  DeliveryMethod,
  EventCategory,
  EventItem,
  LiveFeedMeta,
  Seat,
  TicketPass,
  ToastMessage,
} from './types/ticketing';

const HOLD_DURATION_SECONDS = 300; // 05:00

export default function App() {
  const [events, setEvents] = useState<EventItem[]>(() => {
    const cached = readCachedLiveFeed();
    return cached?.events ?? createInitialEvents();
  });
  const [liveFeedMeta, setLiveFeedMeta] = useState<LiveFeedMeta>(() => {
    const cached = readCachedLiveFeed();
    if (cached) {
      return { ...cached.meta, isSyncing: false };
    }
    const now = Date.now();
    return {
      lastUpdatedAt: now,
      nextUpdateAt: now + FOUR_HOURS_MS,
      source: 'fallback',
      liveSportsCount: 0,
      isSyncing: false,
      cycleCount: 0,
    };
  });
  const [tickets, setTickets] = useState<TicketPass[]>(() => createInitialTickets());
  const [watchlistIds, setWatchlistIds] = useState<string[]>(['evt-weeknd']);
  const [currentView, setCurrentView] = useState<AppView>('discovery');
  const [activeCategory, setActiveCategory] = useState<'All' | EventCategory>('All');
  const [selectedEventId, setSelectedEventId] = useState<string>('evt-weeknd');

  // Waiting Room Queue State
  const [waitingRoomOpen, setWaitingRoomOpen] = useState(false);
  const [waitingRoomEventId, setWaitingRoomEventId] = useState<string>('evt-weeknd');
  const [queuePosition, setQueuePosition] = useState(1428);
  const [peopleAhead, setPeopleAhead] = useState(842);
  const [queueProgressPct, setQueueProgressPct] = useState(68);
  const [isPresaleUnlocked, setIsPresaleUnlocked] = useState(false);

  // Timed Seat Hold State
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number | null>(null);
  const [holdExpiredNotice, setHoldExpiredNotice] = useState(false);
  const [justPurchasedCount, setJustPurchasedCount] = useState(0);

  // Toast Notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, tone, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? events[0],
    [events, selectedEventId]
  );

  const waitingRoomEvent = useMemo(
    () => events.find((e) => e.id === waitingRoomEventId) ?? events[0],
    [events, waitingRoomEventId]
  );

  const heldSeats = useMemo(() => {
    if (!selectedEvent) return [];
    return selectedEvent.venueMap.seats.filter((s) => s.status === 'held');
  }, [selectedEvent]);

  // Live feed sync handler (preserves held, sold, and user resale seats)
  const runLiveFeedSync = useCallback(
    async (reason: 'auto' | 'manual') => {
      setLiveFeedMeta((prev) => ({ ...prev, isSyncing: true }));
      const payload = await syncLiveEventsAndSports(liveFeedMeta.cycleCount);

      setEvents((prevEvents) => {
        const preservedStates = new Map<
          string,
          Pick<Seat, 'status' | 'baseStatus' | 'ticketType' | 'price'>
        >();
        for (const evt of prevEvents) {
          for (const s of evt.venueMap.seats) {
            if (
              s.status === 'held' ||
              s.status === 'held-other' ||
              s.status === 'resale'
            ) {
              preservedStates.set(s.id, {
                status: s.status,
                baseStatus: s.baseStatus,
                ticketType: s.ticketType,
                price: s.price,
              });
            }
          }
        }
        const activeOwnedSeatIds = new Set(
          tickets.filter((t) => t.status !== 'resale').map((t) => t.seatId)
        );
        return payload.events.map((evt) => ({
          ...evt,
          venueMap: {
            ...evt.venueMap,
            seats: evt.venueMap.seats.map((seat) => {
              const saved = preservedStates.get(seat.id);
              if (saved) return { ...seat, ...saved };
              if (activeOwnedSeatIds.has(seat.id)) {
                return { ...seat, status: 'sold' as const };
              }
              return seat;
            }),
          },
        }));
      });

      setLiveFeedMeta({ ...payload.meta, isSyncing: false });

      if (reason === 'manual') {
        pushToast(
          payload.meta.source === 'live' ? 'success' : 'info',
          payload.meta.source === 'live'
            ? 'Live Events & Sports Updated'
            : 'Schedule Refreshed',
          payload.meta.source === 'live'
            ? `Synced ${payload.meta.liveSportsCount} upcoming NFL & NBA fixtures. Next auto-update in 4h.`
            : 'Using cached schedule. Next automatic sync in 4h.'
        );
      } else if (payload.meta.source === 'live') {
        pushToast(
          'info',
          'Schedule Synced (4-Hour Cycle)',
          `Loaded ${payload.meta.liveSportsCount} live NFL & NBA fixtures.`
        );
      }
    },
    [liveFeedMeta.cycleCount, pushToast, tickets]
  );

  // Initial sync if cache is missing or older than 4 hours
  useEffect(() => {
    const cached = readCachedLiveFeed();
    if (!cached || Date.now() >= cached.meta.nextUpdateAt) {
      void runLiveFeedSync('auto');
    }
    // Intentionally run once on mount to avoid looping on cycleCount changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic check so open tabs auto-refresh every 4 hours on schedule
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (!liveFeedMeta.isSyncing && Date.now() >= liveFeedMeta.nextUpdateAt) {
        void runLiveFeedSync('auto');
      }
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [liveFeedMeta.isSyncing, liveFeedMeta.nextUpdateAt, runLiveFeedSync]);

  // Live Waiting Room Queue Simulation
  useEffect(() => {
    if (isPresaleUnlocked || peopleAhead === 0) return;
    const timer = window.setInterval(() => {
      setPeopleAhead((prev) => {
        const drop = Math.min(prev, Math.floor(Math.random() * 5) + 2);
        const next = Math.max(0, prev - drop);
        return next;
      });
      setQueuePosition((prev) => Math.max(1, prev - 3));
      setQueueProgressPct((prev) => Math.min(98, +(prev + 0.4).toFixed(1)));
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isPresaleUnlocked, peopleAhead]);

  // Release all held seats helper
  const releaseAllHeldSeats = useCallback(() => {
    setEvents((prev) =>
      prev.map((evt) => ({
        ...evt,
        venueMap: {
          ...evt.venueMap,
          seats: evt.venueMap.seats.map((seat) =>
            seat.status === 'held' ? { ...seat, status: seat.baseStatus } : seat
          ),
        },
      }))
    );
    setHoldSecondsLeft(null);
  }, []);

  // 05:00 Hold Countdown Tick
  useEffect(() => {
    if (holdSecondsLeft === null) return;
    if (holdSecondsLeft <= 0) {
      releaseAllHeldSeats();
      setHoldExpiredNotice(true);
      pushToast(
        'warning',
        'Seat Hold Expired (00:00)',
        'Held seats were released back to Available inventory.'
      );
      setCurrentView((view) => (view === 'checkout' ? 'seatmap' : view));
      return;
    }

    const timer = window.setTimeout(() => {
      setHoldSecondsLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [holdSecondsLeft, releaseAllHeldSeats, pushToast]);

  // Handlers: Discovery & Waiting Room
  const handleToggleWatchlist = (eventId: string) => {
    setWatchlistIds((prev) => {
      const exists = prev.includes(eventId);
      const next = exists
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId];
      const evt = events.find((e) => e.id === eventId);
      if (evt) {
        pushToast(
          'info',
          exists ? 'Removed from Watchlist' : 'Saved to Watchlist',
          evt.title
        );
      }
      return next;
    });
  };

  const handleSelectEvent = (event: EventItem) => {
    if (selectedEventId !== event.id) {
      releaseAllHeldSeats();
      setHoldExpiredNotice(false);
    }
    setSelectedEventId(event.id);

    if (event.isHighDemand && !isPresaleUnlocked && peopleAhead > 0) {
      setWaitingRoomEventId(event.id);
      setWaitingRoomOpen(true);
    } else {
      setCurrentView('seatmap');
    }
  };

  const handleOpenWaitingRoom = (event: EventItem) => {
    setSelectedEventId(event.id);
    setWaitingRoomEventId(event.id);
    if (isPresaleUnlocked) {
      setCurrentView('seatmap');
    } else {
      setWaitingRoomOpen(true);
    }
  };

  const handleUnlockPresale = (code: string): boolean => {
    const normalized = code.trim().toUpperCase();
    if (normalized === 'ENCORE26' || normalized === 'CHASE2025') {
      setIsPresaleUnlocked(true);
      setPeopleAhead(0);
      setQueueProgressPct(100);
      pushToast(
        'success',
        'Presale Code Verified',
        'Early access unlocked for Floor & Lower Bowl seats.'
      );
      return true;
    }
    return false;
  };

  const handleFastForwardQueue = () => {
    setPeopleAhead(0);
    setQueuePosition(1);
    setQueueProgressPct(100);
    setIsPresaleUnlocked(true);
    pushToast(
      'success',
      'Your Turn Has Arrived',
      'Priority gate opened — select your seats now.'
    );
  };

  // Handlers: Interactive Seat Map
  const handleToggleSeat = (targetSeat: Seat) => {
    setHoldExpiredNotice(false);
    let nextHeldCount = heldSeats.length;

    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== selectedEvent.id) return evt;
        const updatedSeats = evt.venueMap.seats.map((s) => {
          if (s.id !== targetSeat.id) return s;
          if (s.status === 'held') {
            nextHeldCount -= 1;
            return { ...s, status: s.baseStatus };
          }
          if (
            s.status === 'available' ||
            s.status === 'vip' ||
            s.status === 'resale'
          ) {
            if (heldSeats.length >= 8) {
              return s;
            }
            nextHeldCount += 1;
            return { ...s, status: 'held' as const };
          }
          return s;
        });
        return {
          ...evt,
          venueMap: { ...evt.venueMap, seats: updatedSeats },
        };
      })
    );

    if (targetSeat.status !== 'held' && heldSeats.length >= 8) {
      pushToast('warning', 'Maximum 8 Tickets', 'Release a seat before adding another.');
      return;
    }

    if (nextHeldCount > 0 && holdSecondsLeft === null) {
      setHoldSecondsLeft(HOLD_DURATION_SECONDS);
    } else if (nextHeldCount <= 0) {
      setHoldSecondsLeft(null);
    }
  };

  const handleSelectBestAvailable = (
    qty: number,
    maxPrice: number,
    accessibleOnly: boolean
  ) => {
    setHoldExpiredNotice(false);
    const tierOrder = ['floor', 'lower', 'club', 'upper'] as const;

    // Candidate seats after temporarily treating user's currently held seats as free
    const seatsNormalized = selectedEvent.venueMap.seats.map((s) =>
      s.status === 'held' ? { ...s, status: s.baseStatus } : s
    );

    let chosenIds: string[] = [];

    for (const tier of tierOrder) {
      const sectionIds = selectedEvent.venueMap.sections
        .filter((sec) => sec.tier === tier)
        .map((sec) => sec.id);

      for (const secId of sectionIds) {
        const secSeats = seatsNormalized.filter((s) => s.sectionId === secId);
        const rows = Array.from(new Set(secSeats.map((s) => s.row)));

        for (const row of rows) {
          const rowSeats = secSeats
            .filter((s) => s.row === row)
            .sort((a, b) => a.seatNumber - b.seatNumber);

          for (let i = 0; i <= rowSeats.length - qty; i += 1) {
            const slice = rowSeats.slice(i, i + qty);
            const isContiguous = slice.every(
              (s, idx) =>
                idx === 0 || s.seatNumber === slice[idx - 1].seatNumber + 1
            );
            const allMatch = slice.every(
              (s) =>
                (s.status === 'available' ||
                  s.status === 'vip' ||
                  s.status === 'resale') &&
                s.price <= maxPrice &&
                (!accessibleOnly || s.isAccessible)
            );
            if (isContiguous && allMatch) {
              chosenIds = slice.map((s) => s.id);
              break;
            }
          }
          if (chosenIds.length > 0) break;
        }
        if (chosenIds.length > 0) break;
      }
      if (chosenIds.length > 0) break;
    }

    if (chosenIds.length === 0) {
      pushToast(
        'warning',
        `No ${qty} contiguous seats match filters`,
        'Try increasing Max Price, disabling Accessible Only, or lowering quantity.'
      );
      return;
    }

    const chosenSet = new Set(chosenIds);
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== selectedEvent.id) return evt;
        return {
          ...evt,
          venueMap: {
            ...evt.venueMap,
            seats: evt.venueMap.seats.map((s) => {
              const resetStatus = s.status === 'held' ? s.baseStatus : s.status;
              if (chosenSet.has(s.id)) {
                return { ...s, status: 'held' as const };
              }
              return { ...s, status: resetStatus };
            }),
          },
        };
      })
    );
    setHoldSecondsLeft(HOLD_DURATION_SECONDS);
    pushToast(
      'success',
      `Best ${qty} Contiguous Seats Held`,
      'Seats locked for 05:00. Review in Selected Tickets.'
    );
  };

  // Handlers: Checkout & Purchase
  const handleCompletePurchase = (
    deliveryMethod: DeliveryMethod,
    _cardholderName: string
  ) => {
    if (heldSeats.length === 0) return;

    const purchasedIds = new Set(heldSeats.map((s) => s.id));
    const newPasses: TicketPass[] = heldSeats.map((seat, idx) => ({
      id: `tkt-${Date.now()}-${idx}`,
      eventId: selectedEvent.id,
      eventTitle: selectedEvent.title,
      eventSubtitle: selectedEvent.subtitle,
      dateLabel: selectedEvent.dateLabel,
      timeLabel: selectedEvent.timeLabel,
      venue: selectedEvent.venue,
      city: selectedEvent.city,
      seatId: seat.id,
      sectionName: seat.sectionName,
      row: seat.row,
      seatNumber: seat.seatNumber,
      ticketType: seat.ticketType,
      purchasePrice: seat.price,
      deliveryMethod,
      status: 'active',
      barcodeCode: `TM-${Math.floor(1000 + Math.random() * 9000)}-${seat.sectionId}-${seat.row}${seat.seatNumber}`,
      purchasedAt: 'Just now',
    }));

    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== selectedEvent.id) return evt;
        return {
          ...evt,
          venueMap: {
            ...evt.venueMap,
            seats: evt.venueMap.seats.map((s) =>
              purchasedIds.has(s.id) ? { ...s, status: 'sold' as const } : s
            ),
          },
        };
      })
    );

    setTickets((prev) => [...newPasses, ...prev]);
    setHoldSecondsLeft(null);
    setHoldExpiredNotice(false);
    setJustPurchasedCount(newPasses.length);
    setCurrentView('tickets');
    pushToast(
      'success',
      'Purchase Complete',
      `${newPasses.length} ${newPasses.length === 1 ? 'ticket' : 'tickets'} added to My Tickets.`
    );
  };

  // Handlers: My Tickets Wallet
  const handleTransferTicket = (ticketId: string, name: string, email: string) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: 'transferred',
              transferredTo: {
                name,
                email,
                transferredAt: 'Just now',
              },
            }
          : t
      )
    );
    pushToast('success', 'Ticket Transferred', `Sent pass to ${name} (${email}).`);
  };

  const handleListForResale = (ticketId: string, resalePrice: number) => {
    const targetPass = tickets.find((t) => t.id === ticketId);
    if (!targetPass) return;

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId ? { ...t, status: 'resale', resalePrice } : t
      )
    );

    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== targetPass.eventId) return evt;
        return {
          ...evt,
          venueMap: {
            ...evt.venueMap,
            seats: evt.venueMap.seats.map((s) =>
              s.id === targetPass.seatId
                ? {
                    ...s,
                    status: 'resale' as const,
                    baseStatus: 'resale' as const,
                    ticketType: 'Verified Resale' as const,
                    price: resalePrice,
                  }
                : s
            ),
          },
        };
      })
    );

    pushToast(
      'success',
      'Listed on Verified Resale',
      `${targetPass.sectionName} Row ${targetPass.row} Seat ${targetPass.seatNumber} is now live at $${resalePrice}.`
    );
  };

  const handleCancelResale = (ticketId: string) => {
    const targetPass = tickets.find((t) => t.id === ticketId);
    if (!targetPass) return;

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId ? { ...t, status: 'active', resalePrice: undefined } : t
      )
    );

    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== targetPass.eventId) return evt;
        return {
          ...evt,
          venueMap: {
            ...evt.venueMap,
            seats: evt.venueMap.seats.map((s) =>
              s.id === targetPass.seatId ? { ...s, status: 'sold' as const } : s
            ),
          },
        };
      })
    );

    pushToast('info', 'Resale Listing Cancelled', 'Pass restored to Active in your wallet.');
  };

  // Handlers: Hackathon Demo Controls
  const handleSimulateLiveBuyer = () => {
    const evt = selectedEvent;
    const otherHeld = evt.venueMap.seats.filter((s) => s.status === 'held-other');

    if (otherHeld.length >= 2) {
      const seatToRelease = otherHeld[0];
      setEvents((prev) =>
        prev.map((e) =>
          e.id !== evt.id
            ? e
            : {
                ...e,
                venueMap: {
                  ...e.venueMap,
                  seats: e.venueMap.seats.map((s) =>
                    s.id === seatToRelease.id ? { ...s, status: s.baseStatus } : s
                  ),
                },
              }
        )
      );
      pushToast(
        'info',
        'Live Buyer Released Seat',
        `${evt.title} · ${seatToRelease.sectionName} Row ${seatToRelease.row} Seat ${seatToRelease.seatNumber} is available again.`
      );
      return;
    }

    const availablePool = evt.venueMap.seats.filter(
      (s) => s.status === 'available' || s.status === 'vip' || s.status === 'resale'
    );
    if (availablePool.length === 0) {
      pushToast('warning', 'No open seats to grab', `All seats on ${evt.title} are taken.`);
      return;
    }
    const picked = availablePool[Math.floor(Math.random() * availablePool.length)];
    setEvents((prev) =>
      prev.map((e) =>
        e.id !== evt.id
          ? e
          : {
              ...e,
              venueMap: {
                ...e.venueMap,
                seats: e.venueMap.seats.map((s) =>
                  s.id === picked.id ? { ...s, status: 'held-other' as const } : s
                ),
              },
            }
      )
    );
    pushToast(
      'warning',
      'Live Buyer Grabbed a Seat',
      `${evt.title} · ${picked.sectionName} Row ${picked.row} Seat ${picked.seatNumber} locked by another fan.`
    );
  };

  const handleJumpTimerNearExpiry = () => {
    if (heldSeats.length > 0) {
      setHoldSecondsLeft(8);
      pushToast(
        'warning',
        'Timer Jumped to 00:08',
        'Watch the seat lock release automatically in 8 seconds.'
      );
      return;
    }

    // Auto-hold 1 seat on current event and jump to 00:08 for instant demo
    const openSeat = selectedEvent.venueMap.seats.find(
      (s) => s.status === 'available' || s.status === 'vip' || s.status === 'resale'
    );
    if (!openSeat) return;

    setEvents((prev) =>
      prev.map((e) =>
        e.id !== selectedEvent.id
          ? e
          : {
              ...e,
              venueMap: {
                ...e.venueMap,
                seats: e.venueMap.seats.map((s) =>
                  s.id === openSeat.id ? { ...s, status: 'held' as const } : s
                ),
              },
            }
      )
    );
    setHoldExpiredNotice(false);
    setHoldSecondsLeft(8);
    setCurrentView('seatmap');
    pushToast(
      'warning',
      'Held Seat & Jumped Timer to 00:08',
      `${openSeat.sectionName} Row ${openSeat.row} Seat ${openSeat.seatNumber} will release in 8 seconds.`
    );
  };

  const handleResetDemoState = () => {
    clearCachedLiveFeed();
    setEvents(createInitialEvents());
    const now = Date.now();
    setLiveFeedMeta({
      lastUpdatedAt: now,
      nextUpdateAt: now + FOUR_HOURS_MS,
      source: 'fallback',
      liveSportsCount: 0,
      isSyncing: false,
      cycleCount: 0,
    });
    setTickets(createInitialTickets());
    setWatchlistIds(['evt-weeknd']);
    setActiveCategory('All');
    setSelectedEventId('evt-weeknd');
    setWaitingRoomOpen(false);
    setQueuePosition(1428);
    setPeopleAhead(842);
    setQueueProgressPct(68);
    setIsPresaleUnlocked(false);
    setHoldSecondsLeft(null);
    setHoldExpiredNotice(false);
    setJustPurchasedCount(0);
    setCurrentView('discovery');
    pushToast('info', 'Demo State Reset', 'All events, seats, holds, and tickets restored.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Navbar
        currentView={currentView}
        activeCategory={activeCategory}
        ticketCount={tickets.length}
        onSelectCategory={setActiveCategory}
        onNavigate={(view) => {
          setJustPurchasedCount(0);
          setCurrentView(view);
        }}
      />

      <main className="flex-1">
        {currentView === 'discovery' && (
          <EventDiscoveryView
            events={events}
            activeCategory={activeCategory}
            watchlistIds={watchlistIds}
            queuePosition={queuePosition}
            peopleAhead={peopleAhead}
            queueProgressPct={queueProgressPct}
            isPresaleUnlocked={isPresaleUnlocked}
            liveFeedMeta={liveFeedMeta}
            onRefreshFeed={() => void runLiveFeedSync('manual')}
            onSelectCategory={setActiveCategory}
            onToggleWatchlist={handleToggleWatchlist}
            onSelectEvent={handleSelectEvent}
            onOpenWaitingRoom={handleOpenWaitingRoom}
            onUnlockPresale={handleUnlockPresale}
          />
        )}

        {currentView === 'seatmap' && selectedEvent && (
          <SeatMapView
            event={selectedEvent}
            heldSeats={heldSeats}
            holdSecondsLeft={holdSecondsLeft}
            holdExpiredNotice={holdExpiredNotice}
            onToggleSeat={handleToggleSeat}
            onSelectBestAvailable={handleSelectBestAvailable}
            onClearHeldSeats={() => {
              releaseAllHeldSeats();
              pushToast('info', 'Held Seats Released', 'Selected seats returned to inventory.');
            }}
            onProceedToCheckout={() => setCurrentView('checkout')}
            onBackToDiscovery={() => setCurrentView('discovery')}
          />
        )}

        {currentView === 'checkout' && selectedEvent && (
          <CheckoutView
            event={selectedEvent}
            heldSeats={heldSeats}
            holdSecondsLeft={holdSecondsLeft}
            onCompletePurchase={handleCompletePurchase}
            onBackToSeatMap={() => setCurrentView('seatmap')}
          />
        )}

        {currentView === 'tickets' && (
          <MyTicketsView
            tickets={tickets}
            justPurchasedCount={justPurchasedCount}
            onTransferTicket={handleTransferTicket}
            onListForResale={handleListForResale}
            onCancelResale={handleCancelResale}
            onBackToDiscovery={() => {
              setJustPurchasedCount(0);
              setCurrentView('discovery');
            }}
          />
        )}
      </main>

      {/* Quiet Guarantees & Footer */}
      <footer className="mt-12 bg-surface-container-lowest border-t border-outline-variant/20 py-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-8 border-b border-outline-variant/20">
            <div className="flex items-center gap-3.5 bg-surface-container-low/60 p-4 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary-fixed-dim shrink-0">
                <Verified className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-on-surface">
                  100% Buyer Verified
                </h4>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Authentic tickets guaranteed for instant turnstile gate scan
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 bg-surface-container-low/60 p-4 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-on-surface">
                  FanProtect Guarantee
                </h4>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Full refund coverage if an event is canceled or rescheduled
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 bg-surface-container-low/60 p-4 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary shrink-0">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-on-surface">
                  Official Venue Box Office
                </h4>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Direct 5-minute seat locking and verified fan-to-fan resale
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-on-surface-variant">
            <TicketmasterLogo className="scale-90 origin-left" />
            <span>© 2026 Ticketmaster Ticketing · Auto-syncs every 4 hours.</span>
          </div>
        </div>
      </footer>

      {/* Waiting Room Queue Modal */}
      <WaitingRoomModal
        event={waitingRoomEvent}
        isOpen={waitingRoomOpen}
        queuePosition={queuePosition}
        peopleAhead={peopleAhead}
        progressPct={queueProgressPct}
        isPresaleUnlocked={isPresaleUnlocked}
        onUnlockPresale={handleUnlockPresale}
        onFastForwardQueue={handleFastForwardQueue}
        onEnterSeatMap={() => {
          setWaitingRoomOpen(false);
          setSelectedEventId(waitingRoomEvent.id);
          setCurrentView('seatmap');
        }}
        onClose={() => setWaitingRoomOpen(false)}
      />

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-16 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-xl backdrop-blur-md ${
              t.tone === 'success'
                ? 'bg-surface-container-low/95 border-secondary-fixed-dim/50 text-on-surface'
                : t.tone === 'warning'
                  ? 'bg-surface-container-low/95 border-tertiary/50 text-on-surface'
                  : t.tone === 'error'
                    ? 'bg-error-container/95 border-error/50 text-on-error-container'
                    : 'bg-surface-container-low/95 border-outline-variant/50 text-on-surface'
            }`}
          >
            <p className="text-xs font-bold">{t.title}</p>
            {t.description && (
              <p className="text-xs text-on-surface-variant mt-0.5">{t.description}</p>
            )}
          </div>
        ))}
      </div>

      {/* Collapsible Hackathon Demo Controls */}
      <DemoControlsBar
        hasActiveHold={heldSeats.length > 0}
        onSimulateLiveBuyer={handleSimulateLiveBuyer}
        onJumpTimerNearExpiry={handleJumpTimerNearExpiry}
        onTriggerFourHourSync={() => void runLiveFeedSync('manual')}
        onResetDemoState={handleResetDemoState}
      />
    </div>
  );
}
