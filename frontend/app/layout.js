import './globals.css';

export const metadata = {
  title: 'API Cron Scheduler',
  description: 'Schedule daily API calls and monitor execution logs.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
