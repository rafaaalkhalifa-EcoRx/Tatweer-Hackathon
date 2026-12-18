"use client";
import { useId, useRef, useState } from "react";
import { inputCls } from "./ui";

/**
 * Editable combobox with list autocomplete (WAI-ARIA 1.2 pattern).
 * Typing filters the list; Arrow keys move, Enter picks, Escape closes.
 */
export function Combobox<T>({
  label,
  hint,
  error,
  value,
  onInput,
  search,
  itemKey,
  renderItem,
  onPick,
  emptyText,
  placeholder,
  freeTextOption,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  value: string;
  onInput: (v: string) => void;
  search: (q: string) => T[];
  itemKey: (t: T) => string;
  renderItem: (t: T) => React.ReactNode;
  onPick: (t: T) => void;
  emptyText: string;
  placeholder?: string;
  /** Shown as the last option when the query has no exact match, e.g. "Use “xyz”". */
  freeTextOption?: { label: (q: string) => string; onPick: (q: string) => void };
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const results = open ? search(value) : [];
  const showFree = Boolean(freeTextOption && value.trim().length >= 2);
  const count = results.length + (showFree ? 1 : 0);

  function pick(i: number) {
    if (i < results.length) onPick(results[i]);
    else if (showFree) freeTextOption!.onPick(value.trim());
    setOpen(false);
    setActive(-1);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (count ? (a + 1) % count : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (count ? (a - 1 + count) % count : -1));
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-2 block text-[15px] text-ink">
        {label}
      </label>
      <input
        ref={input}
        id={id}
        role="combobox"
        aria-expanded={open && value.trim().length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        className={inputCls}
        value={value}
        onChange={(e) => {
          onInput(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKey}
        maxLength={120}
      />
      {open && value.trim().length > 0 && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-[10px] border border-line-2 bg-card py-1 shadow-[0_12px_32px_-12px_rgba(31,27,22,0.35)]"
        >
          {results.map((r, i) => (
            <li
              key={itemKey(r)}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(i)}
              className={`cursor-pointer px-4 py-2.5 text-[15px] ${i === active ? "bg-accent-soft" : "hover:bg-raised"}`}
            >
              {renderItem(r)}
            </li>
          ))}
          {!results.length && !showFree && <li className="px-4 py-2.5 text-[15px] text-ink-3">{emptyText}</li>}
          {showFree && (
            <li
              id={`${id}-opt-${results.length}`}
              role="option"
              aria-selected={active === results.length}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(results.length)}
              className={`cursor-pointer border-t border-line px-4 py-2.5 text-[15px] text-ink-2 ${active === results.length ? "bg-accent-soft" : "hover:bg-raised"}`}
            >
              {freeTextOption!.label(value.trim())}
            </li>
          )}
        </ul>
      )}
      {error ? (
        <p id={`${id}-err`} className="mt-2 text-sm text-dispose">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
