import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://amigo-oculto-na-vovo.vercel.app"),
  title: "Amigo Oculto de Natal - Casa da Vovó",
  description: "Entre, escolha seu nome e receba por email quem você tirou no Amigo Oculto de Natal da família.",
  openGraph: {
    title: "Amigo Oculto de Natal - Casa da Vovó",
    description: "Escolha seu nome, confirme seu email e receba seu amigo secreto em segredo. 🎄🎁",
    url: "/",
    siteName: "Amigo Oculto da Vovó",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Amigo Oculto de Natal - Casa da Vovó" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Amigo Oculto de Natal - Casa da Vovó",
    description: "Escolha seu nome, confirme seu email e receba seu amigo secreto em segredo. 🎄🎁",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: [{ url: "/icon", type: "image/png" }],
    apple: [{ url: "/apple-icon", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${serif.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-stone-800">{children}</body>
    </html>
  );
}
