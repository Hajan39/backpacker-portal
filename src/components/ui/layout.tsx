import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Layout components for common layout patterns
 * Replaces repeated grid and flex patterns
 */

interface GridProps extends React.ComponentProps<'div'> {
  cols?: {
    default?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'cards' | 'list';
}

const gridCols = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
};

const gridGaps = {
  xs: 'gap-2',
  sm: 'gap-3',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
};

const Grid = React.forwardRef<HTMLDivElement, GridProps>(
  ({
    className,
    cols = { default: 1 },
    gap = 'md',
    variant,
    ...props
  }, ref) => {
    const responsiveCols = [
      cols.default && gridCols[cols.default as keyof typeof gridCols],
      cols.sm && `sm:grid-cols-${cols.sm}`,
      cols.md && `md:grid-cols-${cols.md}`,
      cols.lg && `lg:grid-cols-${cols.lg}`,
      cols.xl && `xl:grid-cols-${cols.xl}`,
    ].filter(Boolean);

    return (
      <div
        ref={ref}
        className={cn(
          'grid',
          responsiveCols,
          gridGaps[gap],
          variant === 'cards' && 'place-items-start',
          variant === 'list' && 'grid-cols-1',
          className
        )}
        {...props}
      />
    );
  }
);

Grid.displayName = 'Grid';

interface StackProps extends React.ComponentProps<'div'> {
  direction?: 'vertical' | 'horizontal';
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
}

const stackGaps = {
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-3',
  lg: 'gap-4',
  xl: 'gap-6',
};

const alignItems = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const justifyContent = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
  around: 'justify-around',
  evenly: 'justify-evenly',
};

const Stack = React.forwardRef<HTMLDivElement, StackProps>(
  ({
    className,
    direction = 'vertical',
    gap = 'md',
    align,
    justify,
    ...props
  }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex',
          direction === 'vertical' ? 'flex-col' : 'flex-row',
          stackGaps[gap],
          align && alignItems[align],
          justify && justifyContent[justify],
          className
        )}
        {...props}
      />
    );
  }
);

Stack.displayName = 'Stack';

interface ContainerProps extends React.ComponentProps<'div'> {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  center?: boolean;
}

const containerSizes = {
  sm: 'max-w-2xl',
  md: 'max-w-4xl',
  lg: 'max-w-6xl',
  xl: 'max-w-7xl',
  full: 'max-w-none',
};

const Container = React.forwardRef<HTMLDivElement, ContainerProps>(
  ({ className, size = 'lg', center = true, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'w-full',
          center && 'mx-auto',
          'px-4 sm:px-6 lg:px-8',
          containerSizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

Container.displayName = 'Container';

export { Grid, Stack, Container };
export type { GridProps, StackProps, ContainerProps };
