import React, { useState, useEffect } from 'react';
import { Menu, X, Download, Eye, Code, ExternalLink } from 'lucide-react';
import mermaid from 'mermaid';
import mammoth from 'mammoth';
import { Sidebar } from './components/Sidebar';
import { FileViewer } from './components/FileViewer';
import { WorkspaceFile, TreeNode } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { saveWorkspace, loadWorkspace, clearWorkspace, SavedWorkspace } from './lib/db';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [filesTree, setFilesTree] = useState<TreeNode | null>(null);
  const [selectedFile, setSelectedFile] = useState<WorkspaceFile | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [fileContent, setFileContent] = useState<string | ArrayBuffer | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'rendered' | 'raw'>('rendered');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setIsSidebarOpen(false);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    mermaid.initialize({ 
      startOnLoad: false, 
      theme: 'neutral',
      securityLevel: 'loose',
      fontFamily: 'Inter, sans-serif'
    });

    // Load saved workspace on mount
    const restoreWorkspace = async () => {
      const saved = await loadWorkspace();
      if (saved && saved.tree) {
        // Re-create Blob URLs for the saved files
        const restoreTree = (node: TreeNode) => {
          if (node.type === 'file' && node.fileData) {
            const fileData = saved.files[node.id];
            if (fileData) {
              node.fileData.path = URL.createObjectURL(fileData.fileObj);
              node.fileData.fileObj = fileData.fileObj;
            }
          }
          if (node.children) node.children.forEach(restoreTree);
        };
        
        restoreTree(saved.tree);
        setFilesTree(saved.tree);
        
        // Auto-select first file
        const findFirstFile = (node: TreeNode): WorkspaceFile | null => {
          if (node.type === 'file' && node.fileData) return node.fileData;
          if (node.children) {
            for (const child of node.children) {
              const found = findFirstFile(child);
              if (found) return found;
            }
          }
          return null;
        };
        const firstFile = findFirstFile(saved.tree);
        if (firstFile) {
          setSelectedFile(firstFile);
          setSelectedNodeId(firstFile.id);
        }
      }
    };
    restoreWorkspace();
  }, []);

  useEffect(() => {
    if (!selectedFile) return;

    const fetchFile = async () => {
      setLoading(true);
      try {
        const response = await fetch(selectedFile.path);
        if (selectedFile.type === 'docx') {
          const arrayBuffer = await response.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer });
          setFileContent(result.value);
        } else if (selectedFile.type === 'image' || selectedFile.type === 'pdf') {
          setFileContent(null); 
        } else {
          const text = await response.text();
          setFileContent(text);
        }
      } catch (err) {
        console.error('Error loading file:', err);
        setFileContent('Failed to load file content.');
      } finally {
        setLoading(false);
      }
    };
    fetchFile();
  }, [selectedFile]);

  const buildTree = (files: FileList) => {
    const root: TreeNode = { id: 'root', name: 'Project Workspace', type: 'folder', children: [] };

    Array.from(files).forEach((file, index) => {
      // webkitRelativePath is like "folder/sub/file.md"
      const pathParts = file.webkitRelativePath.split('/').filter(p => p !== '');
      let current = root;

      pathParts.forEach((part, i) => {
        const isFile = i === pathParts.length - 1;
        let existingChild = current.children?.find(c => c.name === part);

        if (!existingChild) {
          const id = `node-${index}-${i}-${Date.now()}`;
          const ext = part.split('.').pop()?.toLowerCase() || '';
          
          let type = ext;
          if (['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext)) type = 'image';
          else if (['md', 'markdown'].includes(ext)) type = 'md';
          else if (['docx', 'doc'].includes(ext)) type = 'docx';

          const newChild: TreeNode = {
            id,
            name: part,
            type: isFile ? 'file' : 'folder',
            children: isFile ? undefined : [],
            fileData: isFile ? {
              id,
              name: part,
              type: type,
              path: URL.createObjectURL(file),
              fileObj: file
            } : undefined
          };
          current.children?.push(newChild);
          existingChild = newChild;
        }
        current = existingChild;
      });
    });

    return root;
  };

  const handleFolderSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    
    const tree = buildTree(fileList);
    setFilesTree(tree);
    
    // Save to IndexedDB
    const filesMap: Record<string, { fileObj: File }> = {};
    const extractFiles = (node: TreeNode) => {
      if (node.type === 'file' && node.fileData?.fileObj) {
        filesMap[node.id] = { fileObj: node.fileData.fileObj };
      }
      if (node.children) node.children.forEach(extractFiles);
    };
    extractFiles(tree);

    await saveWorkspace({
      id: 'current_workspace',
      tree,
      files: filesMap as any,
      lastModified: Date.now()
    });
    
    // Auto-select first file if available
    const findFirstFile = (node: TreeNode): WorkspaceFile | null => {
      if (node.type === 'file' && node.fileData) return node.fileData;
      if (node.children) {
        for (const child of node.children) {
          const found = findFirstFile(child);
          if (found) return found;
        }
      }
      return null;
    };
    
    const firstFile = findFirstFile(tree);
    if (firstFile) {
       setSelectedFile(firstFile);
       setSelectedNodeId(firstFile.id);
    }
  };

  const handleClearWorkspace = async () => {
    await clearWorkspace();
    setFilesTree(null);
    setSelectedFile(null);
    setSelectedNodeId(null);
    setFileContent(null);
  };

  const handleSelectNode = (node: TreeNode) => {
    if (node.type === 'file' && node.fileData) {
      setSelectedFile(node.fileData);
      setSelectedNodeId(node.id);
      if (isMobile) setIsSidebarOpen(false);
    }
  };

  return (
    <div className="flex h-screen w-screen bg-[#0f0f12] text-white overflow-hidden font-sans selection:bg-indigo-500/30">
      {/* Sidebar Overlay for Mobile */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 transition-opacity duration-300" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar 
        filesTree={filesTree}
        onSelect={handleSelectNode}
        selectedId={selectedNodeId}
        onFolderSelect={handleFolderSelect}
        onClearWorkspace={handleClearWorkspace}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative h-full">
        <header className="h-20 md:h-24 flex items-center justify-between px-4 md:px-10 bg-[#0f0f12]/80 backdrop-blur-xl border-b border-white/5 sticky top-0 z-20">
          <div className="flex items-center gap-3 md:gap-6 min-w-0">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl md:rounded-2xl transition-all active:scale-95 shrink-0"
            >
              {isSidebarOpen ? <X size={20} className="text-white/60" /> : <Menu size={20} className="text-white/60" />}
            </button>
            <div className="flex flex-col min-w-0">
              <h2 className="text-base md:text-xl font-bold truncate text-white/90 pr-2">
                {selectedFile ? selectedFile.name : 'Select a folder to start'}
              </h2>
              {selectedFile && (
                <div className="flex items-center gap-2 mt-0.5">
                   <span className="text-[9px] md:text-[10px] font-bold text-white/30 uppercase tracking-widest">Workspace</span>
                   <div className="w-1 h-1 bg-white/10 rounded-full" />
                   <span className="text-[9px] md:text-[10px] font-bold text-indigo-400/80 uppercase tracking-widest underline decoration-indigo-400/30 underline-offset-4">{selectedFile.type} DOCUMENT</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4 shrink-0">
             {/* View Mode Toggle */}
             {selectedFile && (selectedFile.type === 'md' || selectedFile.type === 'html' || selectedFile.type === 'docx') && (
               <>
                 <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 hidden sm:flex">
                    <button 
                      onClick={() => setViewMode('rendered')}
                      className={cn(
                        "px-3 py-1.5 rounded-lg flex items-center gap-2 text-[10px] uppercase font-bold tracking-widest transition-all",
                        viewMode === 'rendered' ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" : "text-white/30 hover:text-white/60"
                      )}
                    >
                      <Eye size={14} />
                      Output
                    </button>
                    <button 
                      onClick={() => setViewMode('raw')}
                      className={cn(
                        "px-3 py-1.5 rounded-lg flex items-center gap-2 text-[10px] uppercase font-bold tracking-widest transition-all",
                        viewMode === 'raw' ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" : "text-white/30 hover:text-white/60"
                      )}
                    >
                      <Code size={14} />
                      Raw
                    </button>
                 </div>

                 <div className="flex sm:hidden">
                    <button 
                      onClick={() => setViewMode(viewMode === 'rendered' ? 'raw' : 'rendered')}
                      className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 rounded-xl text-indigo-400"
                    >
                       {viewMode === 'rendered' ? <Code size={20} /> : <Eye size={20} />}
                    </button>
                 </div>
               </>
             )}

             {selectedFile && (
               <button className="px-4 md:px-6 py-2 md:py-2.5 bg-indigo-500 hover:bg-indigo-600 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-indigo-500/20 active:scale-95 text-white">
                  <Download size={16} className="hidden xs:block" />
                  <span className="hidden xs:block">Export</span>
                  <Download size={16} className="xs:hidden" />
               </button>
             )}
          </div>
        </header>

        <div className="flex-1 overflow-hidden bg-white/[0.02]">
          <FileViewer 
            selectedFile={selectedFile}
            fileContent={fileContent}
            loading={loading}
            viewMode={viewMode}
          />
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.05); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.1); }
        
        .mermaid-container svg {
          height: auto !important;
          max-width: 100% !important;
        }

        .prose pre {
           background-color: transparent !important;
           padding: 0 !important;
           margin: 0 !important;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .prose > * {
          animation: fadeIn 0.5s ease forwards;
        }
      `}</style>
    </div>
  );
}
