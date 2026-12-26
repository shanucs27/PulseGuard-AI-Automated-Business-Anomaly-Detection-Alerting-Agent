import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Anomaly Agent | Automated Data Watcher',
  description:
    'Automated business data anomaly detection, plain-English executive summarization, and stakeholder alerting.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-slate-100 font-sans">
        {children}
      </body>
    </html>
  );
}
