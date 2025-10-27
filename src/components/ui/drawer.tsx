import { X } from 'lucide-react';
import type React from 'react';
import { useTranslation } from 'react-i18next';

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
};

const Drawer: React.FC<DrawerProps> = ({ open, onClose, children, title }) => {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* Backdrop */}
      <button
        aria-label={t('ui.drawer.close', 'Close drawer')}
        className={`fixed inset-0 bg-black transition-opacity duration-300 ease-in-out ${
          open ? 'opacity-50' : 'opacity-0'
        }`}
        onClick={onClose}
        type="button"
      />

      {/* Drawer Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-sm transform rounded-l-lg border-gray-200 border-l bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-gray-200 border-b bg-gray-50 p-4">
          {title && (
            <h2 className="font-semibold text-gray-900 text-lg">{title}</h2>
          )}
          <button
            aria-label={t('ui.drawer.closeMenu', 'Close menu')}
            className="rounded-md p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            onClick={onClose}
            type="button"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export default Drawer;
