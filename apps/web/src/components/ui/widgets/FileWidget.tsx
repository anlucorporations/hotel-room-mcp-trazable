"use client";

import { useEffect, useId, useMemo, useState, type DragEvent } from "react";

/**
 * Widget de **archivos**: área de arrastrar y soltar con vista previa de miniaturas y lista de
 * nombres. Acepta `accept` y un límite opcional `maxBytes` para marcar el estado de validación.
 */
export interface FileWidgetProps {
  readonly label: string;
  readonly files: readonly File[];
  readonly onChange: (files: readonly File[]) => void;
  readonly id?: string;
  readonly accept?: string;
  readonly multiple?: boolean;
  readonly maxBytes?: number;
  readonly disabled?: boolean;
  readonly help?: string;
  readonly error?: string | null;
  readonly dropText?: string;
  readonly testId?: string;
}

interface Preview {
  readonly file: File;
  readonly url: string | null;
}

export function FileWidget({
  label,
  files,
  onChange,
  id,
  accept,
  multiple = true,
  maxBytes,
  disabled,
  help,
  error,
  dropText = "Arrastra archivos aquí o pulsa para seleccionar",
  testId,
}: FileWidgetProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpId = help ? `${fieldId}-help` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const [dragging, setDragging] = useState(false);

  const previews = useMemo<readonly Preview[]>(
    () =>
      files.map((file) => ({
        file,
        url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      })),
    [files],
  );

  useEffect(
    () => () => {
      for (const preview of previews) {
        if (preview.url) URL.revokeObjectURL(preview.url);
      }
    },
    [previews],
  );

  const addFiles = (incoming: FileList | null): void => {
    if (!incoming || incoming.length === 0 || disabled) return;
    const accepted = Array.from(incoming).filter((file) => maxBytes === undefined || file.size <= maxBytes);
    onChange(multiple ? [...files, ...accepted] : accepted.slice(0, 1));
  };

  const onDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  };

  const state = error ? "is-invalid" : files.length > 0 ? "is-valid" : "";

  return (
    <div className="form-group">
      <label htmlFor={fieldId} className="form-label">
        {label}
      </label>
      <div
        className={`file-drop ${dragging ? "file-drop-active" : ""} ${state}`.trim()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <i className="bi bi-cloud-arrow-up" aria-hidden="true" />
        <label htmlFor={fieldId} className="d-block small mb-0">
          {dropText}
        </label>
        <input
          id={fieldId}
          type="file"
          className="visually-hidden"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={[helpId, errorId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
          data-testid={testId}
        />
      </div>
      {previews.length > 0 ? (
        <ul className="list-unstyled d-flex flex-wrap gap-2 mt-2 mb-0">
          {previews.map((preview, index) => (
            <li key={`${preview.file.name}-${index}`} className="d-flex align-items-center gap-2">
              {preview.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.url} alt="" className="rounded" width={48} height={48} />
              ) : (
                <i className="bi bi-paperclip" aria-hidden="true" />
              )}
              <span className="small">{preview.file.name}</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                aria-label={`Quitar ${preview.file.name}`}
                onClick={() => onChange(files.filter((_, current) => current !== index))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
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
