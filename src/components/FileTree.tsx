import React, { useState } from 'react';
import { ChevronRight, ChevronDown, Folder, File, FileCode, FileText, Image as ImageIcon, FileType } from 'lucide-react';
import { TreeNode } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface FileTreeProps {
  node: TreeNode;
  onSelect: (node: TreeNode) => void;
  selectedId: string | null;
  level?: number;
}

const FileIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'pdf': return <FileText className="text-rose-500" size={16} />;
    case 'md': return <FileCode className="text-sky-500" size={16} />;
    case 'docx': return <FileType className="text-blue-600" size={16} />;
    case 'image': return <ImageIcon className="text-emerald-500" size={16} />;
    case 'html': return <FileCode className="text-amber-500" size={16} />;
    default: return <File className="text-text-dim/50" size={16} />;
  }
};

export const FileTree: React.FC<FileTreeProps> = ({ node, onSelect, selectedId, level = 0 }) => {
  const [isOpen, setIsOpen] = useState(level === 0); // Root is open by default
  const isSelected = selectedId === node.id;
  
  const handleToggle = (e: React.MouseEvent) => {
    if (node.type === 'folder') {
      e.stopPropagation();
      setIsOpen(!isOpen);
    }
  };

  const handleClick = () => {
    if (node.type === 'file') {
      onSelect(node);
    } else {
      setIsOpen(!isOpen);
    }
  };

  return (
    <div className="select-none">
      <div 
        onClick={handleClick}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all cursor-pointer group hover:bg-bg-subtle",
          isSelected ? "bg-indigo-500/10 text-indigo-400 ring-1 ring-indigo-500/10" : "text-text-muted",
          level > 0 && "ml-2"
        )}
        style={{ paddingLeft: `${level * 12 + 12}px` }}
      >
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          {node.type === 'folder' ? (
            <>
              {isOpen ? <ChevronDown size={14} className="text-text-dim" /> : <ChevronRight size={14} className="text-text-dim" />}
              <Folder size={16} className={cn("shrink-0 transition-colors", isOpen ? "text-indigo-400" : "text-text-dim")} />
            </>
          ) : (
            <FileIcon type={node.fileData?.type || 'txt'} />
          )}
          <span className="truncate">{node.name}</span>
        </div>
        
        {isSelected && node.type === 'file' && (
           <div className="w-1 h-1 bg-indigo-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
        )}
      </div>

      {node.type === 'folder' && isOpen && node.children && (
        <div className="mt-0.5">
          {node.children
            .sort((a, b) => {
              // Folders first, then alphabetically
              if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
              return a.name.localeCompare(b.name);
            })
            .map((child) => (
            <FileTree 
              key={child.id} 
              node={child} 
              onSelect={onSelect} 
              selectedId={selectedId} 
              level={level + 1} 
            />
          ))}
        </div>
      )}
    </div>
  );
};
