"use client";

import { useId } from "react";

/**
 * Widget de **fecha** (propuesta de layouts Bootstrap §6): selector de calendario con icono,
 * etiqueta asociada, ayuda opcional y estado de validación (`is-valid` / `is-invalid`).
 */
export interface DateWidgetProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly name?: string;
  readonly id?: string;
  readonly min?: string;
  readonly max?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly help?: string;
  readonly error?: string | null;
  readonly testId?: string;
}

export function DateWidget({
  label,
  value,
  onChange,
  name,
  id,
  min,
  max,
  required,
  disabled,
  help,
  error,
  testId,
}: DateWidgetProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpId = help ? `${fieldId}-help` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const state = error ? "is-invalid" : value ? "is-valid" : "";

  return (
    <div className="form-group">
      <label htmlFor={fieldId} className="form-label">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <div className="input-with-icon">
        <i className="bi bi-calendar3 widget-icon" aria-hidden="true" />
        <input
          id={fieldId}
          name={name}
          type="date"
          className={`form-control ${state}`.trim()}
          value={value}
          min={min}
          max={max}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={[helpId, errorId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => onChange(event.target.value)}
          data-testid={testId}
        />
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
