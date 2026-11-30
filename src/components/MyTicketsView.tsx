import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  QrCode,
  Send,
  Smartphone,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { TicketPass, TicketPassStatus } from '../types/ticketing';

interface MyTicketsViewProps {
  tickets: TicketPass[];
  justPurchasedCount: number;
  onTransferTicket: (ticketId: string, name: string, email: string) => void;
  onListForResale: (ticketId: string, resalePrice: number) => void;
  onCancelResale: (ticketId: string) => void;
  onBackToDiscovery: () => void;
}

const DeterministicQrSvg: React.FC<{ code: string }> = ({ code }) => {
  const size = 9;
  const cells: { r: number; c: number; on: boolean }[] = [];
  let hash = 5381;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 33) ^ code.charCodeAt(i);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      if (isCorner) {
        const border =
          r === 0 ||
          c === 0 ||
          r === size - 1 ||
          c === size - 1 ||
          r === 2 ||
          c === 2 ||
          r === size - 3 ||
          c === size - 3;
        cells.push({ r, c, on: border || (r === 1 && c === 1) });
      } else {
        const bit = ((hash >> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        cells.push({ r, c, on: bit === 1 });
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size * 10} ${size * 10}`}
      className="w-24 h-24 rounded-lg bg-white p-1.5 shrink-0"
      role="img"
      aria-label={`Turnstile QR code for ${code}`}
    >
      {cells.map((cell) =>
        cell.on ? (
          <rect
            key={`${cell.r}-${cell.c}`}
            x={cell.c * 10 + 1}
            y={cell.r * 10 + 1}
            width={8}
            height={8}
            rx={1.2}
            fill="#0d0e13"
          />
        ) : null
      )}
    </svg>
  );
};

export const MyTicketsView: React.FC<MyTicketsViewProps> = ({
  tickets,
  justPurchasedCount,
  onTransferTicket,
  onListForResale,
  onCancelResale,
  onBackToDiscovery,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | TicketPassStatus>('all');
  const [transferTarget, setTransferTarget] = useState<TicketPass | null>(null);
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [transferError, setTransferError] = useState('');

  const [resaleTarget, setResaleTarget] = useState<TicketPass | null>(null);
  const [resalePriceInput, setResalePriceInput] = useState('');
  const [resaleError, setResaleError] = useState('');

  const filteredTickets = useMemo(() => {
    if (filterTab === 'all') return tickets;
    return tickets.filter((t) => t.status === filterTab);
  }, [tickets, filterTab]);

  const handleConfirmTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget) return;
    if (!recipientName.trim() || !recipientEmail.includes('@')) {
      setTransferError('Enter recipient full name and a valid email address.');
      return;
    }
    onTransferTicket(
      transferTarget.id,
      recipientName.trim(),
      recipientEmail.trim()
    );
    setTransferTarget(null);
    setRecipientName('');
    setRecipientEmail('');
    setTransferError('');
  };

  const handleConfirmResale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resaleTarget) return;
    const price = Number(resalePriceInput);
    if (!Number.isFinite(price) || price < 25 || price > 5000) {
      setResaleError('Enter a resale price between $25 and $5,000.');
      return;
    }
    onListForResale(resaleTarget.id, Math.round(price));
    setResaleTarget(null);
    setResalePriceInput('');
    setResaleError('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToDiscovery}
            className="h-10 px-3.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Explore Events</span>
          </button>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface">
              My Tickets Wallet
            </h1>
            <p className="text-sm text-on-surface-variant">
              Manage turnstile QR passes, transfer to friends, or list seats on Verified Resale.
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-lg border border-outline-variant/25 self-start sm:self-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'resale', label: 'Resale' },
              { id: 'transferred', label: 'Transferred' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                filterTab === tab.id
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Purchase Confirmation Banner */}
      {justPurchasedCount > 0 && (
        <div className="bg-secondary-fixed-dim/10 border border-secondary-fixed-dim/40 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-secondary-fixed-dim shrink-0" />
          <div className="text-sm">
            <span className="font-semibold text-on-surface">
              Order confirmed — {justPurchasedCount}{' '}
              {justPurchasedCount === 1 ? 'pass' : 'passes'} added to your wallet.
            </span>{' '}
            <span className="text-on-surface-variant">
              Seats have been marked Sold on the venue seating chart.
            </span>
          </div>
        </div>
      )}

      {/* Tickets List */}
      {filteredTickets.length === 0 ? (
        <div className="bg-surface-container-low rounded-xl border border-outline-variant/25 p-12 text-center flex flex-col items-center gap-3">
          <QrCode className="w-8 h-8 text-outline" />
          <h2 className="font-display text-lg font-bold text-on-surface">
            No passes in this view
          </h2>
          <p className="text-sm text-on-surface-variant">
            Browse upcoming events and select seats to add passes to your wallet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredTickets.map((pass) => (
            <article
              key={pass.id}
              className="bg-surface-container-low rounded-xl border border-outline-variant/30 overflow-hidden shadow-md flex flex-col justify-between"
            >
              {/* Pass Top Header */}
              <div className="p-5 bg-surface-container-high/70 border-b border-outline-variant/25 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary-fixed-dim">
                    {pass.dateLabel} · {pass.timeLabel}
                  </p>
                  <h2 className="font-display text-xl font-bold text-on-surface mt-0.5 truncate">
                    {pass.eventTitle}
                  </h2>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">
                    {pass.venue} · {pass.city}
                  </p>
                </div>

                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 ${
                    pass.status === 'active'
                      ? 'bg-secondary-fixed-dim/15 text-secondary-fixed-dim'
                      : pass.status === 'resale'
                        ? 'bg-tertiary/15 text-tertiary'
                        : 'bg-surface-container-highest text-on-surface-variant'
                  }`}
                >
                  {pass.status === 'active'
                    ? 'Active Pass'
                    : pass.status === 'resale'
                      ? `Resale $${pass.resalePrice}`
                      : 'Transferred'}
                </span>
              </div>

              {/* Seat Info + QR Code */}
              <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                <div className="flex flex-col gap-3 flex-1 min-w-0">
                  <div className="grid grid-cols-3 gap-3 bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/20">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-outline block">
                        Section
                      </span>
                      <span className="font-display text-sm font-bold text-on-surface truncate block">
                        {pass.sectionName.split('(')[0].trim()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-outline block">
                        Row
                      </span>
                      <span className="font-display text-sm font-bold text-on-surface tabular-nums block">
                        {pass.row}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-outline block">
                        Seat
                      </span>
                      <span className="font-display text-sm font-bold text-on-surface tabular-nums block">
                        {pass.seatNumber}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5">
                      {pass.deliveryMethod === 'mobile' ? (
                        <Smartphone className="w-3.5 h-3.5 text-secondary-fixed-dim" />
                      ) : (
                        <Store className="w-3.5 h-3.5 text-tertiary" />
                      )}
                      {pass.deliveryMethod === 'mobile'
                        ? 'Mobile Pass'
                        : 'Will Call'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{pass.ticketType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Paid ${pass.purchasePrice}
                    </span>
                  </div>

                  {pass.status === 'transferred' && pass.transferredTo && (
                    <p className="text-xs text-on-surface-variant bg-surface-container-lowest px-3 py-2 rounded-lg border border-outline-variant/20">
                      Transferred to{' '}
                      <strong className="text-on-surface">
                        {pass.transferredTo.name}
                      </strong>{' '}
                      ({pass.transferredTo.email})
                    </p>
                  )}

                  {pass.status === 'resale' && (
                    <p className="text-xs text-tertiary bg-tertiary/10 px-3 py-2 rounded-lg border border-tertiary/30">
                      Live on event seat map with Verified Resale badge at $
                      {pass.resalePrice}.
                    </p>
                  )}
                </div>

                {/* QR & Barcode Visual */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div
                    className={
                      pass.status === 'active' ? 'opacity-100' : 'opacity-35 grayscale'
                    }
                  >
                    <DeterministicQrSvg code={pass.barcodeCode} />
                  </div>
                  <span className="font-mono text-[10px] tracking-wider text-outline tabular-nums">
                    {pass.barcodeCode}
                  </span>
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-5 py-3.5 bg-surface-container-lowest/70 border-t border-outline-variant/20 flex flex-wrap items-center justify-end gap-2.5">
                {pass.status === 'active' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setTransferTarget(pass);
                        setTransferError('');
                      }}
                      className="h-9 px-3.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5 text-primary" />
                      <span>Transfer Ticket</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResaleTarget(pass);
                        setResalePriceInput(String(Math.round(pass.purchasePrice * 1.15)));
                        setResaleError('');
                      }}
                      className="h-9 px-3.5 rounded-lg bg-primary-container hover:bg-inverse-primary text-on-primary-container text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>List for Resale</span>
                    </button>
                  </>
                )}

                {pass.status === 'resale' && (
                  <button
                    type="button"
                    onClick={() => onCancelResale(pass.id)}
                    className="h-9 px-3.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-xs font-semibold transition-colors"
                  >
                    Cancel Resale Listing
                  </button>
                )}

                {pass.status === 'transferred' && (
                  <span className="text-xs text-outline">
                    Barcode deactivated on sender device
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Transfer Ticket Modal */}
      {transferTarget && (
        <div
          className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmTransfer}
            className="w-full max-w-md bg-surface-container-low rounded-xl border border-outline-variant/40 shadow-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-on-surface">
                  Transfer Ticket
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {transferTarget.eventTitle} · {transferTarget.sectionName} · Row{' '}
                  {transferTarget.row} Seat {transferTarget.seatNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="transfer-name"
                  className="text-xs font-medium text-on-surface-variant"
                >
                  Recipient Full Name
                </label>
                <input
                  id="transfer-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="h-11 px-3.5 bg-surface-container-lowest border border-outline-variant/35 rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="transfer-email"
                  className="text-xs font-medium text-on-surface-variant"
                >
                  Recipient Email
                </label>
                <input
                  id="transfer-email"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="h-11 px-3.5 bg-surface-container-lowest border border-outline-variant/35 rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {transferError && (
              <p className="text-xs text-error">{transferError}</p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="h-10 px-4 rounded-lg bg-surface-container-high text-sm font-medium text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-4 rounded-lg bg-primary-container hover:bg-inverse-primary text-on-primary-container text-sm font-bold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Confirm Transfer</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List for Resale Modal */}
      {resaleTarget && (
        <div
          className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmResale}
            className="w-full max-w-md bg-surface-container-low rounded-xl border border-outline-variant/40 shadow-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-on-surface">
                  List for Verified Resale
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {resaleTarget.eventTitle} · {resaleTarget.sectionName} · Row{' '}
                  {resaleTarget.row} Seat {resaleTarget.seatNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResaleTarget(null)}
                className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="resale-price"
                className="text-xs font-medium text-on-surface-variant"
              >
                Asking Price (USD)
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-secondary-fixed-dim absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="resale-price"
                  type="number"
                  min={25}
                  max={5000}
                  value={resalePriceInput}
                  onChange={(e) => setResalePriceInput(e.target.value)}
                  className="w-full h-11 pl-9 pr-4 bg-surface-container-lowest border border-outline-variant/35 rounded-lg text-sm font-mono font-bold text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              {Number(resalePriceInput) > 0 && (
                <p className="text-xs text-on-surface-variant tabular-nums">
                  Estimated payout after 10% seller fee:{' '}
                  <strong className="text-secondary-fixed-dim">
                    ${Math.round(Number(resalePriceInput) * 0.9)}
                  </strong>
                </p>
              )}
            </div>

            <p className="text-xs text-on-surface-variant bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/20">
              Listing returns this exact seat to the event&apos;s interactive seat map with a Verified Resale badge.
            </p>

            {resaleError && <p className="text-xs text-error">{resaleError}</p>}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResaleTarget(null)}
                className="h-10 px-4 rounded-lg bg-surface-container-high text-sm font-medium text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-4 rounded-lg bg-secondary-fixed-dim hover:bg-secondary text-on-secondary text-sm font-bold inline-flex items-center gap-1.5"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Publish Resale Listing</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
