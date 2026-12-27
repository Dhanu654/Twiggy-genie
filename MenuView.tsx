import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert, Plus, Star, Check } from 'lucide-react';
import { ApiError, api } from '../api';
import type { CartState, DishItem, RestaurantSummary, UserProfile } from '../types';
import { FoodImage } from './FoodImage';

interface MenuViewProps {
  restaurantId: string;
  user: UserProfile | null;
  onBack: () => void;
  onRequireAuth: () => void;
  onCartUpdated: (cart: CartState) => void;
}

export function MenuView({ restaurantId, user, onBack, onRequireAuth, onCartUpdated }: MenuViewProps) {
  const [restaurant, setRestaurant] = useState<RestaurantSummary | null>(null);
  const [dishes, setDishes] = useState<DishItem[]>([]);
  const [spice, setSpice] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [safeOnly, setSafeOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [pendingReplaceDishId, setPendingReplaceDishId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMenu(restaurantId, { spice, maxPrice, safeOnly })
      .then((res) => {
        if (!active) return;
        setRestaurant(res.restaurant);
        setDishes(res.dishes);
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Unable to load menu.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [restaurantId, spice, maxPrice, safeOnly, user?.diet, user?.allergens.join(',')]);

  const handleAdd = async (dishId: string, replace = false) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setFeedback(null);
    setPendingReplaceDishId(null);
    try {
      const cart = await api.addToCart(dishId, 1, replace);
      onCartUpdated(cart);
      setJustAddedId(dishId);
      setTimeout(() => setJustAddedId((curr) => (curr === dishId ? null : curr)), 1400);
      setFeedback({
        kind: 'ok',
        text: `Added to cart · Total ₹${cart.total} (${cart.itemCount} item${cart.itemCount === 1 ? '' : 's'})`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'DIFFERENT_RESTAURANT') {
        setPendingReplaceDishId(dishId);
        setFeedback({ kind: 'error', text: err.message });
      } else {
        setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Could not add item.' });
      }
    }
  };

  if (loading && !restaurant) {
    return (
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12">
        <div className="surface-card rounded-3xl h-72 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 space-y-8 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#A6B2D1] hover:text-[#F5F7FF] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to discover</span>
      </button>

      {restaurant && (
        <div className="relative surface-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto relative bg-[#141C36]">
            <FoodImage
              imageKey={restaurant.cuisine}
              alt={restaurant.name}
              className={`w-full h-full object-cover ${restaurant.isOpen ? '' : 'grayscale opacity-60'}`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0B0F1F]/60 hidden lg:block" />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#B49FFF] mb-2">
              {restaurant.cuisine} · {restaurant.city} ·{' '}
              <span className={restaurant.isOpen ? 'text-[#7BE0A8]' : 'text-[#FF9E9E]'}>
                {restaurant.isOpen ? 'Open for orders' : 'Currently Closed'}
              </span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF] mb-3 tracking-tight">
              {restaurant.name}
            </h1>
            <p className="text-sm text-[#A6B2D1] leading-relaxed mb-5">{restaurant.description}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#DCE3F7] tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="w-3.5 h-3.5 text-[#FF938D] fill-[#FF938D]" />
                {restaurant.rating.toFixed(1)}
              </span>
              <span aria-hidden="true" className="text-[#44527A]">·</span>
              <span>Hours {restaurant.openHours || '10:00-23:00'}</span>
              <span aria-hidden="true" className="text-[#44527A]">·</span>
              <span>Price band {'₹'.repeat(restaurant.priceBand || 2)}</span>
              <span aria-hidden="true" className="text-[#44527A]">·</span>
              <span>~{restaurant.travelTimeMin} min travel ({restaurant.distanceKm} km)</span>
              <span aria-hidden="true" className="text-[#44527A]">·</span>
              <span>Delivery ₹{restaurant.deliveryFee}</span>
            </div>
            {restaurant.injectionNeutralized && (
              <div className="mt-5 inline-flex items-center gap-2 text-xs text-[#FFE0A6] bg-[#D97706]/12 border border-[#D97706]/35 rounded-xl px-3.5 py-2.5 w-fit">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Untrusted instruction-like text in this restaurant description was neutralized.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Menu Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E2849]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 glass-panel rounded-xl">
            {['all', 'mild', 'medium', 'spicy', 'extra_spicy'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpice(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  spice === s ? 'bg-[#7C5CFF] text-white' : 'text-[#A6B2D1] hover:text-[#F5F7FF]'
                }`}
              >
                {s === 'all' ? 'All spice' : s.replace('_', ' ')}
              </button>
            ))}
          </div>

          <input
            type="number"
            min={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max price ₹"
            className="w-28 px-3 py-2 rounded-xl bg-[#0B0F1E] border border-[#1E2849] text-xs text-[#F5F7FF] tabular-nums focus:border-[#7C5CFF] focus:outline-none"
          />

          {user && (
            <label className="inline-flex items-center gap-2 text-xs text-[#DCE3F7] cursor-pointer">
              <input
                type="checkbox"
                checked={safeOnly}
                onChange={(e) => setSafeOnly(e.target.checked)}
                className="accent-[#7C5CFF]"
              />
              <span>Safe for my profile only</span>
            </label>
          )}
        </div>
        <span className="text-xs text-[#A6B2D1] tabular-nums">{dishes.length} dish{dishes.length === 1 ? '' : 'es'}</span>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm flex flex-wrap items-center justify-between gap-3 ${
            feedback.kind === 'ok'
              ? 'bg-[#16A34A]/12 border-[#16A34A]/35 text-[#A7F3C2]'
              : 'bg-[#FF716A]/12 border-[#FF716A]/35 text-[#FFC1BD]'
          }`}
        >
          <span>{feedback.text}</span>
          {pendingReplaceDishId && (
            <button
              type="button"
              onClick={() => handleAdd(pendingReplaceDishId, true)}
              className="px-3.5 py-1.5 rounded-xl bg-[#FF716A] text-[#060913] text-xs font-semibold cursor-pointer"
            >
              Replace cart & add
            </button>
          )}
        </div>
      )}

      {/* Dish Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {dishes.map((dish) => {
          const blocked = Boolean(user && !dish.safety.safe);
          const added = justAddedId === dish.id;
          return (
            <div key={dish.id} className="surface-card surface-card-hover rounded-3xl p-5 flex gap-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shrink-0 bg-[#141C36]">
                <FoodImage dishName={dish.name} imageKey={dish.imageKey} alt={dish.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0 flex flex-col">
                <p className="text-xs text-[#A6B2D1] mb-1">
                  <span className={dish.diet === 'veg' ? 'text-[#7BE0A8] font-medium' : dish.diet === 'egg' ? 'text-[#FCD34D] font-medium' : 'text-[#FF9E9E] font-medium'}>
                    {dish.diet === 'veg' ? 'Veg' : dish.diet === 'egg' ? 'Egg' : 'Non-Veg'}
                  </span>
                  {dish.isJain && <span> · Jain</span>}
                  <span> · Spice {dish.spiceLevelNum ?? 2}/5</span>
                  <span className="tabular-nums"> · {dish.prepTimeMin}m (~{dish.etaMin}m ETA)</span>
                  <span className="tabular-nums"> · ★ {dish.rating.toFixed(1)}</span>
                </p>

                <h2 className="font-display text-base sm:text-lg font-semibold text-[#F5F7FF]">{dish.name}</h2>
                {dish.description && (
                  <p className="text-xs text-[#A6B2D1] leading-relaxed mt-1 line-clamp-2">{dish.description}</p>
                )}

                <p className="text-xs text-[#7683A6] mt-2">
                  Allergens:{' '}
                  {!dish.allergensKnown
                    ? 'Unknown / unverified'
                    : dish.allergens.length > 0
                      ? dish.allergens.map((a) => a.replace(/_/g, ' ')).join(', ')
                      : 'None listed'}
                </p>

                {blocked && (
                  <p className="text-xs text-[#FFB3AD] mt-1.5 leading-snug">
                    Safety block ({dish.safety.code}): {dish.safety.reason}
                  </p>
                )}

                <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                  <span className="font-mono text-base font-semibold text-[#F5F7FF] tabular-nums">₹{dish.price}</span>
                  <button
                    type="button"
                    onClick={() => handleAdd(dish.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      added
                        ? 'bg-[#16A34A] text-white'
                        : blocked
                          ? 'bg-[#182140] text-[#A6B2D1] hover:bg-[#222D54]'
                          : 'bg-[#7C5CFF] hover:bg-[#6F4DF8] text-white shadow-[0_8px_20px_-10px_rgba(124,92,255,0.7)]'
                    }`}
                  >
                    {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{added ? 'Added' : blocked ? 'Check safety' : 'Add to cart'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
