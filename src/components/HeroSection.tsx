import { useRef, useState, type FormEvent } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import type { StoreSettings } from '../types/pos';
import { buildWhatsAppUrl } from '../utils/billing';

interface HeroSectionProps {
  settings: StoreSettings;
  unlockedPhone: string | null;
  onUnlockDiscount: (phone: string) => void;
  onOpenCart: () => void;
}

export function HeroSection({
  settings,
  unlockedPhone,
  onUnlockDiscount,
  onOpenCart,
}: HeroSectionProps) {
  const [phoneInput, setPhoneInput] = useState(unlockedPhone ?? '');
  const [error, setError] = useState<string | null>(null);
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const plateY = useTransform(scrollYProgress, [0, 1], [0, 32]);
  const plateRotate = useTransform(scrollYProgress, [0, 1], [0, 2.2]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Enter a valid 10-digit WhatsApp phone number to unlock 20% off.');
      return;
    }
    setError(null);
    onUnlockDiscount(phoneInput.trim());
  };

  const quickWaUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.restaurantName}! My number is ${unlockedPhone || phoneInput}. Please send today's fresh Indian coastal seafood menu with my 20% FISH20 discount!`
  );

  return (
    <section
      ref={heroRef}
      id="main"
      className="relative overflow-hidden pt-6 pb-16 sm:pt-10 sm:pb-24 lg:pt-12 lg:pb-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Exact Reference Script H1 + Lime Fish Badge + White Pill Phone Form */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6 text-center lg:text-left"
          >
            <h1 className="font-script text-[48px] leading-[1.08] tracking-wide text-white sm:text-[60px] lg:text-[66px]">
              Fresh fish with home
              <br />
              Delivery in 1 hour
            </h1>

            <p className="text-xs sm:text-[13px] font-medium tracking-wide text-zinc-400">
              Wild Mumbai &amp; Konkan Coast Catch · Tandoor, Malvani Rava Fry &amp; Goan Curries
            </p>

            {/* Lime Circular Fish Icon + 20% Discount Copy */}
            <div className="flex items-center justify-center lg:justify-start gap-4">
              <motion.span
                aria-hidden="true"
                whileHover={{ scale: 1.12, rotate: -10 }}
                transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#96E82B] to-[#6CC212] shadow-[0_0_20px_rgba(132,204,22,0.45)]"
              >
                <svg viewBox="0 0 28 28" className="h-5 w-5 text-[#090A0C]" fill="currentColor">
                  <path d="M23.5 14c-2.6-3.7-6.3-5.6-10.2-5.6-2.7 0-5.1 1-7 2.8L3 9.2v9.6l3.3-2c1.9 1.8 4.3 2.8 7 2.8 3.9 0 7.6-1.9 10.2-5.6zm-5.2-.9a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z" />
                </svg>
              </motion.span>
              <p className="text-left text-xs sm:text-[13px] leading-relaxed text-zinc-300">
                Leave a request and{' '}
                <span className="font-semibold text-[#84CC16]">get a 20%</span>
                <br />
                <span className="font-semibold text-[#84CC16]">discount</span> in the store
              </p>
            </div>

            {/* White Pill Phone Input + Lime Green Send Button */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mx-auto lg:mx-0 max-w-[400px] space-y-2.5"
            >
              <div className="flex items-center rounded-full bg-white p-1 pl-5 shadow-[0_14px_40px_rgba(0,0,0,0.65)] ring-1 ring-white/20 transition-all duration-200 hover:shadow-[0_16px_46px_rgba(132,204,22,0.18)] focus-within:ring-2 focus-within:ring-[#84CC16]">
                <label htmlFor="hero-phone-input" className="sr-only">
                  Your Phone Number
                </label>
                <input
                  id="hero-phone-input"
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => {
                    setPhoneInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Your Phone Number"
                  className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 text-xs sm:text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="neon-btn-sheen lime-pill-btn shrink-0 rounded-full px-7 sm:px-9 py-2.5 text-xs sm:text-sm font-bold text-white tracking-wide cursor-pointer"
                >
                  Send
                </motion.button>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-400 pl-3 text-left">
                  {error}
                </p>
              )}

              {unlockedPhone && !error && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5 pl-2 pt-1 text-xs"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#A3E635]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>20% OFF (FISH20) unlocked for {unlockedPhone}</span>
                  </span>
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="font-semibold text-white underline decoration-[#84CC16] underline-offset-4 hover:text-[#A3E635] cursor-pointer"
                  >
                    Apply in Bag
                  </button>
                  <a
                    href={quickWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#84CC16] hover:text-[#A3E635]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp Now</span>
                  </a>
                </motion.div>
              )}
            </form>
          </motion.div>

          {/* Right Column: Overhead Crabs on Dark Slate Photography with subtle scroll parallax */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            style={{ y: plateY, rotate: plateRotate }}
            className="lg:col-span-6 flex items-center justify-center"
          >
            <div className="group relative w-full max-w-[560px]">
              <img
                src="/src/assets/images/hero_crab_slate_1796605719015.jpg"
                alt="Fresh cooked coastal crabs served on black slate with fresh lemon wedges and spinach leaves"
                referrerPolicy="no-referrer"
                className="photo-vignette animate-float-slow w-full h-auto object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
