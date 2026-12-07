import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flame,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ReceiptText,
  Search,
  SlidersHorizontal,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  CartItem,
  MenuCategory,
  MenuItem,
  PortionSize,
  SpiceLevel,
  StoreSettings,
} from '../types/pos';
import { MENU_CATEGORIES } from '../data/menu';
import { buildWhatsAppUrl, formatINR } from '../utils/billing';

interface ReferenceStorefrontSectionsProps {
  items: MenuItem[];
  cart: CartItem[];
  unavailableItemIds: string[];
  settings: StoreSettings;
  unlockedPhone: string | null;
  onUnlockDiscount: (phone: string) => void;
  onAddToCart: (item: MenuItem, portion: PortionSize, spice: SpiceLevel, note?: string) => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onOpenCart: () => void;
  onOpenPos: () => void;
  onOpenTracker: () => void;
  onNavigateSection: (sectionId: 'main' | 'fish' | 'about' | 'contact') => void;
}

interface ItemPhotoMeta {
  src: string;
  objectPosition?: string;
  cropHalf?: 'left' | 'right';
}

interface IndianCulinaryMeta {
  region: string;
  pairing: string;
  keyNotes: string[];
}

const SPICE_OPTIONS: SpiceLevel[] = ['Mild', 'Coastal Spice', 'Fiery Neon'];

const ITEM_PHOTO_MAP: Record<string, ItemPhotoMeta> = {
  'pomfret-tandoori': {
    src: '/src/assets/images/indian_tandoori_pomfret_1796607164076.jpg',
    objectPosition: 'object-center',
  },
  'butter-garlic-prawns': {
    src: '/src/assets/images/dish_king_prawns_1796605719370.jpg',
    objectPosition: 'object-center',
  },
  'yellowfin-crudo': {
    src: '/src/assets/images/about_salmon_board_1796605722025.jpg',
    objectPosition: 'object-center',
  },
  'salmon-ceviche': {
    src: '/src/assets/images/dish_salmon_bbq_1796605721759.jpg',
    objectPosition: 'object-center',
  },
  'oyster-shooters': {
    src: '/src/assets/images/delicacy_mussels_1796606592416.jpg',
    objectPosition: 'object-center',
  },
  'lobster-thermidor': {
    src: '/src/assets/images/accent_red_lobster_1796606594772.jpg',
    objectPosition: 'object-center',
  },
  'crispy-calamari': {
    src: '/src/assets/images/indian_crispy_calamari_1796607168096.jpg',
    objectPosition: 'object-center',
  },
  'rava-surmai': {
    src: '/src/assets/images/indian_rava_surmai_1796607165739.jpg',
    objectPosition: 'object-center',
  },
  'bombil-crunch': {
    src: '/src/assets/images/delicacy_sardines_1796606590364.jpg',
    objectPosition: 'object-center',
  },
  'malabar-crab-roast': {
    src: '/src/assets/images/indian_crab_ghee_roast_1796607166478.jpg',
    objectPosition: 'object-center',
  },
  'goan-prawn-curry': {
    src: '/src/assets/images/indian_goan_prawn_curry_1796607167197.jpg',
    objectPosition: 'object-center',
  },
  'garlic-mussels': {
    src: '/src/assets/images/delicacy_mussels_1796606592416.jpg',
    objectPosition: 'object-center',
  },
  'sunset-citrus-fizz': {
    src: '/src/assets/images/indian_coastal_coolers_1796607168447.jpg',
    objectPosition: 'object-center',
    cropHalf: 'left',
  },
  'electric-lagoon': {
    src: '/src/assets/images/indian_coastal_coolers_1796607168447.jpg',
    objectPosition: 'object-center',
    cropHalf: 'right',
  },
};

// Keeps the exact 3 reference delicacy studio shots in the "Our Production" carousel strip
const CAROUSEL_REFERENCE_PHOTO_MAP: Record<string, string> = {
  'rava-surmai': '/src/assets/images/delicacy_sardines_1796606590364.jpg',
  'garlic-mussels': '/src/assets/images/delicacy_mussels_1796606592416.jpg',
  'pomfret-tandoori': '/src/assets/images/delicacy_dorado_1796606591862.jpg',
};

