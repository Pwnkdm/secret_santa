import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata = {
  title: 'THE SECRET FILES 2026 — Everyone has a secret. Everyone is a suspect.',
  description:
    'Interactive Christmas mystery Secret Santa party game show with Host Dashboard, Player Mobile Mode, and Cinema Projector Screen.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=JetBrains+Mono:wght@400;500;700&family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#050807] text-[#F4EFE6] antialiased selection:bg-[#991B1B] selection:text-[#F4EFE6]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
