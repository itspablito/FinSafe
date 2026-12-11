import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import './Toast.css';

export type TipoToast = 'exito' | 'error' | 'info';

interface ToastItem {
  id: number;
  mensaje: string;
  tipo: TipoToast;
}

interface ToastContextValue {
  mostrarToast: (mensaje: string, tipo?: TipoToast) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DURACION_MS = 3500;

export function ToastProvider({ children }: { readonly children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const contadorId = useRef(0);

  const cerrarToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const mostrarToast = useCallback(
    (mensaje: string, tipo: TipoToast = 'info') => {
      contadorId.current += 1;
      const id = contadorId.current;

      setToasts((prev) => [...prev, { id, mensaje, tipo }]);

      globalThis.setTimeout(() => {
        cerrarToast(id);
      }, DURACION_MS);
    },
    [cerrarToast],
  );

  const value = useMemo(() => ({ mostrarToast }), [mostrarToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-contenedor" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tipo === 'error' ? 'alert' : 'status'}
            className={`toast-item toast-item--${toast.tipo}`}
          >
            <p className="toast-mensaje">{toast.mensaje}</p>
            <button
              type="button"
              className="toast-cerrar"
              onClick={() => cerrarToast(toast.id)}
              aria-label="Cerrar notificación"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast debe usarse dentro de ToastProvider');
  }
  return ctx;
}