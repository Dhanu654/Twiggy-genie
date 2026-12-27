import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Share2, ArrowRight, ShieldCheck, Clock3, User } from 'lucide-react';
import { api } from '../api';
import type { DietType, OrderRecord, UserProfile } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  orders: OrderRecord[];
  onSelectOrder: (orderId: string) => void;
  onProfileUpdated: (user: UserProfile) => void;
  onLogout: () => void;
}

const ALLERGEN_OPTIONS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'egg', 'soy', 'shellfish'];
const CUISINE_OPTIONS = ['South Indian', 'North Indian', 'Biryani', 'Chinese', 'Street Food', 'Healthy', 'Desserts', 'Seafood'];

export function ProfileView({ user, orders, onSelectOrder, onProfileUpdated, onLogout }: ProfileViewProps) {
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState(user.address);
  const [city, setCity] = useState(user.city);
  const [diet, setDiet] = useState<DietType>(user.diet);
  const [allergens, setAllergens] = useState<string[]>(user.allergens);
  const [budget, setBudget] = useState(user.budget);

  const [favoriteCuisines, setFavoriteCuisines] = useState<string[]>([]);
  const [preferredSpice, setPreferredSpice] = useState('medium');
  const [notes, setNotes] = useState('');

  const [shareCode, setShareCode] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .getPreferences()
      .then((p) => {
        setFavoriteCuisines(p.favoriteCuisines);
        setPreferredSpice(p.preferredSpice);
        setNotes(p.notes);
      })
      .catch(() => {});
  }, []);

  const toggle = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const [{ user: updated }] = await Promise.all([
        api.updateProfile({ name, address, city, diet, allergens, budget }),
        api.updatePreferences({ favoriteCuisines, preferredSpice, notes }),
      ]);
      onProfileUpdated(updated);
      setStatusMsg('Profile and taste memory saved. Active order confirmations were refreshed for safety.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGroupCart = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await api.createGroupCart(`${user.name}'s Shared Cart`);
      setShareCode(res.shareCode);
      setStatusMsg(`Shared group cart link created: code ${res.shareCode}`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not create group cart link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7C5CFF] to-[#FF716A] flex items-center justify-center text-[#060913] shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-[#F5F7FF] tracking-tight">My profile</h1>
            <p className="text-sm text-[#A6B2D1] mt-0.5">
              {user.email} · {user.isEval ? 'Evaluation session' : 'Personal account'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B0F1E] border border-[#243059] hover:border-[#FF716A]/60 text-sm text-[#DCE2F5] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-[#7C5CFF]/14 border border-[#B49FFF]/35 text-sm text-[#E4DEFF]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile & Safety Form */}
        <form onSubmit={handleSave} className="lg:col-span-8 surface-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[#1E2849]">
            <ShieldCheck className="w-5 h-5 text-[#B49FFF]" />
            <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">Details & safety rules</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] focus:border-[#B49FFF] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] focus:border-[#B49FFF] focus:outline-none"
              >
                {['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Delivery address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] focus:border-[#B49FFF] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Default budget (₹)</label>
              <input
                type="number"
                min={50}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] tabular-nums focus:border-[#B49FFF] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E2849]">
            <label className="block text-xs font-medium text-[#A6B2D1] mb-2">Dietary rule</label>
            <div className="flex flex-wrap gap-1.5 p-1 bg-[#060913] border border-[#1E2849] rounded-xl w-fit">
              {(['veg', 'jain', 'eggetarian', 'nonveg'] as DietType[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiet(d)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                    diet === d ? 'bg-[#7C5CFF] text-white' : 'text-[#A6B2D1] hover:text-[#F5F7FF]'
                  }`}
                >
                  {d === 'nonveg' ? 'Non-Veg' : d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A6B2D1] mb-2">Declared allergens (blocked automatically)</label>
            <div className="flex flex-wrap gap-2">
              {ALLERGEN_OPTIONS.map((alg) => (
                <button
                  key={alg}
                  type="button"
                  onClick={() => toggle(allergens, alg, setAllergens)}
                  className={`px-3 py-1.5 rounded-xl text-xs border capitalize transition-colors cursor-pointer ${
                    allergens.includes(alg)
                      ? 'bg-[#FF716A]/18 border-[#FF716A]/60 text-[#FFD6D4]'
                      : 'bg-[#060913] border-[#243059] text-[#A6B2D1] hover:border-[#3A487A]'
                  }`}
                >
                  {alg.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E2849] space-y-4">
            <h3 className="font-display text-base font-semibold text-[#F5F7FF]">Taste memory</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Preferred spice level</label>
                <select
                  value={preferredSpice}
                  onChange={(e) => setPreferredSpice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] focus:border-[#B49FFF] focus:outline-none"
                >
                  <option value="mild">Mild</option>
                  <option value="medium">Medium</option>
                  <option value="spicy">Spicy</option>
                  <option value="extra_spicy">Extra Spicy</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Taste notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Less oil, extra chutney"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] focus:border-[#B49FFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A6B2D1] mb-2">Favorite cuisines</label>
              <div className="flex flex-wrap gap-2">
                {CUISINE_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggle(favoriteCuisines, c, setFavoriteCuisines)}
                    className={`px-3 py-1.5 rounded-xl text-xs border transition-colors cursor-pointer ${
                      favoriteCuisines.includes(c)
                        ? 'bg-[#7C5CFF]/20 border-[#B49FFF]/60 text-[#E4DEFF]'
                        : 'bg-[#060913] border-[#243059] text-[#A6B2D1] hover:border-[#3A487A]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#1E2849]">
            <button
              type="button"
              disabled={busy}
              onClick={handleCreateGroupCart}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#243059] hover:border-[#B49FFF]/50 text-xs font-medium text-[#DCE2F5] transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#B49FFF]" />
              <span>Share cart as group link</span>
            </button>

            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#9875FF] hover:from-[#6F4DF8] hover:to-[#8A65FB] disabled:opacity-60 text-white text-sm font-semibold transition-all cursor-pointer"
            >
              {busy ? 'Saving...' : 'Save profile & preferences'}
            </button>
          </div>

          {shareCode && (
            <div className="p-3.5 rounded-2xl bg-[#060913] border border-[#243059] text-xs text-[#DCE2F5]">
              Group share code: <span className="font-mono text-[#B49FFF]">{shareCode}</span> · API:{' '}
              <span className="font-mono text-[#B49FFF]">/api/group-carts/{shareCode}</span>
            </div>
          )}
        </form>

        {/* Order History Sidebar */}
        <div className="lg:col-span-4 surface-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1E2849]">
            <div className="flex items-center gap-2">
              <Clock3 className="w-4 h-4 text-[#FF938D]" />
              <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">Order history</h2>
            </div>
            <span className="font-mono text-xs text-[#7683A6] tabular-nums">{orders.length}</span>
          </div>

          {orders.length === 0 ? (
            <p className="text-xs text-[#A6B2D1] leading-relaxed py-4">
              Your past and active orders will appear here once you place your first checkout.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {orders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => onSelectOrder(ord.id)}
                  className="w-full text-left p-4 rounded-2xl bg-[#060913]/80 border border-[#1E2849] hover:border-[#B49FFF]/50 transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                    <span className="font-mono text-[#B49FFF]">{ord.id}</span>
                    <span
                      className={
                        ord.status === 'CANCELLED'
                          ? 'text-[#FF938D]'
                          : ord.status === 'DELIVERED'
                            ? 'text-[#7BE0A8]'
                            : 'text-[#FCD34D]'
                      }
                    >
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#F5F7FF] truncate">{ord.restaurantName}</p>
                  <div className="flex items-center justify-between mt-1.5 text-xs text-[#7683A6] tabular-nums">
                    <span>
                      {ord.items.reduce((s, i) => s + i.quantity, 0)} item(s) · ₹{ord.total}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#B49FFF] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
