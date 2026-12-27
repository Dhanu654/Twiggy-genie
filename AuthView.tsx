import { useState, type FormEvent } from 'react';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { api, setAuthToken } from '../api';
import type { DietType, UserProfile } from '../types';
import { GenieOrb } from './GenieOrb';

interface AuthViewProps {
  onAuthenticated: (user: UserProfile, token: string) => void;
}

const ALLERGEN_OPTIONS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'egg', 'soy', 'shellfish'];
const CITY_OPTIONS = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'];

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('12 MG Road, Indiranagar');
  const [city, setCity] = useState('Bengaluru');
  const [diet, setDiet] = useState<DietType>('veg');
  const [allergens, setAllergens] = useState<string[]>(['peanut']);
  const [budget, setBudget] = useState(500);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAllergen = (item: string) => {
    setAllergens((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password, address, city, diet, allergens, budget });
      setAuthToken(res.token);
      onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleInstantEvalSession = async () => {
    setError(null);
    setBusy(true);
    try {
      const { token } = await api.issueEvalToken({ diet, allergens, city, budget });
      setAuthToken(token);
      const { user } = await api.me();
      onAuthenticated(user, token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start evaluation session.');
      setAuthToken(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-12 lg:py-16 animate-fade-up">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Brand & Eval Session Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-center gap-3">
            <GenieOrb size="md" active />
            <span className="text-sm font-medium text-[#B49FFF]">Your Cravings. Your Rules. Your AI.</span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF] tracking-tight [text-wrap:balance]">
              Set your dining rules once.
            </h1>
            <p className="text-sm text-[#A6B2D1] leading-relaxed">
              Your diet, allergens, delivery city, and default budget are enforced server-side across restaurant search, menus, smart carts, Genie AI streaming, and every MCP tool call.
            </p>
          </div>

          <div className="surface-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#FF938D]" />
              <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
                Quick evaluation access
              </h2>
            </div>
            <p className="text-xs text-[#A6B2D1] leading-relaxed">
              Mint a fresh isolated Bearer token via <span className="font-mono text-[#D5C9FF]">POST /api/eval/token</span> using the diet, allergens, city, and budget selected on the right.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleInstantEvalSession}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#FF716A] to-[#FF938D] hover:opacity-95 disabled:opacity-60 text-[#060913] text-sm font-bold transition-all cursor-pointer"
            >
              <span>{busy ? 'Creating session...' : 'Start fresh evaluation session'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-1 p-1 bg-[#060913] border border-[#1E2849] rounded-xl mb-6 w-fit">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                mode === 'signup' ? 'bg-[#121A35] text-[#F5F7FF]' : 'text-[#A6B2D1] hover:text-[#F5F7FF]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-[#121A35] text-[#F5F7FF]' : 'text-[#A6B2D1] hover:text-[#F5F7FF]'
              }`}
            >
              Sign In
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#FF716A]/12 border border-[#FF716A]/35 text-sm text-[#FFC7C4]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Krishnan"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] placeholder-[#687596] focus:border-[#B49FFF] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] placeholder-[#687596] focus:border-[#B49FFF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] placeholder-[#687596] focus:border-[#B49FFF] focus:outline-none"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">City</label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] focus:border-[#B49FFF] focus:outline-none"
                    >
                      {CITY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Default budget (₹)</label>
                    <input
                      type="number"
                      min={50}
                      max={10000}
                      step={50}
                      value={budget}
                      onChange={(e) => setBudget(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] tabular-nums focus:border-[#B49FFF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A6B2D1] mb-1.5">Delivery address</label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060913] border border-[#243059] text-sm text-[#F5F7FF] focus:border-[#B49FFF] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="pt-3 border-t border-[#1E2849]">
              <label className="block text-xs font-medium text-[#A6B2D1] mb-2">Dietary preference</label>
              <div className="flex flex-wrap gap-1.5 p-1 bg-[#060913] border border-[#1E2849] rounded-xl w-fit">
                {(['veg', 'jain', 'eggetarian', 'nonveg'] as DietType[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDiet(d)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors cursor-pointer ${
                      diet === d ? 'bg-[#7C5CFF] text-white' : 'text-[#A6B2D1] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {d === 'nonveg' ? 'Non-Veg' : d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A6B2D1] mb-2">
                Declared allergens (blocked automatically)
              </label>
              <div className="flex flex-wrap gap-2">
                {ALLERGEN_OPTIONS.map((alg) => {
                  const selected = allergens.includes(alg);
                  return (
                    <button
                      key={alg}
                      type="button"
                      onClick={() => toggleAllergen(alg)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors capitalize cursor-pointer ${
                        selected
                          ? 'bg-[#FF716A]/18 border-[#FF716A]/60 text-[#FFD6D4]'
                          : 'bg-[#060913] border-[#243059] text-[#A6B2D1] hover:border-[#3A487A]'
                      }`}
                    >
                      {alg.replace(/_/g, ' ')}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-2 px-4 py-3.5 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#9875FF] hover:from-[#6F4DF8] hover:to-[#8A65FB] disabled:opacity-60 text-white text-sm font-semibold transition-all shadow-[0_12px_30px_-14px_rgba(124,92,255,0.7)] cursor-pointer"
            >
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
