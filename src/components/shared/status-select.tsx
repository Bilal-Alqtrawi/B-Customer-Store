"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface SelectOption {
  value: string;
  label: string;
  colorClass: string;
}

export interface StatusSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  disabledHint?: string;
  align?: "start" | "center" | "end";
}

export function StatusSelect({
  value,
  options,
  onChange,
  disabled,
  ariaLabel,
  disabledHint,
  align = "start",
}: StatusSelectProps) {
  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          disabled={disabled}
          aria-label={ariaLabel}
          title={disabled ? disabledHint : undefined}
          className={cn(
            "inline-flex items-center gap-1.5 h-[30px] px-2.5 rounded-full border-[1.5px]",
            "text-[11px] font-semibold tracking-wide whitespace-nowrap",
            "cursor-pointer select-none outline-none",
            "transition-all duration-100",
            "hover:brightness-95 active:scale-[0.96]",
            "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
            "disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none",
            current?.colorClass,
          )}
        >
          <span className="size-1.5 rounded-full bg-current opacity-75 shrink-0" />
          {current?.label}
          <ChevronDown
            className="size-3 opacity-55 shrink-0 ml-0.5 transition-transform duration-200"
            aria-hidden
          />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={6}
          align={align}
          className={cn(
            "z-9999 min-w-44 overflow-hidden p-1.5 rounded-xl",
            "border border-border/50 bg-popover",
            "shadow-lg shadow-black/8",
            "will-change-[opacity,transform]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            "data-[side=bottom]:slide-in-from-top-1",
            "data-[side=top]:slide-in-from-bottom-1",
          )}
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <DropdownMenu.Item
                key={option.value}
                onSelect={() => onChange(option.value)}
                className={cn(
                  "flex items-center justify-between gap-2 px-2 py-[5px] rounded-lg",
                  "outline-none cursor-pointer select-none",
                  "transition-colors duration-100",
                  "datahighlighted:bg-muted/60",
                  isSelected && "bg-muted/30",
                )}
              >
                {/* Option badge */}
                <span
                  className={cn(
                    "inline-flex items-center gap-[5px] px-2.5 py-[3px]",
                    "rounded-full border-[1.5px] text-[11px] font-semibold",
                    "pointer-events-none",
                    option.colorClass,
                  )}
                >
                  <span className="size-[5px] rounded-full bg-current opacity-75 shrink-0" />
                  {option.label}
                </span>

                {/* Checkmark on selected item */}
                {isSelected && (
                  <Check className="size-3.5 shrink-0 text-primary opacity-60" />
                )}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

interface AppSelectOption {
  value: string;
  label: string;
  dotColor?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface AppSelectProps {
  value: string;
  options: AppSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  align?: "start" | "center" | "end";
}

export function AppSelect({
  value,
  options,
  onChange,
  disabled,
  placeholder = "Select…",
  ariaLabel,
  className,
  align = "start",
}: AppSelectProps) {
  const current = options.find((o) => o.value === value);
  const Icon = current?.icon;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            "flex items-center justify-between gap-2 h-10 px-3 w-full rounded-xl",
            "border border-input bg-background text-sm font-medium",
            "cursor-pointer select-none outline-none",
            "transition-colors duration-150",
            "hover:border-border-stronger",
            "focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            {Icon ? (
              <Icon className="size-4 shrink-0 text-muted-foreground" />
            ) : current?.dotColor ? (
              <span
                className="size-2 rounded-full shrink-0"
                style={{ background: current.dotColor }}
              />
            ) : null}
            <span className="truncate">
              {current?.label ?? (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </span>
          </span>
          <ChevronDown
            className="size-3.5 opacity-50 shrink-0 transition-transform duration-200"
            aria-hidden
          />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={4}
          style={{ width: "var(--radix-dropdown-menu-trigger-width)" }}
          className={cn(
            "z-9999 overflow-hidden p-1.5 rounded-xl",
            "border border-border/50 bg-popover",
            "shadow-lg shadow-black/8",
            "will-change-[opacity,transform]",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            "data-[side=bottom]:slide-in-from-top-1",
            "data-[side=top]:slide-in-from-bottom-1",
          )}
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            const OptionIcon = option.icon;

            return (
              <DropdownMenu.Item
                key={option.value}
                onSelect={() => onChange(option.value)}
                className={cn(
                  "flex items-center gap-2.5 px-2.5 py-2 rounded-lg",
                  "text-sm font-medium outline-none cursor-pointer select-none",
                  "transition-colors duration-100",
                  "data-highlighted:bg-muted/60",
                  isSelected && "bg-muted/30 text-foreground",
                  !isSelected && "text-muted-foreground",
                )}
              >
                {OptionIcon ? (
                  <OptionIcon
                    className={cn(
                      "size-4 shrink-0",
                      isSelected ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                ) : option.dotColor ? (
                  <span
                    className="size-2 rounded-full shrink-0"
                    style={{ background: option.dotColor }}
                  />
                ) : null}

                <span className="flex-1 truncate">{option.label}</span>

                {isSelected && (
                  <Check className="size-3.5 shrink-0 text-primary opacity-70" />
                )}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
