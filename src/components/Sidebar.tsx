import React from 'react';
import { Search, FolderOpen, FileText, Trash2, Sun, Moon, BookOpen } from 'lucide-react';
import { FileTree } from './FileTree';
import { TreeNode } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTheme } from '../context/ThemeContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  filesTree: TreeNode | null;
  onSelect: (node: TreeNode) => void;
  selectedId: string | null;
  onFolderSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearWorkspace: () => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (val: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  filesTree,
  onSelect,
  selectedId,
  onFolderSelect,
  onClearWorkspace,
  searchTerm,
  onSearchChange,
  isSidebarOpen,
}) => {
  const { theme, setTheme } = useTheme();

  const themes: { key: 'dark' | 'light' | 'sepia'; icon: React.ReactNode; label: string }[] = [
    { key: 'dark', icon: <Moon size={13} />, label: 'Dark' },
    { key: 'light', icon: <Sun size={13} />, label: 'Light' },
    { key: 'sepia', icon: <BookOpen size={13} />, label: 'Sepia' },
  ];

  return (
    /*
      KEY FIX: Use fixed positioning + translateX instead of width animation.
      Width animation causes layout reflow → jank.
      translateX is GPU-composited → butter smooth.
    */
    <aside
      className={cn(
        // Always 320px wide, fixed on left edge
        'fixed top-0 left-0 h-full w-80 z-40',
        'bg-bg-surface border-r border-border-subtle',
        // Smooth slide — only transform changes, no layout reflow
        'transition-transform duration-250 ease-[cubic-bezier(0.4,0,0.2,1)]',
        'will-change-transform',
        isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      )}
    >
      <div className="flex flex-col h-full p-6 md:p-8 overflow-hidden">

        {/* ── Logo ───────────────────────────────────────────────── */}
        <div className="flex items-center gap-4 mb-6 px-2">
          <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/10 shrink-0">
            <FileText size={22} className="text-white" />
          </div>
          <div className="overflow-hidden">
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-text-primary to-text-muted truncate">
              StudyDash
            </h1>
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em]">
              Knowledge Center
            </p>
          </div>
        </div>

        {/* ── Theme Toggle ────────────────────────────────────────── */}
        <div className="flex items-center gap-1.5 mb-5 bg-bg-subtle border border-border-subtle rounded-xl p-1">
          {themes.map(t => (
            <button
              key={t.key}
              onClick={() => setTheme(t.key)}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-200',
                theme === t.key
                  ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                  : 'text-text-dim hover:text-text-primary'
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Search ──────────────────────────────────────────────── */}
        <div className="relative mb-5">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={15} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search documents..."
            className="w-full bg-bg-subtle border border-border-subtle rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-text-dim hover:bg-bg-subtle/80 text-text-primary"
          />
        </div>

        {/* ── File Tree ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
          <div className="flex items-center justify-between mb-3 px-2">
            <p className="text-[10px] font-bold text-text-dim uppercase tracking-[0.15em]">Directory</p>
            <span className="text-[9px] bg-bg-subtle px-2 py-0.5 rounded-full text-text-muted border border-border-subtle">
              Explorer
            </span>
          </div>

          {filesTree ? (
            <FileTree
              node={filesTree}
              onSelect={onSelect}
              selectedId={selectedId}
              level={0}
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <FolderOpen size={28} className="text-text-dim/30 mb-3" />
              <p className="text-xs text-text-dim">No project opened yet.</p>
            </div>
          )}
        </div>

        {/* ── Bottom Actions ───────────────────────────────────────── */}
        <div className="mt-5 pt-5 border-t border-border-subtle space-y-3">
          {!filesTree ? (
            <label className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-bg-subtle hover:bg-bg-subtle/80 border border-border-subtle rounded-2xl cursor-pointer transition-all active:scale-95 text-indigo-400 font-bold text-xs uppercase tracking-widest group">
              <FolderOpen size={17} className="group-hover:-translate-y-0.5 transition-transform" />
              Open Project Folder
              <input
                type="file"
                className="hidden"
                multiple
                // @ts-ignore
                webkitdirectory="true"
                directory="true"
                onChange={onFolderSelect}
              />
            </label>
          ) : (
            <div className="flex flex-col gap-2">
              <label className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/20 rounded-2xl cursor-pointer transition-all active:scale-95 text-indigo-400 font-bold text-[10px] uppercase tracking-widest group">
                <FolderOpen size={15} className="group-hover:-translate-y-0.5 transition-transform" />
                Refresh / Update Folder
                <input
                  type="file"
                  className="hidden"
                  multiple
                  // @ts-ignore
                  webkitdirectory="true"
                  directory="true"
                  onChange={onFolderSelect}
                />
              </label>
              
              <button
                onClick={onClearWorkspace}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 rounded-2xl transition-all active:scale-95 text-red-500/60 hover:text-red-500 font-bold text-[10px] uppercase tracking-widest group"
              >
                <Trash2 size={15} className="group-hover:rotate-12 transition-transform" />
                Clear Workspace
              </button>
            </div>
          )}

          <div className="bg-indigo-500/5 rounded-xl p-3 border border-indigo-500/10 hidden md:block">
            <p className="text-[9px] text-text-dim uppercase font-bold tracking-wider mb-1">Storage Status</p>
            <div className="h-1 w-full bg-bg-subtle rounded-full overflow-hidden mb-1.5">
              <div className="h-full w-full bg-indigo-500 rounded-full" />
            </div>
            <p className="text-[9px] text-text-dim font-medium">Sync enabled (IndexedDB)</p>
          </div>
        </div>
      </div>
    </aside>
  );
};