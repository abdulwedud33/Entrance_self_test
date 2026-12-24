import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Ethiopic } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/hooks/use-auth";
import { I18nProvider } from "@/hooks/use-i18n";
import { LANG_COOKIE, parseLang, SCHOOL_NAME, SYSTEM_NAME } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/translate";

const inter = Inter({ subsets: ["latin"] });
const ethiopic = Noto_Sans_Ethiopic({ subsets: ["ethiopic"], preload: false });

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

async function getLang() {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: `${translate(lang, SCHOOL_NAME)} | ${translate(lang, SYSTEM_NAME)}`,
    description: translate(lang, "Prepare for your Grade 12 entrance exam with our comprehensive self-test system"),
    icons: { icon: "/images/logo.svg" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} suppressHydrationWarning>
      <body style={{ fontFamily: `${inter.style.fontFamily}, ${ethiopic.style.fontFamily}, sans-serif` }}>
        <I18nProvider initialLang={lang}>
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
