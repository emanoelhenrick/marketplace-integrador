import type { Metadata } from "next";
import "./globals.css";
import NavBar from "@/components/navbar/navbar";
import { ThemeScript } from "@/components/theme/theme-script";
import { Toaster } from "@/components/ui/toaster";
import { CartHydrator } from "@/components/cart/cart-hydrator";
import { AuthHydrator } from "@/components/auth/auth-hydrator";

export const metadata: Metadata = {
  title: "Manoa",
  description: "Artesanato Pernambucano",
  icons: {
    icon: "/assets/favicon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <NavBar />
        <div className="flex-1 py-6 sm:py-10">{children}</div>
        <Toaster />
        <AuthHydrator />
        <CartHydrator />
      </body>
    </html>
  );
}
