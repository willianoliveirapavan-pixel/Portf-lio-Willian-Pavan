import React from 'react';
import DOMPurify from 'dompurify';
import { sanitizeHttpsUrl } from '../utils/securityUtils';

interface SafeHTMLProps {
  html: string;
  className?: string;
  id?: string;
}

/**
 * Componente SafeHTML: Sanitiza qualquer string HTML utilizando DOMPurify
 * antes de renderizar no DOM para prevenir vulnerabilidades XSS e links inseguros.
 */
export const SafeHTML: React.FC<SafeHTMLProps> = ({ html, className = '', id }) => {
  const sanitizedContent = React.useMemo(() => {
    if (!html) return '';

    const hook = (node: Element) => {
      if (node.tagName === 'A') {
        const href = node.getAttribute('href');
        const safeHref = href ? sanitizeHttpsUrl(href) : null;
        if (safeHref) {
          node.setAttribute('href', safeHref);
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        } else {
          node.removeAttribute('href');
          node.removeAttribute('target');
          node.removeAttribute('rel');
        }
      }
    };

    DOMPurify.addHook('afterSanitizeAttributes', hook);
    try {
      return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
          'b', 'i', 'em', 'strong', 'a', 'p', 'span', 'br', 'ul', 'ol', 'li', 'code', 'mark'
        ],
        ALLOWED_ATTR: ['href', 'target', 'rel', 'class'],
        FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'form', 'svg', 'math'],
        FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick'],
      });
    } finally {
      DOMPurify.removeHook('afterSanitizeAttributes', hook);
    }
  }, [html]);

  return (
    <div
      id={id}
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
    />
  );
};
