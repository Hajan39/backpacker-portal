import { Button } from '@ui/button';
import { X } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

interface LanguageModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentLanguage: string;
    onLanguageChange: (language: string) => void;
}

interface Language {
    code: string;
    name: string;
    flag: string;
    nativeName: string;
}

const languages: Language[] = [
    {
        code: 'en',
        name: 'English',
        flag: '🇬🇧',
        nativeName: 'English'
    },
    {
        code: 'cs',
        name: 'Czech',
        flag: '🇨🇿',
        nativeName: 'Čeština'
    },
    {
        code: 'es',
        name: 'Spanish',
        flag: '🇪🇸',
        nativeName: 'Español'
    },
    {
        code: 'de',
        name: 'German',
        flag: '🇩🇪',
        nativeName: 'Deutsch'
    },
    {
        code: 'fr',
        name: 'French',
        flag: '🇫🇷',
        nativeName: 'Français'
    },
    {
        code: 'it',
        name: 'Italian',
        flag: '🇮🇹',
        nativeName: 'Italiano'
    },
    {
        code: 'pt',
        name: 'Portuguese',
        flag: '🇵🇹',
        nativeName: 'Português'
    },
    {
        code: 'pl',
        name: 'Polish',
        flag: '🇵🇱',
        nativeName: 'Polski'
    }
];

const LanguageModal: React.FC<LanguageModalProps> = ({
    isOpen,
    onClose,
    currentLanguage,
    onLanguageChange
}) => {
    const { t } = useTranslation();
    const modalRef = useRef<HTMLDivElement>(null);

    // Close modal when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            // Prevent body scroll when modal is open
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    // Close modal on Escape key
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose]);

    // Calculate number of columns based on number of languages
    const getColumnsCount = (languageCount: number): number => {
        if (languageCount <= 4) return 1;
        if (languageCount <= 8) return 2;
        return 3;
    };

    const columnsCount = getColumnsCount(languages.length);

    const handleLanguageSelect = (languageCode: string) => {
        onLanguageChange(languageCode);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <div
                ref={modalRef}
                className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="language-modal-title"
            >
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <h2
                        id="language-modal-title"
                        className="text-xl font-semibold text-gray-900"
                    >
                        {t('navigation.language', 'Language')}
                    </h2>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClose}
                        className="h-8 w-8 p-0"
                        aria-label={t('ui.modal.close', 'Close modal')}
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                {/* Language Grid */}
                <div
                    className={`grid gap-4 ${columnsCount === 1
                        ? 'grid-cols-1'
                        : columnsCount === 2
                            ? 'grid-cols-1 sm:grid-cols-2'
                            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        }`}
                >
                    {languages.map((language) => (
                        <button
                            key={language.code}
                            onClick={() => handleLanguageSelect(language.code)}
                            className={`group flex items-center space-x-3 rounded-lg border p-4 text-left transition-all hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 ${currentLanguage === language.code
                                ? 'border-primary-500 bg-primary-50'
                                : 'border-gray-200 bg-white'
                                }`}
                            aria-pressed={currentLanguage === language.code}
                        >
                            <span className="text-2xl" role="img" aria-label={`${language.name} flag`}>
                                {language.flag}
                            </span>
                            <div className="flex-1">
                                <div className="font-medium text-gray-900">
                                    {language.nativeName}
                                </div>
                                <div className="text-sm text-gray-500">
                                    {language.name}
                                </div>
                            </div>
                            {currentLanguage === language.code && (
                                <div className="h-2 w-2 rounded-full bg-primary-500" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Footer */}
                <div className="mt-6 flex justify-end">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default LanguageModal;
