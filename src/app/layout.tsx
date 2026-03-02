import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Harvard CV Compressor | CV de 1 página + About LinkedIn + PDF",
  description:
    "Convierte un CV largo en un Harvard CV ATS-friendly de 1 página, resumen de 200 caracteres, About para LinkedIn y descarga en PDF.",
  openGraph: {
    title: "Harvard CV Compressor",
    description: "MVP para comprimir tu CV a formato Harvard en una sola página.",
    type: "website"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
