"use client";

import { useEffect, useState } from "react";

type ConfigValue = boolean | number | string | null;
type ConfigRow = {
  key: string;
  category: string;
  description: string;
  valueType: string;
  valueJson: ConfigValue;
};
type EnvironmentVariable = { name: string; configured: boolean };

async function responseJson(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = typeof body === "object" && body !== null && "error" in body
      ? body.error
      : null;
    const message = typeof error === "object" && error !== null && "message" in error &&
      typeof error.message === "string"
      ? error.message
      : "The request failed.";
    throw new Error(message);
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseConfigRows(value: unknown): ConfigRow[] {
  if (!isRecord(value) || !Array.isArray(value.configs)) {
    throw new Error("The server returned an invalid configuration response.");
  }
  return value.configs.map((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.key !== "string" ||
      typeof entry.category !== "string" ||
      typeof entry.description !== "string" ||
      typeof entry.valueType !== "string" ||
      !(typeof entry.valueJson === "boolean" ||
        typeof entry.valueJson === "number" ||
        typeof entry.valueJson === "string" ||
        entry.valueJson === null)
    ) {
      throw new Error("The server returned an invalid configuration entry.");
    }
    return {
      key: entry.key,
      category: entry.category,
      description: entry.description,
      valueType: entry.valueType,
      valueJson: entry.valueJson
    };
  });
}

function parseEnvironmentVariables(value: unknown): EnvironmentVariable[] {
  if (!isRecord(value) || !Array.isArray(value.variables)) {
    throw new Error("The server returned an invalid environment status response.");
  }
  return value.variables.map((entry) => {
    if (!isRecord(entry) || typeof entry.name !== "string" || typeof entry.configured !== "boolean") {
      throw new Error("The server returned an invalid environment variable status.");
    }
    return { name: entry.name, configured: entry.configured };
  });
}

function inputValue(row: ConfigRow, raw: string): ConfigValue {
  if (row.valueType === "integer" || row.valueType === "number") {
    if (!raw.trim()) throw new Error("Enter a value before saving.");
    const value = Number(raw);
    if (!Number.isFinite(value)) throw new Error("Enter a valid number.");
    return value;
  }
  if (row.valueType === "object") {
    if (!raw.trim()) return null;
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new Error("Enter a non-negative whole number, or leave empty for no override.");
    }
    return value;
  }
  return raw;
}

export function AdminRuntimeConfiguration() {
  const [rows, setRows] = useState<ConfigRow[]>([]);
  const [variables, setVariables] = useState<EnvironmentVariable[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setBusy(true);
    setError("");
    try {
      const [configBody, environmentBody] = await Promise.all([
        responseJson(await fetch("/api/admin/config", { cache: "no-store" })),
        responseJson(await fetch("/api/admin/environment", { cache: "no-store" }))
      ]);
      const configs = parseConfigRows(configBody);
      setRows(configs);
      setDrafts(Object.fromEntries(configs.map((row) => [row.key, row.valueJson === null ? "" : String(row.valueJson)])));
      setVariables(parseEnvironmentVariables(environmentBody));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load configuration.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function save(row: ConfigRow) {
    setSaving(row.key);
    setError("");
    setNotice("");
    try {
      const value = row.valueType === "boolean" ? drafts[row.key] === "true" : inputValue(row, drafts[row.key] ?? "");
      const response = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: row.key, value })
      });
      await responseJson(response);
      setNotice(`${row.key} saved.`);
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this setting.");
    } finally {
      setSaving(null);
    }
  }

  const grouped = rows.reduce<Record<string, ConfigRow[]>>((result, row) => {
    (result[row.category] ??= []).push(row);
    return result;
  }, {});

  return (
    <div className="page-stack">
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="kyc-notice" role="status">{notice}</p>}
      <section className="panel">
        <div className="panel-heading">
          <div><span className="eyebrow">Runtime settings</span><h2>Application configuration</h2></div>
          <button className="button button-small button-secondary" type="button" onClick={() => void load()} disabled={busy}>Refresh</button>
        </div>
        {busy && rows.length === 0 ? <p>Loading configuration…</p> : rows.length === 0 ? <p>No database-backed runtime settings are configured yet.</p> : Object.entries(grouped).map(([category, configs]) => (
          <div className="config-group" key={category}>
            <h3>{category}</h3>
            {configs.map((row) => (
              <div className="config-row" key={row.key}>
                <div><strong>{row.key}</strong><p>{row.description}</p></div>
                <div className="config-editor">
                  {row.valueType === "boolean" ? (
                    <select aria-label={row.key} value={drafts[row.key] ?? "false"} onChange={(event) => setDrafts((current) => ({ ...current, [row.key]: event.target.value }))}>
                      <option value="true">Enabled</option><option value="false">Disabled</option>
                    </select>
                  ) : (
                    <input
                      aria-label={row.key}
                      type={row.valueType === "number" || row.valueType === "integer" ? "number" : "text"}
                      step={row.valueType === "integer" ? "1" : row.valueType === "number" ? "any" : undefined}
                      value={drafts[row.key] ?? ""}
                      onChange={(event) => setDrafts((current) => ({ ...current, [row.key]: event.target.value }))}
                    />
                  )}
                  <button className="button button-small button-secondary" type="button" disabled={saving !== null || busy} onClick={() => void save(row)}>
                    {saving === row.key ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>
      <section className="panel">
        <span className="eyebrow">Vercel environment</span>
        <h2>Secret and deployment variable status</h2>
        <p>Only configured/not-configured status is shown. Secret values remain in Vercel and are never returned by this page or stored in the application database.</p>
        <ul className="environment-status">
          {variables.map((variable) => (
            <li key={variable.name}><code>{variable.name}</code><strong>{variable.configured ? "Configured" : "Not configured"}</strong></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
