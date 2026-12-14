import React from 'react';

interface BrandLogoProps {
  variant?: 'full' | 'icon' | 'badge';
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  title?: string;
}

/**
 * Componente do Emblema Oficial e Logo de Willian Pavan
 * Compatível com tema escuro e claro, vetorizado em alta definição.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  className = '',
  size = 'md',
  title = 'Willian Pavan - Editor de Vídeo'
}) => {
  if (variant === 'icon') {
    const sizeClasses = {
      sm: 'w-8 h-8',
      md: 'w-9 h-9 sm:w-10 sm:h-10',
      lg: 'w-12 h-12',
      xl: 'w-16 h-16'
    }[size];

    return (
      <div 
        className={`relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden transition-all duration-300 hover:scale-105 ${sizeClasses} ${className}`}
        title={title}
      >
        <img 
          src="/favicon.svg" 
          alt="Willian Pavan Ícone" 
          className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(0,168,255,0.3)]"
          draggable={false}
          loading="eager"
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
        src="/logo-willian-pavan.svg" 
        alt="Editor Willian Pavan Logo Oficial" 
        className={`w-auto ${heightClasses} object-contain drop-shadow-[0_4px_16px_rgba(0,168,255,0.25)]`}
        draggable={false}
        loading="eager"
      />
    </div>
  );
};
