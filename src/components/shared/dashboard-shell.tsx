'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface DashboardShellProps {
  user: {
    id: string;
    email: string;
    display_name?: string;
    role?: string;
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const isInstructor = user.role === 'instructor' || user.role === 'admin';
  const initials = (user.display_name || user.email)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const navItems = isInstructor
    ? [
        { href: '/instructor', label: 'Courses' },
      ]
    : [
        { href: '/student', label: 'My Games' },
      ];

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Top nav */}
      <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link href={isInstructor ? '/instructor' : '/student'} className="font-semibold text-zinc-100">
              EntrepSim
            </Link>
            <nav className="flex items-center gap-1">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={
                      pathname === item.href || pathname.startsWith(item.href + '/')
                        ? 'text-zinc-100 bg-zinc-800'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}
            </nav>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-blue-600 text-white text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-56 bg-zinc-900 border-zinc-800">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium text-zinc-100">{user.display_name || user.email}</p>
                <p className="text-xs text-zinc-500">{user.email}</p>
                <p className="text-xs text-zinc-600 capitalize">{user.role}</p>
              </div>
              <DropdownMenuSeparator className="bg-zinc-800" />
              <DropdownMenuItem
                onClick={handleSignOut}
                className="text-zinc-300 focus:bg-zinc-800 focus:text-zinc-100 cursor-pointer"
              >
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-8">
        {children}
      </main>
    </div>
  );
}
