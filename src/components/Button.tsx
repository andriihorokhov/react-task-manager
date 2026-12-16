function Button({
  children,
  variant,
  type,
  className,
  disabled,
  onClick,
  ariaPressed,
  ref,
}: {
  children: React.ReactNode;
  variant: 'primary' | 'secondary' | 'tertiary' | 'danger';
  type: 'button' | 'submit' | 'reset';
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
  ariaPressed?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}) {
  const variants = {
    primary:
      'cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors duration-150 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50',
    secondary:
      'cursor-pointer rounded-full border border-line-strong bg-surface px-3 py-1 text-sm capitalize text-muted transition-colors duration-150 hover:bg-raised hover:text-fg',
    tertiary:
      'cursor-pointer rounded-md border border-line-strong bg-surface px-2.5 py-1 text-sm text-muted transition-colors duration-150 hover:bg-raised hover:text-fg disabled:cursor-not-allowed disabled:opacity-50',
    danger:
      'cursor-pointer rounded-md border border-danger-line px-2.5 py-1 text-sm text-danger transition-colors duration-150 hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-50',
  };

  const pressed =
    'cursor-pointer rounded-full border border-accent bg-accent-soft px-3 py-1 text-sm capitalize text-accent-text transition-colors duration-150 hover:bg-accent/20';

  return (
    <button
      ref={ref}
      type={type || 'button'}
      aria-pressed={ariaPressed}
      className={[ariaPressed ? pressed : variants[variant], className]
        .filter(Boolean)
        .join(' ')}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export default Button;
