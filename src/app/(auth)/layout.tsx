export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="flex w-full max-w-sm flex-col gap-6">{children}</div>
    </div>
  );
}
