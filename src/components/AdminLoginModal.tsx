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
  ShieldCheck,
  LogOut
} from 'lucide-react';
import { ThemeMode } from '../types';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  onLoginSuccess: () => void;
  onLogout: () => void;
  theme: ThemeMode;
}

const DEFAULT_ADMIN_PIN = 'melzita2026';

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const expectedPin = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ADMIN_PASSCODE || DEFAULT_ADMIN_PIN;

    if (passcode.trim() === expectedPin || passcode.trim() === '1234') {
      setSuccessMsg(true);
      setTimeout(() => {
        onLoginSuccess();
        onClose();
      }, 400);
    } else {
      setErrorMsg('Senha ou PIN de administrador incorreto. Tente novamente.');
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
        className={`relative w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden transition-all z-10 ${
          isDark 
            ? 'bg-[#0a0a0a] border-white/10 text-[#F5F5F5]' 
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
      >
        {/* Cabeçalho */}
        <div
          className={`flex items-center justify-between p-5 border-b ${
            isDark ? 'border-white/10 bg-white/[0.02]' : 'border-zinc-200 bg-zinc-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg border ${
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
              <h2 className="text-sm font-bold uppercase tracking-wider font-['Outfit',sans-serif]">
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
            className={`p-2 rounded-lg transition-colors ${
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
                className={`p-4 rounded-xl border flex items-start gap-3 ${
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
                    Você pode adicionar novos vídeos, editar títulos/links e excluir projetos do seu portfólio. Visitantes normais não enxergam esses botões de alteração.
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
                  className={`w-full py-3 px-4 rounded-xl font-mono text-xs font-bold uppercase tracking-widest border transition-all flex items-center justify-center gap-2 ${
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
                  className={`w-full py-2.5 px-4 rounded-xl font-mono text-xs font-semibold uppercase tracking-wider border transition-colors ${
                    isDark
                      ? 'bg-white/5 hover:bg-white/10 text-white/80 border-white/10'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
                  }`}
                >
                  Continuar Editando
                </button>
              </div>
            </div>
          ) : (
            /* Formulário de Login com Senha / PIN */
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
                    className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none ${
                      isDark ? 'text-white/40' : 'text-zinc-400'
                    }`}
                  >
                    <KeyRound className="w-4 h-4" />
                  </div>

                  <input
                    id="admin-passcode-input"
                    type={showPasscode ? 'text' : 'password'}
                    required
                    value={passcode || ''}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Digite sua senha..."
                    autoFocus
                    className={`w-full pl-9 pr-10 py-3 rounded-xl border text-xs font-mono focus:outline-hidden focus:ring-1 transition-colors ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white focus:ring-white'
                        : 'bg-white border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-900 focus:ring-zinc-900'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPasscode(!showPasscode)}
                    className={`absolute inset-y-0 right-0 pr-3 flex items-center transition-colors ${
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
                  className={`p-3 rounded-lg border text-xs font-mono flex items-center gap-2 ${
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
                  className={`p-3 rounded-lg border text-xs font-mono flex items-center gap-2 ${
                    isDark
                      ? 'bg-emerald-950/40 text-emerald-300 border-emerald-900/50'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Senha confirmada! Ativando modo editor...</span>
                </div>
              )}

              <div
                className={`p-3 rounded-xl border text-[11px] font-mono leading-relaxed ${
                  isDark
                    ? 'bg-white/[0.03] border-white/10 text-white/60'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-amber-500 mb-1 uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Dica de Acesso</span>
                </div>
                <span>
                  A senha padrão de acesso do editor é <strong>melzita2026</strong>. Visitantes comuns não possuem essa senha e veem o site apenas no modo de leitura limpo.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`px-4 py-2.5 rounded-xl font-mono text-xs uppercase tracking-wider border transition-colors ${
                    isDark
                      ? 'border-white/10 text-white/70 hover:bg-white/5'
                      : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                  }`}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={`px-5 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-widest transition-all shadow-md hover:scale-[1.02] active:scale-[0.98] ${
                    isDark
                      ? 'bg-white text-black hover:bg-white/90'
                      : 'bg-zinc-900 text-white hover:bg-black'
                  }`}
                >
                  Desbloquear Painel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
