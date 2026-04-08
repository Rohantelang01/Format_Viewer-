import React, { useState, useEffect } from 'react';
import { Menu, X, Download, Eye, Code, ChevronRight } from 'lucide-react';
import mermaid from 'mermaid';
import mammoth from 'mammoth';
import { Sidebar } from './components/Sidebar';
import { FileViewer } from './components/FileViewer';
import { TabManager } from './components/TabManager';
import { WorkspaceFile, TreeNode } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { saveWorkspace, loadWorkspace, clearWorkspace } from './lib/db';
import { ThemeProvider, useTheme } from './context/ThemeContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Find full path of a node inside the tree ────────────────────────────────
function findNodePath(tree: TreeNode, targetId: string, current: string[] = []): string[] | null {
  const path = [...current, tree.name];
  if (tree.id === targetId) return path;
  if (tree.children) {
    for (const child of tree.children) {
      const result = findNodePath(child, targetId, path);
      if (result) return result;
    }
  }
  return null;
}

// ─── Breadcrumb ──────────────────────────────────────────────────────────────
interface BreadcrumbProps {
  tree: TreeNode | null;
  selectedId: string | null;
  onNavigate: (node: TreeNode, path: string[]) => void;
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ tree, selectedId, onNavigate }) => {
  if (!tree || !selectedId) return null;

  const path = findNodePath(tree, selectedId);
  if (!path || path.length === 0) return null;

  // Build navigable segments: skip root (index 0 = "Project Workspace")
  // Each segment from index 1 onward corresponds to a clickable folder/file
  const segments = path.slice(1); // remove root label

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {segments.map((seg, i) => {
        const isLast = i === segments.length - 1;
        return (
          <React.Fragment key={i}>
            <span
              className={cn(
                'text-[10px] md:text-[11px] font-semibold tracking-wide transition-colors',
                isLast
                  ? 'text-indigo-400'
                  : 'text-text-dim hover:text-text-muted cursor-pointer'
              )}
            >
              {seg}
            </span>
            {!isLast && (
              <ChevronRight size={10} className="text-text-dim/50 shrink-0" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ─── AppContent ───────────────────────────────────────────────────────────────
function AppContent() {
  const [filesTree, setFilesTree] = useState<TreeNode | null>(null);
  const [selectedFile, setSelectedFile] = useState<WorkspaceFile | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [fileContent, setFileContent] = useState<string | ArrayBuffer | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'rendered' | 'raw'>('rendered');
  const [isMobile, setIsMobile] = useState(false);
  const { theme } = useTheme();
  
  // Tab state management
  const [tabs, setTabs] = useState<Array<{ id: string; file: WorkspaceFile; isActive: boolean }>>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  // ── Responsive ────────────────────────────────────────────────────────────
  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setIsSidebarOpen(false);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ─── Initial Load (Restore Workspace) ──────────────────────────────────────
  useEffect(() => {
    const restoreWorkspace = async () => {
      try {
        const saved = await loadWorkspace();
        if (saved?.tree) {
          const restoreTree = (node: TreeNode) => {
            if (node.type === 'file' && node.fileData) {
              const fileData = saved.files[node.id];
              if (fileData) {
                node.fileData.path = URL.createObjectURL(fileData.fileObj);
                node.fileData.fileObj = fileData.fileObj;
              }
            }
            node.children?.forEach(restoreTree);
          };
          restoreTree(saved.tree);
          setFilesTree(saved.tree);

          const findFirst = (node: TreeNode): WorkspaceFile | null => {
            if (node.type === 'file' && node.fileData) return node.fileData;
            if (node.children) {
              for (const child of node.children) {
                const f = findFirst(child);
                if (f) return f;
              }
            }
            return null;
          };
          const first = findFirst(saved.tree);
          if (first) {
            addTab(first, first.id);
          }
        }
      } catch (err) {
        console.error('Failed to restore workspace:', err);
      }
    };
    restoreWorkspace();
  }, []); // Run only once on mount

  // ─── Mermaid Initialization ────────────────────────────────────────────────
  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: theme === 'dark' ? 'dark' : (theme === 'sepia' ? 'neutral' : 'default'),
      securityLevel: 'loose',
      fontFamily: 'Inter, sans-serif',
      themeVariables: { 
        darkMode: theme === 'dark', 
        primaryColor: '#6366f1',
        background: theme === 'dark' ? '#0f172a' : (theme === 'sepia' ? '#f4ecd8' : '#ffffff')
      },
    });
  }, [theme]);

  // ── Load file content ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedFile) return;
    const fetchFile = async () => {
      setLoading(true);
      try {
        const res = await fetch(selectedFile.path);
        if (selectedFile.type === 'docx') {
          const ab = await res.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer: ab });
          setFileContent(result.value);
        } else if (['image', 'pdf'].includes(selectedFile.type)) {
          setFileContent(null);
        } else {
          setFileContent(await res.text());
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

  // ── Build tree ────────────────────────────────────────────────────────────
  const buildTree = (files: FileList): TreeNode => {
    const root: TreeNode = { id: 'root', name: 'Project Workspace', type: 'folder', children: [] };
    Array.from(files).forEach((file, index) => {
      const parts = file.webkitRelativePath.split('/').filter(Boolean);
      let current = root;
      parts.forEach((part, i) => {
        const isFile = i === parts.length - 1;
        let child = current.children?.find(c => c.name === part);
        if (!child) {
          const id = `node-${index}-${i}-${Date.now()}`;
          const ext = part.split('.').pop()?.toLowerCase() || '';
          let type = ext;
          if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext)) type = 'image';
          else if (['md', 'markdown'].includes(ext)) type = 'md';
          else if (['docx', 'doc'].includes(ext)) type = 'docx';

          child = {
            id, name: part,
            type: isFile ? 'file' : 'folder',
            children: isFile ? undefined : [],
            fileData: isFile ? { id, name: part, type, path: URL.createObjectURL(file), fileObj: file } : undefined,
          };
          current.children?.push(child);
        }
        current = child;
      });
    });
    return root;
  };

  const handleFolderSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList?.length) return;
    const tree = buildTree(fileList);
    setFilesTree(tree);

    const filesMap: Record<string, { fileObj: File }> = {};
    const extract = (node: TreeNode) => {
      if (node.type === 'file' && node.fileData?.fileObj) filesMap[node.id] = { fileObj: node.fileData.fileObj };
      node.children?.forEach(extract);
    };
    extract(tree);
    await saveWorkspace({ id: 'current_workspace', tree, files: filesMap as any, lastModified: Date.now() });

    const findFirst = (node: TreeNode): WorkspaceFile | null => {
      if (node.type === 'file' && node.fileData) return node.fileData;
      if (node.children) { for (const c of node.children) { const f = findFirst(c); if (f) return f; } }
      return null;
    };
    const first = findFirst(tree);
    if (first) { addTab(first, first.id); }
  };

  const handleClearWorkspace = async () => {
    try {
      await clearWorkspace();
      // Revoke all existing blob URLs to free memory
      const revokeUrls = (node: TreeNode) => {
        if (node.fileData?.path) {
          URL.revokeObjectURL(node.fileData.path);
        }
        node.children?.forEach(revokeUrls);
      };
      if (filesTree) revokeUrls(filesTree);

      setFilesTree(null);
      setSelectedFile(null);
      setSelectedNodeId(null);
      setFileContent(null);
      setTabs([]);
      setActiveTabId(null);
      
      console.log('Workspace cleared successfully');
    } catch (err) {
      console.error('Failed to clear workspace:', err);
      // Fallback: clear state even if DB deletion fails
      setFilesTree(null);
      setSelectedFile(null);
      setSelectedNodeId(null);
      setFileContent(null);
      setTabs([]);
      setActiveTabId(null);
    }
  };

  const handleSelectNode = (node: TreeNode) => {
    if (node.type === 'file' && node.fileData) {
      addTab(node.fileData, node.id);
      if (isMobile) setIsSidebarOpen(false);
    }
  };

  // ── Tab Management Functions ───────────────────────────────────────────────
  const addTab = (file: WorkspaceFile, nodeId: string) => {
    const existingTabIndex = tabs.findIndex(tab => tab.file.id === file.id);
    
    if (existingTabIndex !== -1) {
      // Tab already exists, just activate it
      switchTab(tabs[existingTabIndex].id);
      return;
    }

    // Create new tab
    const newTab = {
      id: `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      file,
      isActive: true
    };

    // Update tabs - keep only last 10 tabs
    setTabs(prevTabs => {
      const updatedTabs = prevTabs.map(tab => ({ ...tab, isActive: false }));
      const finalTabs = [...updatedTabs, newTab];
      return finalTabs.slice(-10); // Keep only last 10 tabs
    });

    setActiveTabId(newTab.id);
    setSelectedFile(file);
    setSelectedNodeId(nodeId);
  };

  const switchTab = (tabId: string) => {
    setTabs(prevTabs => 
      prevTabs.map(tab => ({
        ...tab,
        isActive: tab.id === tabId
      }))
    );

    const activeTab = tabs.find(tab => tab.id === tabId);
    if (activeTab) {
      setActiveTabId(tabId);
      setSelectedFile(activeTab.file);
      
      // Find the node ID for this file
      const findNodeId = (node: TreeNode): string | null => {
        if (node.type === 'file' && node.fileData?.id === activeTab.file.id) {
          return node.id;
        }
        if (node.children) {
          for (const child of node.children) {
            const result = findNodeId(child);
            if (result) return result;
          }
        }
        return null;
      };
      
      if (filesTree) {
        const nodeId = findNodeId(filesTree);
        setSelectedNodeId(nodeId);
      }
    }
  };

  const closeTab = (tabId: string) => {
    const tabToClose = tabs.find(tab => tab.id === tabId);
    if (!tabToClose) return;

    const newTabs = tabs.filter(tab => tab.id !== tabId);
    
    if (tabToClose.isActive && newTabs.length > 0) {
      // If closing active tab, activate the last tab
      const lastTab = newTabs[newTabs.length - 1];
      setTabs(newTabs.map(tab => ({
        ...tab,
        isActive: tab.id === lastTab.id
      })));
      setActiveTabId(lastTab.id);
      setSelectedFile(lastTab.file);
      
      // Update selected node ID
      const findNodeId = (node: TreeNode): string | null => {
        if (node.type === 'file' && node.fileData?.id === lastTab.file.id) {
          return node.id;
        }
        if (node.children) {
          for (const child of node.children) {
            const result = findNodeId(child);
            if (result) return result;
          }
        }
        return null;
      };
      
      if (filesTree) {
        const nodeId = findNodeId(filesTree);
        setSelectedNodeId(nodeId);
      }
    } else {
      setTabs(newTabs);
    }

    // If no tabs left, clear selection
    if (newTabs.length === 0) {
      setActiveTabId(null);
      setSelectedFile(null);
      setSelectedNodeId(null);
      setFileContent(null);
    }
  };

  const closeAllTabs = () => {
    setTabs([]);
    setActiveTabId(null);
    setSelectedFile(null);
    setSelectedNodeId(null);
    setFileContent(null);
  };

  // ── Sidebar width offset for desktop ──────────────────────────────────────
  // We push main content with margin-left when sidebar is open on desktop.
  // This also uses transition-all so it animates smoothly alongside sidebar.
  const mainMargin = !isMobile && isSidebarOpen ? 'ml-80' : 'ml-0';

  return (
    <div className="flex h-screen w-screen bg-bg-primary text-text-primary overflow-hidden font-sans">

      {/* Mobile overlay */}
      <div
        className={cn(
          'fixed inset-0 bg-black/60 backdrop-blur-sm z-30 transition-opacity duration-300 lg:hidden',
          isMobile && isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={() => setIsSidebarOpen(false)}
      />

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

      {/* ── Main ──────────────────────────────────────────────────────────── */}
      <main className={cn(
        'flex-1 flex flex-col min-w-0 h-full',
        'transition-[margin] duration-[250ms] ease-[cubic-bezier(0.4,0,0.2,1)]',
        mainMargin
      )}>

        {/* ── Navbar ──────────────────────────────────────────────────────── */}
        <header className="h-16 md:h-20 flex items-center gap-3 px-3 md:px-6 bg-bg-primary/80 backdrop-blur-xl border-b border-border-primary sticky top-0 z-20">

          {/* Menu toggle — always on left, fixed position */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center bg-bg-surface hover:bg-bg-subtle border border-border-primary rounded-xl transition-all active:scale-95 shrink-0"
            aria-label="Toggle sidebar"
          >
            {isSidebarOpen
              ? <X size={18} className="text-text-muted" />
              : <Menu size={18} className="text-text-muted" />
            }
          </button>

          {/* File info + breadcrumb */}
          <div className="flex flex-col justify-center min-w-0 flex-1">
            {selectedFile ? (
              <>
                {/* Breadcrumb path */}
                <Breadcrumb
                  tree={filesTree}
                  selectedId={selectedNodeId}
                  onNavigate={() => { }}
                />
                {/* File type badge */}
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[9px] font-bold text-text-muted uppercase tracking-widest">
                    Workspace
                  </span>
                  <div className="w-1 h-1 bg-border-primary rounded-full" />
                  <span className="text-[9px] font-bold text-indigo-400/80 uppercase tracking-widest">
                    {selectedFile.type} document
                  </span>
                </div>
              </>
            ) : (
              <span className="text-sm text-text-muted font-medium">Select a folder to start</span>
            )}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* View toggle — only for text-renderable files */}
            {selectedFile && ['md', 'html', 'docx'].includes(selectedFile.type) && (
              <div className="hidden sm:flex bg-bg-surface p-1 rounded-xl border border-border-primary">
                <button
                  onClick={() => setViewMode('rendered')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-widest transition-all',
                    viewMode === 'rendered'
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                      : 'text-text-muted hover:text-text-primary'
                  )}
                >
                  <Eye size={13} /> Output
                </button>
                <button
                  onClick={() => setViewMode('raw')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-widest transition-all',
                    viewMode === 'raw'
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                      : 'text-text-muted hover:text-text-primary'
                  )}
                >
                  <Code size={13} /> Raw
                </button>
              </div>
            )}

            {/* Mobile view toggle */}
            {selectedFile && ['md', 'html', 'docx'].includes(selectedFile.type) && (
              <button
                onClick={() => setViewMode(viewMode === 'rendered' ? 'raw' : 'rendered')}
                className="sm:hidden w-9 h-9 flex items-center justify-center bg-bg-surface border border-border-primary rounded-xl text-indigo-400"
              >
                {viewMode === 'rendered' ? <Code size={18} /> : <Eye size={18} />}
              </button>
            )}

            {/* Export / Download button */}
            {selectedFile && (
              <a
                href={selectedFile.path}
                download={selectedFile.name}
                className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-indigo-500/20 active:scale-95 text-white"
              >
                <Download size={14} />
                <span className="hidden xs:block">Export</span>
              </a>
            )}
          </div>
        </header>

        {/* ── Tabs ───────────────────────────────────────────────────────────── */}
        <TabManager
          tabs={tabs}
          activeTabId={activeTabId}
          onTabClick={switchTab}
          onTabClose={closeTab}
          onCloseAll={closeAllTabs}
          isMobile={isMobile}
        />

        {/* ── Content ───────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-hidden bg-white/[0.01]">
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
        .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--border-primary); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }

        .mermaid-container svg { height: auto !important; max-width: 100% !important; }
        .prose pre { background-color: transparent !important; padding: 0 !important; margin: 0 !important; }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .prose > * { animation: fadeIn 0.4s ease forwards; }
      `}</style>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}