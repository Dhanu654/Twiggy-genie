import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, ShieldCheck, Lock, Server, Clock3, Search, Star } from 'lucide-react';
import { api } from '../api';
import type { AppView, RestaurantSummary } from '../types';
import { CUISINE_SHOWCASE, HERO_FOOD_IMAGE } from '../utils/images';
import { FoodImage } from './FoodImage';
import { GenieOrb } from './GenieOrb';

interface LandingViewProps {
  onNavigate: (view: AppView) => void;
  onSelectCuisine: (cuisine: string) => void;
  onOpenRestaurant: (restaurantId: string) => void;
  onStartPrompt: (prompt: string) => void;
}

export function LandingView({ onNavigate, onSelectCuisine, onOpenRestaurant, onStartPrompt }: LandingViewProps) {
  const [heroPrompt, setHeroPrompt] = useState('');
  const [curated, setCurated] = useState<RestaurantSummary[]>([]);
  const [totalKitchens, setTotalKitchens] = useState<number>(120);

  useEffect(() => {
    let active = true;
    api
      .searchRestaurants({ onlyOpen: true, minRating: '4.6' })
      .then((res) => {
        if (!active) return;
        setCurated(res.restaurants.slice(0, 6));
      })
      .catch(() => {});
    api
      .getAdminOverview()
      .then((o) => {
        if (!active) return;
        if (o.dataset.restaurantsCount > 0) setTotalKitchens(o.dataset.restaurantsCount);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = heroPrompt.trim();
    if (!cleaned) {
      onNavigate('auth');
      return;
    }
    onStartPrompt(cleaned);
  };

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6 animate-fade-up">
            <div className="flex items-center gap-3">
              <GenieOrb size="sm" active />
              <span className="text-sm font-medium tracking-wide text-[#B49FFF]">
                Your Cravings. Your Rules. Your AI.
              </span>
            </div>

            <h1 className="font-display text-[clamp(2.55rem,4.7vw,4.1rem)] font-bold leading-[1.05] tracking-tight text-[#F5F7FF] [text-wrap:balance]">
              Meet the <span className="text-gradient-genie">Genie</span> behind your next meal.
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#A6B2D1] max-w-xl">
              Order naturally in English or Hinglish across {totalKitchens} real kitchens and 3,000 dishes. Every craving is checked against your diet, allergens, budget, and delivery time before checkout.
            </p>

            {/* Prominent AI Search / Chat Entry Point */}
            <form onSubmit={handleHeroSubmit} className="glass-panel genie-glow rounded-2xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl">
              <div className="flex items-center gap-2.5 flex-1 px-3 py-2">
                <Search className="w-4 h-4 text-[#B49FFF] shrink-0" />
                <input
                  type="text"
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder="Try: Spicy veg dinner under ₹300, no peanuts..."
                  className="w-full bg-transparent text-sm text-[#F5F7FF] placeholder-[#7683A6] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#9875FF] hover:from-[#6F4DF8] hover:to-[#8A65FB] text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Ask Genie</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Subtle Quick Intent Triggers */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A6B2D1]">
              <span className="text-[#7683A6]">Popular intents:</span>
              {[
                'Jain lunch under ₹250',
                'High-spice biryani in Bengaluru',
                'Peanut-free South Indian',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onStartPrompt(prompt)}
                  className="hover:text-[#F5F7FF] underline decoration-[#7C5CFF]/50 underline-offset-4 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Right Hero Photography Showcase */}
          <div className="lg:col-span-6 relative animate-fade-up">
            <div className="relative rounded-3xl overflow-hidden border border-[#B49FFF]/20 shadow-[0_30px_80px_-30px_rgba(124,92,255,0.45)] aspect-[5/4] lg:aspect-[16/14]">
              <FoodImage
                src={HERO_FOOD_IMAGE}
                alt="Curated Indian feast with biryani, paneer tikka, and crisp dosa"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/20 to-transparent" />

              {/* Floating single clean glass highlight */}
              <div className="absolute bottom-5 left-5 right-5 glass-panel rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <GenieOrb size="sm" active />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F5F7FF] truncate">Safety-guarded AI checkout</p>
                    <p className="text-xs text-[#A6B2D1] truncate">
                      {totalKitchens} real kitchens · 3,000 dishes · 8 MCP tools
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="text-xs font-semibold text-[#B49FFF] hover:text-[#F5F7FF] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Live Recommendations from Real Dataset */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-16 border-t border-[#1E2849]/70">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#B49FFF] mb-2">Live from the catalog</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F5F7FF]">
              Top-rated kitchens open now
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B49FFF] hover:text-[#F5F7FF] transition-colors cursor-pointer"
          >
            <span>Browse all {totalKitchens} restaurants</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {curated.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onOpenRestaurant(r.id)}
              className="group text-left surface-card surface-card-hover rounded-3xl overflow-hidden flex flex-col cursor-pointer"
            >
              <div className="aspect-[16/10] w-full overflow-hidden relative bg-[#141C36]">
                <FoodImage
                  imageKey={r.cuisine}
                  alt={r.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/65 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#F5F7FF] tabular-nums">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Star className="w-3.5 h-3.5 text-[#FF938D] fill-[#FF938D]" />
                    {r.rating.toFixed(1)}
                  </span>
                  <span>~{r.etaMin} min ETA</span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#A6B2D1] mb-1">
                  {r.cuisine} · {r.city} · {'₹'.repeat(r.priceBand || 2)}
                </p>
                <h3 className="font-display text-lg font-semibold text-[#F5F7FF] mb-1.5 group-hover:text-[#D5C9FF] transition-colors">
                  {r.name}
                </h3>
                <p className="text-xs text-[#7683A6] line-clamp-2 leading-relaxed mt-auto">
                  {r.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Explore by Cuisine */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-16 border-t border-[#1E2849]/70">
        <div className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wider text-[#FF938D] mb-2">Curated collections</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#F5F7FF]">
            Explore by cuisine
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {CUISINE_SHOWCASE.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectCuisine(item.title)}
              className="group text-left surface-card surface-card-hover rounded-3xl overflow-hidden flex flex-col cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#141C36]">
                <FoodImage
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <h3 className="font-display text-base font-semibold text-[#F5F7FF] mb-1">{item.title}</h3>
                <p className="text-xs text-[#A6B2D1] leading-relaxed">{item.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Platform Architecture Strip */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-16 border-t border-[#1E2849]/70">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              icon: ShieldCheck,
              tint: 'text-[#B49FFF]',
              title: 'Allergen & Diet Guardrails',
              desc: 'Every cart mutation independently enforces Veg, Jain, Eggetarian, Non-Veg, and all 7 allergens server-side.',
            },
            {
              icon: Lock,
              tint: 'text-[#FF938D]',
              title: 'Single-Use Confirmation IDs',
              desc: 'Checkouts bind to an expiring snapshot hash and require explicit user approval above ₹2,000.',
            },
            {
              icon: Server,
              tint: 'text-[#B49FFF]',
              title: 'Official MCP Server',
              desc: 'Streamable HTTP endpoint at /mcp with Bearer-authenticated access to all eight commerce tools.',
            },
            {
              icon: Clock3,
              tint: 'text-[#FF938D]',
              title: 'Live SSE Order Lifecycle',
              desc: 'Simulated delivery progression streams in real time from Placed to Delivered, with safe cancellation.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#10172E] border border-[#243059] flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${feat.tint}`} />
                </div>
                <h3 className="font-display text-base font-semibold text-[#F5F7FF]">{feat.title}</h3>
                <p className="text-sm text-[#A6B2D1] leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 surface-card rounded-3xl p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-[#B49FFF]">Evaluation API & MCP</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">
              Built for judges, agents & real ordering.
            </h2>
            <p className="text-sm text-[#A6B2D1] leading-relaxed">
              Mint an isolated evaluation Bearer token with <span className="font-mono text-[#E2DCFF]">POST /api/eval/token</span> and run all 40 official sample intents or inspect live guardrails in the Monitor console.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('monitor')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#141C36] border border-[#283562] hover:border-[#B49FFF]/50 text-sm font-medium text-[#F5F7FF] transition-colors cursor-pointer"
              >
                <span>Open Monitoring & Evals</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 rounded-2xl bg-[#060913] border border-[#1E2849] p-5 font-mono text-xs text-[#DCE2F5] overflow-x-auto leading-relaxed">
            <pre>{`POST /api/eval/token
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Bengaluru",
  "budget": 500
}

-> 201 Created { "token": "tg_..." }`}</pre>
          </div>
        </div>
      </section>
    </div>
  );
}
