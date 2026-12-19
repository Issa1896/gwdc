import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AiAssistantProvider } from "@/components/ai/assistant";

/** Tipografia da marca GWDC (Módulo 1 — Guia de Identidade Visual). */
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://gwdigitalcompany.com"),
  title: {
    default: "GW Digital Company — Transformação Digital da Guiné-Bissau",
    template: "%s | GW Digital Company",
  },
  description:
    "Plataforma digital completa da GW Digital Company: Governo Digital, Educação, Banco Digital, ERP, Transporte, Clima e IA para a Guiné-Bissau e a África Ocidental.",
  keywords: [
    "GW Digital Company",
    "Guiné-Bissau",
    "Governo Digital",
    "Banco Digital",
    "Educação Digital",
    "Transformação Digital",
    "África Ocidental",
    "GovTech",
  ],
  authors: [{ name: "GW Digital Company", url: "https://gwdigitalcompany.com" }],
  creator: "GW Digital Company",
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "pt_GW",
    siteName: "GW Digital Company",
    title: "GW Digital Company — Transformação Digital da Guiné-Bissau",
    description:
      "Conectando pessoas, transformando ideias. Tecnologia que transforma a Guiné-Bissau e conecta o futuro da África Ocidental.",
    images: [
      {
        url: "/images/gwdc-og.png",
        width: 1200,
        height: 630,
        alt: "GW Digital Company — Conectando pessoas, transformando ideias",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GW Digital Company",
    description: "Conectando pessoas, transformando ideias — Plataforma Digital da Guiné-Bissau.",
    images: ["/images/gwdc-og.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: "/",
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1526" },
  ],
  width: "device-width",
  initialScale: 1,
};

const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://gwdigitalcompany.com/#organization",
      name: "GW Digital Company",
      alternateName: "GWDC",
      url: "https://gwdigitalcompany.com",
      logo: {
        "@type": "ImageObject",
        url: "https://gwdigitalcompany.com/images/gwdc-logo.png",
      },
      description:
        "Conectando pessoas, transformando ideias. Plataforma digital da Guiné-Bissau para Governo Digital, FinTech, Educação, Saúde, Mobilidade (GW Transport) e IA.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Bissau",
        addressCountry: "GW",
      },
      sameAs: ["https://transportes.gwdigitalcompany.com"],
    },
    {
      "@type": "WebSite",
      "@id": "https://gwdigitalcompany.com/#website",
      url: "https://gwdigitalcompany.com",
      name: "GW Digital Company",
      inLanguage: "pt-GW",
      publisher: { "@id": "https://gwdigitalcompany.com/#organization" },
      potentialAction: {
        "@type": "SearchAction",
        target: "https://gwdigitalcompany.com/blog?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

/** Rota raiz: layout global com tipografia, tema, SEO estruturado (JSON-LD) e assistente de IA. */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt" suppressHydrationWarning className={`${inter.variable} ${sora.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
        <ThemeProvider>
          <AiAssistantProvider>{children}</AiAssistantProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
