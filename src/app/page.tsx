"use client";

import { useState, useEffect, useRef, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SUGGESTIONS } from "@/lib/types";

function loadSaved() {
  if (typeof window === "undefined") return null;
  try { const raw = localStorage.getItem("gbb-state"); return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [budgetEnabled, setBudgetEnabled] = useState(false);
  const [budgetMin, setBudgetMin] = useState(100);
  const [budgetMax, setBudgetMax] = useState(1000);
  const [hydrated, setHydrated] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const filtered = query.trim().length > 0
    ? SUGGESTIONS.filter((s) => s.toLowerCase().includes(query.toLowerCase())).slice(0, 8)
    : SUGGESTIONS.slice(0, 8);

  function handleSuggestionClick(suggestion: string) {
    setQuery(suggestion); setShowSuggestions(false); setSelectedIndex(-1); inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!showSuggestions || filtered.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setSelectedIndex((p) => (p + 1) % filtered.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSelectedIndex((p) => (p <= 0 ? filtered.length - 1 : p - 1)); }
    else if (e.key === "Enter" && selectedIndex >= 0) { e.preventDefault(); handleSuggestionClick(filtered[selectedIndex]); }
    else if (e.key === "Escape") { setShowSuggestions(false); setSelectedIndex(-1); }
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node) && inputRef.current && !inputRef.current.contains(e.target as Node)) setShowSuggestions(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Restore form state from localStorage
  useEffect(() => {
    const saved = loadSaved();
    if (saved) {
      if (saved.query) setQuery(saved.query);
      if (saved.budgetEnabled != null) setBudgetEnabled(saved.budgetEnabled);
      if (saved.budgetMin != null) setBudgetMin(saved.budgetMin);
      if (saved.budgetMax != null) setBudgetMax(saved.budgetMax);
    }
    setHydrated(true);
  }, []);

  // Persist form state
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem("gbb-state", JSON.stringify({ query, budgetEnabled, budgetMin, budgetMax })); } catch {}
  }, [query, budgetEnabled, budgetMin, budgetMax, hydrated]);

  const MIN = 25; const MAX = 10000; const STEP = 25;
  const formatBudget = (v: number) => v >= MAX ? "$10,000+" : `$${v.toLocaleString()}`;
  function handleMinChange(val: number) { setBudgetMin(Math.min(val, budgetMax - STEP)); }
  function handleMaxChange(val: number) { setBudgetMax(Math.max(val, budgetMin + STEP)); }
  const minPercent = ((budgetMin - MIN) / (MAX - MIN)) * 100;
  const maxPercent = ((budgetMax - MIN) / (MAX - MIN)) * 100;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setShowSuggestions(false);

    const params = new URLSearchParams({ q: query.trim() });
    if (budgetEnabled) {
      params.set("min", String(budgetMin));
      params.set("max", budgetMax >= MAX ? "10000+" : String(budgetMax));
    }
    router.push(`/results?${params.toString()}`);
  }

  return (
    <div className="flex flex-col flex-1 items-center">
      <main className="flex flex-1 w-full max-w-5xl flex-col items-center justify-center px-6 py-16 sm:py-24">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mb-4">
            Good · Better · Best
          </h1>
          <p className="text-lg text-zinc-500 dark:text-zinc-400 max-w-lg mx-auto">
            Tell us what you&apos;re looking for and we&apos;ll give you three options at every price point.
          </p>
        </div>

        {/* Search */}
        <form onSubmit={handleSubmit} className="w-full max-w-xl space-y-5">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setShowSuggestions(true); setSelectedIndex(-1); }}
                onFocus={() => setShowSuggestions(true)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. running shoes, espresso machine, office chair..."
                className="w-full h-12 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
                autoComplete="off"
              />
              {showSuggestions && filtered.length > 0 && (
                <div ref={suggestionsRef} className="absolute z-50 top-full left-0 right-0 mt-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg overflow-hidden">
                  {filtered.map((suggestion, i) => {
                    const matchStart = suggestion.toLowerCase().indexOf(query.toLowerCase());
                    return (
                      <button key={suggestion} type="button" onClick={() => handleSuggestionClick(suggestion)} className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${i === selectedIndex ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300" : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"}`}>
                        {query.trim().length > 0 && matchStart >= 0 ? (<>{suggestion.slice(0, matchStart)}<span className="font-semibold">{suggestion.slice(matchStart, matchStart + query.length)}</span>{suggestion.slice(matchStart + query.length)}</>) : suggestion}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button type="submit" disabled={!query.trim()} className="h-12 px-6 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium text-base hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap">
              Find options
            </button>
          </div>

          {/* Budget toggle */}
          <div className="space-y-3">
            <button type="button" onClick={() => setBudgetEnabled(!budgetEnabled)} className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors">
              <div className={`relative w-9 h-5 rounded-full transition-colors ${budgetEnabled ? "bg-blue-500" : "bg-zinc-300 dark:bg-zinc-600"}`}>
                <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${budgetEnabled ? "translate-x-4" : "translate-x-0"}`} />
              </div>
              Set a budget range
              {budgetEnabled && <span className="ml-auto font-medium text-zinc-900 dark:text-zinc-100">{formatBudget(budgetMin)} – {formatBudget(budgetMax)}</span>}
            </button>
            {budgetEnabled && (
              <div className="space-y-2 pl-11">
                <div className="relative h-2">
                  <div className="absolute inset-0 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                  <div className="absolute h-full rounded-full bg-blue-500" style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }} />
                  <input type="range" min={MIN} max={MAX} step={STEP} value={budgetMin} onChange={(e) => handleMinChange(Number(e.target.value))} className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-500 [&::-webkit-slider-thumb]:shadow [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-500 [&::-moz-range-thumb]:shadow [&::-moz-range-thumb]:cursor-pointer" />
                  <input type="range" min={MIN} max={MAX} step={STEP} value={budgetMax} onChange={(e) => handleMaxChange(Number(e.target.value))} className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-500 [&::-webkit-slider-thumb]:shadow [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-500 [&::-moz-range-thumb]:shadow [&::-moz-range-thumb]:cursor-pointer" />
                </div>
                <div className="flex justify-between text-xs text-zinc-400 dark:text-zinc-500"><span>$25</span><span>$10,000+</span></div>
              </div>
            )}
          </div>
        </form>

        {/* Example buttons */}
        <div className="text-center py-8">
          <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto mb-6">
            {["Headphones", "Coffee maker", "Laptop"].map((example) => (
              <button key={example} onClick={() => setQuery(example)} className="px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">{example}</button>
            ))}
          </div>
          <p className="text-sm text-zinc-400 dark:text-zinc-500">Try one of these or type your own</p>
        </div>
      </main>

      <footer className="w-full py-6 text-center text-xs text-zinc-400 dark:text-zinc-600">Powered by Claude</footer>
    </div>
  );
}
