'use client';
export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="flex h-screen flex-col items-center justify-center bg-canvas text-fg">
      <h1 className="text-2xl font-semibold">Oops! {error.message}</h1>
      <p className="text-sm text-muted">Something went wrong.</p>
      <button
        className="mt-4 cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors duration-150 hover:bg-accent-hover"
        onClick={reset}
      >
        Try again
      </button>
    </main>
  );
}
