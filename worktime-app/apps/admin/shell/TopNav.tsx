'use client';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useRouter } from 'next/navigation';

export function TopNav() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const ROLE_LABELS: Record<string, string> = {
    super_admin: t.roleSuperAdmin,
    manager: t.roleManager,
    shift_manager: t.roleShiftManager,
    employee: t.roleEmployee,
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="bg-white border-b border-gray-200 px-6 h-14 flex items-center justify-between sticky top-0 z-40">
      <Link href="/apps" className="flex items-center gap-2 font-bold text-blue-600 text-lg">
        <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-black">W</div>
        WorkTime
      </Link>

      {user && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">
            <span className="font-medium">{user.adminUsername}</span>
            <span className="mx-1 text-gray-400">·</span>
            <span className="text-gray-500">{ROLE_LABELS[user.role] ?? user.role}</span>
          </span>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-500 hover:text-gray-800 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            {t.logout}
          </button>
        </div>
      )}
    </header>
  );
}
