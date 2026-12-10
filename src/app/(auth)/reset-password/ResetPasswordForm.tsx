'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Button from '../../../components/Button';

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/password-reset/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, password }),
        },
      );
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(
          body.error || 'This reset link is invalid or has expired',
        );
      }
      setDone(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'This reset link is invalid or has expired',
      );
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          Reset password
        </h1>
        <div className="text-sm text-muted">
          This reset link is missing a token.
        </div>
        <Link
          className="text-sm text-accent-text hover:underline"
          href="/forgot-password"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          Password updated
        </h1>
        <div className="text-sm text-muted">
          Sign in with the new password. Other browsers are signed out.
        </div>
        <Link
          className="text-sm text-accent-text hover:underline"
          href="/login"
        >
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Reset password</h1>
      <form onSubmit={handleSubmit} className="card flex flex-col gap-3 p-5">
        <label className="flex flex-col gap-1 text-sm text-muted">
          New password
          <input
            type="password"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
            minLength={8}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Confirm password
          <input
            type="password"
            placeholder="Confirm password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="field"
            minLength={8}
            required
          />
        </label>
        <Button variant="primary" type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Update password'}
        </Button>
        {error ? (
          <div className="text-sm text-danger" role="alert">
            <p>{error}</p>
          </div>
        ) : null}
      </form>
    </div>
  );
}
