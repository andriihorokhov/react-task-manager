'use client';
import { useState } from 'react';
import Link from 'next/link';
import Button from '../../../components/Button';

const message =
  'If an account exists for that email, a reset link is on its way.';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/password-reset`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        },
      );
      if (response.status === 429) {
        throw new Error('Too many requests, please try again later.');
      }
      if (!response.ok) {
        throw new Error('Could not send the reset link');
      }
      setSent(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Could not send the reset link',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Forgot password
        </h1>
        <div className="text-sm text-muted">
          We will email a link if this address has an account.
        </div>
      </div>
      {sent ? (
        <div className="card flex flex-col gap-3 p-5">
          <div className="text-sm text-muted">{message}</div>
          <Link
            className="text-sm text-accent-text hover:underline"
            href="/login"
          >
            Back to login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card flex flex-col gap-3 p-5">
          <label className="flex flex-col gap-1 text-sm text-muted">
            Email
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
              required
            />
          </label>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? 'Sending...' : 'Send reset link'}
          </Button>
          {error ? (
            <div className="text-sm text-danger" role="alert">
              <p>{error}</p>
            </div>
          ) : null}
        </form>
      )}
    </div>
  );
}
