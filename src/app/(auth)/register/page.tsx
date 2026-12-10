'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '../../../components/Button';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/register`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name, email, password }),
        },
      );
      if (response.status === 429) {
        let message = 'Too many requests, please try again later.';
        try {
          const errorData = (await response.json()) as { error?: string };
          if (errorData.error) {
            message = errorData.error;
          }
        } catch {
          message = 'Too many requests, please try again later.';
        }
        throw new Error(message);
      }
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to register');
      }
      router.push('/login');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Register</h1>
      <form onSubmit={handleSubmit} className="card flex flex-col gap-3 p-5">
        <label className="flex flex-col gap-1 text-sm text-muted">
          Name
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
        </label>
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
          Register
        </Button>
        {loading && <p className="text-sm text-muted">Loading...</p>}
        {error && (
          <div className="text-sm text-danger" role="alert">
            <p>{error}</p>
          </div>
        )}
      </form>
      <p className="text-center text-sm text-muted">
        Have an account?{' '}
        <button
          type="button"
          className="cursor-pointer text-accent-text hover:underline"
          onClick={() => router.push('/login')}
        >
          Login
        </button>
      </p>
    </div>
  );
};
export default Register;
