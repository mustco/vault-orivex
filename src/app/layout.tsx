import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { AuthSessionProvider } from "@/features/auth/components/AuthSessionProvider";
import { ToastContainer } from "@/shared/ui/toast/Toast";

const display = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
});

const technical = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-technical",
});

export const metadata: Metadata = {
  title: {
    default: "Orivex Vault | Zero-Knowledge Password Manager",
    template: "%s | Orivex Vault",
  },
  description: "A secure, zero-knowledge end-to-end encrypted password manager and digital vault.",
  applicationName: "Orivex Vault",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/logo.png", type: "image/png" },
    ],
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#181716" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${technical.variable} bg-background`}
    >
      <head>
        <script
          id="theme-init"
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('global_theming_selection') || 'system';
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
                if (isDark) {
                  document.documentElement.classList.add('theme_dark', 'dark');
                } else {
                  document.documentElement.classList.add('theme_light');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <AuthSessionProvider>{children}</AuthSessionProvider>
        <ToastContainer />
      </body>
    </html>
  );
}