const INDIAN_CULINARY_META: Record<string, IndianCulinaryMeta> = {
  'pomfret-tandoori': {
    region: 'Mumbai Charcoal Tandoor',
    pairing: 'Served with fresh pudina chutney, laccha pyaaz & gondhoraj lime',
    keyNotes: ['Kashmiri Red Chili', 'Kokum Glaze', 'Charcoal Smoke'],
  },
  'butter-garlic-prawns': {
    region: 'Colaba Coastal Grill',
    pairing: 'Served sizzling with roasted garlic butter & toasted pav',
    keyNotes: ['Jumbo Tiger Prawns', 'Tellicherry Pepper', 'Browned Butter'],
  },
  'yellowfin-crudo': {
    region: 'Versova Line-Caught',
    pairing: 'Chilled yuzu ponzu drizzle, pickled chili & crispy fried shallots',
    keyNotes: ['Sashimi Yellowfin', 'Yuzu Citrus', 'Crispy Shallots'],
  },
  'salmon-ceviche': {
    region: 'Bandra Raw Bar',
    pairing: 'Bright calamansi leche de tigre, avocado crema & fresh cilantro',
    keyNotes: ['Atlantic Salmon', 'Calamansi Cure', 'Passionfruit Glaze'],
  },
  'oyster-shooters': {
    region: 'Alibaug Rock Coast',
    pairing: 'Shucked on crushed ice with green chili mignonette & kairi granita',
    keyNotes: ['Wild Rock Oysters', 'Raw Mango', 'Green Chili'],
  },
  'lobster-thermidor': {
    region: 'Goan Coastal Grill',
    pairing: 'Basted with Kashmiri saffron-chili herb butter & charred lemon',
    keyNotes: ['Spiny Rock Lobster', 'Saffron Butter', 'Garlic Crumb'],
  },
  'crispy-calamari': {
    region: 'Malabar Pepper Fry',
    pairing: 'Tossed with crispy curry leaves, cracked pepper & smoked chili-lime dip',
    keyNotes: ['Tellicherry Pepper', 'Curry Leaves', 'Rice-Flour Crisp'],
  },
  'rava-surmai': {
    region: 'Konkan Malvani Tawa',
    pairing: 'Served hot with green coriander-mint chutney, onion rings & solkadhi',
    keyNotes: ['Kingfish Steaks', 'Spiced Rava Crust', 'Malvani Masala'],
  },
  'bombil-crunch': {
    region: 'Mumbai Dockside Fry',
    pairing: 'Crisp wild sea bass fillets with spiced fries & caper-lime tartar',
    keyNotes: ['Tempura Crisp', 'Wild Sea Bass', 'House Tartar'],
  },
  'malabar-crab-roast': {
    region: 'Mangalorean Cast-Iron Kadai',
    pairing: 'Best paired with neer dosa or flaky Malabar parotta & fried garlic',
    keyNotes: ['Byadgi Red Chili', 'Pure Desi Ghee', 'Roasted Methi'],
  },
  'goan-prawn-curry': {
    region: 'Goan Xitti Kodi',
    pairing: 'Served steaming with traditional Goan ukda red rice & green chilies',
    keyNotes: ['Fresh Coconut Milk', 'Konkan Kokum', 'Goan Red Rice'],
  },
  'garlic-mussels': {
    region: 'Kochi Coastal Pot',
    pairing: 'Steamed in aromatic ginger-lemongrass broth with toasted bread',
    keyNotes: ['Black-Shell Mussels', 'Lemongrass Broth', 'Kaffir Lime'],
  },
  'sunset-citrus-fizz': {
    region: 'Ratnagiri Alphonso Cooler',
    pairing: 'Chilled over pebble ice with charred rosemary & coastal ginger fizz',
    keyNotes: ['Alphonso Mango', 'Valencia Orange', 'Ginger Sparkle'],
  },
  'electric-lagoon': {
    region: 'Konkan Tender Coconut',
    pairing: 'Refreshing tender nariyal pani cooler with fresh lime & mint',
    keyNotes: ['Tender Coconut', 'Fresh Lime', 'Mint Sprig'],
  },
};

function getItemPhotoMeta(item: MenuItem): ItemPhotoMeta {
  return (
    ITEM_PHOTO_MAP[item.id] ?? {
      src: '/src/assets/images/delicacy_dorado_1796606591862.jpg',
      objectPosition: 'object-center',
    }
  );
}

function getCarouselPhoto(item: MenuItem): string {
  return CAROUSEL_REFERENCE_PHOTO_MAP[item.id] ?? getItemPhotoMeta(item).src;
}

function TomatoPhotoAccent() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.82 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto flex h-16 w-16 items-center justify-center"
    >
      <img
        src="/src/assets/images/accent_red_tomato_1796606593535.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="accent-cutout h-16 w-16 scale-110 object-contain transition-transform duration-300 hover:scale-125 hover:rotate-6"
      />
    </motion.div>
  );
}

function PrawnPhotoAccent() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.82 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto flex h-16 w-24 items-center justify-center"
    >
      <img
        src="/src/assets/images/accent_red_prawn_1796606593130.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="accent-cutout h-16 w-24 scale-115 object-contain transition-transform duration-300 hover:scale-125 hover:-rotate-6"
      />
    </motion.div>
  );
}

function LobsterPhotoAccent() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.82 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto flex h-16 w-24 items-center justify-center"
    >
      <img
        src="/src/assets/images/accent_red_lobster_1796606594772.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="accent-cutout h-16 w-24 scale-115 object-contain transition-transform duration-300 hover:scale-125 hover:rotate-3"
      />
    </motion.div>
  );
}

const FEATURED_RECIPE_PLATES = [
  {
    id: 'butter-garlic-prawns',
    scriptTitle: 'King prawns in Lemon juice',
    subtitle: 'Jumbo tiger prawns seared in roasted garlic butter, Tellicherry pepper, and bright lime.',
    image: '/src/assets/images/dish_king_prawns_1796605719370.jpg',
    alt: 'Overhead plate of grilled king prawns with fresh lemon wedges and parsley',
  },
  {
    id: 'salmon-ceviche',
    scriptTitle: 'Grilled Salmon Barbecue',
    subtitle: 'Char-kissed Norwegian salmon glazed in calamansi citrus, fresh herbs, and Indian coastal spice.',
    image: '/src/assets/images/dish_salmon_bbq_1796605721759.jpg',
    alt: 'Overhead dark plate of grilled salmon barbecue skewers with lime and herb dip',
  },
  {
    id: 'garlic-mussels',
    scriptTitle: 'Fregola marinara Paste',
    subtitle: 'Coastal mussels and plump prawns steeped in fragrant marinara, lemongrass, and herbs.',
    image: '/src/assets/images/dish_fregola_pasta_1796605721701.jpg',
    alt: 'Overhead bowl of seafood fregola marinara pasta with mussels and prawns',
  },
];

