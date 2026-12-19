import type { Metadata } from "next";
import { TransportGate } from "@/components/transport/shell";
import { TransportChatbotWidget } from "@/components/transport/chatbot-widget";
import { TransportProvider } from "@/lib/transport-store";

export const metadata: Metadata = {
  title: {
    default: "GW Transport — Mobilidade Nacional da Guiné-Bissau",
    template: "%s | GW Transport · GWDC",
  },
  description:
    "Plataforma completa de transportes rodoviários e marítimos da Guiné-Bissau (transportes.gwdigitalcompany.com): bilhetagem QR Code, frota GPS, gestão financeira e atendimento inteligente.",
};

/**
 * GW Transport — Mobilidade Nacional da Guiné-Bissau.
 * Acessível em `transportes.gwdigitalcompany.com` e `/app/gw-transport`.
 */
export default function GwTransportLayout({ children }: { children: React.ReactNode }) {
  return (
    <TransportProvider>
      <TransportGate>{children}</TransportGate>
      <TransportChatbotWidget />
    </TransportProvider>
  );
}
