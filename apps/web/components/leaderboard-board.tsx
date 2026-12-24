"use client";

import { useEffect, useState } from "react";
import { ISO_COUNTRIES } from "@duys/shared";

type Individual = {
  rank: number;
  id: string;
  displayName: string;
  countryCode: string | null;
  totalMined: string;
  verifiedBalance: string;
  profilePhotoUrl: string | null;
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
      <div className="leaderboard-toolbar">
        <span>{loading ? "Refreshing rankings…" : "Rankings updated live"}</span>
        <button className="button button-small button-secondary" type="button" disabled={loading} onClick={() => void load()}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <section className="global-mined-banner">
        <div>
          <span>Global mined DUYS</span>
          <strong>{formatNumber(data?.globalMined ?? "0")} DUYS</strong>
        </div>
        <div>
          <span>Active users</span>
          <strong>{data?.activeUsers ?? 0}</strong>
        </div>
      </section>
      {data?.userGrowth?.length && (
        <section className="panel user-growth-panel">
          <div className="panel-heading">
            <div><h2>User growth</h2><p>New users over the last 7 days</p></div>
            <span className="leaderboard-count">7 days</span>
          </div>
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
        </section>
      )}

      <div className="content-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><h2>Community leaderboard</h2><p>Highest server-tracked DUYS totals</p></div>
            <span className="leaderboard-count">{data?.individuals.length ?? 0} users</span>
          </div>
          {data?.individuals.length ? (
            <div className="ranking-list">
              {data.individuals.map((entry) => (
                <article className={entry.rank <= 3 ? `ranking-row ranking-row-${entry.rank}` : "ranking-row"} key={entry.id}>
                  <span className="ranking-position">#{entry.rank}</span>
                  {entry.profilePhotoUrl ? (
                    <img className="ranking-avatar" src={entry.profilePhotoUrl} alt="" loading="lazy" />
                  ) : (
                    <img className="ranking-avatar" src="/avatar-placeholder.svg" alt="" loading="lazy" />
                  )}
                  <div className="ranking-person">
                    <strong>{entry.displayName}</strong>
                    <small className="ranking-country">{countryFlag(entry.countryCode)}{countryName(entry.countryCode)}</small>
                  </div>
                  <div className="ranking-score">
                    <strong>{formatNumber(entry.totalMined)}</strong>
                    <small>DUYS tracked</small>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state"><span className="empty-icon">D</span><h3>No ranked users yet</h3><p>Users with recorded DUYS rewards will appear here.</p></div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div><h2>Country leaderboard</h2><p>{metric === "AVERAGE_PER_USER" ? "Average tracked rewards per user" : "Total tracked rewards"}</p></div>
            <span className="leaderboard-count">{data?.countries.length ?? 0} countries</span>
          </div>
          {data?.countries.length ? (
            <div className="ranking-list">
              {data.countries.map((entry) => (
                <article className={entry.rank <= 3 ? `ranking-row ranking-row-country ranking-row-${entry.rank}` : "ranking-row ranking-row-country"} key={entry.countryCode}>
                  <span className="ranking-position">#{entry.rank}</span>
                  <div className="ranking-person">
                    <strong className="ranking-country">{countryFlag(entry.countryCode)}{countryName(entry.countryCode)}</strong>
                    <small>{entry.userCount} users</small>
                  </div>
                  <div className="ranking-score">
                    <strong>{formatNumber(metric === "AVERAGE_PER_USER" ? entry.averageMinedPerUser : entry.totalMined)}</strong>
                    <small>{metric === "AVERAGE_PER_USER" ? "DUYS average" : "DUYS total"}</small>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state"><span className="empty-icon">C</span><h3>No country rankings yet</h3><p>Countries with onboarded users and recorded rewards will appear here.</p></div>
          )}
        </section>
      </div>
    </div>
  );
}
