import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Providers } from "@/components/shared/providers";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Future Me AI — What Will You Become?", template: "%s | Future Me AI" },
  description: "Transform your child's photo into their dream career with stunning AI magic. Doctor, Astronaut, Pilot and 30+ more!",
  keywords: ["AI photo transformation", "kids careers", "future me", "children activity", "photo booth"],
  openGraph: {
    title: "Future Me AI — What Will You Become?",
    description: "Transform your child's photo into their dream career with AI magic!",
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: "Future Me AI", description: "Transform your child into their dream career!" },
  robots: { index: true, follow: true },
};

const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const content = (
    <html lang="en" className={`${geist.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)]">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );

  return hasClerk ? <ClerkProvider>{content}</ClerkProvider> : content;
}
