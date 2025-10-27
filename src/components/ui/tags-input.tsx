import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

type TagsInputProps = {
  id?: string;
  name?: string;
  value: string[];
  placeholder?: string;
  onChange: (tags: string[]) => void;
  disabled?: boolean;
};

const TagsInput: React.FC<TagsInputProps> = ({
  id,
  name,
  value,
  placeholder,
  onChange,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState<string>('');

  const addTag = (raw: string) => {
    const tag = raw.trim();
    if (!tag) {
      return;
    }
    if (value.includes(tag)) {
      return;
    }
    onChange([...value, tag]);
    setInputValue('');
  };

  const removeTag = (tag: string) => {
    onChange(value.filter((t) => t !== tag));
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(inputValue);
    } else if (
      e.key === 'Backspace' &&
      inputValue.length === 0 &&
      value.length > 0
    ) {
      // Remove last tag when input is empty
      e.preventDefault();
      const next = [...value];
      next.pop();
      onChange(next);
    }
  };

  return (
    <div className="w-full rounded-md border border-primary-300 px-2 py-2 shadow-sm focus-within:ring-2 focus-within:ring-primary-500 hover:border-primary-400">
      <div className="flex flex-wrap items-center gap-2">
        {value.map((tag) => (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2 py-1 text-primary-800 text-xs"
            key={tag}
          >
            {tag}
            <button
              aria-label={t('ui.tagsInput.removeTag', 'Remove tag')}
              className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary-200 text-primary-800 hover:bg-primary-300"
              onClick={() => removeTag(tag)}
              type="button"
            >
              <svg
                className="h-3 w-3"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <title>{t('ui.tagsInput.removeTag', 'Remove tag')}</title>
                <line x1="18" x2="6" y1="6" y2="18" />
                <line x1="6" x2="18" y1="6" y2="18" />
              </svg>
            </button>
          </span>
        ))}
        <input
          className="flex-1 border-0 bg-transparent px-2 py-1 text-sm outline-none focus:ring-0"
          disabled={disabled}
          id={id}
          name={name}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          type="text"
          value={inputValue}
        />
      </div>
    </div>
  );
};

export default TagsInput;
