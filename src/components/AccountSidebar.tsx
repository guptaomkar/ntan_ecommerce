import { Link, useLocation } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { User, Package, CreditCard, Heart, LogOut, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const AccountSidebar = () => {
  const location = useLocation();
  const { logout } = useAuth();
  
  const navItems = [
    {
      name: 'Profile',
      href: '/account/profile',
      icon: User,
    },
    {
      name: 'Orders',
      href: '/account/orders',
      icon: Package,
    },
    {
      name: 'Transactions',
      href: '/account/transactions',
      icon: CreditCard,
    },
    {
      name: 'Wishlist',
      href: '/account/wishlist',
      icon: Heart,
    },
    {
      name: 'Account Settings',
      href: '/account/settings',
      icon: Settings,
    },
  ];
  
  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };
  
  return (
    <Card className="p-4">
      <h2 className="text-xl font-semibold mb-4">My Account</h2>
      
      <nav className="space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.name}
            to={item.href}
            className={cn(
              'flex items-center px-3 py-2 text-sm rounded-md transition-colors',
              isActive(item.href)
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-muted'
            )}
          >
            <item.icon className="mr-3 h-4 w-4" />
            {item.name}
          </Link>
        ))}
        
        <button
          onClick={logout}
          className="flex items-center px-3 py-2 text-sm rounded-md transition-colors hover:bg-muted w-full text-left"
        >
          <LogOut className="mr-3 h-4 w-4" />
          Logout
        </button>
      </nav>
    </Card>
  );
};

export default AccountSidebar; 