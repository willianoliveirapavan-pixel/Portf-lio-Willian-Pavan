import React from 'react';
import DOMPurify from 'dompurify';

interface SafeHTMLProps {
  html: string;
  className?: string;
  id?: string;
}

/**
 * Componente SafeHTML: Sanitiza qualquer string HTML utilizando DOMPurify
 * antes de renderizar no DOM para prevenir vulnerabilidades XSS.
 */
export const SafeHTML: React.FC<SafeHTMLProps> = ({ html, className = '', id }) => {
  const sanitizedContent = React.useMemo(() => {
    if (!html) return '';
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        'b', 'i', 'em', 'strong', 'a', 'p', 'span', 'br', 'ul', 'ol', 'li', 'code', 'mark'
      ],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'style'],
    });
  }, [html]);

  return (
    <div
      id={id}
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
    />
  );
};
