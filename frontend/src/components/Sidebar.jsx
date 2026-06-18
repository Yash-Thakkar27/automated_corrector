import { NavLink } from 'react-router-dom';

const links = [
  { to: '/', label: 'Dashboard', icon: '⊞' },
  { to: '/exams/new', label: 'New Exam', icon: '+' },
];

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 bg-[#111827] border-r border-[#1f2d47] flex flex-col">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-[#1f2d47]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
            AI
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">AutoCorrect</p>
            <p className="text-slate-500 text-xs">Phase 1 — MVP</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-indigo-600/20 text-indigo-400 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`
            }
          >
            <span className="text-base">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-[#1f2d47]">
        <p className="text-slate-600 text-xs">Phase 1 · No Auth</p>
      </div>
    </aside>
  );
}
