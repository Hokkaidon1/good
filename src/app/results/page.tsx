"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Tier, Recommendation, tierStyles, getLoadingPhrases } from "@/lib/types";

function ResultsSkeleton({ phrase }: { phrase?: string }) {
  return (
    <div className="w-full">
      {phrase && <p className="text-center text-sm text-zinc-400 dark:text-zinc-500 mb-8 h-5">{phrase}</p>}
      <div className="h-4 w-32 mx-auto rounded skeleton mb-8" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-6 space-y-4">
            <div className="w-full h-40 rounded-lg skeleton" />
            <div className="h-6 w-16 rounded-full skeleton" />
            <div className="h-5 w-3/4 rounded skeleton" />
            <div className="h-8 w-1/2 rounded skeleton" />
            <div className="h-4 w-full rounded skeleton" />
            <div className="space-y-2 pt-2">
              {[0, 1, 2, 3, 4, 5].map((j) => (
                <div key={j} className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded skeleton shrink-0" />
                  <div className="h-4 rounded skeleton" style={{ width: `${65 + j * 5}%` }} />
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800"><div className="h-3 w-2/3 rounded skeleton" /></div>
            <div className="flex gap-2"><div className="h-7 w-24 rounded-lg skeleton" /><div className="h-7 w-24 rounded-lg skeleton" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const q = searchParams.get("q") || "";
  const minParam = searchParams.get("min");
  const maxParam = searchParams.get("max");

  const [result, setResult] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [loadingImages, setLoadingImages] = useState(false);
  const [error, setError] = useState("");
  const [loadingPhrase] = useState(() => {
    const phrases = getLoadingPhrases(q);
    return phrases[Math.floor(Math.random() * phrases.length)];
  });

  const fetchBuyLinks = useCallback((tiers: Tier[]) => {
    if (!tiers.some((t) => !t.buyLinks || t.buyLinks.length === 0)) return;
    setLoadingLinks(true);
    fetch("/api/buylinks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ products: tiers.map((t) => t.name), query: q }) })
      .then((r) => r.json())
      .then((links) => { setResult((prev) => prev ? { ...prev, tiers: prev.tiers.map((tier, i) => ({ ...tier, buyLinks: links[i]?.buyLinks || [] })) } : prev); })
      .catch(() => {}).finally(() => setLoadingLinks(false));
  }, [q]);

  const fetchImages = useCallback((tiers: Tier[]) => {
    if (!tiers.some((t) => !t.imageUrl)) return;
    setLoadingImages(true);
    fetch("/api/images", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ products: tiers.map((t) => t.name) }) })
      .then((r) => r.json())
      .then((images) => { setResult((prev) => prev ? { ...prev, tiers: prev.tiers.map((tier, i) => ({ ...tier, imageUrl: images[i]?.imageUrl || "" })) } : prev); })
      .catch(() => {}).finally(() => setLoadingImages(false));
  }, []);

  useEffect(() => {
    if (!q) { router.replace("/"); return; }

    setLoading(true);
    setError("");
    setResult(null);

    const body: Record<string, string | number> = { query: q };
    if (minParam) body.budgetMin = Number(minParam);
    if (maxParam) body.budgetMax = maxParam.includes("+") ? maxParam : Number(maxParam);

    fetch("/api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then((r) => r.json().then((data) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) { setError(data.error || "Something went wrong."); return; }
        const withEmptyLinks = { ...data, tiers: data.tiers.map((t: Tier) => ({ ...t, buyLinks: [] })) };
        setResult(withEmptyLinks);
        fetchBuyLinks(data.tiers);
        fetchImages(data.tiers);
      })
      .catch(() => setError("Failed to get recommendations. Please try again."))
      .finally(() => setLoading(false));
  }, [q, minParam, maxParam, router, fetchBuyLinks, fetchImages]);

  return (
    <div className="flex flex-col flex-1 items-center">
      <main className="flex flex-1 w-full max-w-5xl flex-col items-center px-6 py-10 sm:py-16">

        {/* Top bar */}
        <div className="w-full flex items-center justify-between mb-10">
          <div>
            <Link href="/" className="text-sm text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors">
              &larr; New search
            </Link>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">
              {q}
              {minParam && maxParam && (
                <span className="text-base font-normal text-zinc-400 dark:text-zinc-500 ml-3">
                  ${minParam} – ${maxParam.replace("+", "+")}
                </span>
              )}
            </h1>
          </div>
          <Link href="/" className="h-10 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors flex items-center">
            Search again
          </Link>
        </div>

        {/* Loading */}
        {loading && <ResultsSkeleton phrase={loadingPhrase} />}

        {/* Error */}
        {error && <div className="w-full max-w-xl p-4 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">{error}</div>}

        {/* Results */}
        {result && (
          <div className="w-full">
            <h2 className="text-center text-sm font-medium uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-8">{result.product}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-0 md:[grid-template-rows:repeat(7,auto)]">
              {result.tiers.map((tier, i) => {
                const style = tierStyles[tier.tier as keyof typeof tierStyles] || tierStyles.Good;
                return (
                  <div key={tier.tier} className={`animate-fade-in-up rounded-2xl border ${style.border} bg-white dark:bg-zinc-900 p-6 grid md:grid-rows-subgrid md:row-span-7 gap-y-3`} style={{ animationDelay: `${i * 100}ms` }}>
                    {/* Image + Tier badge */}
                    <div>
                      {tier.imageUrl ? (
                        <div className="relative w-full h-40 mb-3 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                          <img src={tier.imageUrl} alt={tier.name} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                        </div>
                      ) : loadingImages ? (
                        <div className="w-full h-40 mb-3 rounded-lg skeleton" />
                      ) : null}
                      <span className={`text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full ${style.badge}`}>{tier.tier}</span>
                    </div>

                    {/* Name & Price */}
                    <div>
                      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-1">{tier.name}</h3>
                      <p className={`text-2xl font-bold ${style.accent}`}>{tier.priceRange}</p>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{tier.description}</p>

                    {/* Features */}
                    <ul className="space-y-2">
                      {tier.features.map((feature, j) => {
                        const val = feature.split(":")[1] || "";
                        const excluded = /\bno\b|not included|none\b|n\/a\b/i.test(val);
                        return excluded ? (
                          <li key={j} className="flex items-start gap-2 text-sm opacity-50">
                            <svg className="w-4 h-4 mt-0.5 shrink-0 text-zinc-300 dark:text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            <span className="text-zinc-700 dark:text-zinc-300">{feature}</span>
                          </li>
                        ) : (
                          <li key={j} className="flex items-start gap-2 text-sm">
                            <svg className={`w-4 h-4 mt-0.5 shrink-0 ${style.check}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            <span className="text-zinc-700 dark:text-zinc-300">{feature}</span>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Best for */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                      <p className="text-xs text-zinc-400 dark:text-zinc-500"><span className="font-medium">Best for:</span> {tier.bestFor}</p>
                    </div>

                    {/* Buy links */}
                    <div>
                      {loadingLinks && (!tier.buyLinks || tier.buyLinks.length === 0) ? (
                        <div className="space-y-2">
                          <p className="text-xs text-zinc-400 dark:text-zinc-500 animate-pulse">Finding links...</p>
                          <div className="flex gap-2"><div className="h-7 w-24 rounded-lg skeleton" /><div className="h-7 w-24 rounded-lg skeleton" /></div>
                        </div>
                      ) : tier.buyLinks && tier.buyLinks.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {tier.buyLinks.map((link) => (
                            <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                              Buy at {link.store}
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                            </a>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <footer className="w-full py-6 text-center text-xs text-zinc-400 dark:text-zinc-600">Powered by Claude</footer>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col flex-1 items-center">
        <main className="flex flex-1 w-full max-w-5xl flex-col items-center px-6 py-10 sm:py-16">
          <div className="w-full mb-10"><div className="h-4 w-24 rounded skeleton mb-2" /><div className="h-8 w-48 rounded skeleton" /></div>
          <ResultsSkeleton />
        </main>
      </div>
    }>
      <ResultsContent />
    </Suspense>
  );
}
