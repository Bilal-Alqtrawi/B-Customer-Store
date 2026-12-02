"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { Search, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductOption {
  id: string;
  name: string;
  price: number;
}

interface ProductSearchSelectProps {
  options: ProductOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  noResultsText?: string;
  disabled?: boolean;
  currencyFormatter: (amount: number) => string;
}

export function ProductSearchSelect({
  options,
  value,
  onChange,
  placeholder = "اختر...",
  searchPlaceholder = "بحث...",
  noResultsText = "لا توجد نتائج",
  disabled = false,
  currencyFormatter,
}: ProductSearchSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // إغلاق القائمة عند الضغط خارج المكون
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // تصفية الخيارات بناءً على نص البحث
  const filteredOptions = useMemo(() => {
    return options.filter((option) =>
      option.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [options, searchQuery]);

  // العثور على المنتج المحدد حالياً لعرض اسمه
  const selectedOption = useMemo(() => {
    return options.find((o) => o.id === value);
  }, [options, value]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex h-9 w-full items-center justify-between rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-xs transition-all",
          "focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring",
          "disabled:cursor-not-allowed disabled:opacity-50 text-start"
        )}
      >
        <span className={cn("truncate", !selectedOption && "text-muted-foreground")}>
          {selectedOption
            ? `${selectedOption.name} (${currencyFormatter(selectedOption.price)})`
            : placeholder}
        </span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform shrink-0", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg animate-in fade-in-50 slide-in-from-top-1">
          {/* خانة البحث الداخلية */}
          <div className="flex items-center border-b px-2.5 bg-muted/20">
            <Search className="size-3.5 text-muted-foreground shrink-0 mx-1" />
            <input
              type="text"
              className="flex h-8 w-full bg-transparent py-2 text-xs outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
          </div>

          {/* قائمة الخيارات المفلترة */}
          <div className="max-h-44 overflow-y-auto p-1 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-3 text-center text-xs text-muted-foreground">
                {noResultsText}
              </div>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.id === value;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      onChange(option.id);
                      setIsOpen(false);
                      setSearchQuery(""); // تصفير البحث بعد الاختيار
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs text-start transition-colors",
                      "hover:bg-accent hover:text-accent-foreground cursor-pointer",
                      isSelected && "bg-primary/10 text-primary font-medium hover:bg-primary/15"
                    )}
                  >
                    <span className="truncate">{option.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={cn("text-[11px] text-muted-foreground", isSelected && "text-primary/80")}>
                        {currencyFormatter(option.price)}
                      </span>
                      {isSelected && <Check className="size-3.5 text-primary" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}