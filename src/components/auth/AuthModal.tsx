import React, { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Modal from '../common/Modal';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { signUp, signIn } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    
    if (import.meta.env.DEV) {
      console.log('📋 FORM BEKÜLDÉS INDÍTÁSA');
      console.log('🎯 Mód:', mode);
    }

    try {
      if (mode === 'signup') {
        if (formData.password !== formData.confirmPassword) {
          setError('A jelszavak nem egyeznek meg');
          return;
        }
        if (formData.password.length < 6) {
          setError('A jelszónak legalább 6 karakter hosszúnak kell lennie');
          return;
        }

        const { error } = await signUp(formData.email, formData.password, formData.fullName);
        
        if (error) {
          if (import.meta.env.DEV) {
            console.error('❌ REGISZTRÁCIÓ HIBA:', error);
          }
          
          if (error.name === 'NetworkError' || error.message.includes('NetworkError') || error.message.includes('fetch')) {
            setError('Hálózati hiba: Nem sikerült csatlakozni a szerverhez');
          } else if (error.message.includes('Failed to fetch')) {
            setError('Kapcsolódási hiba: Nem sikerült csatlakozni a szerverhez');
          } else if (error.message.includes('User already registered')) {
            setError('Ez az email cím már regisztrálva van');
          } else if (error.message.includes('Invalid email')) {
            setError('Érvénytelen email cím');
          } else if (error.message.includes('Password')) {
            setError('A jelszó túl gyenge');
          } else {
            setError('Regisztrációs hiba: ' + error.message);
          }
        } else {
          setSuccess('Regisztráció sikeres! Most már bejelentkezhetsz.');
          setTimeout(() => {
            setMode('signin');
            resetForm();
          }, 2000);
        }
      } else {
        const { error } = await signIn(formData.email, formData.password);
        
        if (error) {
          if (import.meta.env.DEV) {
            console.error('❌ BEJELENTKEZÉS HIBA:', error);
          }
          
          if (error.name === 'NetworkError' || error.message.includes('NetworkError') || error.message.includes('fetch')) {
            setError('Hálózati hiba: Nem sikerült csatlakozni a szerverhez');
          } else if (error.message.includes('Failed to fetch')) {
            setError('Kapcsolódási hiba: Nem sikerült csatlakozni a szerverhez');
          } else if (error.message.includes('Invalid login credentials')) {
            setError('Hibás email cím vagy jelszó');
          } else if (error.message.includes('Email not confirmed')) {
            setError('Kérlek erősítsd meg az email címedet');
          } else {
            setError('Bejelentkezési hiba: ' + error.message);
          }
        } else {
          setSuccess('Sikeres bejelentkezés!');
          setTimeout(() => {
            onClose();
            resetForm();
          }, 1000);
        }
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('❌ AUTH KRITIKUS HIBA:', err);
      }
      
      if (err.name === 'NetworkError' || err.message.includes('NetworkError') || err.message.includes('fetch') || err.message.includes('Failed to fetch')) {
        setError('Kritikus hálózati hiba: Supabase szerver nem elérhető');
      } else {
        setError('Váratlan hiba történt: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ email: '', password: '', fullName: '', confirmPassword: '' });
    setError('');
    setSuccess('');
  };

  const switchMode = (newMode: 'signin' | 'signup') => {
    setMode(newMode);
    resetForm();
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={mode === 'signin' ? 'Bejelentkezés' : 'Regisztráció'}
      maxWidth="md"
    >
      <div className="space-y-6">
        {/* Mode Toggle */}
        <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          <button
            onClick={() => switchMode('signin')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 ${
              mode === 'signin'
                ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Bejelentkezés
          </button>
          <button
            onClick={() => switchMode('signup')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200 ${
              mode === 'signup'
                ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Regisztráció
          </button>
        </div>

        {/* Status Messages */}
        {error && (
          <div className="bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-200 p-3 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} />
              <span className="text-sm">{error}</span>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-200 p-3 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle size={16} />
              <span className="text-sm">{success}</span>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Teljes név
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 text-gray-400" size={18} />
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Kovács János"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email cím
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="kovacs.janos@email.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Jelszó
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="••••••••"
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Jelszó megerősítése
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white py-3 px-4 rounded-lg font-medium transition-colors duration-200"
          >
            {loading ? 'Betöltés...' : mode === 'signin' ? 'Bejelentkezés' : 'Regisztráció'}
          </button>
        </form>

        {/* Benefits */}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
            Felhő szinkronizáció előnyei:
          </h4>
          <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
            <li>• Adatok szinkronizálása eszközök között</li>
            <li>• Automatikus biztonsági mentés</li>
            <li>• Bárhonnan hozzáférés</li>
            <li>• Adatvesztés elleni védelem</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
};

export default AuthModal;