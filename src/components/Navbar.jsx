import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Wrench, Search, MessageSquare, LogIn, LogOut, LayoutDashboard, QrCode, ShieldCheck } from 'lucide-react';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path ? 'bg-blue-700 text-white' : 'text-blue-100 hover:bg-blue-500';

  return (
    <nav className="bg-blue-600 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2 font-bold text-lg">
            <Wrench className="h-6 w-6" />
            <span>IT Repair College</span>
          </Link>

          <div className="flex items-center space-x-2">
            <Link to="/" className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 ${isActive('/')}`}>
              <Wrench className="h-4 w-4" /> แจ้งซ่อม
            </Link>
            <Link to="/track" className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 ${isActive('/track')}`}>
              <Search className="h-4 w-4" /> ติดตามสถานะ
            </Link>
            <Link to="/contact" className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 ${isActive('/contact')}`}>
              <MessageSquare className="h-4 w-4" /> ติดต่อเจ้าหน้าที่
            </Link>

            {user && profile?.role === 'technician' && (
              <Link to="/tech" className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 ${isActive('/tech')}`}>
                <LayoutDashboard className="h-4 w-4" /> งานซ่อม (ช่าง)
              </Link>
            )}

            {user && profile?.role === 'admin' && (
              <>
                <Link to="/admin" className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 ${isActive('/admin')}`}>
                  <ShieldCheck className="h-4 w-4" /> จัดการระบบ
                </Link>
                <Link to="/print-qr" className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 ${isActive('/print-qr')}`}>
                  <QrCode className="h-4 w-4" /> พิมพ์ QR
                </Link>
              </>
            )}

            {!user ? (
              <Link to="/login" className="ml-2 bg-white text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-md text-sm font-semibold flex items-center gap-1">
                <LogIn className="h-4 w-4" /> เจ้าหน้าที่
              </Link>
            ) : (
              <div className="flex items-center gap-3 ml-3 pl-3 border-l border-blue-400">
                <span className="text-xs hidden md:inline">
                  {profile?.full_name || user.email} ({profile?.role})
                </span>
                <button
                  onClick={handleLogout}
                  className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-1"
                >
                  <LogOut className="h-4 w-4" /> ออก
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}