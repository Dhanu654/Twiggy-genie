import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, Star } from 'lucide-react';
import { api } from '../api';
import type { RestaurantSummary, UserProfile } from '../types';
import { FoodImage } from './FoodImage';

interface DiscoveryViewProps {
  user: UserProfile | null;
  initialCuisine?: string;
  onOpenRestaurant: (restaurantId: string) => void;
}

export function DiscoveryView({ user, initialCuisine = 'all', onOpenRestaurant }: DiscoveryViewProps) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(user?.city || 'all');
  const [cuisine, setCuisine] = useState(initialCuisine);
  const [diet, setDiet] = useState<string>(user?.diet || 'all');
  const [maxBudget, setMaxBudget] = useState('');
  const [priceBand, setPriceBand] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxEta, setMaxEta] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);

  const [restaurants, setRestaurants] = useState<RestaurantSummary[]>([]);
  const [cities, setCities] = useState<string[]>(['Bengaluru', 'Chennai', 'Delhi', 'Hyderabad', 'Mumbai', 'Pune']);
  const [cuisines, setCuisines] = useState<string[]>(['Biryani', 'Chinese', 'Desserts', 'Healthy', 'North Indian', 'Seafood', 'South Indian', 'Street Food']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCuisine && initialCuisine !== 'all') {
      setCuisine(initialCuisine);
    }
  }, [initialCuisine]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .searchRestaurants({
        q: query,
        city: city === 'all' ? undefined : city,
        cuisine: cuisine === 'all' ? undefined : cuisine,
        diet: diet === 'all' ? undefined : diet,
        maxBudget,
        priceBand,
        minRating,
        maxEta,
        onlyOpen,
      })
      .then((res) => {
        if (!active) return;
        setRestaurants(res.restaurants);
        if (res.facets.cities.length) setCities(res.facets.cities);
        if (res.facets.cuisines.length) setCuisines(res.facets.cuisines);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load restaurants.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, city, cuisine, diet, maxBudget, priceBand, minRating, maxEta, onlyOpen, user?.allergens.join(',')]);

  const resetFilters = () => {
    setQuery('');
    setCity('all');
    setCuisine('all');
    setDiet(user?.diet || 'all');
    setMaxBudget('');
    setPriceBand('');
    setMinRating('');
    setMaxEta('');
    setOnlyOpen(false);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#B49FFF] mb-1.5">Real catalog · 6 cities</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF] tracking-tight">Discover kitchens</h1>
          <p className="text-sm text-[#A6B2D1] mt-1.5">
            Search 120 kitchens and 3,000 dishes with diet, allergen, price band, rating, and Haversine ETA filters.
          </p>
        </div>
        {!loading && (
          <span className="text-sm text-[#A6B2D1] tabular-nums">
            Showing <strong className="text-[#F5F7FF]">{restaurants.length}</strong> kitchen{restaurants.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {/* Glass Filter Bar */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#B49FFF] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dosa, paneer, biryani, noodles, crab..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-sm text-[#F5F7FF] placeholder-[#7683A6] focus:border-[#7C5CFF] focus:outline-none transition-colors"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-sm text-[#F5F7FF] focus:border-[#7C5CFF] focus:outline-none"
            >
              <option value="all">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-sm text-[#F5F7FF] focus:border-[#7C5CFF] focus:outline-none"
            >
              <option value="all">All cuisines</option>
              {cuisines.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={diet}
              onChange={(e) => setDiet(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-sm text-[#F5F7FF] focus:border-[#7C5CFF] focus:outline-none"
            >
              <option value="all">All diets</option>
              <option value="veg">Vegetarian</option>
              <option value="jain">Jain</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="nonveg">Non-Veg</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#1E2849]">
          <SlidersHorizontal className="w-4 h-4 text-[#7683A6]" />
          <input
            type="number"
            min={50}
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            placeholder="Max dish ₹"
            className="w-28 px-3 py-1.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-xs text-[#F5F7FF] tabular-nums focus:border-[#7C5CFF] focus:outline-none"
          />
          <select
            value={priceBand}
            onChange={(e) => setPriceBand(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-xs text-[#F5F7FF] focus:border-[#7C5CFF] focus:outline-none"
          >
            <option value="">Any price band</option>
            <option value="1">₹ Budget</option>
            <option value="2">₹₹ Moderate</option>
            <option value="3">₹₹₹ Premium</option>
          </select>
          <input
            type="number"
            min={10}
            value={maxEta}
            onChange={(e) => setMaxEta(e.target.value)}
            placeholder="Max ETA min"
            className="w-28 px-3 py-1.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-xs text-[#F5F7FF] tabular-nums focus:border-[#7C5CFF] focus:outline-none"
          />
          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#070B19] border border-[#1E2849] text-xs text-[#F5F7FF] focus:border-[#7C5CFF] focus:outline-none"
          >
            <option value="">Any rating</option>
            <option value="4.2">4.2+</option>
            <option value="4.5">4.5+</option>
            <option value="4.7">4.7+</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#DCE3F7] cursor-pointer ml-1">
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={(e) => setOnlyOpen(e.target.checked)}
              className="accent-[#7C5CFF]"
            />
            <span>Open now only</span>
          </label>

          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto text-xs font-medium text-[#B49FFF] hover:text-[#F5F7FF] transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FF716A]/12 border border-[#FF716A]/35 text-sm text-[#FFC1BD]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="surface-card rounded-3xl h-84 animate-pulse" />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="surface-card rounded-3xl p-14 text-center">
          <p className="font-display text-xl font-semibold text-[#F5F7FF] mb-2">No kitchens match these filters</p>
          <p className="text-sm text-[#A6B2D1] mb-6">Try widening your city, price band, ETA, or budget filter.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-xl bg-[#7C5CFF] hover:bg-[#6F4DF8] text-white text-sm font-semibold cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {restaurants.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onOpenRestaurant(r.id)}
              className="group text-left surface-card surface-card-hover rounded-3xl overflow-hidden flex flex-col cursor-pointer"
            >
              <div className="aspect-[16/10] w-full relative overflow-hidden bg-[#141C36]">
                <FoodImage
                  imageKey={r.cuisine}
                  alt={r.name}
                  className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                    r.isOpen ? '' : 'grayscale opacity-55'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/75 via-transparent to-transparent" />
                {!r.isOpen ? (
                  <div className="absolute inset-0 bg-[#060913]/55 flex items-center justify-center">
                    <span className="text-sm font-semibold text-[#F5F7FF] glass-panel px-4 py-1.5 rounded-xl">
                      Currently Closed
                    </span>
                  </div>
                ) : (
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#F5F7FF] tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Star className="w-3.5 h-3.5 text-[#FF938D] fill-[#FF938D]" />
                      {r.rating.toFixed(1)}
                    </span>
                    <span>~{r.etaMin} min ETA</span>
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#A6B2D1] mb-1">
                  {r.cuisine} · {r.city} · {'₹'.repeat(r.priceBand || 2)}
                </p>
                <h2 className="font-display text-lg font-semibold text-[#F5F7FF] mb-1.5 group-hover:text-[#D5C9FF] transition-colors">
                  {r.name}
                </h2>
                <p className="text-xs text-[#A6B2D1] leading-relaxed line-clamp-2 mb-4">{r.description}</p>

                <div className="mt-auto pt-3 border-t border-[#1E2849] flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[#7683A6]">{r.matchingDishCount ?? 0} matching dish{(r.matchingDishCount ?? 0) === 1 ? '' : 'es'}</span>
                  <span className={r.isOpen ? 'text-[#7BE0A8] font-medium' : 'text-[#FF9E9E] font-medium'}>
                    {r.isOpen ? `Open · ${r.openHours || '10:00-23:00'}` : 'Closed'}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
