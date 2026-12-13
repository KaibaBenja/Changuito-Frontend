import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { HideOnAdmin } from "@/components/layout/HideOnAdmin";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { UserProvider } from "@/components/providers/UserProvider";
import { getOptionalUser } from "@/lib/user";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: "Changuito",
  description: "Compará precios de supermercados en Corrientes",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${inter.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <UserProvider userPromise={getOptionalUser()}>
          {/* Suspense: en rutas dinámicas (/listas/[id], /comercios/[id]) la ruta recién se conoce al pedirla */}
          <Suspense fallback={<div aria-hidden="true" className="h-[68px] bg-verde" />}>
            <Navbar />
          </Suspense>
          <div className="flex flex-1 flex-col">{children}</div>
          <Suspense fallback={null}>
            <HideOnAdmin><Footer /></HideOnAdmin>
          </Suspense>
          {/* En mobile la navegación va en una barra fija abajo */}
          <Suspense fallback={null}>
            <MobileTabBar />
          </Suspense>
        </UserProvider>
      </body>
    </html>
  );
}
