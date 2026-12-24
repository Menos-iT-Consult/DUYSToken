"use client";

import { useId, useState } from "react";
import { ISO_COUNTRIES } from "@duys/shared";

export function CountryPicker({
  value,
  onChange,
  required = false
}: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const listId = useId();
  const selected = ISO_COUNTRIES.find((country) => country.code === value);
  const [query, setQuery] = useState(selected?.name ?? "");

  function updateQuery(next: string) {
    setQuery(next);
    const normalized = next.trim().toLocaleLowerCase();
    const match = ISO_COUNTRIES.find((country) =>
      country.name.toLocaleLowerCase() === normalized || country.code.toLocaleLowerCase() === normalized
    );
    onChange(match?.code ?? "");
  }

  return (
    <>
      <input
        type="search"
        autoComplete="country-name"
        list={listId}
        required={required}
        value={selected?.name ?? query}
        placeholder="Search countries"
        aria-label="Search countries"
        onChange={(event) => updateQuery(event.target.value)}
      />
      <datalist id={listId}>
        {ISO_COUNTRIES.map((country) => (
          <option key={country.code} value={country.name} label={country.code} />
        ))}
      </datalist>
      <input type="hidden" name="countryCode" value={value} />
    </>
  );
}
