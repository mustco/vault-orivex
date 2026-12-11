"use client";

import React, { useEffect, useImperativeHandle, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
          size?: "normal" | "compact" | "flexible";
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
    onloadTurnstileCallback?: () => void;
  }
}

export interface TurnstileWidgetRef {
  reset: () => void;
}

interface TurnstileWidgetProps {
  onTokenChange: (token: string | null) => void;
  className?: string;
}

export const TurnstileWidget = React.forwardRef<TurnstileWidgetRef, TurnstileWidgetProps>(
  ({ onTokenChange, className }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const [scriptLoaded, setScriptLoaded] = useState(false);

    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

    useImperativeHandle(ref, () => ({
      reset: () => {
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
          onTokenChange(null);
        }
      },
    }));

    // Load Cloudflare Turnstile script once
    useEffect(() => {
      if (!siteKey) return;

      if (window.turnstile) {
        setScriptLoaded(true);
        return;
      }

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]',
      );

      if (existingScript) {
        existingScript.addEventListener("load", () => setScriptLoaded(true));
        return;
      }

      window.onloadTurnstileCallback = () => {
        setScriptLoaded(true);
      };

      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback&render=explicit";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);

      return () => {
        delete window.onloadTurnstileCallback;
      };
    }, [siteKey]);

    // Render widget when script is loaded and container is ready
    useEffect(() => {
      if (!scriptLoaded || !containerRef.current || !siteKey || !window.turnstile) return;

      const container = containerRef.current;
      container.innerHTML = "";

      try {
        const widgetId = window.turnstile.render(container, {
          sitekey: siteKey,
          theme: "auto",
          size: "normal",
          callback: (token: string) => {
            onTokenChange(token);
          },
          "expired-callback": () => {
            onTokenChange(null);
          },
          "error-callback": () => {
            onTokenChange(null);
          },
        });
        widgetIdRef.current = widgetId;
      } catch (err) {
        console.error("Failed to render Turnstile widget:", err);
      }

      return () => {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore cleanup errors
          }
          widgetIdRef.current = null;
        }
      };
    }, [scriptLoaded, siteKey, onTokenChange]);

    if (!siteKey) return null;

    return (
      <div className={className ?? "my-1 flex min-h-[65px] justify-center"}>
        <div ref={containerRef} />
      </div>
    );
  },
);

TurnstileWidget.displayName = "TurnstileWidget";
