import type { Metadata } from 'next';
import Providers from './providers';
import '../index.css';

const description =
  'Projects and tasks with deadlines, an overview of what is overdue, and AI that breaks a task into subtasks.';

export const metadata: Metadata = {
  metadataBase: new URL('https://tasks.horokhov.dev'),
  title: {
    default: 'Task Manager',
    template: '%s · Task Manager',
  },
  description,
  openGraph: {
    title: 'Task Manager',
    description,
    url: '/',
    siteName: 'Task Manager',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Task Manager',
    description,
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
