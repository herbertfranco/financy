import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
}

export function Card({ children, className = '', size = 'lg', onClick }: CardProps) {
  const radiusMap = {
    sm: 'rounded-[12px]',
    md: 'rounded-[20px]',
    lg: 'rounded-[24px]',
    xl: 'rounded-[32px]',
  };

  return (
    <div
      className={`bg-bg-card overflow-hidden ${radiusMap[size]} ${onClick ? 'cursor-pointer hover:bg-white/[0.08] transition-colors' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
