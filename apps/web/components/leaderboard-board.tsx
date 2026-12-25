"use client";

import { useEffect, useState } from "react";
import { ISO_COUNTRIES } from "@duys/shared";
import { VerifiedBadge } from "./verified-badge";

type Individual = {
  rank: number;
  id: string;
  displayName: string;
  countryCode: string | null;
  totalMined: string;
  verifiedBalance: string;
  profilePhotoUrl: string | null;
  kycStatus: "APPROVED" | "NOT_STARTED" | "PENDING" | "REJECTED";
};

type Country = {
  rank: number;
  countryCode: string;
  totalMined: string;
  averageMinedPerUser: string;
  userCount: number;
};

type LeaderboardData = {
  individuals: Individual[];
  countries: Country[];
  globalMined: string;
  activeUsers: number;
  userGrowth: Array<{ date: string; users: number }>;
  countryRankingMetric: "TOTAL_MINED" | "AVERAGE_PER_USER";
};

function countryName(code: string | null) {
  if (!code) return "Global";
  return ISO_COUNTRIES.find((country) => country.code === code)?.name ?? code;
}

function formatNumber(value: string | number) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return "0";
  return number.toLocaleString(undefined, { maximumFractionDigits: 8 });
}

function countryFlag(code: string | null) {
  if (!code) return null;
  return (
    <img
      className="country-flag"
      src={`https://flagcdn.com/${code.toLowerCase()}.svg`}
      alt=""
      loading="lazy"
    />
  );
}

export function LeaderboardBoard({
  refreshMinutes,
  initialMetric
}: {
  refreshMinutes: number;
  initialMetric: "TOTAL_MINED" | "AVERAGE_PER_USER";
}) {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [metric, setMetric] = useState(initialMetric);
  const [viewMode, setViewMode] = useState<"users" | "coins">("users");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/leaderboards", { cache: "no-store" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error?.message ?? "Could not load leaderboards.");
      setData(body);
      setMetric(body.countryRankingMetric);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load leaderboards.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), Math.max(30000, refreshMinutes * 60 * 1000));
    return () => window.clearInterval(interval);
  }, [refreshMinutes]);

  if (loading && !data) {
    return <div className="leaderboard-loading">Loading community rankings…</div>;
  }

  return (
    <div className="leaderboard-workspace">
      {error && <p className="auth-error" role="alert">{error}</p>}
      <header className="stats-mobile-header">
        <button className="stats-back" type="button" onClick={() => window.history.back()} aria-label="Go back">←</button>
        <strong>Stats</strong>
        <span />
      </header>
      <section className="stats-summary-banner">
        <div>
          <span>Active users</span>
          <strong>{data?.activeUsers ?? 0}</strong>
        </div>
        <div>
          <span>Total coins</span>
          <strong>{formatNumber(data?.globalMined ?? "0")} DUYS</strong>
        </div>
      </section>
      <section className="stats-white-panel">
        <div className="stats-mode-switch" aria-label="Stats view">
          <button type="button" className={viewMode === "users" ? "active" : ""} onClick={() => setViewMode("users")}>Total users</button>
          <button type="button" className={viewMode === "coins" ? "active" : ""} onClick={() => setViewMode("coins")}>Total coins</button>
        </div>
        <div className="stats-growth-heading"><h2>{viewMode === "users" ? "USER GROWTH" : "COIN GROWTH"}</h2><span>7 days</span></div>
        {data?.userGrowth?.length && (
          <div className="growth-chart">
            {data.userGrowth.map((entry) => {
              const max = Math.max(1, ...data.userGrowth.map((item) => item.users));
              const height = entry.users === 0 ? 10 : Math.max(18, (entry.users / max) * 100);
              return (
                <div className="growth-bar" key={entry.date}>
                  <div><span>{entry.users}</span><i style={{ height: `${height}px` }} /></div>
                  <small>{entry.date.slice(5)}</small>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {viewMode === "users" ? (
        <section className="stats-top-users">
          <div className="stats-top-heading"><h2>TOP USERS</h2><button type="button" onClick={() => void load()}>see all</button></div>
          {data?.individuals.length ? (
            <div className="stats-user-list">
              {data.individuals.map((entry) => (
                <article key={entry.id}>
                  <span className="stats-rank" aria-label={`Rank ${entry.rank}`}>#{entry.rank}</span>
                  {entry.profilePhotoUrl ? (
                    <img src={entry.profilePhotoUrl} alt="" />
                  ) : (
                    <img src="/avatar-placeholder.svg" alt="" />
                  )}
                  <strong className="verified-name">
                    {entry.displayName}
                    {entry.kycStatus === "APPROVED" && <VerifiedBadge size={14} />}
                  </strong>
                  <span>{formatNumber(entry.totalMined)} DUYS</span>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state"><h3>No ranked users yet</h3></div>
          )}
        </section>
      ) : (
        <section className="stats-top-users">
          <div className="stats-top-heading"><h2>TOP COUNTRIES</h2><span>{data?.countries.length ?? 0} countries</span></div>
          {data?.countries.length ? (
            <div className="stats-country-list">
              {data.countries.map((entry) => (
                <article key={entry.countryCode}>
                  <span className="stats-rank" aria-label={`Rank ${entry.rank}`}>#{entry.rank}</span>
                  {countryFlag(entry.countryCode)}
                  <strong>{countryName(entry.countryCode)}</strong>
                  <span>{formatNumber(metric === "AVERAGE_PER_USER" ? entry.averageMinedPerUser : entry.totalMined)} DUYS</span>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state"><h3>No country rankings yet</h3></div>
          )}
        </section>
      )}
    </div>
  );
}
