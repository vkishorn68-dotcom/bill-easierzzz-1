import React from 'react';
import {
  Home,
  LayoutGrid,
  Menu,
  NotebookPen,
  Plus,
  PlusCircle,
  Receipt,
} from 'lucide-react';
import { useApp } from '../store';
import type { ScreenId } from '../types';
import { BrandMark } from './BrandMark';

interface AppShellProps {
  current: ScreenId;
  children: React.ReactNode;
}

export function AppShell({ current, children }: AppShellProps) {
  const { state, navigate, openNewBillFromPreset } = useApp();
  const ta = state.lang === 'ta';

  const navItems: { id: ScreenId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: ta ? 'முகப்பு' : 'Home', icon: <Home className="w-5 h-5" aria-hidden="true" /> },
    { id: 'records', label: ta ? 'பதிவுகள்' : 'Records', icon: <NotebookPen className="w-5 h-5" aria-hidden="true" /> },
    { id: 'bills', label: ta ? 'பில்கள்' : 'Bills', icon: <Receipt className="w-5 h-5" aria-hidden="true" /> },
    { id: 'directory', label: ta ? 'மேலும்' : 'More', icon: <LayoutGrid className="w-5 h-5" aria-hidden="true" /> },
  ];

  const handleNewBill = () => {
    openNewBillFromPreset(null);
  };

  return (
    <div className="bg-background text-on-background font-body min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-[240px] lg:min-h-screen bg-surface border-r border-outline p-4 gap-4 shrink-0 sticky top-0 h-screen">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="flex items-center gap-2 px-2 py-1 rounded text-left hover:bg-surface-container-low cursor-pointer"
        >
          <BrandMark size="sm" />
          <span className="font-headline text-title-lg font-bold text-primary whitespace-nowrap">
            Bill Easierzz
          </span>
        </button>

        <button
          type="button"
          onClick={handleNewBill}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
        >
          <PlusCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{ta ? 'புதிய பில்' : 'New bill'}</span>
        </button>

        <nav className="flex flex-col gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = current === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 min-h-[48px] px-3 rounded font-label text-label-lg font-semibold text-left cursor-pointer ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-muted hover:bg-surface-container-low'
                }`}
              >
                {item.icon}
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-outline">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="w-full text-left px-3 py-2 rounded text-label-sm font-semibold text-muted hover:bg-surface-container-low hover:text-on-surface cursor-pointer"
          >
            {ta ? 'முகப்புப் பக்கம் →' : 'View public landing page →'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">{children}</div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="no-print lg:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-outline z-30 flex items-center justify-around px-1 py-1"
        aria-label="Bottom navigation"
      >
        <button
          type="button"
          onClick={() => navigate('home')}
          aria-current={current === 'home' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] font-label text-label-sm font-semibold cursor-pointer ${
            current === 'home' ? 'text-primary' : 'text-muted'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{ta ? 'முகப்பு' : 'Home'}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('records')}
          aria-current={current === 'records' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] font-label text-label-sm font-semibold cursor-pointer ${
            current === 'records' ? 'text-primary' : 'text-muted'
          }`}
        >
          <NotebookPen className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{ta ? 'பதிவுகள்' : 'Records'}</span>
        </button>

        <button
          type="button"
          onClick={handleNewBill}
          className="flex flex-col items-center justify-center min-w-[64px] min-h-[48px] px-2 rounded bg-amber text-on-amber font-label text-label-sm font-semibold cursor-pointer"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{ta ? 'புதிய பில்' : 'New bill'}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('bills')}
          aria-current={current === 'bills' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] font-label text-label-sm font-semibold cursor-pointer ${
            current === 'bills' ? 'text-primary' : 'text-muted'
          }`}
        >
          <Receipt className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{ta ? 'பில்கள்' : 'Bills'}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('directory')}
          aria-current={current === 'directory' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] font-label text-label-sm font-semibold cursor-pointer ${
            current === 'directory' ? 'text-primary' : 'text-muted'
          }`}
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{ta ? 'மேலும்' : 'More'}</span>
        </button>
      </nav>
    </div>
  );
}
