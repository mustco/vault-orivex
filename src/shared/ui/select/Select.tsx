"use client";

import React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { controlClasses, Field } from "@/shared/ui/input/Field";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size" | "children"> {
  options?: SelectOption[];
  placeholder?: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  selectSize?: "sm" | "md";
  wrapperClassName?: string;
  /** Width utility applied to the floating listbox. Defaults to the trigger width. */
  menuClassName?: string;
  children?: React.ReactNode;
}

type MenuPlacement = { top?: number; bottom?: number; left: number; width: number; maxHeight: number };

const MENU_GUTTER = 6;
const VIEWPORT_PADDING = 8;
const MENU_MAX_HEIGHT = 288;

/** Accepts plain <option> children so older call sites keep working. */
function optionsFromChildren(children: React.ReactNode): SelectOption[] {
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement(child)) return [];
    if (child.type === "optgroup") {
      return optionsFromChildren((child.props as { children?: React.ReactNode }).children);
    }
    if (child.type !== "option") return [];
    const props = child.props as {
      value?: string | number;
      disabled?: boolean;
      children?: React.ReactNode;
    };
    const label = typeof props.children === "string" ? props.children : String(props.children ?? "");
    return [{ value: String(props.value ?? label), label, disabled: props.disabled }];
  });
}

