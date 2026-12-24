import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | 'luxuryRed' | 'softRed' | 'coral' | 'coralOutline';
  size?: 'default' | 'sm' | 'lg' | 'icon' | 'iconSm';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'cx-ui-btn',
          `cx-ui-btn--${size}`,
          `cx-ui-btn--v-${variant}`,
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
