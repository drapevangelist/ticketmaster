import React from 'react';
import { Ticket } from 'lucide-react';
import { AppView, EventCategory } from '../types/ticketing';

interface NavbarProps {
  currentView: AppView;
  activeCategory: 'All' | EventCategory;
  ticketCount: number;
  onSelectCategory: (category: 'All' | EventCategory) => void;
  onNavigate: (view: AppView) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  activeCategory,
  ticketCount,
  onSelectCategory,
  onNavigate,
}) => {
  const navItems: { label: string; category: 'All' | EventCategory }[] = [
    { label: 'Explore Events', category: 'All' },
    { label: 'Concerts', category: 'Concerts' },
    { label: 'Sports', category: 'Sports' },
    { label: 'Comedy', category: 'Comedy' },
  ];

  return (
    <header className="sticky top-0 z-40 h-18 bg-surface-container-lowest/90 backdrop-blur-xl border-b border-outline-variant/25">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectCategory('All');
            onNavigate('discovery');
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-lg"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#0066ff" />
            <path
              d="M7.5 19.5L14 7.5L20.5 19.5M10.2 15.5H17.8"
              stroke="#f8f7ff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="21" r="1.4" fill="#00daf3" />
          </svg>
          <span className="font-display text-xl font-extrabold tracking-tight text-on-surface lowercase">
            ticketmaster
          </span>
        </button>

        {/* Zone 2: Concise Navigation Links */}
        <nav
          aria-label="Primary categories"
          className="hidden md:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const isActive =
              currentView === 'discovery' && activeCategory === item.category;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onSelectCategory(item.category);
                  onNavigate('discovery');
                }}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${
                  isActive
                    ? 'text-on-surface font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-secondary-fixed-dim rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('tickets')}
            className={`inline-flex items-center gap-2.5 h-10 px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              currentView === 'tickets'
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-container-high hover:bg-surface-container-highest text-on-surface'
            }`}
          >
            <Ticket className="w-4 h-4 text-secondary-fixed-dim" />
            <span>My Tickets</span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded bg-primary-container text-on-primary-container font-mono text-xs tabular-nums">
              {ticketCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
