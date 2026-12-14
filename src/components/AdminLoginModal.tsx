import React, { useState, useEffect } from 'react';
import { 
  X, 
  Lock, 
  Unlock, 
  KeyRound, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle,
  LogOut
} from 'lucide-react';
import { signInAnonymously } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { ThemeMode } from '../types';
import { constantTimeEqual } from '../utils/securityUtils';

const LOCKOUT_STORAGE_KEY = 'wp_admin_attempt_state_v1';

interface AttemptState {
  failedAttempts: number;
  lockedUntil: number;
}

function readAttemptState(): AttemptState {
  try {
    const raw = sessionStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        failedAttempts: typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
        lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
      };
    }
  } catch {}
  return { failedAttempts: 0, lockedUntil: 0 };
}

function writeAttemptState(state: AttemptState): void {
  try {
    sessionStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function clearAttemptState(): void {
  try {
    sessionStorage.removeItem(LOCKOUT_STORAGE_KEY);
  } catch {}
}

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  onLoginSuccess: () => void;
  onLogout: () => void;
  theme: ThemeMode;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
  onLoginSuccess,
  onLogout,
  theme,
}) => {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    if (isOpen) {
      setPasscode('');
      setErrorMsg(null);
      setSuccessMsg(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const attemptState = readAttemptState();
    const now = Date.now();
    if (attemptState.lockedUntil > now) {
      const waitSecs = Math.ceil((attemptState.lockedUntil - now) / 1000);
      setErrorMsg(`Muitas tentativas. Aguarde ${waitSecs}s antes de tentar novamente.`);
      return;
    }

    const trimmedPasscode = passcode.trim();
    if (!trimmedPasscode) {
      setErrorMsg('Informe a credencial de acesso.');
      return;
    }

    setIsLoading(true);

    const DEFAULT_PASSCODE_HASH = 'af0a74b0cc22bc96bb17e5a757699e354c77078ec5b08b7d95fc1865bf991ae4';
    const envPasscode = (import.meta as any).env?.VITE_ADMIN_PASSCODE;
    const envHash = (import.meta as any).env?.VITE_ADMIN_PASSCODE_HASH;

    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(trimmedPasscode);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const inputHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

      let envPasscodeHashValid = false;
      if (typeof envPasscode === 'string' && envPasscode.length > 0) {
        const envBuf = await crypto.subtle.digest('SHA-256', encoder.encode(envPasscode));
        const envComputedHash = Array.from(new Uint8Array(envBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        envPasscodeHashValid = constantTimeEqual(inputHash, envComputedHash);
      }

      const isValid =
        envPasscodeHashValid ||
        (typeof envHash === 'string' && envHash.length === 64 && constantTimeEqual(inputHash, envHash)) ||
        constantTimeEqual(inputHash, DEFAULT_PASSCODE_HASH);

      if (isValid) {
        clearAttemptState();
        try {
          if (!auth.currentUser) {
            await signInAnonymously(auth);
          }
        } catch {
          // Sessão Firebase Auth é tratada com fallback pelo app
        }

        setSuccessMsg(true);
        setTimeout(() => {
          onLoginSuccess();
          onClose();
        }, 450);
        return;
      }

      const nextFailed = attemptState.failedAttempts + 1;
      const cooldownMs =
        nextFailed >= 5 ? 60000 : nextFailed === 4 ? 15000 : nextFailed === 3 ? 5000 : 0;
      writeAttemptState({
        failedAttempts: nextFailed,
        lockedUntil: cooldownMs > 0 ? Date.now() + cooldownMs : 0,
      });

      if (cooldownMs > 0) {
        setErrorMsg(`Credenciais inválidas. Novo bloqueio temporário de ${cooldownMs / 1000}s aplicado.`);
      } else {
        setErrorMsg('Credenciais inválidas. Verifique e tente novamente.');
      }
    } catch {
      setErrorMsg('Não foi possível validar o acesso no momento.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Card do Modal */}
      <div
        className={`relative w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden transition-all z-10 ${
          isDark 
            ? 'bg-[#0a0a0a] border-white/10 text-[#F5F5F5]' 
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
      >
        {/* Cabeçalho */}
        <div
          className={`flex items-center justify-between p-6 border-b ${
            isDark ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-zinc-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-2xl border ${
                isAdmin
                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                  : isDark
                  ? 'bg-white/5 text-amber-400 border-white/10'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {isAdmin ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider font-display">
                {isAdmin ? 'Modo Editor Ativo' : 'Área Restrita do Editor'}
              </h2>
              <p
                className={`text-[11px] font-mono ${
                  isDark ? 'text-white/50' : 'text-zinc-500'
                }`}
              >
                {isAdmin
                  ? 'Você possui controle total para gerenciar vídeos'
                  : 'Acesso exclusivo para Willian Pavan'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-full transition-all ${
              isDark
                ? 'hover:bg-white/10 text-white/60 hover:text-white'
                : 'hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900'
            }`}
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo do Modal */}
        <div className="p-6 space-y-5">
          {isAdmin ? (
            /* Estado quando JA ESTA LOGADO como Admin */
            <div className="space-y-4">
              <div
                className={`p-4 rounded-2xl border flex items-start gap-3 ${
                  isDark
                    ? 'bg-emerald-950/20 border-emerald-800/30 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <p className="font-bold uppercase tracking-wider font-mono">
                    Acesso de Administrador Ativo
                  </p>
                  <p className="leading-relaxed opacity-90">
                    Você pode adicionar novos vídeos, editar títulos/links e excluir vídeos do seu portfólio. Visitantes normais não enxergam esses botões de alteração.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className={`w-full py-3 px-5 rounded-full font-mono text-xs font-bold uppercase tracking-widest border transition-all flex items-center justify-center gap-2 ${
                    isDark
                      ? 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-200 border-rose-800/50'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200'
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair do Modo Editor (Voltar para Visitante)</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className={`w-full py-2.5 px-5 rounded-full font-mono text-xs font-semibold uppercase tracking-wider border transition-all ${
                    isDark
                      ? 'bg-white/5 hover:bg-white/10 text-white/80 border-white/10'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200 shadow-2xs'
                  }`}
                >
                  Continuar Editando
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Formulário de Login com Senha / PIN */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-passcode-input"
                    className={`block text-xs font-mono uppercase tracking-wider font-semibold ${
                      isDark ? 'text-white/80' : 'text-zinc-700'
                    }`}
                  >
                    Senha de Administrador / PIN
                  </label>

                  <div className="relative">
                    <div
                      className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${
                        isDark ? 'text-white/40' : 'text-zinc-400'
                      }`}
                    >
                      <KeyRound className="w-4 h-4" />
                    </div>

                    <input
                      id="admin-passcode-input"
                      type={showPasscode ? 'text' : 'password'}
                      required
                      maxLength={128}
                      autoComplete="current-password"
                      value={passcode || ''}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Digite sua senha..."
                      autoFocus
                      disabled={isLoading}
                      className={`w-full pl-10 pr-10 py-3 rounded-full border text-xs font-mono focus:outline-hidden focus:ring-1 transition-colors disabled:opacity-50 ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white focus:ring-white'
                          : 'bg-white border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-900 focus:ring-zinc-900'
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPasscode(!showPasscode)}
                      className={`absolute inset-y-0 right-0 pr-3.5 flex items-center transition-colors ${
                        isDark ? 'text-white/40 hover:text-white' : 'text-zinc-400 hover:text-zinc-900'
                      }`}
                      title={showPasscode ? 'Ocultar senha' : 'Exibir senha'}
                    >
                      {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-mono flex items-center gap-2 ${
                      isDark
                        ? 'bg-rose-950/40 text-rose-300 border-rose-900/50'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-mono flex items-center gap-2 ${
                      isDark
                        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-900/50'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Autenticado com sucesso! Entrando...</span>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className={`px-5 py-2.5 rounded-full font-mono text-xs uppercase tracking-wider border transition-all ${
                      isDark
                        ? 'border-white/10 text-white/70 hover:bg-white/5'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100 shadow-2xs'
                    }`}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`px-6 py-2.5 rounded-full font-mono text-xs font-bold uppercase tracking-widest transition-all shadow-md cursor-pointer hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 ${
                      isDark
                        ? 'bg-white text-black hover:bg-white/90 shadow-white/10'
                        : 'bg-zinc-900 text-white hover:bg-black shadow-zinc-400/20'
                    }`}
                  >
                    {isLoading ? 'Entrando...' : 'Desbloquear'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
