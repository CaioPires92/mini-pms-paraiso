import React from 'react';
import { LayoutDashboard, Map, CalendarDays, Bed, Settings, Plus, LogOut } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { supabase } from '../lib/supabase';

const navItems = [
  { id: 'dashboard' as const, label: 'Resumo', icon: LayoutDashboard },
  { id: 'mapa' as const, label: 'Mapa', icon: Map },
  { id: 'reservas' as const, label: 'Reservas', icon: CalendarDays },
  { id: 'acomodacoes' as const, label: 'Chalés', icon: Bed },
  { id: 'configuracoes' as const, label: 'Ajustes', icon: Settings },
];

export const Navbar: React.FC = () => {
  const { activeTab, setActiveTab, openNewReservationModal, settings } = usePms();
  const innName = settings.inn_name || 'Pousada Paraíso';

  return (
    <>
      {/* Menu lateral (computador): verde-mata, ícone com o nome embaixo. Largura 84px, igual ao recuo do App. */}
      <aside
        aria-label="Menu principal"
        className="fixed inset-y-0 left-0 z-40 hidden w-[84px] flex-col items-center bg-emerald-900 py-3 text-stone-50 lg:flex"
      >
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="grid h-11 w-11 place-items-center rounded-full bg-amber-300 font-display text-lg font-extrabold text-emerald-900"
          title={innName}
          aria-label={`${innName}: ir para o Resumo`}
        >
          P
        </button>

        <button
          type="button"
          onClick={() => openNewReservationModal()}
          className="mt-4 flex w-[68px] flex-col items-center gap-1 rounded-xl bg-amber-300 py-2 text-emerald-900 shadow-sm transition hover:bg-amber-200 active:scale-[0.97]"
        >
          <Plus className="h-5 w-5 stroke-[3]" />
          <span className="text-[10px] font-bold leading-none">Nova reserva</span>
        </button>

        <nav aria-label="Seções" className="mt-4 flex w-full flex-col items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex w-[68px] flex-col items-center gap-1 rounded-xl py-2.5 transition-colors ${
                  isActive ? 'bg-white/10 text-amber-300' : 'text-stone-200/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                {isActive && <span className="absolute -left-2 bottom-2 top-2 w-1 rounded-r bg-amber-300" />}
                <Icon className="h-5 w-5" />
                <span className="text-[11px] font-semibold leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="mt-auto flex w-[68px] flex-col items-center gap-1 rounded-xl py-2 text-stone-200/70 transition hover:bg-white/10 hover:text-white"
          title="Sair da conta"
        >
          <LogOut className="h-4 w-4" />
          <span className="text-[10px] font-semibold leading-none">Sair</span>
        </button>
      </aside>

      {/* Barra superior (celular e tablet) */}
      <header className="sticky top-0 z-40 bg-emerald-900 text-stone-50 lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex min-w-0 items-center gap-2.5 text-left"
            aria-label="Ir para o Resumo"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-300 font-display text-base font-extrabold text-emerald-900">
              P
            </span>
            <span className="truncate font-display text-base font-extrabold tracking-tight">{innName}</span>
          </button>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => openNewReservationModal()}
              className="flex items-center gap-1 rounded-full bg-amber-300 px-3.5 py-2 text-sm font-bold text-emerald-900 active:scale-[0.97]"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              Nova
            </button>
            <button
              type="button"
              onClick={() => void supabase.auth.signOut()}
              className="rounded-full p-2 text-stone-200/70 hover:bg-white/10 hover:text-white"
              aria-label="Sair da conta"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Dock flutuante no celular */}
      <nav
        aria-label="Seções"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full bg-emerald-900/95 p-1.5 shadow-[0_12px_32px_rgba(12,34,16,0.35)] ring-1 ring-white/10 backdrop-blur lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 transition-colors ${
                isActive ? 'min-w-[72px] bg-amber-300 text-emerald-900' : 'min-w-[48px] text-stone-200/75'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className={`text-[10px] font-bold leading-none ${isActive ? '' : 'sr-only'}`}>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
