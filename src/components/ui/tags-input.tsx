import React, { useState } from 'react';

interface TagsInputProps {
    id?: string;
    name?: string;
    value: string[];
    placeholder?: string;
    onChange: (tags: string[]) => void;
}

const TagsInput: React.FC<TagsInputProps> = ({ id, name, value, placeholder, onChange }) => {
    const [inputValue, setInputValue] = useState<string>('');

    const addTag = (raw: string) => {
        const tag = raw.trim();
        if (!tag) return;
        if (value.includes(tag)) return;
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
        } else if (e.key === 'Backspace' && inputValue.length === 0 && value.length > 0) {
            // Remove last tag when input is empty
            e.preventDefault();
            const next = [...value];
            next.pop();
            onChange(next);
        }
    };

    return (
        <div
            className="w-full rounded-md border border-gray-300 px-2 py-2 shadow-sm focus-within:ring-2 focus-within:ring-primary-500"
        >
            <div className="flex flex-wrap items-center gap-2">
                {value.map((tag) => (
                    <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2 py-1 text-primary-800 text-xs"
                    >
                        {tag}
                        <button
                            type="button"
                            aria-label={`Remove tag ${tag}`}
                            className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary-200 text-primary-800 hover:bg-primary-300"
                            onClick={() => removeTag(tag)}
                        >
                            <svg
                                className="h-3 w-3"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </span>
                ))}
                <input
                    id={id}
                    name={name}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="flex-1 border-0 bg-transparent px-2 py-1 text-sm outline-none focus:ring-0"
                    placeholder={placeholder}
                    type="text"
                />
            </div>
        </div>
    );
};

export default TagsInput;

