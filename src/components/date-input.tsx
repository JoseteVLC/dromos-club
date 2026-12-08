"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Icon } from "@/components/icon";
import { CalendarPicker } from "@/components/calendar-picker";

/**
 * Campo de fecha que siempre se lee en formato europeo (lun, 16 nov 2026) y abre nuestro calendario
 * (semana en lunes, en el idioma de la app), aunque el navegador o el sistema estén en inglés de EE. UU.
 * El valor que se envía sigue siendo AAAA-MM-DD (campo oculto).
 */
export function DateInput({
  id,
  name,
  value,
  defaultValue,
  onChange,
  required,
  className = "",
  min,
  max,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  required?: boolean;
  className?: string;
  min?: string;
  max?: string;
}) {
  const { locale } = useI18n();
  const [inner, setInner] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const v = value ?? inner;
  const label = v
    ? new Date(v + "T12:00:00Z").toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : "dd/mm/aaaa";
  return (
    <div className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="input flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
      >
        <span className={v ? "" : "text-muted"}>{label}</span>
        <Icon name="calendar" size={16} />
      </button>
      {name && <input type="hidden" name={name} value={v} required={required} />}
      {open && (
        <CalendarPicker
          value={v || undefined}
          min={min}
          max={max}
          align="left"
          onClose={() => setOpen(false)}
          onSelect={(nv) => {
            setOpen(false);
            setInner(nv);
            onChange?.(nv);
          }}
        />
      )}
    </div>
  );
}
