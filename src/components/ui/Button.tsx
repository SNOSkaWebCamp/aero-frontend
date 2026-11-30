import type { ComponentProps } from 'react';

export function Button({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return (
    <button type={type} data-slot="button" className={className ? `button ${className}` : 'button'} {...props} />
  );
}
