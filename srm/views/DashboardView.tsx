import { useEffect, useState } from 'react';
import { ArrowRight, PackageCheck, SlidersHorizontal, Star } from 'lucide-react';
import { api } from '../api';
import type { AppView, OrderRecord, PreferencesState, RestaurantSummary, UserProfile } from '../types';
import { FoodImage } from './FoodImage';
import { GenieOrb } from './GenieOrb';

interface DashboardViewProps {
  user: UserProfile;
  orders: OrderRecord[];
  onNavigate: (view: AppView) => void;
  onOpenRestaurant: (id: string) => void;
  onQuickPrompt: (prompt: string) => void;
}

export function DashboardView({ user, orders, onNavigate, onOpenRestaurant, onQuickPrompt }: DashboardViewProps) {
  const [mealPeriod, setMealPeriod] = useState('Curated picks');
  const [weatherNote, setWeatherNote] = useState('');
  const [recs, setRecs] = useState<RestaurantSummary[]>([]);
  const [prefs, setPrefs] = useState<PreferencesState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getRecommendations()
      .then((res) => {
        if (!active) return;
        setMealPeriod(res.mealPeriod);
        setWeatherNote(res.weatherNote);
        setRecs(res.restaurants);
        setPrefs(res.preferences);
      })
      .catch(() => {
        if (!active) return;
        setRecs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.city, user.diet, user.budget, user.allergens.join(',')]);

  const activeOrder = orders.find((o) => !['DELIVERED', 'CANCELLED'].includes(o.status));
  const allergenSummary = user.allergens.length > 0 ? user.allergens.map((a) => a.replace(/_/g, ' ')).join(', ') : 'No allergens declared';

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 space-y-10 animate-fade-up">
      {/* Greeting Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#1E2849]/70">
        <div className="flex items-start gap-4">
          <GenieOrb size="md" active className="mt-1 hidden sm:flex" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#B49FFF] mb-1.5">{mealPeriod}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF] tracking-tight">
              Welcome back, {user.name.split(' ')[0]}
            </h1>
            <p className="text-sm text-[#A6B2D1] mt-2">
              {user.city}
              <span aria-hidden="true" className="mx-2 text-[#44527A]">·</span>
              <span className="capitalize">{user.diet === 'nonveg' ? 'Non-Veg' : user.diet}</span>
              <span aria-hidden="true" className="mx-2 text-[#44527A]">·</span>
              <span className="tabular-nums">Budget ₹{user.budget}</span>
              <span aria-hidden="true" className="mx-2 text-[#44527A]">·</span>
              <span>Avoid: {allergenSummary}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('genie')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#9875FF] hover:from-[#6F4DF8] hover:to-[#8A65FB] text-white text-sm font-semibold shadow-[0_12px_28px_-14px_rgba(124,92,255,0.75)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Genie AI</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10172E] border border-[#243059] hover:border-[#B49FFF]/50 text-[#F5F7FF] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Safety rules</span>
          </button>
        </div>
      </div>

      {/* Live Active Order Banner */}
      {activeOrder && (
        <div className="glass-panel genie-glow rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#FF716A]/15 border border-[#FF716A]/35 flex items-center justify-center shrink-0">
              <PackageCheck className="w-5 h-5 text-[#FF938D]" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#FF938D]">Active order · Simulated live tracking</p>
              <h2 className="font-display text-lg font-semibold text-[#F5F7FF] mt-0.5">
                {activeOrder.restaurantName} — {activeOrder.status.replace(/_/g, ' ')}
              </h2>
              <p className="text-sm text-[#A6B2D1] tabular-nums mt-0.5">
                {activeOrder.id} · ₹{activeOrder.total} · Est. ~{activeOrder.etaMin} min
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="px-5 py-2.5 rounded-xl bg-[#FF716A] hover:bg-[#F55E56] text-[#060913] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Track live order
          </button>
        </div>
      )}

      {/* AI Launchpad & Preference Memory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 surface-card rounded-3xl p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="font-display text-xl font-semibold text-[#F5F7FF]">Ask Genie anything</h2>
            <span className="text-xs text-[#B49FFF] font-medium">Streaming MCP agent</span>
          </div>
          <p className="text-xs text-[#A6B2D1] mb-5">{weatherNote}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              `Order spicy ${user.diet} food under ₹${Math.min(user.budget, 300)} in ${user.city} delivered within 30 minutes.`,
              `Show top-rated ${user.diet} dishes in ${user.city} that fit my allergen rules.`,
              `Kuch mild tasty dinner dikhao ${user.city} mein under ₹${user.budget}.`,
              'Check my active cart and generate an order preview.',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onQuickPrompt(prompt)}
                className="group text-left p-4 rounded-2xl bg-[#070B19] border border-[#1E2849] hover:border-[#B49FFF]/45 text-sm text-[#DCE3F7] transition-all flex items-start justify-between gap-3 cursor-pointer"
              >
                <span className="leading-snug">{prompt}</span>
                <ArrowRight className="w-4 h-4 text-[#B49FFF] shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 surface-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F7FF] mb-1.5">Taste memory</h2>
            <p className="text-xs text-[#A6B2D1] leading-relaxed mb-5">
              Personalizes recommendations while strictly respecting your diet & allergen guardrails.
            </p>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-2 pb-2.5 border-b border-[#1E2849]">
                <span className="text-[#A6B2D1]">Spice preference</span>
                <span className="text-[#F5F7FF] capitalize font-medium">{prefs?.preferredSpice?.replace('_', ' ') || 'medium'}</span>
              </div>
              <div className="flex justify-between gap-2 pb-2.5 border-b border-[#1E2849]">
                <span className="text-[#A6B2D1]">Favorite cuisines</span>
                <span className="text-[#F5F7FF] text-right truncate max-w-[170px] font-medium">
                  {prefs?.favoriteCuisines.length ? prefs.favoriteCuisines.join(', ') : 'Not set yet'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#A6B2D1]">Recent dishes</span>
                <span className="text-[#F5F7FF] text-right truncate max-w-[170px] font-medium">
                  {prefs?.recentDishNames.length ? prefs.recentDishNames.slice(0, 2).join(', ') : 'No past orders'}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="mt-6 text-sm font-medium text-[#B49FFF] hover:text-[#F5F7FF] text-left transition-colors cursor-pointer"
          >
            Edit profile, address & history →
          </button>
        </div>
      </div>

      {/* Personalized Safe Picks */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#FF938D] mb-1">Personalized for you</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">Safe picks in {user.city}</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-sm font-medium text-[#B49FFF] hover:text-[#F5F7FF] cursor-pointer whitespace-nowrap"
          >
            Explore all kitchens →
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="surface-card rounded-3xl h-68 animate-pulse" />
            ))}
          </div>
        ) : recs.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center text-sm text-[#A6B2D1]">
            No kitchens matched all strict filters right now. Try browsing all cities in Discover.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recs.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenRestaurant(r.id)}
                className="group text-left surface-card surface-card-hover rounded-3xl overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden relative bg-[#141C36]">
                  <FoodImage
                    imageKey={r.cuisine}
                    alt={r.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/65 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 left-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#F5F7FF] tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[#FF938D] fill-[#FF938D]" />
                    {r.rating.toFixed(1)}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-xs text-[#A6B2D1] mb-1">
                    {r.cuisine} · {r.city} · {'₹'.repeat(r.priceBand || 2)}
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#F5F7FF] mb-2 group-hover:text-[#D5C9FF] transition-colors">
                    {r.name}
                  </h3>
                  <p className="text-xs text-[#7683A6] mt-auto tabular-nums">
                    ~{r.etaMin} min · {r.openHours || '10:00-23:00'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
