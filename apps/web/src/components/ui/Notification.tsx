"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";

/**
 * Notificación flotante a pantalla completa (propuesta de layouts Bootstrap §5).
 *
 * Cada aviso se pinta como una banda flotante bajo la cabecera fija con icono, título, mensaje
 * y botón de cierre. Éxito e información se ocultan solos a los 5 s; advertencia y error
 * permanecen hasta que la persona los cierra. El contenedor usa `aria-live` (`assertive` para
 * errores críticos y `polite` para el resto) para que los lectores de pantalla lo anuncien.
 */
export type NotificationType = "success" | "info" | "warning" | "error";

export interface NotificationItem {
  readonly id: string;
  readonly type: NotificationType;
  readonly title: string;
  readonly message?: string;
}

const ICON: Readonly<Record<NotificationType, string>> = {
  success: "bi bi-check-circle-fill",
  info: "bi bi-info-circle-fill",
  warning: "bi bi-exclamation-triangle-fill",
  error: "bi bi-x-circle-fill",
};

const AUTO_HIDE_MS: Readonly<Record<NotificationType, number | null>> = {
  success: 5000,
  info: 5000,
  warning: null,
  error: null,
};

/** Props del componente presentacional (reutilizable sin el proveedor). */
export interface NotificationProps {
  readonly type: NotificationType;
  readonly title: string;
  readonly message?: string;
  readonly onClose: () => void;
  /** Texto accesible del botón de cierre; por defecto «Cerrar». */
  readonly closeLabel?: string;
  /** Identificador para pruebas. */
  readonly testId?: string;
}

export function Notification({
  type,
  title,
  message,
  onClose,
  closeLabel,
  testId = "notification",
}: NotificationProps) {
  const t = useTranslations("common");
  const label = closeLabel ?? t("close");
  const assertive = type === "error";

  useEffect(() => {
    const timeout = AUTO_HIDE_MS[type];
    if (timeout === null) return;
    const handle = window.setTimeout(onClose, timeout);
    return () => window.clearTimeout(handle);
  }, [type, onClose]);

  return (
    <div
      className="floating-notice"
      role={assertive ? "alert" : "status"}
      aria-live={assertive ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <div className={`alert notice-${type} align-items-start`} data-testid={testId} data-notification-type={type}>
        <i className={`${ICON[type]} fs-5 flex-shrink-0`} aria-hidden="true" />
        <div className="flex-grow-1 min-w-0">
          <strong className="d-block">{title}</strong>
          {message !== undefined && message.length > 0 ? <span className="small d-block">{message}</span> : null}
        </div>
        <button type="button" className="notice-close" onClick={onClose} aria-label={label}>
          ×
        </button>
      </div>
    </div>
  );
}

interface NotificationContextValue {
  readonly notify: (input: {
    readonly type: NotificationType;
    readonly title: string;
    readonly message?: string;
  }) => string;
  readonly dismiss: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

let notificationSequence = 0;
const nextNotificationId = (): string => `notice-${(notificationSequence += 1)}`;

/** Proveedor global: cualquier pantalla puede lanzar avisos flotantes con `useNotifications`. */
export function NotificationProvider({ children }: { readonly children: ReactNode }) {
  const [items, setItems] = useState<readonly NotificationItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback<NotificationContextValue["notify"]>((input) => {
    const id = nextNotificationId();
    setItems((current) => [...current, { id, ...input }].slice(-4));
    return id;
  }, []);

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <div className="floating-notice-stack" data-testid="notification-stack">
        {items.map((item) => (
          <Notification
            key={item.id}
            type={item.type}
            title={item.title}
            message={item.message}
            onClose={() => dismiss(item.id)}
            testId={`notification-${item.type}`}
          />
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const value = useContext(NotificationContext);
  if (value === null) {
    // Fuera del proveedor (p. ej. una prueba aislada) se degrada a no-op en vez de romper la UI.
    return {
      notify: () => "",
      dismiss: () => undefined,
    };
  }
  return value;
}
