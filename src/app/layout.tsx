import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { ErrorBoundary } from "@/services/logger";
import { ServiceWorkerProvider } from "@/components/ServiceWorkerProvider";
import { ClientProviders } from "@/components/ClientProviders";
import { CapacitorProvider } from "@/components/CapacitorProvider";
import { PushNotificationProvider } from "@/components/PushNotificationProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AjeitaKi App",
  description: "Plataforma de serviços domésticos e profissionais",
  manifest: "/manifest.json",
  keywords: ["serviços", "domésticos", "profissionais", "limpeza", "elétrica", "encanamento"],
  authors: [{ name: "AjeitaKi Team" }],
  robots: "index, follow",
  openGraph: {
    title: "AjeitaKi - Serviços Domésticos",
    description: "Encontre profissionais qualificados para seus serviços domésticos",
    type: "website",
    locale: "pt_BR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <meta name="theme-color" content="#667eea" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ErrorBoundary>
          <CapacitorProvider>
            <ClientProviders>
              <AuthProvider>
                <PushNotificationProvider>
                  <ToastProvider>
                    <ServiceWorkerProvider>
                      {children}
                    </ServiceWorkerProvider>
                  </ToastProvider>
                </PushNotificationProvider>
              </AuthProvider>
            </ClientProviders>
          </CapacitorProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
