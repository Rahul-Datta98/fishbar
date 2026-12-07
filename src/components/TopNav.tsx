import { ShoppingBag } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { formatINR } from '../utils/billing';

export type AppView = 'storefront' | 'pos';

interface TopNavProps {
  activeView: AppView;
  activeSection?: 'main' | 'fish' | 'about' | 'contact';
  onSelectView: (view: AppView) => void;
  onNavigateSection: (sectionId: 'main' | 'fish' | 'about' | 'contact') => void;
  onOpenTracker: () => void;
  onOpenCart: () => void;
  cartItemCount: number;
  cartTotal: number;
  liveOrderCount: number;
}

const SECTION_LINKS: Array<{ id: 'main' | 'fish' | 'about' | 'contact'; label: string }> = [
  { id: 'main', label: 'Main' },
  { id: 'fish', label: 'Fish' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export function TopNav({
  activeView,
  activeSection = 'main',
  onSelectView,
  onNavigateSection,
  onOpenTracker,
  onOpenCart,
  cartItemCount,
  cartTotal,
  liveOrderCount,
}: TopNavProps) {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#090A0C]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 sm:h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Fish Bar Emblem matching reference circular top-left badge */}
        <button
          type="button"
          onClick={() => onNavigateSection('main')}
          className="group flex items-center gap-3 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] rounded-full cursor-pointer"
          aria-label="Fish Bar Home"
        >
          <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-white/25 bg-[#111317] p-1 shadow-[0_0_20px_rgba(132,204,22,0.16)] transition-all duration-300 group-hover:scale-108 group-hover:rotate-[-6deg] group-hover:border-[#84CC16]/80 group-hover:shadow-[0_0_24px_rgba(132,204,22,0.38)]">
            <img
              src="/assets/aistudio/Glossy_Fish_Bar_Seafood_Emblem_9fdbedc9.png"
              alt="Fish Bar Emblem"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain"
            />
          </span>
          <span className="hidden sm:inline-block font-script text-2xl tracking-wide text-white transition-colors duration-200 group-hover:text-[#A3E635] whitespace-nowrap shrink-0">
            Fish Bar
          </span>
        </button>

        {/* Center: Reference-style Minimal Links + Petpooja POS with sliding underline */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-8 text-[13px] font-medium tracking-wide"
        >
          {SECTION_LINKS.map((link) => {
            const isActive = activeView === 'storefront' && activeSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigateSection(link.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="active-nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#84CC16] shadow-[0_0_8px_rgba(132,204,22,0.75)]"
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onSelectView('pos');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
              activeView === 'pos'
                ? 'text-[#A3E635]'
                : 'text-zinc-400 hover:text-[#A3E635]'
            }`}
          >
            Petpooja POS ({liveOrderCount})
            {activeView === 'pos' && (
              <motion.span
                layoutId="active-nav-underline"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#84CC16] shadow-[0_0_8px_rgba(132,204,22,0.75)]"
              />
            )}
          </button>
        </nav>

        {/* Right: Compact Order Bag CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenTracker}
            className="hidden lg:inline-block text-xs font-medium text-zinc-400 hover:text-[#A3E635] transition-colors whitespace-nowrap cursor-pointer"
          >
            Track Bill
          </button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={onOpenCart}
            aria-label={`Open Order Bag (${cartItemCount} items)`}
            className="neon-btn-sheen lime-pill-btn inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-[13px] font-bold text-[#090A0C] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635]"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            <span>Order Bag</span>
            <motion.span
              key={cartItemCount}
              initial={{ scale: 0.78 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 480, damping: 20 }}
              className="font-mono tabular-nums text-[11px] font-extrabold bg-black/15 px-1.5 py-0.5 rounded-full"
            >
              {cartItemCount > 0 ? `${cartItemCount} · ${formatINR(cartTotal)}` : '0'}
            </motion.span>
          </motion.button>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <div className="flex md:hidden items-center justify-around border-t border-white/[0.06] px-2 py-1.5 text-xs font-medium">
        {SECTION_LINKS.slice(0, 3).map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => onNavigateSection(link.id)}
            className={`px-2 py-1 rounded-md whitespace-nowrap transition-colors ${
              activeView === 'storefront' && activeSection === link.id
                ? 'text-[#A3E635] font-semibold'
                : 'text-zinc-400'
            }`}
          >
            {link.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            onSelectView('pos');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`px-2 py-1 rounded-md whitespace-nowrap transition-colors ${
            activeView === 'pos' ? 'text-[#A3E635] font-semibold' : 'text-zinc-400'
          }`}
        >
          POS ({liveOrderCount})
        </button>
      </div>

      {/* Razor-thin lime scroll progress bar along header edge */}
      {activeView === 'storefront' && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#6CC212] via-[#A3E635] to-[#84CC16] opacity-90"
        />
      )}
    </header>
  );
}
