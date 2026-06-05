
// Decoupled, module-level toast event bus. Non-React modules (e.g. azureService)
// can emit toasts without importing React; ToastContainer subscribes and renders.

export type ToastType = 'error' | 'warning' | 'info' | 'success';

export interface Toast {
    id: string;
    type: ToastType;
    message: string;
}

type Listener = (toast: Toast) => void;

const listeners = new Set<Listener>();
const recentByMessage = new Map<string, number>();
let seq = 0;

export const toastBus = {
    subscribe(fn: Listener): () => void {
        listeners.add(fn);
        return () => { listeners.delete(fn); };
    },

    /** Emit a toast. Identical messages within 5s are de-duped to avoid spam. */
    emit(type: ToastType, message: string): void {
        const now = Date.now();
        const last = recentByMessage.get(message);
        if (last && now - last < 5000) return;
        recentByMessage.set(message, now);

        const toast: Toast = { id: `toast-${++seq}`, type, message };
        listeners.forEach(l => {
            try { l(toast); } catch { /* listener errors must not break emitters */ }
        });
    },
};
