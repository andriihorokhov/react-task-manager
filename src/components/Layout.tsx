'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import AppShell from './AppShell';

export default function Layout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const fetchMe = async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/me`, {
        credentials: 'include',
      });
      if (res.status === 401) {
        router.push('/login');
      } else {
        setIsLoading(false);
      }
    };
    void fetchMe();
  }, [router]);

  const logout = () => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/logout`, {
      method: 'POST',
      credentials: 'include',
    }).then(() => {
      router.push('/login');
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-muted">
        Loading...
      </div>
    );
  }

  return <AppShell onLogout={logout}>{children}</AppShell>;
}
