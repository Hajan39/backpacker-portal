import { Button } from "@ui/button";
import { X } from "lucide-react";
import type React from "react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

type LanguageModalProps = {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage: string;
  onLanguageChange: (language: string) => void;
};

type Language = {
  code: string;
  name: string;
  flag: string;
  nativeName: string;
};

const languages: Language[] = [
  {
    code: "en",
    name: "English",
    flag: "🇬🇧",
    nativeName: "English",
  },
  {
    code: "cs",
    name: "Czech",
    flag: "🇨🇿",
    nativeName: "Čeština",
  },
  {
    code: "es",
    name: "Spanish",
    flag: "🇪🇸",
    nativeName: "Español",
  },
  {
    code: "de",
    name: "German",
    flag: "🇩🇪",
    nativeName: "Deutsch",
  },
  {
    code: "fr",
    name: "French",
    flag: "🇫🇷",
    nativeName: "Français",
  },
  {
    code: "it",
    name: "Italian",
    flag: "🇮🇹",
    nativeName: "Italiano",
  },
  {
    code: "pt",
    name: "Portuguese",
    flag: "🇵🇹",
    nativeName: "Português",
  },
  {
    code: "pl",
    name: "Polish",
    flag: "🇵🇱",
    nativeName: "Polski",
  },
  {
    code: "nl",
    name: "Dutch",
    flag: "🇳🇱",
    nativeName: "Nederlands",
  },
  {
    code: "ru",
    name: "Russian",
    flag: "🇷🇺",
    nativeName: "Русский",
  },
  {
    code: "tr",
    name: "Turkish",
    flag: "🇹🇷",
    nativeName: "Türkçe",
  },
  {
    code: "zh",
    name: "Chinese",
    flag: "🇨🇳",
    nativeName: "中文",
  },
  {
    code: "ja",
    name: "Japanese",
    flag: "🇯🇵",
    nativeName: "日本語",
  },
  {
    code: "ko",
    name: "Korean",
    flag: "🇰🇷",
    nativeName: "한국어",
  },
  {
    code: "th",
    name: "Thai",
    flag: "🇹🇭",
    nativeName: "ไทย",
  },
  {
    code: "vi",
    name: "Vietnamese",
    flag: "🇻🇳",
    nativeName: "Tiếng Việt",
  },
];

const LanguageModal: React.FC<LanguageModalProps> = ({
  isOpen,
  onClose,
  currentLanguage,
  onLanguageChange,
}) => {
  const { t } = useTranslation();
  const modalRef = useRef<HTMLDivElement>(null);

  // Close modal when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  // Calculate number of columns based on number of languages
  const getColumnsCount = (languageCount: number): number => {
    if (languageCount <= 4) {
      return 1;
    }
    if (languageCount <= 8) {
      return 2;
    }
    return 3;
  };

  const columnsCount = getColumnsCount(languages.length);

  const handleLanguageSelect = (languageCode: string) => {
    onLanguageChange(languageCode);
    onClose();
  };

  if (!isOpen) {
    return null;
  }

  // Get grid class based on columns count
  const getGridClass = () => {
    if (columnsCount === 1) {
      return "grid-cols-1";
    }
    if (columnsCount === 2) {
      return "grid-cols-1 sm:grid-cols-2";
    }
    return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div
        aria-labelledby="language-modal-title"
        aria-modal="true"
        className="flex w-full max-w-2xl flex-col rounded-lg bg-white shadow-xl"
        ref={modalRef}
        role="dialog"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between p-6 pb-4">
          <h2
            className="font-semibold text-gray-900 text-xl"
            id="language-modal-title"
          >
            {t("navigation.language", "Language")}
          </h2>
          <Button
            aria-label={t("ui.modal.close", "Close modal")}
            className="h-8 w-8 p-0"
            onClick={onClose}
            size="sm"
            variant="ghost"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Language Grid — scrollable */}
        <div className="max-h-[60vh] overflow-y-auto px-6">
          <div className={`grid gap-4 pb-2 ${getGridClass()}`}>
            {languages.map((language) => (
              <button
                aria-pressed={currentLanguage === language.code}
                className={`group flex items-center space-x-3 rounded-lg border p-4 text-left transition-all hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  currentLanguage === language.code
                    ? "border-primary-500 bg-primary-50"
                    : "border-gray-200 bg-white"
                }`}
                key={language.code}
                onClick={() => handleLanguageSelect(language.code)}
                type="button"
              >
                <span
                  aria-label={`${language.name} flag`}
                  className="text-2xl"
                  role="img"
                >
                  {language.flag}
                </span>
                <div className="flex-1">
                  <div className="font-medium text-gray-900">
                    {language.nativeName}
                  </div>
                  <div className="text-gray-500 text-sm">{language.name}</div>
                </div>
                {currentLanguage === language.code && (
                  <div className="h-2 w-2 rounded-full bg-primary-500" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 justify-end p-6 pt-4">
          <Button onClick={onClose} variant="outline">
            {t("common.cancel", "Cancel")}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LanguageModal;