/**
 * Select with a themed listbox. A native <select> is kept in the DOM (hidden) so
 * form submission, `name`/`value` semantics and refs behave as before, while the
 * visible popup is ours — the OS-rendered one cannot be styled.
 */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      options,
      placeholder,
      label,
      hint,
      error,
      selectSize = "md",
      id,
      wrapperClassName,
      menuClassName,
      children,
      value,
      defaultValue,
      onChange,
      disabled,
      name,
      required,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const selectId = id ?? `select-${generatedId}`;
    const listboxId = `${selectId}-listbox`;

    const resolvedOptions = React.useMemo(
      () => options ?? optionsFromChildren(children),
      [options, children],
    );

    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = React.useState(
      defaultValue !== undefined ? String(defaultValue) : "",
    );
    const currentValue = isControlled ? String(value ?? "") : uncontrolledValue;

    const selectedOption = resolvedOptions.find((option) => option.value === currentValue);

    const [isOpen, setIsOpen] = React.useState(false);
    const [activeIndex, setActiveIndex] = React.useState(-1);
    const [placement, setPlacement] = React.useState<MenuPlacement | null>(null);

    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const menuRef = React.useRef<HTMLDivElement>(null);
    const nativeRef = React.useRef<HTMLSelectElement | null>(null);
    const typeaheadRef = React.useRef({ query: "", at: 0 });

    const setNativeRef = (node: HTMLSelectElement | null) => {
      nativeRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLSelectElement | null>).current = node;
    };

    const close = React.useCallback(() => {
      setIsOpen(false);
      setPlacement(null);
    }, []);

    const measure = React.useCallback(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - MENU_GUTTER - VIEWPORT_PADDING;
      const spaceAbove = rect.top - MENU_GUTTER - VIEWPORT_PADDING;
      const estimatedHeight = Math.min(MENU_MAX_HEIGHT, Math.max(60, resolvedOptions.length * 40 + 12));
      const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
      const available = Math.max(100, openUpward ? spaceAbove : spaceBelow);
      const maxHeight = Math.min(MENU_MAX_HEIGHT, available);
      const left = Math.min(
        Math.max(VIEWPORT_PADDING, rect.left),
        Math.max(VIEWPORT_PADDING, window.innerWidth - rect.width - VIEWPORT_PADDING),
      );
      setPlacement({
        top: openUpward ? undefined : rect.bottom + MENU_GUTTER,
        bottom: openUpward ? window.innerHeight - rect.top + MENU_GUTTER : undefined,
        left,
        width: rect.width,
        maxHeight,
      });
    }, [resolvedOptions.length]);

    const open = () => {
      if (disabled) return;
      const index = resolvedOptions.findIndex((option) => option.value === currentValue);
      setActiveIndex(index >= 0 ? index : resolvedOptions.findIndex((option) => !option.disabled));
      measure();
      setIsOpen(true);
    };

    const commit = (option: SelectOption) => {
      if (option.disabled) return;
      if (!isControlled) setUncontrolledValue(option.value);
      if (onChange) {
        const target = nativeRef.current;
        if (target) {
          target.value = option.value;
          onChange({
            target,
            currentTarget: target,
            type: "change",
          } as unknown as React.ChangeEvent<HTMLSelectElement>);
        } else {
          onChange({
            target: { value: option.value, name },
            currentTarget: { value: option.value, name },
            type: "change",
          } as unknown as React.ChangeEvent<HTMLSelectElement>);
        }
      }
      close();
      triggerRef.current?.focus();
    };

    React.useLayoutEffect(() => {
      if (!isOpen) return;
      measure();
    }, [isOpen, measure]);

    React.useEffect(() => {
      if (!isOpen) return;
      const onPointerDown = (event: MouseEvent) => {
        const target = event.target as Node;
        if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) close();
      };
      const onReposition = () => measure();
      document.addEventListener("mousedown", onPointerDown);
      window.addEventListener("resize", onReposition);
      window.addEventListener("scroll", onReposition, true);
      return () => {
        document.removeEventListener("mousedown", onPointerDown);
        window.removeEventListener("resize", onReposition);
        window.removeEventListener("scroll", onReposition, true);
      };
    }, [close, isOpen, measure]);

    React.useEffect(() => {
      if (!isOpen || activeIndex < 0) return;
      menuRef.current
        ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
        ?.scrollIntoView({ block: "nearest" });
    }, [activeIndex, isOpen]);

    const step = (from: number, direction: 1 | -1) => {
      const total = resolvedOptions.length;
      if (total === 0) return -1;
      let next = from;
      for (let i = 0; i < total; i += 1) {
        next = (next + direction + total) % total;
        if (!resolvedOptions[next]?.disabled) return next;
      }
      return from;
    };

    const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;

      if (!isOpen) {
        if (
          event.key === "ArrowDown" ||
          event.key === "ArrowUp" ||
          event.key === "Enter" ||
          event.key === " "
        ) {
          event.preventDefault();
          open();
        }
        return;
      }

      switch (event.key) {
        case "Escape":
          event.preventDefault();
          close();
          return;
        case "Tab":
          close();
          return;
        case "ArrowDown":
          event.preventDefault();
          setActiveIndex((current) => step(current, 1));
          return;
        case "ArrowUp":
          event.preventDefault();
          setActiveIndex((current) => step(current, -1));
          return;
        case "Home":
          event.preventDefault();
          setActiveIndex(step(-1, 1));
          return;
        case "End":
          event.preventDefault();
          setActiveIndex(step(0, -1));
          return;
        case "Enter":
        case " ": {
          event.preventDefault();
          const option = resolvedOptions[activeIndex];
          if (option) commit(option);
          return;
        }
        default:
          break;
      }

      if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const now = Date.now();
        const state = typeaheadRef.current;
        state.query = now - state.at > 700 ? event.key : state.query + event.key;
        state.at = now;
        const query = state.query.toLowerCase();
        const index = resolvedOptions.findIndex(
          (option) => !option.disabled && option.label.toLowerCase().startsWith(query),
        );
        if (index >= 0) setActiveIndex(index);
      }
    };

    const control = (
      <div className="relative flex w-full items-center">
        <select
          ref={setNativeRef}
          id={`${selectId}-native`}
          name={name}
          value={currentValue}
          required={required}
          disabled={disabled}
          aria-hidden="true"
          tabIndex={-1}
          onChange={() => undefined}
          className="pointer-events-none absolute h-0 w-0 opacity-0"
        >
          {currentValue === "" ? <option value="" /> : null}
          {resolvedOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          id={selectId}
          ref={triggerRef}
          disabled={disabled}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-label={props["aria-label"]}
          aria-labelledby={props["aria-labelledby"]}
          aria-describedby={props["aria-describedby"]}
          onClick={() => (isOpen ? close() : open())}
          onKeyDown={onTriggerKeyDown}
          className={cn(
            controlClasses,
            "flex cursor-pointer items-center gap-2 pr-9 text-left",
            isOpen && "border-ring ring-[3px] ring-ring/20",
            selectSize === "sm" ? "h-9 text-[0.8125rem]" : "h-10",
            className,
          )}
        >
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              !selectedOption && "text-muted-foreground/80",
            )}
          >
            {selectedOption?.label ?? placeholder ?? ""}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute right-3 h-4 w-4 text-muted-foreground transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </button>

        {isOpen && placement
          ? createPortal(
              <div
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-labelledby={selectId}
                style={{
                  top: placement.top,
                  bottom: placement.bottom,
                  left: placement.left,
                  width: placement.width,
                  maxHeight: placement.maxHeight,
                }}
                className={cn(
                  "animate-pop scrollbar-quiet fixed z-[100] overflow-y-auto overscroll-contain rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-float",
                  menuClassName,
                )}
              >
                {resolvedOptions.length === 0 ? (
                  <p className="px-2.5 py-2 text-[0.8125rem] text-muted-foreground">No options</p>
                ) : (
                  resolvedOptions.map((option, index) => {
                    const isSelected = option.value === currentValue;
                    const isActive = index === activeIndex;
                    return (
                      <div
                        key={option.value}
                        data-index={index}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled}
                        onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                        onClick={() => commit(option)}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[0.8125rem] leading-5 transition-colors duration-150",
                          isActive && !option.disabled && "bg-accent text-accent-foreground",
                          isSelected && "font-medium text-foreground",
                          option.disabled && "cursor-not-allowed opacity-45",
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">{option.label}</span>
                        {isSelected ? (
                          <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>,
              document.body,
            )
          : null}
      </div>
    );

    if (!label && !hint && !error) return control;

    return (
      <Field label={label} htmlFor={selectId} hint={hint} error={error} className={wrapperClassName}>
        {control}
      </Field>
    );
  },
);
Select.displayName = "Select";
