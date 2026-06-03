'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token && user) {
      const parsed = JSON.parse(user);
      router.push(parsed.role === 'admin' ? '/admin' : '/seller');
    } else {
      router.push('/login');
    }
  }, []);
  return <div className="flex items-center justify-center min-h-screen">Redirecting...</div>;
}