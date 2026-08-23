import React from 'react';

interface BrandLogoProps {
  variant?: 'full' | 'icon' | 'badge';
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  title?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  className = '',
  size = 'md',
  title = 'Willian Pavan - Editor'
}) => {
  if (variant === 'icon') {
    const sizeClasses = {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
      xl: 'w-16 h-16'
    }[size];

    return (
      <div 
        className={`relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden transition-transform duration-300 hover:scale-105 ${sizeClasses} ${className}`}
        title={title}
      >
        <img 
          src="/favicon.png" 
          onError={(e) => {
            // Se o arquivo png não estiver presente na pasta public, usa o fallback svg de alta definição
            const target = e.currentTarget;
            if (target.src.endsWith('.png')) {
              target.src = '/favicon.svg';
            }
          }}
          alt="Willian Pavan Ícone" 
          className="w-full h-full object-contain drop-shadow-md"
          draggable={false}
        />
      </div>
    );
  }

  // Full Logo Variant
  const heightClasses = {
    sm: 'h-8 sm:h-9',
    md: 'h-10 sm:h-12',
    lg: 'h-14 sm:h-16',
    xl: 'h-20 sm:h-24'
  }[size];

  return (
    <div 
      className={`relative inline-flex items-center select-none transition-transform duration-300 hover:scale-102 ${className}`}
      title={title}
    >
      <img 
        src="/logo.png" 
        onError={(e) => {
          // Se o arquivo png não estiver presente na pasta public, usa o fallback svg de alta definição
          const target = e.currentTarget;
          if (target.src.endsWith('.png')) {
            target.src = '/logo-willian-pavan.svg';
          }
        }}
        alt="Editor Willian Pavan Logo" 
        className={`w-auto ${heightClasses} object-contain drop-shadow-[0_4px_12px_rgba(0,100,255,0.25)]`}
        draggable={false}
      />
    </div>
  );
};
