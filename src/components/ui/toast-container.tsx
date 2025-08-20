import { createPortal } from 'react-dom';
import ToastItem, { type Toast } from './toast';

type ToastContainerProps = {
  toasts: Toast[];
  onRemove: (id: string) => void;
};

const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onRemove,
}) => {
  if (typeof window === 'undefined') {
    return null;
  }

  return createPortal(
    <div className="fixed top-4 right-4 z-50 space-y-3">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} onRemove={onRemove} toast={toast} />
      ))}
    </div>,
    document.body
  );
};

export default ToastContainer;
