import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Painel Editorial & SEO",
    template: "%s | Admin GWDC",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
