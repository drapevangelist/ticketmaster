import React, { useState } from 'react';
import {
  ChevronDown,
  Clock,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Users,
} from 'lucide-react';

interface DemoControlsBarProps {
  hasActiveHold: boolean;
  onSimulateLiveBuyer: () => void;
  onJumpTimerNearExpiry: () => void;
  onTriggerFourHourSync: () => void;
  onResetDemoState: () => void;
}

export const DemoControlsBar: React.FC<DemoControlsBarProps> = ({
  hasActiveHold,
  onSimulateLiveBuyer,
  onJumpTimerNearExpiry,
  onTriggerFourHourSync,
  onResetDemoState,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {isOpen && (
        <div className="w-72 bg-surface-container-low/95 backdrop-blur-xl rounded-xl border border-outline-variant/40 shadow-2xl p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between pb-1 border-b border-outline-variant/25">
            <span className="text-xs font-semibold tracking-wide text-on-surface">
              Hackathon Demo Controls
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Collapse demo controls"
              className="w-6 h-6 rounded hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onTriggerFourHourSync}
            className="w-full h-9 px-3 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-xs font-medium inline-flex items-center gap-2 transition-colors text-left"
          >
            <RefreshCw className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>Trigger 4-Hour Live Feed Sync</span>
          </button>

          <button
            type="button"
            onClick={onSimulateLiveBuyer}
            className="w-full h-9 px-3 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-xs font-medium inline-flex items-center gap-2 transition-colors text-left"
          >
            <Users className="w-3.5 h-3.5 text-secondary-fixed-dim shrink-0" />
            <span>Simulate Live Buyer Grab / Release</span>
          </button>

          <button
            type="button"
            onClick={onJumpTimerNearExpiry}
            className="w-full h-9 px-3 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-xs font-medium inline-flex items-center gap-2 transition-colors text-left"
          >
            <Clock className="w-3.5 h-3.5 text-tertiary shrink-0" />
            <span>
              {hasActiveHold
                ? 'Jump Hold Timer to 00:08'
                : 'Hold Seat & Jump Timer to 00:08'}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetDemoState}
            className="w-full h-9 px-3 rounded-lg bg-error-container/40 hover:bg-error-container/70 text-on-error-container text-xs font-medium inline-flex items-center gap-2 transition-colors text-left"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset All Demo State</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="h-10 px-3.5 rounded-full bg-surface-container-high/95 hover:bg-surface-container-highest backdrop-blur-md border border-outline-variant/40 text-xs font-semibold text-on-surface shadow-lg inline-flex items-center gap-2 transition-colors"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-secondary-fixed-dim" />
        <span>Demo Controls</span>
      </button>
    </div>
  );
};
