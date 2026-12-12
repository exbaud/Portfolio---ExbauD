import { useEffect, useRef, useState } from 'react';
import type { CommandCategory, CommandPaletteItem } from '../types';
import { filterCommands } from '../utils/commandPalette';

type CommandPaletteProps = {
  isOpen: boolean;
  onClose: () => void;
  items: readonly CommandPaletteItem[];
  onExecute: (item: CommandPaletteItem) => void;
  title: string;
  placeholder: string;
  emptyText: string;
  closeLabel: string;
};

const CATEGORY_ORDER: readonly CommandCategory[] = [
  'Pages',
  'Projects',
  'Actions',
  'Links',
];

export function CommandPalette({
  isOpen,
  onClose,
  items,
  onExecute,
  title,
  placeholder,
  emptyText,
  closeLabel,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const filtered = filterCommands(items, query);

  const orderedItems: CommandPaletteItem[] = [];
  for (const category of CATEGORY_ORDER) {
    for (const item of filtered) {
      if (item.category === category) {
        orderedItems.push(item);
      }
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    setQuery('');
    setActiveIndex(0);

    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = previousOverflow;
      if (previousFocusRef.current && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (activeIndex >= orderedItems.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, orderedItems.length]);

  useEffect(() => {
    if (!isOpen) return;
    const activeButton = optionRefs.current[activeIndex];
    if (activeButton) {
      activeButton.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen]);

  if (!isOpen) return null;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (orderedItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % orderedItems.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (orderedItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + orderedItems.length) % orderedItems.length);
      }
      return;
    }

    if (event.key === 'Enter') {
      const selected = orderedItems[activeIndex];
      if (selected) {
        event.preventDefault();
        onExecute(selected);
      }
    }
  };

  let runningIndex = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-14 sm:pt-20"
      role="presentation"
      onKeyDown={handleKeyDown}
    >
      <div
        className="fixed inset-0 bg-black/75"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-xl border border-[#C87A3E]/50 bg-[#12161C] text-[#E8EDF5]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#232A35] bg-[#0B0D10] px-4 py-1">
          <span className="font-display text-sm font-bold text-[#E8EDF5]">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="font-mono-tech inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-xs text-[#2777FF] hover:underline cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div className="border-b border-[#232A35] bg-[#0B0D10] px-4 py-1">
          <label htmlFor="command-palette-input" className="sr-only">
            {placeholder}
          </label>
          <input
            id="command-palette-input"
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={placeholder}
            className="min-h-[44px] w-full bg-transparent text-sm text-[#E8EDF5] placeholder:text-[#9AA7B8] focus:outline-none"
          />
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2" role="listbox" aria-label={title}>
          {orderedItems.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[#9AA7B8]">{emptyText}</p>
          ) : (
            CATEGORY_ORDER.map((category) => {
              const groupItems = orderedItems.filter((item) => item.category === category);
              if (groupItems.length === 0) return null;

              return (
                <div key={category} className="mb-2 last:mb-0">
                  <div className="font-mono-tech px-2 py-1 text-xs font-medium text-[#C87A3E]">
                    {category}
                  </div>
                  {groupItems.map((item) => {
                    const currentIdx = runningIndex;
                    runningIndex += 1;
                    const isActive = currentIdx === activeIndex;

                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          optionRefs.current[currentIdx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(currentIdx)}
                        onClick={() => onExecute(item)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm cursor-pointer ${
                          isActive
                            ? 'bg-[#2777FF] text-white'
                            : 'text-[#E8EDF5] hover:bg-[#1B212B]'
                        }`}
                      >
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-medium">{item.label}</span>
                          <span
                            className={`ml-2 text-xs ${
                              isActive ? 'text-white/90' : 'text-[#9AA7B8]'
                            }`}
                          >
                            ({item.subtitle})
                          </span>
                        </span>
                        <span className="font-mono-tech shrink-0 text-xs">
                          {isActive ? 'Enter' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="font-mono-tech border-t border-[#232A35] px-4 py-2 text-xs text-[#9AA7B8]">
          Up/Down navigate · Enter open · Esc close
        </div>
      </div>
    </div>
  );
}
