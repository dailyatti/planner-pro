import React, { useState } from 'react';
import { User, LogOut, Cloud, HardDrive, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';

interface UserMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const UserMenu: React.FC<UserMenuProps> = ({ isOpen, onClose }) => {
  const { user, signOut, syncMode, setSyncMode, isOnline } = useAuth();
  const { syncToCloud, syncFromCloud, lastSyncTime } = useData();
  const [syncing, setSyncing] = useState(false);

  if (!isOpen) return null;

  const handleSyncModeChange = (mode: 'local' | 'cloud') => {
    setSyncMode(mode);
    if (mode === 'cloud' && user && isOnline) {
      syncFromCloud();
    }
  };

  const handleManualSync = async () => {
    if (!user || !isOnline) return;
    
    setSyncing(true);
    try {
      await syncToCloud();
      await syncFromCloud();
    } catch (error) {
      console.error('Sync error:', error);
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setSyncMode('local');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute top-16 right-4 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 min-w-80 p-4" onClick={(e) => e.stopPropagation()}>
        {/* User Info */}
        <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-600">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
            <User size={20} className="text-white" />
          </div>
          <div className="flex-1">
            <div className="font-semibold text-gray-900 dark:text-white">
              {user?.user_metadata?.full_name || 'Felhasználó'}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {user?.email}
            </div>
          </div>
        </div>

        {/* Connection Status */}
        <div className="py-3 border-b border-gray-200 dark:border-gray-600">
          <div className="flex items-center gap-2 mb-2">
            {isOnline ? (
              <Wifi size={16} className="text-green-500" />
            ) : (
              <WifiOff size={16} className="text-red-500" />
            )}
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          
          {lastSyncTime && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Utolsó szinkronizáció: {lastSyncTime.toLocaleString('hu-HU')}
            </div>
          )}
        </div>

        {/* Sync Mode */}
        <div className="py-3 border-b border-gray-200 dark:border-gray-600">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Adattárolás módja:
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="syncMode"
                value="local"
                checked={syncMode === 'local'}
                onChange={() => handleSyncModeChange('local')}
                className="text-blue-500"
              />
              <HardDrive size={16} className="text-gray-500" />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Helyi tárolás (Offline)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="syncMode"
                value="cloud"
                checked={syncMode === 'cloud'}
                onChange={() => handleSyncModeChange('cloud')}
                disabled={!user}
                className="text-blue-500"
              />
              <Cloud size={16} className="text-gray-500" />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Felhő szinkronizáció
              </span>
            </label>
          </div>
        </div>

        {/* Manual Sync */}
        {user && syncMode === 'cloud' && (
          <div className="py-3 border-b border-gray-200 dark:border-gray-600">
            <button
              onClick={handleManualSync}
              disabled={!isOnline || syncing}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} />
              <span className="text-sm">
                {syncing ? 'Szinkronizálás...' : 'Manuális szinkronizáció'}
              </span>
            </button>
          </div>
        )}

        {/* Sign Out */}
        <div className="pt-3">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors duration-200"
          >
            <LogOut size={16} />
            <span className="text-sm">Kijelentkezés</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserMenu;