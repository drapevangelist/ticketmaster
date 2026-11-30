import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Smartphone,
  Store,
} from 'lucide-react';
import { DeliveryMethod, EventItem, Seat } from '../types/ticketing';
import { formatCountdown } from './SeatMapView';

interface CheckoutViewProps {
  event: EventItem;
  heldSeats: Seat[];
  holdSecondsLeft: number | null;
  onCompletePurchase: (deliveryMethod: DeliveryMethod, cardholderName: string) => void;
  onBackToSeatMap: () => void;
}

const SERVICE_FEE_PER_TICKET = 18.5;
const FACILITY_FEE_FLAT = 12.0;

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  event,
  heldSeats,
  holdSecondsLeft,
  onCompletePurchase,
  onBackToSeatMap,
}) => {
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('mobile');
  const [cardholderName, setCardholderName] = useState('Jordan Rivera');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('08/29');
  const [cvc, setCvc] = useState('842');
  const [formError, setFormError] = useState('');

  const subtotal = useMemo(
    () => heldSeats.reduce((sum, s) => sum + s.price, 0),
    [heldSeats]
  );
  const serviceFees = heldSeats.length * SERVICE_FEE_PER_TICKET;
  const total = subtotal + serviceFees + (heldSeats.length > 0 ? FACILITY_FEE_FLAT : 0);

  const isUrgent = holdSecondsLeft !== null && holdSecondsLeft <= 60;

  const handleCardInput = (raw: string) => {
    const cleaned = raw.replace(/[^0-9•\s]/g, '');
    setCardNumber(cleaned.slice(0, 19));
  };

  const handleExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setExpiry(digits);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardholderName.trim()) {
      setFormError('Please enter the cardholder name.');
      return;
    }
    if (cardNumber.trim().length < 12) {
      setFormError('Please enter a valid 16-digit card number.');
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      setFormError('Please enter expiry as MM/YY.');
      return;
    }
    if (cvc.trim().length < 3) {
      setFormError('Please enter a 3 or 4 digit CVC.');
      return;
    }
    setFormError('');
    onCompletePurchase(deliveryMethod, cardholderName.trim());
  };

  if (heldSeats.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center flex flex-col items-center gap-4">
        <h1 className="font-display text-2xl font-bold text-on-surface">
          No seats held for checkout
        </h1>
        <p className="text-sm text-on-surface-variant">
          Your held seats may have expired or been cleared. Return to the seating chart to pick seats.
        </p>
        <button
          type="button"
          onClick={onBackToSeatMap}
          className="h-11 px-5 rounded-lg bg-primary-container hover:bg-inverse-primary text-on-primary-container text-sm font-semibold transition-colors"
        >
          Return to Seat Map
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 flex flex-col gap-6">
      {/* Top Bar with Hold Timer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-low rounded-xl border border-outline-variant/25 px-5 py-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBackToSeatMap}
            className="h-10 px-3.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Seat Map</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-xl font-bold text-on-surface truncate">
              Checkout · {event.title}
            </h1>
            <p className="text-xs text-on-surface-variant truncate">
              {event.dateLabel} · {event.venue}
            </p>
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-lg border shrink-0 ${
            isUrgent
              ? 'bg-error-container/60 border-error text-on-error-container'
              : 'bg-surface-container-lowest border-secondary-fixed-dim/50 text-secondary-fixed-dim'
          }`}
        >
          <Clock className="w-4 h-4 shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Time Remaining
          </span>
          <span className="font-mono text-lg font-bold tabular-nums">
            {holdSecondsLeft !== null ? formatCountdown(holdSecondsLeft) : '05:00'}
          </span>
        </div>
      </div>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Delivery & Simulated Payment */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 flex flex-col gap-6"
        >
          {/* Delivery Method Toggle */}
          <section className="bg-surface-container-low rounded-xl border border-outline-variant/25 p-5 flex flex-col gap-4">
            <h2 className="font-display text-lg font-bold text-on-surface">
              1. Ticket Delivery Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryMethod('mobile')}
                className={`p-4 rounded-xl border text-left transition-colors flex flex-col gap-2 ${
                  deliveryMethod === 'mobile'
                    ? 'bg-primary-container/15 border-primary text-on-surface'
                    : 'bg-surface-container-lowest border-outline-variant/30 text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Smartphone className="w-5 h-5 text-secondary-fixed-dim" />
                  <span className="text-xs font-semibold text-secondary-fixed-dim">
                    Free · Instant
                  </span>
                </div>
                <span className="font-display text-sm font-bold text-on-surface">
                  Mobile Pass
                </span>
                <span className="text-xs text-on-surface-variant">
                  Dynamic QR pass delivered immediately to My Tickets wallet.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryMethod('willcall')}
                className={`p-4 rounded-xl border text-left transition-colors flex flex-col gap-2 ${
                  deliveryMethod === 'willcall'
                    ? 'bg-primary-container/15 border-primary text-on-surface'
                    : 'bg-surface-container-lowest border-outline-variant/30 text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Store className="w-5 h-5 text-tertiary" />
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Box Office
                  </span>
                </div>
                <span className="font-display text-sm font-bold text-on-surface">
                  Will Call Pickup
                </span>
                <span className="text-xs text-on-surface-variant">
                  Collect printed passes at {event.venue} North Gate with photo ID.
                </span>
              </button>
            </div>
          </section>

          {/* Simulated Payment Form */}
          <section className="bg-surface-container-low rounded-xl border border-outline-variant/25 p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-on-surface">
                2. Payment Details
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-secondary-fixed-dim">
                <Lock className="w-3.5 h-3.5" />
                Simulated Checkout (No Charge)
              </span>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="cardholder-name"
                  className="text-xs font-medium text-on-surface-variant"
                >
                  Cardholder Name
                </label>
                <input
                  id="cardholder-name"
                  type="text"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  className="h-11 px-3.5 bg-surface-container-lowest border border-outline-variant/35 rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="card-number"
                  className="text-xs font-medium text-on-surface-variant"
                >
                  Card Number
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="card-number"
                    type="text"
                    value={cardNumber}
                    onChange={(e) => handleCardInput(e.target.value)}
                    className="w-full h-11 pl-10 pr-4 bg-surface-container-lowest border border-outline-variant/35 rounded-lg text-sm font-mono text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="card-expiry"
                    className="text-xs font-medium text-on-surface-variant"
                  >
                    Expiry (MM/YY)
                  </label>
                  <input
                    id="card-expiry"
                    type="text"
                    value={expiry}
                    onChange={(e) => handleExpiryInput(e.target.value)}
                    placeholder="MM/YY"
                    className="h-11 px-3.5 bg-surface-container-lowest border border-outline-variant/35 rounded-lg text-sm font-mono text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="card-cvc"
                    className="text-xs font-medium text-on-surface-variant"
                  >
                    CVC
                  </label>
                  <input
                    id="card-cvc"
                    type="password"
                    maxLength={4}
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value.replace(/\D/g, ''))}
                    className="h-11 px-3.5 bg-surface-container-lowest border border-outline-variant/35 rounded-lg text-sm font-mono text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {formError && <p className="text-xs text-error">{formError}</p>}

              <button
                type="submit"
                className="mt-2 h-12 w-full rounded-lg bg-primary-container hover:bg-inverse-primary text-on-primary-container font-display text-base font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-lg"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Complete Purchase · ${total.toFixed(2)}</span>
              </button>
            </div>
          </section>
        </form>

        {/* Right 5 Cols: Itemized Fee Breakdown */}
        <aside className="lg:col-span-5 bg-surface-container-low rounded-xl border border-outline-variant/25 p-5 flex flex-col gap-4 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-on-surface">
            Order Summary
          </h2>

          <div className="flex flex-col gap-2.5 max-h-[260px] overflow-y-auto">
            {heldSeats.map((seat) => (
              <div
                key={seat.id}
                className="bg-surface-container-lowest rounded-lg border border-outline-variant/20 px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {seat.sectionName}
                  </p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    Row {seat.row} · Seat {seat.seatNumber} · {seat.ticketType}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-on-surface tabular-nums shrink-0">
                  ${seat.price.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-outline-variant/25 pt-4 flex flex-col gap-2.5 text-sm">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span>
                Tickets Subtotal ({heldSeats.length}{' '}
                {heldSeats.length === 1 ? 'ticket' : 'tickets'})
              </span>
              <span className="font-mono text-on-surface tabular-nums">
                ${subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between text-on-surface-variant">
              <span>
                Service Fee (${SERVICE_FEE_PER_TICKET.toFixed(2)} ×{' '}
                {heldSeats.length})
              </span>
              <span className="font-mono text-on-surface tabular-nums">
                ${serviceFees.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between text-on-surface-variant">
              <span>Venue Facility Fee</span>
              <span className="font-mono text-on-surface tabular-nums">
                ${FACILITY_FEE_FLAT.toFixed(2)}
              </span>
            </div>

            <div className="border-t border-outline-variant/25 pt-3 mt-1 flex items-baseline justify-between">
              <span className="font-display text-base font-bold text-on-surface">
                Order Total
              </span>
              <span className="font-display text-2xl font-extrabold text-secondary-fixed-dim tabular-nums">
                ${total.toFixed(2)}
              </span>
            </div>
          </div>

          <p className="text-xs text-on-surface-variant bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/20">
            Passes include FanProtect authenticity guarantee and instant turnstile barcode activation.
          </p>
        </aside>
      </div>
    </div>
  );
};
