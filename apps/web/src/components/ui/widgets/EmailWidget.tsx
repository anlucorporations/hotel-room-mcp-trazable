"use client";

import { useId, useState } from "react";

/** Validación de formato de correo electrónico (el esquema del servidor es la autoridad final). */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Widget de **email**: campo con icono de sobre y validación de formato en tiempo real
 * (estado pendiente → válido / inválido) con mensaje inline.
 */
export interface EmailWidgetProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly name?: string;
  readonly id?: string;
  readonly placeholder?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly help?: string;
  readonly error?: string | null;
  readonly invalidMessage?: string;
  readonly testId?: string;
}

export function EmailWidget({
  label,
  value,
  onChange,
  name,
  id,
  placeholder,
  required,
  disabled,
  help,
  error,
  invalidMessage = "Introduce un email válido",
  testId,
}: EmailWidgetProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpId = help ? `${fieldId}-help` : undefined;
  const [touched, setTouched] = useState(false);

  const formatInvalid = touched && value.trim().length > 0 && !EMAIL_PATTERN.test(value.trim());
  const message = error ?? (formatInvalid ? invalidMessage : null);
  const errorId = message ? `${fieldId}-error` : undefined;
  const state = message ? "is-invalid" : EMAIL_PATTERN.test(value.trim()) ? "is-valid" : "";

  return (
    <div className="form-group">
      <label htmlFor={fieldId} className="form-label">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <div className="input-with-icon">
        <i className="bi bi-envelope widget-icon" aria-hidden="true" />
        <input
          id={fieldId}
          name={name}
          type="email"
          autoComplete="email"
          className={`form-control ${state}`.trim()}
          value={value}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={message ? true : undefined}
          aria-describedby={[helpId, errorId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => setTouched(true)}
          data-testid={testId}
        />
      </div>
      {help ? (
        <div id={helpId} className="form-text">
          {help}
        </div>
      ) : null}
      {message ? (
        <div id={errorId} className="invalid-feedback d-block">
          {message}
        </div>
      ) : null}
    </div>
  );
}
