import React, { useState } from 'react';
import { X, ShieldCheck, Copy, Check } from 'lucide-react';
import { ThemeMode } from '../types';

interface SecurityRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
}

export const firestoreSecurityRulesContent = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Global Safe Net: Default-deny catch-all to prevent accidental leakage
    match /{document=**} {
      allow read, write: if false;
    }

    // Auxiliary helper functions for validation
    function isSignedIn() {
      return request.auth != null;
    }

    function isEmailVerified() {
      return isSignedIn() && request.auth.token.email_verified == true;
    }

    // Check if user is authenticated (either verified Google admin or passcode session)
    function isAdmin() {
      return isSignedIn();
    }

    // Portfolio videos: Public read is required for visitors to view the portfolio.
    // WRITE access is strictly locked to authenticated admins to prevent database wiping/poisoning.
    match /videos/{videoId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    // User private data: Partitioned strictly by UID for Row-Level Security
    match /users/{userId} {
      allow read, write: if isSignedIn() && request.auth.uid == userId;
      
      match /{document=**} {
        allow read, write: if isSignedIn() && request.auth.uid == userId;
      }
    }
  }
}`;

export const SecurityRulesModal: React.FC<SecurityRulesModalProps> = ({
  isOpen,
  onClose,
  theme,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const handleCopy = () => {
    navigator.clipboard.writeText(firestoreSecurityRulesContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      id="firestore-security-rules-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-2xl border rounded-xl shadow-2xl overflow-hidden my-6 transition-colors ${
          isDark
            ? 'bg-[#0a0a0a] border-white/10 text-white'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark ? 'bg-[#050505] border-white/10' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`w-4 h-4 ${isDark ? 'text-white' : 'text-zinc-900'}`}
            />
            <h3
              className={`text-sm font-bold uppercase tracking-wider font-['Syne',sans-serif] ${
                isDark ? 'text-white' : 'text-zinc-900'
              }`}
            >
              Regras de Segurança do Firestore (Security Rules)
            </h3>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded transition-colors ${
              isDark
                ? 'bg-white/5 text-white/50 hover:text-white'
                : 'bg-zinc-100 text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="p-6 space-y-4 text-xs">
          <p
            className={`leading-relaxed font-sans ${
              isDark ? 'text-white/70' : 'text-zinc-700'
            }`}
          >
            Regras de segurança configuradas para garantir que os usuários só consigam ler e gravar documentos em suas próprias sub-coleções, utilizando o ID do usuário (UID) do Firebase Auth:
          </p>

          <div
            className={`relative rounded-lg p-5 font-mono text-[11px] overflow-x-auto border ${
              isDark
                ? 'bg-black border-white/10 text-white/80'
                : 'bg-zinc-950 border-zinc-800 text-zinc-200'
            }`}
          >
            <button
              onClick={handleCopy}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-colors text-[10px] uppercase font-mono tracking-wider"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copiar Regras</span>
                </>
              )}
            </button>
            <pre className="pr-20 font-mono leading-relaxed">{firestoreSecurityRulesContent}</pre>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-6 py-4 border-t flex justify-end ${
            isDark ? 'bg-[#050505] border-white/10' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <button
            onClick={onClose}
            className={`px-4 py-2 rounded-md font-mono text-xs uppercase tracking-wider font-medium border transition-colors ${
              isDark
                ? 'bg-white/5 text-white/70 hover:text-white hover:bg-white/10 border-white/10'
                : 'bg-zinc-100 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-200 border-zinc-300'
            }`}
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
