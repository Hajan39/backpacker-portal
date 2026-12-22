import { Button } from "@ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui/dialog";
import type React from "react";
import { useTranslation } from "react-i18next";

type LanguageModalProps = {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage: string;
  onLanguageChange: (language: string) => void;
  onCloseAutoFocus?: (event: Event) => void;
};

/** Every other language covers only part of the interface. */
const COMPLETE_LANGUAGES = new Set(["en", "cs"]);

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
  onCloseAutoFocus,
}) => {
  const { t } = useTranslation();

  const handleLanguageSelect = (languageCode: string) => {
    onLanguageChange(languageCode);
    onClose();
  };

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      open={isOpen}
    >
      <DialogContent
        className="z-100 flex max-h-[calc(100dvh-2rem)] flex-col gap-0 rounded-2xl bg-white p-0 sm:max-w-2xl"
        onCloseAutoFocus={onCloseAutoFocus}
        overlayClassName="z-100 bg-slate-900/50"
      >
        <div className="shrink-0 p-6 pr-14 pb-4">
          <DialogTitle className="text-gray-900 text-xl">
            {t("navigation.language", "Language")}
          </DialogTitle>
          <DialogDescription className="mt-2">
            {t(
              "languages.dialogDescription",
              "Choose the language of the interface."
            )}
          </DialogDescription>
        </div>

        {/* Language Grid — scrollable */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6">
          <div className="grid grid-cols-1 gap-4 py-1 sm:grid-cols-2 lg:grid-cols-3">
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
                <span aria-hidden="true" className="text-2xl">
                  {language.flag}
                </span>
                <span className="flex-1">
                  <span className="block font-medium text-gray-900">
                    {language.nativeName}
                  </span>
                  <span className="block text-gray-600 text-sm">
                    {language.name}
                  </span>
                  {!COMPLETE_LANGUAGES.has(language.code) && (
                    <span className="block text-amber-800 text-xs">
                      {t(
                        "languages.partiallyTranslated",
                        "Partially translated"
                      )}
                    </span>
                  )}
                </span>
                {currentLanguage === language.code && (
                  <span className="h-2 w-2 rounded-full bg-primary-500" />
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
      </DialogContent>
    </Dialog>
  );
};

export default LanguageModal;
