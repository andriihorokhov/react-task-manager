'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Button from '../../../components/Button';
import { apiFetch } from '../../../api/client';
const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  useEffect(() => {
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL}/me`).then((res) => {
      if (res.ok) {
        router.push('/');
      }
    });
  }, []);
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to login');
      }
      router.push('/');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };
  const handleDemo = async () => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/demo`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) {
      if (response.status === 429) {
        setError('Too many requests. Please try again later.');
        return;
      }
      setError('Failed to create demo data');
      return;
    }
    router.push('/');
  };
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome to the Task Manager
        </h1>
        <p className="text-sm text-muted">Sign in or look around first.</p>
      </div>
      <div className="card flex flex-col gap-3 p-5">
        <p className="text-sm text-muted">
          No account yet? Get a copy with sample projects.
        </p>
        <Button
          variant="secondary"
          type="button"
          className="normal-case"
          onClick={handleDemo}
        >
          Try the demo
        </Button>
      </div>
      <form onSubmit={handleSubmit} className="card flex flex-col gap-3 p-5">
        <label className="flex flex-col gap-1 text-sm text-muted">
          Email
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Password
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
          />
        </label>
        <Button variant="primary" type="submit">
          Login
        </Button>
        {loading && <p className="text-sm text-muted">Loading...</p>}
        {error && (
          <div className="text-sm text-danger" role="alert">
            <p>{error}</p>
          </div>
        )}
      </form>
      <div className="text-center text-sm text-muted">
        <Link
          className="text-accent-text hover:underline"
          href="/forgot-password"
        >
          Forgot password?
        </Link>
      </div>
      <p className="text-center text-sm text-muted">
        No account?{' '}
        <Link className="text-accent-text hover:underline" href="/register">
          Register
        </Link>
      </p>
    </div>
  );
};
export default Login;
