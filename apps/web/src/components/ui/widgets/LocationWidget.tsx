"use client";

import { useId } from "react";

/**
 * Widget de **ubicación**: campo de texto con icono de posición y botón para abrir la búsqueda
 * en el mapa (OpenStreetMap) con el valor actual.
 */
export interface LocationWidgetProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onLocate?: (value: string) => void;
  readonly name?: string;
  readonly id?: string;
  readonly placeholder?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly help?: string;
  readonly error?: string | null;
  readonly locateLabel?: string;
  readonly testId?: string;
}

export function LocationWidget({
  label,
  value,
  onChange,
  onLocate,
  name,
  id,
  placeholder,
  required,
  disabled,
  help,
  error,
  locateLabel = "Buscar en el mapa",
  testId,
}: LocationWidgetProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpId = help ? `${fieldId}-help` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const state = error ? "is-invalid" : value ? "is-valid" : "";
  const locate = (): void => {
    if (onLocate) {
      onLocate(value);
      return;
    }
    const query = encodeURIComponent(value.trim());
    if (query.length > 0) {
      window.open(`https://www.openstreetmap.org/search?query=${query}`, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="form-group">
      <label htmlFor={fieldId} className="form-label">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <div className="input-group">
        <span className="input-group-text" aria-hidden="true">
          <i className="bi bi-geo-alt" />
        </span>
        <input
          id={fieldId}
          name={name}
          type="text"
          className={`form-control ${state}`.trim()}
          value={value}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={[helpId, errorId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => onChange(event.target.value)}
          data-testid={testId}
        />
        <button type="button" className="btn btn-outline-brand" onClick={locate} disabled={disabled}>
          <i className="bi bi-map" aria-hidden="true" />
          <span>{locateLabel}</span>
        </button>
      </div>
      {help ? (
        <div id={helpId} className="form-text">
          {help}
        </div>
      ) : null}
      {error ? (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      ) : null}
    </div>
  );
}
