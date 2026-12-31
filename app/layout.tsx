import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { AuroraBackground } from '@/components/ui/AuroraBackground';
import { ToastProvider } from '@/components/ui/ToastProvider';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: 'CBSE Student Dashboard',
  description: 'A dashboard for CBSE students.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}>
      <body className="bg-paper font-sans text-ink antialiased">
        <ToastProvider>
          <AuroraBackground />
          <div className="relative z-10 min-h-screen">
            <CommandPalette />
            {children}
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
