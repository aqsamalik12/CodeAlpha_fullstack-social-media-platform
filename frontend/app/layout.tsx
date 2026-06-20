import type {Metadata} from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Workspace | The Billion-Dollar Full Stack Social Network',
  description: 'The ultimate collaborative social platform combining the professional density of LinkedIn, the rapid distribution of X, the community depth of Facebook, and the visual elegance of Instagram.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body suppressHydrationWarning className="bg-[#0b0b0e] text-slate-100 min-h-screen font-sans antialiased overflow-x-hidden transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
