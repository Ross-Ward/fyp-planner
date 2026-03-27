import { cn } from '@/lib/utils';

interface ScreenReaderOnlyProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export function ScreenReaderOnly({ 
  children, 
  className, 
  as: Component = 'span' 
}: ScreenReaderOnlyProps) {
  return (
    <Component 
      className={cn(
        'sr-only',
        // Ensure content is accessible to screen readers but hidden visually
        'absolute w-[1px] h-[1px] p-0 -m-[1px] overflow-hidden',
        'clip-[rect(0,0,0,0)] whitespace-nowrap border-0',
        className
      )}
    >
      {children}
    </Component>
  );
}

// Component for content that should be visible to screen readers when focused
export function ScreenReaderFocusable({ 
  children, 
  className, 
  as: Component = 'span' 
}: ScreenReaderOnlyProps) {
  return (
    <Component 
      className={cn(
        'sr-only focus:not-sr-only focus:absolute focus:left-0 focus:top-0',
        'focus:z-[9999] focus:bg-background focus:text-foreground',
        'focus:px-2 focus:py-1 focus:text-sm',
        'focus:border focus:border-border focus:rounded',
        className
      )}
      tabIndex={0}
    >
      {children}
    </Component>
  );
}