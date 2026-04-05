import React from 'react';
import { Search, FolderOpen, FileText, Trash2 } from 'lucide-react';
import { FileTree } from './FileTree';
import { TreeNode } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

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
  isSidebarOpen
}) => {
  return (
    <aside className={cn(
      "bg-[#15151a] border-r border-white/5 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) z-40 fixed lg:relative h-full",
      isSidebarOpen ? "w-80 shadow-2xl translate-x-0" : "w-0 lg:w-0 -translate-x-full lg:translate-x-0 overflow-hidden"
    )}>
      <div className="w-80 p-6 md:p-8 flex flex-col h-full">
        {/* Logo */}
        <div className="flex items-center gap-4 mb-8 px-2">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/10 shrink-0">
            <FileText size={28} className="text-white" />
          </div>
          <div className="overflow-hidden">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 truncate">StudyDash</h1>
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em] whitespace-nowrap">Knowledge Center</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search documents..."
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-white/20 hover:bg-white/10"
          />
        </div>

        {/* File Tree */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
          <div className="flex items-center justify-between mb-4 px-2">
            <p className="text-[11px] font-bold text-white/30 uppercase tracking-[0.15em]">Directory</p>
            <span className="text-[10px] bg-white/5 px-2 py-0.5 rounded-full text-white/40 border border-white/10">Explorer</span>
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
                <FolderOpen size={32} className="text-white/10 mb-4" />
                <p className="text-xs text-white/30">No project opened yet. Select a folder to begin.</p>
             </div>
          )}
        </div>
        
        {/* Bottom Actions */}
        <div className="mt-6 pt-6 border-t border-white/5 space-y-4">
           {!filesTree ? (
             <label className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl cursor-pointer transition-all active:scale-95 text-indigo-400 font-bold text-xs uppercase tracking-widest group">
                <FolderOpen size={18} className="group-hover:-translate-y-0.5 transition-transform" />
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
             <button 
               onClick={onClearWorkspace}
               className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 rounded-2xl transition-all active:scale-95 text-red-500/60 hover:text-red-500 font-bold text-[10px] uppercase tracking-widest group"
             >
                <Trash2 size={16} className="group-hover:rotate-12 transition-transform" />
                Clear Workspace
             </button>
           )}

           <div className="bg-indigo-500/5 rounded-2xl p-4 border border-indigo-500/10 hidden md:block">
              <p className="text-[10px] text-white/50 mb-1.5 uppercase font-bold tracking-wider">Storage Status</p>
              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                 <div className="h-full w-[100%] bg-indigo-500 rounded-full animate-pulse" />
              </div>
              <p className="text-[9px] text-white/30 font-medium tracking-wide">Sync enabled (IndexedDB)</p>
           </div>
        </div>
      </div>
    </aside>
  );
};
