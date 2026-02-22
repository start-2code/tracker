import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Check, X } from "lucide-react";

interface InlineEditCellProps {
  value: string;
  options: string[];
  onSave: (value: string) => void;
  placeholder?: string;
  testId?: string;
}

export function InlineEditCell({ value, options, onSave, placeholder = "Click to edit", testId }: InlineEditCellProps) {
  const [editing, setEditing] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  useEffect(() => {
    if (!editing) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleCancel();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [editing]);

  const handleStartEdit = () => {
    setInputValue(value);
    setEditing(true);
    setShowDropdown(true);
  };

  const handleSave = () => {
    const trimmed = inputValue.trim();
    if (trimmed !== value) {
      onSave(trimmed);
    }
    setEditing(false);
    setShowDropdown(false);
  };

  const handleCancel = () => {
    setInputValue(value);
    setEditing(false);
    setShowDropdown(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  const handleSelectOption = (opt: string) => {
    setInputValue(opt);
    onSave(opt);
    setEditing(false);
    setShowDropdown(false);
  };

  const filteredOptions = options.filter(
    (o) => o.toLowerCase().includes(inputValue.toLowerCase()) && o !== inputValue
  );

  if (!editing) {
    return (
      <div
        className="cursor-pointer px-1.5 py-0.5 -mx-1.5 rounded hover:bg-muted/60 transition-colors text-sm whitespace-nowrap min-w-[60px] group"
        onClick={handleStartEdit}
        data-testid={testId}
        title="Click to edit"
      >
        {value || <span className="text-muted-foreground italic text-xs">{placeholder}</span>}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative" data-testid={`${testId}-editing`}>
      <div className="flex items-center gap-1">
        <Input
          ref={inputRef}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setShowDropdown(true);
          }}
          onKeyDown={handleKeyDown}
          className="h-7 text-sm w-[140px]"
          data-testid={`${testId}-input`}
        />
        <button
          onClick={handleSave}
          className="h-7 w-7 flex items-center justify-center rounded hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-600 dark:text-emerald-400 flex-shrink-0"
          data-testid={`${testId}-save`}
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleCancel}
          className="h-7 w-7 flex items-center justify-center rounded hover:bg-red-100 dark:hover:bg-red-900 text-red-500 dark:text-red-400 flex-shrink-0"
          data-testid={`${testId}-cancel`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {showDropdown && filteredOptions.length > 0 && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-popover border border-popover-border rounded-md shadow-md max-h-[160px] overflow-y-auto w-[140px]">
          {filteredOptions.map((opt) => (
            <button
              key={opt}
              className="w-full text-left px-2.5 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelectOption(opt)}
              data-testid={`${testId}-option-${opt}`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
