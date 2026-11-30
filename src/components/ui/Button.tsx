import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import type { ComponentProps } from 'react';

const buttonVariants = cva(
  'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-control text-sm transition-colors disabled:cursor-default disabled:opacity-65 disabled:aria-busy:cursor-wait',
  {
    variants: {
      variant: {
        default: 'bg-primary px-3.5 py-2.5 font-semibold text-primary-foreground hover:bg-primary-hover',
        ghost: 'text-inherit hover:underline',
      },
    },
  },
);

export function Button({
  asChild = false,
  className,
  type = 'button',
  variant = 'default',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'button';

  return (
    <Component
      type={asChild ? undefined : type}
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}
