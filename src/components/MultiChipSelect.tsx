"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export interface ChipOption {
  value: string;
  label: string;
  hint?: string;
}

interface MultiChipSelectProps {
  options: ChipOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  emptyText?: string;
  maxVisible?: number;
}

export function MultiChipSelect({
  options,
  selected,
  onChange,
  placeholder,
  emptyText,
  maxVisible = 100
}: MultiChipSelectProps): React.JSX.Element {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent): void {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const selectedOptions = useMemo(
    () =>
      selected.map(
        (v) => options.find((o) => o.value === v) ?? { value: v, label: v }
      ),
    [selected, options]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return options.filter((o) => {
      if (selectedSet.has(o.value)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(q);
    });
  }, [options, selectedSet, query]);

  function add(value: string): void {
    onChange([...selected, value]);
    setQuery("");
  }

  function remove(value: string): void {
    onChange(selected.filter((v) => v !== value));
  }

  return (
    <div className="ms" ref={rootRef}>
      <div
        className="ms-control"
        onClick={() => setOpen(true)}
        role="button"
        tabIndex={-1}
      >
        {selectedOptions.map((o) => (
          <span className="ms-chip" key={o.value}>
            {o.label}
            <button
              type="button"
              className="ms-chip-x"
              onClick={(e) => {
                e.stopPropagation();
                remove(o.value);
              }}
              aria-label={`Remove ${o.label}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          className="ms-input"
          value={query}
          placeholder={selectedOptions.length === 0 ? placeholder : ""}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
      </div>
      {open && (
        <div className="ms-menu">
          {filtered.length === 0 ? (
            <div className="ms-empty">{emptyText ?? "No matches"}</div>
          ) : (
            filtered.slice(0, maxVisible).map((o) => (
              <button
                type="button"
                className="ms-option"
                key={o.value}
                onClick={() => add(o.value)}
              >
                <span className="ms-option-label">{o.label}</span>
                {o.hint && <span className="ms-option-hint">{o.hint}</span>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