export function ReferenceStorefrontSections({
  items,
  cart,
  unavailableItemIds,
  settings,
  unlockedPhone,
  onUnlockDiscount,
  onAddToCart,
  onUpdateQuantity,
  onOpenCart,
  onOpenPos,
  onOpenTracker,
  onNavigateSection,
}: ReferenceStorefrontSectionsProps) {
  // Put the exact 3 reference delicacies first: [Sardines/Surmai, Mussels, Whole Dorado/Pomfret]
  const orderedDelicacies = useMemo(() => {
    const priorityIds = ['rava-surmai', 'garlic-mussels', 'pomfret-tandoori'];
    const head = priorityIds
      .map((id) => items.find((item) => item.id === id))
      .filter((item): item is MenuItem => Boolean(item));
    const tail = items.filter((item) => !priorityIds.includes(item.id));
    return [...head, ...tail];
  }, [items]);

  // Carousel state — default selected is Card 3 (pomfret-tandoori / silver dorado) with top-right lime checkmark like reference
  const [carouselStart, setCarouselStart] = useState(0);
  const [selectedDelicacyId, setSelectedDelicacyId] = useState<string>('pomfret-tandoori');

  // Full Fresh Catch menu filters & interactive Quick-View / Customizer modal
  const [activeCategory, setActiveCategory] = useState<'All' | MenuCategory>('All');
  const [activeSpiceFilter, setActiveSpiceFilter] = useState<'All' | SpiceLevel>('All');
  const [chefSpecialOnly, setChefSpecialOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [portion, setPortion] = useState<PortionSize>('Regular');
  const [spice, setSpice] = useState<SpiceLevel>('Coastal Spice');
  const [chefNote, setChefNote] = useState('');

  // Bottom 20% discount phone form
  const [bottomPhone, setBottomPhone] = useState(unlockedPhone ?? '');
  const [bottomError, setBottomError] = useState<string | null>(null);

  const carouselItems = useMemo(() => {
    const count = orderedDelicacies.length;
    if (count === 0) return [];
    return [0, 1, 2].map((offset) => orderedDelicacies[(carouselStart + offset) % count]);
  }, [orderedDelicacies, carouselStart]);

  const selectedDelicacy = useMemo(
    () =>
      orderedDelicacies.find((i) => i.id === selectedDelicacyId) ??
      carouselItems[2] ??
      orderedDelicacies[0],
    [orderedDelicacies, selectedDelicacyId, carouselItems]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (activeSpiceFilter !== 'All' && item.spiceLevel !== activeSpiceFilter) return false;
      if (chefSpecialOnly && !item.isChefSpecial) return false;
      if (q) {
        const culinary = INDIAN_CULINARY_META[item.id];
        const haystack = [
          item.name,
          item.shortcode,
          item.description,
          item.category,
          culinary?.region ?? '',
          culinary?.pairing ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeCategory, activeSpiceFilter, chefSpecialOnly, searchQuery]);

  const hasActiveFilters =
    activeCategory !== 'All' ||
    activeSpiceFilter !== 'All' ||
    chefSpecialOnly ||
    searchQuery.trim().length > 0;

  const getItemQuantity = (itemId: string) =>
    cart.filter((c) => c.itemId === itemId).reduce((sum, c) => sum + c.quantity, 0);

  const getDefaultKey = (item: MenuItem) => `${item.id}::Regular::${item.spiceLevel}`;

  const handleStepItem = (item: MenuItem, delta: number) => {
    if (unavailableItemIds.includes(item.id)) return;
    const defaultKey = getDefaultKey(item);
    const existing = cart.find((c) => c.key === defaultKey) ?? cart.find((c) => c.itemId === item.id);
    if (delta > 0) {
      if (existing) {
        onUpdateQuantity(existing.key, 1);
      } else {
        onAddToCart(item, 'Regular', item.spiceLevel);
      }
    } else if (existing) {
      onUpdateQuantity(existing.key, -1);
    }
  };

  const openCustomizer = (item: MenuItem) => {
    setCustomizingItem(item);
    setPortion('Regular');
    setSpice(item.spiceLevel);
    setChefNote('');
  };

  const handleConfirmCustomize = () => {
    if (!customizingItem) return;
    onAddToCart(customizingItem, portion, spice, chefNote.trim() || undefined);
    setCustomizingItem(null);
  };

  const handleBottomPhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    const digits = bottomPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setBottomError('Please enter a valid 10-digit WhatsApp number.');
      return;
    }
    setBottomError(null);
    onUnlockDiscount(bottomPhone.trim());
  };

  const directWhatsAppUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.restaurantName}! I'd like to order fresh Indian coastal fish for 1-hour delivery${unlockedPhone ? ` (Phone: ${unlockedPhone}, 20% FISH20 unlocked)` : ''}.`
  );

  const selectedQty = selectedDelicacy ? getItemQuantity(selectedDelicacy.id) : 0;
  const selectedSoldOut = selectedDelicacy ? unavailableItemIds.includes(selectedDelicacy.id) : false;
  const selectedCulinary = selectedDelicacy ? INDIAN_CULINARY_META[selectedDelicacy.id] : undefined;

  const modalPhotoMeta = customizingItem ? getItemPhotoMeta(customizingItem) : null;
  const modalCulinary = customizingItem ? INDIAN_CULINARY_META[customizingItem.id] : null;

  return (
    <>
      {/* =================================================================== */}
      {/* SECTION 2: WHAT CAN YOU COOK WITH OUR DELICACIES? (3 ROUND PLATES)  */}
      {/* =================================================================== */}
      <section id="recipes" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
          <TomatoPhotoAccent />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className="mt-2 font-script text-[40px] sm:text-[52px] leading-[1.12] text-white">
              What can You cook with Our delicacies?
            </h2>

            <p className="mt-2 text-xs sm:text-sm text-zinc-400">
              <span className="font-semibold text-[#84CC16]">The best recipes</span> are collected for you
            </p>
          </motion.div>

          {/* 3 Circular Overhead Culinary Plates with Staggered Scroll Entrance & Quick-View Hover */}
          <div className="mt-12 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8 lg:gap-12">
            {FEATURED_RECIPE_PLATES.map((plate, index) => {
              const menuItem = items.find((m) => m.id === plate.id);
              const qty = menuItem ? getItemQuantity(menuItem.id) : 0;
              const isSoldOut = menuItem ? unavailableItemIds.includes(menuItem.id) : false;

              return (
                <motion.article
                  key={plate.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{
                    duration: 0.55,
                    delay: index * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group flex flex-col items-center text-center"
                >
                  <button
                    type="button"
                    onClick={() => menuItem && openCustomizer(menuItem)}
                    aria-label={`Inspect ${plate.scriptTitle} recipe and dish details`}
                    className="plate-hover-ring relative h-56 w-56 sm:h-60 sm:w-60 overflow-hidden rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16]"
                  >
                    <img
                      src={plate.image}
                      alt={plate.alt}
                      referrerPolicy="no-referrer"
                      className="photo-vignette-circle h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                    />
                    <span className="pointer-events-none absolute inset-0 flex items-end justify-center pb-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#84CC16]/60 bg-[#090A0C]/88 px-3.5 py-1 text-[11px] font-semibold text-[#A3E635] backdrop-blur-md shadow-lg">
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Recipe &amp; Order</span>
                      </span>
                    </span>
                    {qty > 0 && (
                      <motion.span
                        key={qty}
                        initial={{ scale: 0.6 }}
                        animate={{ scale: 1 }}
                        className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full bg-[#84CC16] font-mono text-xs font-extrabold text-[#090A0C] shadow-lg"
                      >
                        {qty}
                      </motion.span>
                    )}
                  </button>

                  <h3 className="mt-5 font-script text-[28px] sm:text-[31px] leading-tight text-white transition-colors duration-200 group-hover:text-[#A3E635]">
                    {plate.scriptTitle}
                  </h3>

                  <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-zinc-400">
                    {plate.subtitle}
                  </p>

                  {menuItem && (
                    <p className="mt-2 font-mono tabular-nums text-xs font-semibold text-zinc-300">
                      {formatINR(menuItem.price)} · {menuItem.weightLabel}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-4">
                    <button
                      type="button"
                      disabled={!menuItem || isSoldOut}
                      onClick={() => menuItem && handleStepItem(menuItem, 1)}
                      className={`text-xs font-semibold tracking-wide underline decoration-[#84CC16] decoration-2 underline-offset-4 transition-all duration-200 hover:translate-y-[-1px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        qty > 0
                          ? 'text-[#A3E635]'
                          : 'text-[#84CC16] hover:text-[#A3E635]'
                      }`}
                    >
                      {isSoldOut ? 'Sold Out' : qty > 0 ? `Added (${qty}) · +1` : 'Test it'}
                    </button>

                    {menuItem && !isSoldOut && (
                      <button
                        type="button"
                        onClick={() => openCustomizer(menuItem)}
                        className="text-[11px] font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
                      >
                        View Recipe
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 3: OUR PRODUCTION + INTERACTIVE 3-PHOTO DELICACY CAROUSEL   */}
      {/* =================================================================== */}
      <section id="fish" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <PrawnPhotoAccent />
            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 font-script text-[42px] sm:text-[54px] leading-tight text-white"
            >
              Our Production
            </motion.h2>
          </div>

          {/* Centerpiece Overhead Whole Silver Fish on Cast-Iron Pan */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto mt-6 max-w-3xl"
          >
            <div className="group relative overflow-hidden">
              <img
                src="/src/assets/images/production_whole_fish_1796605722315.jpg"
                alt="Fresh whole silver sea bream on cast-iron grill pan with lemon, rosemary and olive oil"
                referrerPolicy="no-referrer"
                className="photo-vignette-wide mx-auto w-full h-auto object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </motion.div>

          {/* Exact Reference 3-Card Real-Photo Delicacy Carousel with Checkmark & - / + Steppers */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-3xl"
          >
            <div className="flex items-center justify-center gap-3 sm:gap-5">
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                aria-label="Previous seafood delicacies"
                onClick={() =>
                  setCarouselStart(
                    (prev) => (prev - 1 + orderedDelicacies.length) % orderedDelicacies.length
                  )
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#101215]/80 text-zinc-300 transition-colors hover:border-[#84CC16] hover:text-[#A3E635] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </motion.button>

              <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
                {carouselItems.map((item) => {
                  const isSelected = selectedDelicacy?.id === item.id;
                  const qty = getItemQuantity(item.id);
                  const isSoldOut = unavailableItemIds.includes(item.id);

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      transition={{ duration: 0.25 }}
                      className="flex flex-col items-center"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDelicacyId(item.id)}
                        onMouseMove={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
                          e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
                        }}
                        aria-label={`Select ${item.name}`}
                        className={`neon-card relative flex h-36 w-full flex-col items-center justify-center overflow-visible rounded-2xl border p-2.5 cursor-pointer ${
                          isSelected
                            ? 'border-white/55 bg-[#0A0B0D]/95 shadow-[0_0_26px_rgba(132,204,22,0.18)]'
                            : 'border-white/20 bg-[#0A0B0D]/80 hover:border-white/40'
                        }`}
                      >
                        {/* Top-right bright lime checkmark badge matching reference Card 3 */}
                        {(isSelected || qty > 0) && (
                          <motion.span
                            key={`${item.id}-${qty}`}
                            initial={{ scale: 0.7 }}
                            animate={{ scale: 1 }}
                            aria-hidden="true"
                            className="absolute -right-2 -top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#84CC16] text-[#090A0C] shadow-[0_0_12px_rgba(132,204,22,0.7)]"
                          >
                            {qty > 0 ? (
                              <span className="font-mono text-[11px] font-extrabold">{qty}</span>
                            ) : (
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            )}
                          </motion.span>
                        )}

                        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl">
                          <img
                            src={getCarouselPhoto(item)}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="studio-blend h-full w-full scale-105 object-contain p-1 transition-transform duration-300 hover:scale-115"
                          />
                        </div>

                        {isSoldOut && (
                          <span className="absolute bottom-2 rounded bg-black/80 px-2 py-0.5 text-[10px] font-bold text-rose-400">
                            Sold Out
                          </span>
                        )}
                      </button>

                      <p
                        className={`mt-3 text-center text-xs font-medium line-clamp-1 transition-colors ${
                          isSelected ? 'text-white font-semibold' : 'text-zinc-400'
                        }`}
                      >
                        {item.name}
                      </p>
                      <p className="mt-0.5 font-mono tabular-nums text-[11px] text-[#84CC16]">
                        {formatINR(item.price)}
                      </p>
                    </motion.div>
                  );
                })}
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                aria-label="Next seafood delicacies"
                onClick={() =>
                  setCarouselStart((prev) => (prev + 1) % orderedDelicacies.length)
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#101215]/80 text-zinc-300 transition-colors hover:border-[#84CC16] hover:text-[#A3E635] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </motion.button>
            </div>

            {/* Centered Signature - / + Stepper Bar + Live Indian Coastal Catch Detail Strip */}
            {selectedDelicacy && (
              <div className="mt-5 flex flex-col items-center gap-3">
                <div className="flex items-center justify-center gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    disabled={selectedQty === 0}
                    onClick={() => handleStepItem(selectedDelicacy, -1)}
                    aria-label={`Remove one ${selectedDelicacy.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#101215] text-white transition-colors hover:border-white/60 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </motion.button>

                  {selectedQty > 0 && (
                    <motion.span
                      key={selectedQty}
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      className="min-w-6 text-center font-mono tabular-nums text-sm font-bold text-white"
                    >
                      {selectedQty}
                    </motion.span>
                  )}

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    disabled={selectedSoldOut}
                    onClick={() => handleStepItem(selectedDelicacy, 1)}
                    aria-label={`Add one ${selectedDelicacy.name} to bag`}
                    className="lime-pill-btn flex h-9 w-9 items-center justify-center rounded-full text-[#090A0C] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Plus className="h-4 w-4 stroke-[2.8]" />
                  </motion.button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedDelicacy.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-2xl border border-white/10 bg-[#101215]/85 px-4 py-2.5 text-xs text-zinc-400"
                  >
                    <span className="font-semibold text-zinc-100">{selectedDelicacy.name}</span>
                    {selectedCulinary && (
                      <span className="text-[#A3E635]">{selectedCulinary.region}</span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-zinc-500" />
                      <span>{selectedDelicacy.prepMinutes} min</span>
                    </span>
                    <span>{selectedDelicacy.spiceLevel}</span>
                    {!selectedSoldOut && (
                      <button
                        type="button"
                        onClick={() => openCustomizer(selectedDelicacy)}
                        className="font-semibold text-[#84CC16] underline decoration-[#84CC16]/70 underline-offset-4 hover:text-[#A3E635] cursor-pointer"
                      >
                        Customize spice &amp; size
                      </button>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </motion.div>

          {/* Complete 14-Item Authentic Indian Coastal Seafood Catalog */}
          <div id="seafood-menu" className="mt-16 border-t border-white/[0.08] pt-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#84CC16]">
                  Fresh Indian Coastal Kitchen
                </p>
                <h3 className="mt-1 font-script text-[34px] sm:text-[42px] leading-tight text-white">
                  Today&apos;s Catch &amp; Signature Dishes
                </h3>
              </div>
              <p className="text-xs text-zinc-400">
                Showing <span className="font-mono font-bold text-white">{filteredItems.length}</span> of{' '}
                <span className="font-mono">{items.length}</span> dishes · Click any dish to inspect masala &amp; spice
              </p>
            </motion.div>

            {/* Primary Category Tabs + Live Search */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="Seafood Menu Categories"
                className="flex items-center gap-1.5 overflow-x-auto pb-1"
              >
                {(['All', ...MENU_CATEGORIES] as const).map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                        active
                          ? 'bg-[#84CC16] text-[#090A0C] font-bold shadow-[0_0_16px_rgba(132,204,22,0.34)]'
                          : 'border border-white/12 bg-[#111316]/85 text-zinc-300 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      {cat === 'All' ? `All Catch (${items.length})` : cat}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-68 shrink-0">
                <label htmlFor="menu-search" className="sr-only">
                  Search fresh seafood dishes
                </label>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="menu-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pomfret, surmai, crab, F01..."
                  className="w-full rounded-full border border-white/15 bg-[#111316] py-2 pl-10 pr-4 text-xs text-white placeholder:text-zinc-500 transition-colors focus:border-[#84CC16] focus:outline-none"
                />
              </div>
            </div>

            {/* Interactive Indian Spice Heat & Chef's Catch Filter Strip */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.06] pb-4">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by Indian spice heat">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mr-1">
                  <Flame className="h-3.5 w-3.5 text-[#84CC16]" />
                  <span>Spice Heat:</span>
                </span>
                {(['All', ...SPICE_OPTIONS] as const).map((lvl) => {
                  const active = activeSpiceFilter === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveSpiceFilter(lvl)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
                        active
                          ? 'border border-[#84CC16] bg-[#84CC16]/18 text-[#A3E635]'
                          : 'border border-white/10 bg-[#0E1013] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                      }`}
                    >
                      {lvl === 'All' ? 'All Heat' : lvl}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-pressed={chefSpecialOnly}
                  onClick={() => setChefSpecialOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
                    chefSpecialOnly
                      ? 'border-[#84CC16] bg-[#84CC16] text-[#090A0C]'
                      : 'border-white/12 bg-[#0E1013] text-zinc-300 hover:border-[#84CC16]/50 hover:text-[#A3E635]'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Chef&apos;s Special</span>
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('All');
                      setActiveSpiceFilter('All');
                      setChefSpecialOnly(false);
                      setSearchQuery('');
                    }}
                    className="text-[11px] font-semibold text-zinc-400 underline underline-offset-4 hover:text-white cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-white/10 bg-[#111316]/80 py-12 text-center">
                <p className="text-sm font-semibold text-white">No fresh catch matches those filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All');
                    setActiveSpiceFilter('All');
                    setChefSpecialOnly(false);
                  }}
                  className="mt-3 text-xs font-semibold text-[#84CC16] underline underline-offset-4 cursor-pointer"
                >
                  Show all 14 coastal dishes
                </button>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item, idx) => {
                  const qty = getItemQuantity(item.id);
                  const isSoldOut = unavailableItemIds.includes(item.id);
                  const photo = getItemPhotoMeta(item);
                  const culinary = INDIAN_CULINARY_META[item.id];

                  return (
                    <motion.article
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{
                        duration: 0.42,
                        delay: Math.min((idx % 3) * 0.06, 0.18),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
                        e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
                      }}
                      className={`neon-card group flex flex-col justify-between overflow-hidden rounded-2xl border ${
                        isSoldOut
                          ? 'border-white/8 bg-[#0E1013]/75 opacity-60'
                          : qty > 0
                            ? 'border-[#84CC16]/65 bg-[#111510]'
                            : 'border-white/10 bg-[#0E1013]/92 hover:border-[#84CC16]/45'
                      }`}
                    >
                      {/* Full-bleed Authentic Indian Dish Photo Header */}
                      <div>
                        <button
                          type="button"
                          onClick={() => openCustomizer(item)}
                          aria-label={`Inspect ${item.name} details and customize`}
                          className="relative block h-44 w-full overflow-hidden bg-black text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#84CC16]"
                        >
                          <div className="h-full w-full overflow-hidden transition-transform duration-500 ease-out group-hover:scale-110">
                            <img
                              src={photo.src}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className={
                                photo.cropHalf === 'left'
                                  ? 'h-full w-[200%] max-w-none object-cover object-center translate-x-0'
                                  : photo.cropHalf === 'right'
                                    ? 'h-full w-[200%] max-w-none object-cover object-center -translate-x-1/2'
                                    : `h-full w-full object-cover ${photo.objectPosition ?? 'object-center'}`
                              }
                            />
                          </div>
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1013] via-black/15 to-transparent"
                          />

                          {/* Top-left Shortcode & Regional Indian Style */}
                          <div className="absolute left-3 top-3 flex items-center gap-1.5">
                            <span className="rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-[#A3E635] backdrop-blur-md border border-[#84CC16]/35">
                              {item.shortcode}
                            </span>
                            {culinary && (
                              <span className="rounded-md bg-black/72 px-2 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-md border border-white/10">
                                {culinary.region}
                              </span>
                            )}
                          </div>

                          {/* Top-right Chef's Special or Cart Count */}
                          {qty > 0 ? (
                            <motion.span
                              key={qty}
                              initial={{ scale: 0.7 }}
                              animate={{ scale: 1 }}
                              className="absolute right-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#84CC16] px-1.5 font-mono text-[11px] font-extrabold text-[#090A0C] shadow-lg"
                            >
                              {qty}
                            </motion.span>
                          ) : item.isChefSpecial ? (
                            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-black/78 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-md border border-amber-400/30">
                              <Sparkles className="h-2.5 w-2.5" />
                              <span>Chef&apos;s Pick</span>
                            </span>
                          ) : null}

                          {/* Subtle Hover Quick-Inspect Prompt */}
                          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/80 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 border border-white/15 backdrop-blur-md">
                            <Eye className="h-3 w-3 text-[#A3E635]" />
                            <span>Quick View</span>
                          </span>
                        </button>

                        {/* Dish Body Copy */}
                        <div className="px-4 pt-3.5 pb-2">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                            <span>{item.weightLabel}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-zinc-500" />
                              <span>{item.prepMinutes} mins</span>
                            </span>
                          </div>

                          <h4 className="mt-1 text-[15px] font-bold text-white leading-snug transition-colors duration-200 group-hover:text-[#A3E635]">
                            {item.name}
                          </h4>

                          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      {/* Price & Interactive Stepper Footer */}
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3">
                        <div className="flex flex-col">
                          <span className="font-mono tabular-nums text-base font-extrabold text-white">
                            {formatINR(item.price)}
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${
                              item.spiceLevel === 'Fiery Neon'
                                ? 'text-orange-400'
                                : item.spiceLevel === 'Coastal Spice'
                                  ? 'text-amber-300'
                                  : 'text-zinc-400'
                            }`}
                          >
                            {item.spiceLevel}
                          </span>
                        </div>

                        {isSoldOut ? (
                          <span className="text-xs font-bold text-rose-400">Sold Out Today</span>
                        ) : qty > 0 ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openCustomizer(item)}
                              aria-label={`Customize ${item.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-zinc-400 transition-colors hover:border-white/40 hover:text-white cursor-pointer"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStepItem(item, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#0A0C0E] text-white transition-colors hover:border-white/50 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-5 text-center font-mono tabular-nums text-xs font-bold text-[#A3E635]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStepItem(item, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#84CC16] text-[#090A0C] transition-transform hover:scale-105 hover:bg-[#A3E635] cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5 stroke-[2.8]" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openCustomizer(item)}
                              aria-label={`Customize ${item.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-zinc-400 transition-colors hover:border-white/40 hover:text-white cursor-pointer"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                            </button>
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.04 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleStepItem(item, 1)}
                              aria-label={`Add ${item.name} to bag`}
                              className="rounded-full border border-[#84CC16]/60 bg-[#84CC16]/12 px-3.5 py-1.5 text-xs font-bold text-[#A3E635] hover:bg-[#84CC16] hover:text-[#090A0C] transition-colors cursor-pointer"
                            >
                              + Add
                            </motion.button>
                          </div>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 4: ABOUT COMPANY (SALMON BOARD + GREEN QUOTE + STORY)       */}
      {/* =================================================================== */}
      <section id="about" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <LobsterPhotoAccent />
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="mt-2 font-script text-[42px] sm:text-[54px] leading-tight text-white">
                About Company
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-zinc-400">
                <span className="font-semibold text-[#84CC16]">We provide</span> the best taste, quality and fast delivery
              </p>
            </motion.div>
          </div>

          <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Overhead Salmon Steaks on Dark Rustic Wood Board */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex justify-center"
            >
              <div className="group relative w-full max-w-[440px]">
                <img
                  src="/src/assets/images/about_salmon_board_1796605722025.jpg"
                  alt="Fresh Norwegian salmon steaks on dark rustic wooden board with basil, cherry tomatoes and lemons"
                  referrerPolicy="no-referrer"
                  className="photo-vignette w-full h-auto object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                />
              </div>
            </motion.div>

            {/* Right: Oversized Lime Quote Mark + Crisp Indian Coastal Story + Petpooja POS Link */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-5 text-left max-w-xl mx-auto lg:mx-0"
            >
              <div aria-hidden="true" className="flex items-center gap-1.5">
                <svg viewBox="0 0 44 32" className="h-7 w-9 text-[#84CC16]" fill="currentColor">
                  <path d="M12.2 0C5.5 0 0 5.4 0 12.1c0 6.1 4.6 11.1 10.5 11.8-.8 3.1-3.1 5.6-6.2 6.8l1.6 1.3C14 29.8 19.6 22.7 19.6 13.4 19.6 5.6 16.5 0 12.2 0zm23.6 0C29.1 0 23.6 5.4 23.6 12.1c0 6.1 4.6 11.1 10.5 11.8-.8 3.1-3.1 5.6-6.2 6.8l1.6 1.3c8.1-2.2 13.7-9.3 13.7-18.6C43.2 5.6 40.1 0 35.8 0z" />
                </svg>
              </div>

              <p className="text-sm sm:text-[15px] font-semibold italic leading-relaxed text-white">
                Every dawn our boats dock at Sassoon &amp; Versova with wild silver pomfret,
                king surmai, mud crab, and jumbo tiger prawns straight for our coastal slate kitchen.
              </p>

              <p className="text-xs sm:text-[13px] leading-7 text-zinc-400">
                At {settings.restaurantName}, we blend authentic Malvani, Goan, and Mangalorean
                coastal craft with a zero-middleman dining experience: whether you order fresh
                delicacies straight to your doorstep in 1 hour via WhatsApp or dine at our Bandra
                Oyster Bar, every order runs live through our Petpooja-style POS, Captain Table
                Service, and Kitchen Display System with instant GST thermal billing.
              </p>

              <p className="text-xs sm:text-[13px] font-semibold italic leading-relaxed text-zinc-200">
                Authentic Indian coastal spice, transparent GST billing, and 1-hour cold-chain WhatsApp delivery.
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <button
                  type="button"
                  onClick={onOpenPos}
                  className="text-xs sm:text-[13px] font-semibold text-[#84CC16] underline decoration-[#84CC16] decoration-2 underline-offset-4 hover:text-[#A3E635] transition-colors cursor-pointer"
                >
                  Open Petpooja POS
                </button>

                <button
                  type="button"
                  onClick={onOpenTracker}
                  className="text-xs sm:text-[13px] font-medium text-zinc-300 underline decoration-white/30 underline-offset-4 hover:text-white transition-colors cursor-pointer"
                >
                  Track Delivery Bill
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 5: BOTTOM 20% DISCOUNT PHONE FORM & MINIMAL FOOTER          */}
      {/* =================================================================== */}
      <section id="contact" className="relative pt-16 pb-20 sm:pt-24 sm:pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <TomatoPhotoAccent />

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="mt-2 font-script text-[42px] sm:text-[54px] leading-[1.1] text-white">
              Leave your Phone number and
              <br />
              get a 20% Discount
            </h2>

            <p className="mt-3 text-xs sm:text-sm text-zinc-400">
              We will deliver the fish <span className="font-semibold text-[#84CC16]">in 1 hour!</span>
            </p>
          </motion.div>

          <form
            onSubmit={handleBottomPhoneSubmit}
            noValidate
            className="relative mx-auto mt-9 max-w-[430px] space-y-2.5"
          >
            {/* Reference-style prawn garnish peeking cleanly beside the left edge of the white phone pill */}
            <img
              src="/src/assets/images/accent_red_prawn_1796606593130.jpg"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="accent-cutout pointer-events-none hidden sm:block absolute -left-20 -top-6 h-24 w-28 -rotate-12 object-contain"
            />

            <div className="relative z-10 flex items-center rounded-full bg-white p-1 pl-5 shadow-[0_14px_40px_rgba(0,0,0,0.75)] ring-1 ring-white/20 transition-all duration-200 hover:shadow-[0_16px_46px_rgba(132,204,22,0.18)] focus-within:ring-2 focus-within:ring-[#84CC16]">
              <label htmlFor="footer-phone-input" className="sr-only">
                Your Phone Number for 20% Discount
              </label>
              <input
                id="footer-phone-input"
                type="tel"
                value={bottomPhone}
                onChange={(e) => {
                  setBottomPhone(e.target.value);
                  if (bottomError) setBottomError(null);
                }}
                placeholder="Your Phone Number"
                className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 text-xs sm:text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
              <motion.button
                type="submit"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="neon-btn-sheen lime-pill-btn shrink-0 rounded-full px-8 py-2.5 text-xs sm:text-sm font-bold text-white tracking-wide cursor-pointer"
              >
                Send
              </motion.button>
            </div>

            {bottomError && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {bottomError}
              </p>
            )}

            {unlockedPhone && !bottomError && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#A3E635]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>20% Discount (FISH20) active for {unlockedPhone}</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="font-semibold text-white underline decoration-[#84CC16] underline-offset-4 hover:text-[#A3E635] cursor-pointer"
                >
                  Open Order Bag
                </button>
              </motion.div>
            )}
          </form>

          {/* Reference Minimal Footer Links + Circular Social/WhatsApp Icons */}
          <footer className="mt-16 border-t border-white/[0.06] pt-10">
            <nav
              aria-label="Footer Navigation"
              className="flex flex-wrap items-center justify-center gap-7 text-xs font-medium text-zinc-400"
            >
              <button
                type="button"
                onClick={() => onNavigateSection('main')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Main
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('fish')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Fish
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('about')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('contact')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={onOpenPos}
                className="text-[#84CC16] hover:text-[#A3E635] transition-colors cursor-pointer"
              >
                Petpooja POS
              </button>
            </nav>

            <div className="mt-6 flex items-center justify-center gap-3">
              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Order via WhatsApp"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#090A0C] transition-all duration-200 hover:scale-115 hover:bg-[#84CC16]"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href={`tel:+${settings.whatsappNumber.replace(/\D/g, '')}`}
                aria-label="Call Fish Bar"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#090A0C] transition-all duration-200 hover:scale-115 hover:bg-[#84CC16]"
              >
                <Phone className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={onOpenTracker}
                aria-label="Track Delivery Bill"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#090A0C] transition-all duration-200 hover:scale-115 hover:bg-[#84CC16] cursor-pointer"
              >
                <ReceiptText className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-6 text-[11px] text-zinc-500">
              {settings.restaurantName} · {settings.storeAddress} ·{' '}
              <span className="font-mono">GSTIN: {settings.gstin}</span>
            </p>
          </footer>
        </div>
      </section>

      {/* =================================================================== */}
      {/* INTERACTIVE RECIPE & DISH QUICK-VIEW + CUSTOMIZATION MODAL          */}
      {/* =================================================================== */}
      <AnimatePresence>
        {customizingItem && modalPhotoMeta && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm overflow-y-auto"
            onClick={() => setCustomizingItem(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="customize-dialog-title"
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#84CC16]/45 bg-[#101216] shadow-[0_28px_80px_rgba(0,0,0,0.9)]"
            >
              {/* Dish Hero Photograph Banner */}
              <div className="relative h-52 w-full overflow-hidden bg-black">
                <img
                  src={modalPhotoMeta.src}
                  alt={customizingItem.name}
                  referrerPolicy="no-referrer"
                  className={
                    modalPhotoMeta.cropHalf === 'left'
                      ? 'h-full w-[200%] max-w-none object-cover object-center translate-x-0'
                      : modalPhotoMeta.cropHalf === 'right'
                        ? 'h-full w-[200%] max-w-none object-cover object-center -translate-x-1/2'
                        : `h-full w-full object-cover ${modalPhotoMeta.objectPosition ?? 'object-center'}`
                  }
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101216] via-black/25 to-black/30"
                />

                <button
                  type="button"
                  onClick={() => setCustomizingItem(null)}
                  aria-label="Close dish quick-view modal"
                  className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-zinc-200 backdrop-blur-md transition-colors hover:bg-[#84CC16] hover:text-[#090A0C] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="absolute bottom-3.5 left-5 right-5 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-bold text-[#A3E635]">
                      {customizingItem.shortcode} · {modalCulinary?.region ?? customizingItem.category}
                    </p>
                    <h3
                      id="customize-dialog-title"
                      className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-white"
                    >
                      {customizingItem.name}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 border border-white/10">
                    {customizingItem.prepMinutes} mins · {customizingItem.weightLabel}
                  </span>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-300">
                  {customizingItem.description}
                </p>

                {/* Authentic Indian Coastal Chef Notes & Pairing */}
                {modalCulinary && (
                  <div className="rounded-xl border border-white/10 bg-[#0A0C0E] p-3.5 space-y-2">
                    <div className="flex items-start gap-2 text-xs text-zinc-300">
                      <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 text-[#84CC16] mt-0.5" />
                      <span>{modalCulinary.pairing}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {modalCulinary.keyNotes.map((note) => (
                        <span
                          key={note}
                          className="rounded-md border border-[#84CC16]/25 bg-[#84CC16]/10 px-2 py-0.5 text-[10px] font-semibold text-[#A3E635]"
                        >
                          {note}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-zinc-300">Portion Size</p>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {(['Regular', 'Jumbo'] as PortionSize[]).map((size) => {
                      const active = portion === size;
                      const price =
                        size === 'Jumbo'
                          ? customizingItem.price + customizingItem.jumboDelta
                          : customizingItem.price;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setPortion(size)}
                          className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#84CC16] bg-[#84CC16]/15 text-white'
                              : 'border-white/10 bg-[#0A0C0E] text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          <p className="text-xs font-bold">{size}</p>
                          <p className="mt-0.5 font-mono tabular-nums text-xs text-[#A3E635]">
                            {formatINR(price)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-zinc-300">Indian Spice Level</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {SPICE_OPTIONS.map((lvl) => {
                      const active = spice === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setSpice(lvl)}
                          className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'border-[#84CC16] bg-[#84CC16]/15 text-[#A3E635]'
                              : 'border-white/10 bg-[#0A0C0E] text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="chef-note-input" className="block text-xs font-semibold text-zinc-300">
                    Kitchen / KOT Instruction (optional)
                  </label>
                  <input
                    id="chef-note-input"
                    type="text"
                    value={chefNote}
                    onChange={(e) => setChefNote(e.target.value)}
                    placeholder="e.g. Extra pudina chutney, less oil, boneless cut"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0A0C0E] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#84CC16] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                  <div>
                    <p className="text-xs text-zinc-400">Dish Total</p>
                    <p className="font-mono tabular-nums text-lg font-extrabold text-white">
                      {formatINR(
                        portion === 'Jumbo'
                          ? customizingItem.price + customizingItem.jumboDelta
                          : customizingItem.price
                      )}
                    </p>
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleConfirmCustomize}
                    className="neon-btn-sheen lime-pill-btn rounded-full px-6 py-2.5 text-sm font-bold text-[#090A0C] cursor-pointer"
                  >
                    Add to WhatsApp Bag
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
