import type { Metadata, Viewport } from "next";
import { Lexend, Noto_Sans_Ethiopic } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/hooks/use-auth";
import { PortalFrame } from "@/components/portal-frame";
import { ConfirmProvider } from "@/hooks/use-confirm";
import { InstallListener } from "@/components/install-app";
import { I18nProvider } from "@/hooks/use-i18n";
import { ThemeProvider } from "@/hooks/use-theme";
import { LANG_COOKIE, parseLang, SCHOOL_NAME, SYSTEM_NAME } from "@/lib/i18n/config";
import { EARLY_SCRIPT } from "@/lib/early";
import { translate } from "@/lib/i18n/translate";

// Drawn for easier reading. Its zero has no slash that could be read as the empty set.
const lexend = Lexend({ subsets: ["latin"] });
const ethiopic = Noto_Sans_Ethiopic({ subsets: ["ethiopic"], preload: false });

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#1c2026");}}catch(e){}})();`;

async function getLang() {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: `${translate(lang, SCHOOL_NAME)} | ${translate(lang, SYSTEM_NAME)}`,
    description: translate(lang, "Prepare for your Grade 12 entrance exam with our comprehensive self-test system"),
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "Dalocha",
    },
    icons: {
      icon: "/images/logo.svg",
      apple: "/images/icon-180.png",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        {/* Not in the metadata: Next streams that into the body, where Chrome ignores a manifest. */}
        <link rel="manifest" href="/manifest.webmanifest" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + EARLY_SCRIPT }} />
      </head>
      <body style={{ fontFamily: `${lexend.style.fontFamily}, ${ethiopic.style.fontFamily}, sans-serif` }}>
        <ThemeProvider>
          <I18nProvider initialLang={lang}>
            <ConfirmProvider>
              <AuthProvider><PortalFrame>{children}</PortalFrame></AuthProvider>
            </ConfirmProvider>
            <Toaster />
            <InstallListener />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
