import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LockOpen,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { EventItem } from '../types/ticketing';

interface WaitingRoomModalProps {
  event: EventItem | null;
  isOpen: boolean;
  queuePosition: number;
  peopleAhead: number;
  progressPct: number;
  isPresaleUnlocked: boolean;
  onUnlockPresale: (code: string) => boolean;
  onEnterSeatMap: () => void;
  onFastForwardQueue: () => void;
  onClose: () => void;
}

export const WaitingRoomModal: React.FC<WaitingRoomModalProps> = ({
  event,
  isOpen,
  queuePosition,
  peopleAhead,
  progressPct,
  isPresaleUnlocked,
  onUnlockPresale,
  onEnterSeatMap,
  onFastForwardQueue,
  onClose,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen || !event) return null;

  const estMinutes = Math.max(1, Math.ceil(peopleAhead / 280));
  const isTurnReady = peopleAhead === 0 || isPresaleUnlocked;

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onUnlockPresale(codeInput);
    if (!ok) {
      setErrorMsg('Invalid code. Try "ENCORE26" for early presale access.');
    } else {
      setErrorMsg('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface-container-lowest/85 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="waiting-room-modal-title"
    >
      <div className="w-full max-w-xl bg-surface-container-low rounded-xl border border-outline-variant/40 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-primary-container via-secondary-fixed-dim to-primary-container" />

        <div className="p-6 flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-secondary-fixed-dim uppercase">
                Priority Waiting Room · {event.venue}
              </p>
              <h2
                id="waiting-room-modal-title"
                className="font-display text-2xl font-bold text-on-surface mt-1"
              >
                {event.title}
              </h2>
              <p className="text-sm text-on-surface-variant mt-0.5">
                {event.dateLabel} · {event.timeLabel} · {event.city}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close waiting room"
              className="w-9 h-9 rounded-lg bg-surface-container-high hover:bg-surface-container-highest flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Queue Metrics */}
          <div className="grid grid-cols-3 gap-3 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/25">
            <div>
              <span className="text-xs text-on-surface-variant block">
                Queue Position
              </span>
              <span className="font-display text-2xl font-extrabold text-secondary-fixed-dim tabular-nums mt-0.5 block">
                #{queuePosition.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-xs text-on-surface-variant block">
                People Ahead
              </span>
              <span className="font-display text-2xl font-extrabold text-on-surface tabular-nums mt-0.5 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-primary" />
                {peopleAhead.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-xs text-on-surface-variant block">
                Est. Wait
              </span>
              <span className="font-display text-2xl font-extrabold text-on-surface tabular-nums mt-0.5 block">
                {isTurnReady ? 'Ready' : `~${estMinutes}m`}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-medium text-on-surface-variant">
              <span>Queue Verified</span>
              <span>
                {isTurnReady ? 'Access Granted' : 'Advancing Line...'}
              </span>
              <span>Seat Map Gate</span>
            </div>
            <div className="w-full h-3 bg-surface-container-high rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary-container to-secondary-fixed-dim rounded-full transition-all duration-500 ease-out"
                style={{ width: `${isTurnReady ? 100 : progressPct}%` }}
              />
            </div>
          </div>

          {/* Presale Unlock Code Input */}
          <form
            onSubmit={handleSubmitCode}
            className="p-4 bg-surface-container rounded-xl border border-outline-variant/30 flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="modal-presale-code"
                className="text-sm font-semibold text-on-surface"
              >
                Presale Unlock Code
              </label>
              <button
                type="button"
                onClick={() => {
                  setCodeInput('ENCORE26');
                  setErrorMsg('');
                }}
                className="text-xs font-medium text-secondary-fixed-dim hover:underline"
              >
                Use hint: ENCORE26
              </button>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="modal-presale-code"
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase());
                    setErrorMsg('');
                  }}
                  placeholder="Enter ENCORE26"
                  disabled={isPresaleUnlocked}
                  className="w-full h-11 pl-9 pr-3 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-on-surface font-mono text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-70"
                />
              </div>
              <button
                type="submit"
                disabled={isPresaleUnlocked}
                className={`h-11 px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  isPresaleUnlocked
                    ? 'bg-secondary-fixed-dim text-on-secondary'
                    : 'bg-primary-container hover:bg-inverse-primary text-on-primary-container'
                }`}
              >
                {isPresaleUnlocked ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Unlocked</span>
                  </>
                ) : (
                  <>
                    <LockOpen className="w-4 h-4" />
                    <span>Unlock</span>
                  </>
                )}
              </button>
            </div>
            {errorMsg && <p className="text-xs text-error">{errorMsg}</p>}
            {isPresaleUnlocked && (
              <p className="text-xs text-secondary-fixed-dim flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Early access unlocked — Floor & Lower Bowl presale inventory is open.
              </p>
            )}
          </form>

          {/* Queue Safety Notice */}
          <div className="flex items-center gap-3 bg-surface-container-lowest p-3 rounded-lg text-xs text-on-surface-variant border border-outline-variant/20">
            <ShieldCheck className="w-4 h-4 text-secondary-fixed-dim shrink-0" />
            <span>
              Your queue slot is tied to this session. Keep this tab open to preserve priority order.
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
            {!isTurnReady && (
              <button
                type="button"
                onClick={onFastForwardQueue}
                className="h-11 px-4 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-sm font-medium whitespace-nowrap transition-colors"
              >
                Fast-Forward Queue
              </button>
            )}
            <button
              type="button"
              onClick={onEnterSeatMap}
              className="h-11 px-5 rounded-lg bg-secondary-fixed-dim hover:bg-secondary text-on-secondary text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <span>
                {isTurnReady ? 'Enter Seat Selection' : 'Preview Seating Map'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
