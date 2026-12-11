"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "@/shared/styles/cn";

export interface DropdownMenuItem {
  label: React.ReactNode;
  icon?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  divider?: boolean;
  /** Secondary line under the label. */
  description?: React.ReactNode;
  /** Right-aligned hint, e.g. a shortcut or the current value. */
  hint?: React.ReactNode;
  /** Keeps the menu open after activation. */
  keepOpen?: boolean;
}

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  items?: DropdownMenuItem[];
  children?: React.ReactNode | ((controls: { close: () => void }) => React.ReactNode);
  align?: "left" | "right";
  side?: "bottom" | "top";
  /** Width utility applied to the floating menu. */
  menuClassName?: string;
  /** Layout utility applied to the trigger wrapper. */
  triggerClassName?: string;
  /** Layout utility applied to the clickable trigger content. */
  triggerContentClassName?: string;
  /** Makes the floating panel exactly as wide as its trigger. */
  matchTriggerWidth?: boolean;
  className?: string;
}

type MenuPosition = {
  top: number;
  left: number;
  width?: number;
  visibility: "hidden" | "visible";
};

const DropdownContext = createContext<{ close: () => void } | null>(null);

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  items,
  children,
  align = "right",
  side = "bottom",
  menuClassName,
  triggerClassName,
  triggerContentClassName,
  matchTriggerWidth = false,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition>({ top: 0, left: 0, visibility: "hidden" });
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setIsOpen(false), []);

  const positionMenu = useCallback(() => {
    const triggerNode = triggerRef.current;
    const menuNode = menuRef.current;
    if (!triggerNode || !menuNode) return;

    const triggerRect = triggerNode.getBoundingClientRect();
    const menuRect = menuNode.getBoundingClientRect();
    const gutter = 6;
    const preferredLeft = align === "right" ? triggerRect.right - menuRect.width : triggerRect.left;
    const left = Math.min(Math.max(8, preferredLeft), window.innerWidth - menuRect.width - 8);

    const roomBelow = window.innerHeight - triggerRect.bottom;
    const openUpward = side === "top" || roomBelow < menuRect.height + gutter;
    const rawTop = openUpward
      ? triggerRect.top - menuRect.height - gutter
      : triggerRect.bottom + gutter;
    const top = Math.max(8, Math.min(rawTop, window.innerHeight - menuRect.height - 8));

    setPosition({ top, left, width: matchTriggerWidth ? triggerRect.width : undefined, visibility: "visible" });
  }, [align, matchTriggerWidth, side]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    positionMenu();
  }, [isOpen, positionMenu]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) close();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const handleReposition = () => positionMenu();

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [close, isOpen, positionMenu]);

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const nodes = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    if (nodes.length === 0) return;
    const index = nodes.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === "ArrowDown"
        ? nodes[(index + 1 + nodes.length) % nodes.length]
        : nodes[(index - 1 + nodes.length) % nodes.length];
    next?.focus();
  };

  const menu = isOpen
    ? createPortal(
        <DropdownContext.Provider value={{ close }}>
          <div
            ref={menuRef}
            role="menu"
            onKeyDown={onMenuKeyDown}
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              visibility: position.visibility,
            }}
            className={cn(
              "animate-pop fixed z-[100] min-w-52 overflow-hidden rounded-lg border border-border bg-popover p-1 text-left text-popover-foreground shadow-float",
              menuClassName,
              className,
            )}
          >
            {items
              ? items.map((item, index) =>
                  item.divider ? (
                    <div key={`divider-${index}`} role="separator" className="my-1 h-px bg-border" />
                  ) : (
                    <DropdownItem
                      key={index}
                      icon={item.icon}
                      tone={item.danger ? "danger" : "default"}
                      description={item.description}
                      hint={item.hint}
                      disabled={item.disabled}
                      keepOpen={item.keepOpen}
                      onClick={item.onClick}
                    >
                      {item.label}
                    </DropdownItem>
                  ),
                )
              : typeof children === "function"
                ? children({ close })
                : children}
          </div>
        </DropdownContext.Provider>,
        document.body,
      )
    : null;

  return (
    <div ref={triggerRef} className={cn("inline-flex text-left", triggerClassName)}>
      <div
        onClick={() => {
          setPosition((current) => ({ ...current, visibility: "hidden" }));
          setIsOpen((current) => !current);
        }}
        className={cn("inline-flex cursor-pointer items-center", triggerContentClassName)}
      >
        {trigger}
      </div>
      {menu}
    </div>
  );
};

export interface DropdownItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
  tone?: "default" | "danger";
  hint?: React.ReactNode;
  description?: React.ReactNode;
  keepOpen?: boolean;
}

export const DropdownItem: React.FC<DropdownItemProps> = ({
  icon,
  tone = "default",
  hint,
  description,
  keepOpen,
  className,
  children,
  onClick,
  disabled,
  ...props
}) => {
  const context = useContext(DropdownContext);

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      className={cn(
        "flex w-full cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-left text-[0.8125rem] outline-none transition-colors duration-150",
        description ? "items-start" : "items-center",
        "hover:bg-accent focus-visible:bg-accent",
        tone === "danger"
          ? "text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10"
          : "text-foreground",
        "disabled:pointer-events-none disabled:opacity-45",
        "[&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!keepOpen) context?.close();
      }}
      {...props}
    >
      {icon ? (
        <span aria-hidden="true" className={cn("text-muted-foreground", description && "mt-0.5")}>
          {icon}
        </span>
      ) : null}
      {description ? (
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-medium">{children}</span>
          <span className="text-[0.6875rem] leading-4 text-muted-foreground">{description}</span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 truncate">{children}</span>
      )}
      {hint ? (
        <span className="shrink-0 text-[0.6875rem] text-muted-foreground">{hint}</span>
      ) : null}
    </button>
  );
};

export const DropdownSeparator: React.FC = () => (
  <div role="separator" className="my-1 h-px bg-border" />
);

export const DropdownLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="type-label px-2.5 pb-1 pt-2 text-muted-foreground">{children}</div>
);

export const DropdownScroll: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="scrollbar-quiet max-h-64 overflow-y-auto">{children}</div>
);
