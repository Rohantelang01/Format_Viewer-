import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import rehypeRaw from 'rehype-raw';
import mammoth from 'mammoth';
import mermaid from 'mermaid';
import { 
  FileText, 
  Download, 
  Info, 
  AlertTriangle, 
  AlertCircle, 
  CheckCircle, 
  HelpCircle, 
  XCircle, 
  Zap, 
  Quote, 
  Flame, 
  Bug, 
  Lightbulb,
  BookOpen
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface WorkspaceFile {
  id: string;
  name: string;
  type: string;
  path: string;
  fileObj?: File;
}

const Mermaid = ({ chart }: { chart: string }) => {
  const [svg, setSvg] = useState('');
  
  useEffect(() => {
    const render = async () => {
      try {
        const { svg } = await mermaid.render(`mermaid-${Math.random().toString(36).substr(2, 9)}`, chart);
        setSvg(svg);
      } catch (err) {
        console.error('Mermaid render error:', err);
      }
    };
    render();
  }, [chart]);

  return <div className="mermaid-container bg-white p-6 rounded-xl shadow-lg my-6 flex justify-center overflow-auto" dangerouslySetInnerHTML={{ __html: svg }} />;
};

interface FileViewerProps {
  selectedFile: WorkspaceFile | null;
  fileContent: string | ArrayBuffer | null;
  loading: boolean;
  viewMode: 'rendered' | 'raw';
}

export const FileViewer: React.FC<FileViewerProps> = ({ selectedFile, fileContent, loading, viewMode }) => {
  if (!selectedFile) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-white/20">
        <FileText size={64} className="mb-4 opacity-10" />
        <p className="text-xl font-medium">Select a file to preview</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-white/40 animate-pulse">Opening {selectedFile.name}...</p>
      </div>
    );
  }

  if (viewMode === 'raw' && selectedFile.type !== 'image' && selectedFile.type !== 'pdf') {
    return (
      <div className="w-full h-full p-4 md:p-8 overflow-auto font-mono text-sm leading-relaxed text-indigo-300/80 selection:bg-indigo-500/40">
        <pre className="whitespace-pre-wrap break-all bg-black/20 p-6 md:p-8 rounded-2xl border border-white/5 shadow-inner">
          {typeof fileContent === 'string' ? fileContent : 'Binary file or no content available.'}
        </pre>
      </div>
    );
  }

  switch (selectedFile.type) {
    case 'md':
      return (
        <div className="max-w-4xl mx-auto p-4 md:p-12 overflow-auto h-full scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
          <div className="prose prose-invert prose-indigo prose-lg max-w-none prose-pre:bg-transparent bg-white/[0.02] p-8 md:p-12 rounded-3xl border border-white/5 shadow-2xl backdrop-blur-md">
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkBreaks]}
              rehypePlugins={[rehypeRaw]}
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  if (match && match[1] === 'mermaid') {
                    return <Mermaid chart={String(children).replace(/\n$/, '')} />;
                  }
                  return (
                    <code className={cn("bg-white/5 px-1.5 py-0.5 rounded text-indigo-300 font-mono text-xs md:text-sm", className)} {...props}>
                      {children}
                    </code>
                  );
                },
                h1: ({ children }) => <h1 className="text-3xl md:text-5xl font-extrabold border-b border-white/10 pb-6 mb-10 leading-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">{children}</h1>,
                h2: ({ children }) => <h2 className="text-2xl md:text-3xl font-bold mt-16 mb-8 text-white/90 border-l-4 border-indigo-500/50 pl-4">{children}</h2>,
                h3: ({ children }) => <h3 className="text-xl md:text-2xl font-semibold mt-12 mb-6 text-white/80">{children}</h3>,
                p: ({ children }) => <p className="leading-relaxed text-white/70 mb-8 text-base md:text-lg selection:bg-indigo-500/30">{children}</p>,
                ul: ({ children }) => <ul className="list-disc list-outside ml-6 space-y-4 text-white/70 mb-8">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-outside ml-6 space-y-4 text-white/70 mb-8">{children}</ol>,
                li: ({ children }) => <li className="pl-2">{children}</li>,
                blockquote: ({ children }) => {
                  const childrenArray = React.Children.toArray(children);
                  
                  // Helper to find the first text node in a tree
                  const findFirstText = (nodes: any[]): { text: string, path: number[] } | null => {
                    for (let i = 0; i < nodes.length; i++) {
                      const node = nodes[i];
                      if (typeof node === 'string') return { text: node, path: [i] };
                      if (node?.props?.children) {
                        const subNodes = React.Children.toArray(node.props.children);
                        const result = findFirstText(subNodes);
                        if (result) return { text: result.text, path: [i, ...result.path] };
                      }
                    }
                    return null;
                  };

                  const firstTextNode = findFirstText(childrenArray);

                  if (firstTextNode && firstTextNode.text.trim().startsWith('[!')) {
                    const match = firstTextNode.text.trim().match(/^\[!(\w+)\]\s*(.*)$/);
                    if (match) {
                      const type = match[1].toUpperCase();
                      const title = match[2];
                      
                      const calloutConfig: Record<string, { icon: any, color: string, bg: string, border: string }> = {
                        INFO: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/40' },
                        NOTE: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/40' },
                        ABSTRACT: { icon: BookOpen, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/40' },
                        SUMMARY: { icon: BookOpen, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/40' },
                        TLDR: { icon: BookOpen, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/40' },
                        TIP: { icon: Lightbulb, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/40' },
                        HINT: { icon: Lightbulb, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/40' },
                        IMPORTANT: { icon: Zap, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/40' },
                        SUCCESS: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/40' },
                        CHECK: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/40' },
                        DONE: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/40' },
                        QUESTION: { icon: HelpCircle, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/40' },
                        HELP: { icon: HelpCircle, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/40' },
                        FAQ: { icon: HelpCircle, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/40' },
                        WARNING: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/40' },
                        CAUTION: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/40' },
                        ATTENTION: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/40' },
                        FAILURE: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/40' },
                        FAIL: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/40' },
                        MISSING: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/40' },
                        DANGER: { icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/40' },
                        ERROR: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/40' },
                        BUG: { icon: Bug, color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/40' },
                        EXAMPLE: { icon: BookOpen, color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/40' },
                        QUOTE: { icon: Quote, color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/40' },
                      };

                      const config = calloutConfig[type] || calloutConfig.INFO;
                      const Icon = config.icon || Info;
                      const displayTitle = title || type;

                      // Deep clone and clean the text node
                      const cleanChildren = (nodes: any[]): any[] => {
                        return nodes.map((node, i) => {
                          if (i === firstTextNode.path[0]) {
                            if (typeof node === 'string') {
                              const cleaned = node.replace(/^\[!\w+\]\s*(.*)$/, '$1');
                              return cleaned || null;
                            }
                            if (node?.props?.children) {
                               return React.cloneElement(node, {
                                 ...node.props,
                                 children: cleanChildren(React.Children.toArray(node.props.children))
                               });
                            }
                          }
                          return node;
                        }).filter(Boolean);
                      };

                      return (
                        <div className={cn("my-10 rounded-2xl border-l-[6px] overflow-hidden shadow-2xl backdrop-blur-sm transition-all duration-300 hover:translate-x-1", config.bg, config.border)}>
                          <div className={cn("px-6 py-4 flex items-center gap-3 bg-white/5 border-b border-white/5 font-bold uppercase tracking-widest text-xs md:text-sm", config.color)}>
                            <Icon size={20} className="shrink-0" />
                            <span>{displayTitle}</span>
                          </div>
                          <div className="px-8 py-6 text-white/80 leading-relaxed text-base md:text-lg italic font-medium opacity-90">
                            {cleanChildren(childrenArray)}
                          </div>
                        </div>
                      );
                    }
                  }

                  return (
                    <blockquote className="border-l-4 border-indigo-500/30 bg-indigo-500/5 p-8 rounded-r-3xl my-10 italic text-white/60 text-lg shadow-inner">
                      {children}
                    </blockquote>
                  );
                },
                table: ({ children }) => (
                  <div className="my-10 overflow-x-auto rounded-2xl border border-white/10 shadow-xl">
                    <table className="w-full text-left border-collapse bg-white/[0.02]">
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => <thead className="bg-white/5 border-b border-white/10">{children}</thead>,
                th: ({ children }) => <th className="px-6 py-4 font-bold text-white/90 text-sm md:text-base border-r border-white/5 last:border-r-0">{children}</th>,
                td: ({ children }) => <td className="px-6 py-4 text-white/70 text-sm md:text-base border-b border-white/5 border-r border-white/5 last:border-r-0">{children}</td>,
                tr: ({ children }) => <tr className="hover:bg-white/[0.03] transition-colors">{children}</tr>,
                hr: () => <hr className="my-16 border-white/10" />,
                a: ({ href, children }) => <a href={href} className="text-indigo-400 hover:text-indigo-300 underline underline-offset-4 decoration-indigo-500/30 hover:decoration-indigo-500 transition-all font-medium" target="_blank" rel="noopener noreferrer">{children}</a>,
              }}
            >
              {typeof fileContent === 'string' ? fileContent : ''}
            </ReactMarkdown>
          </div>
        </div>
      );
    case 'pdf':
      return (
        <div className="w-full h-full bg-[#1a1a1a]">
          <iframe
            src={`${selectedFile.path}#toolbar=0&navpanes=0&scrollbar=0`}
            className="w-full h-full border-none"
            title="PDF Viewer"
          />
        </div>
      );
    case 'docx':
      return (
        <div className="bg-[#f8f9fa] h-full overflow-auto py-6 md:py-12 px-2 md:px-8">
          <div className="max-w-3xl mx-auto bg-white shadow-2xl rounded-sm p-6 md:p-16 min-h-[1056px] text-gray-800 leading-relaxed ring-1 ring-black/5">
            <div dangerouslySetInnerHTML={{ __html: typeof fileContent === 'string' ? fileContent : '' }} />
          </div>
        </div>
      );
    case 'image':
      return (
        <div className="flex items-center justify-center h-full bg-black/40 backdrop-blur-sm p-4 md:p-12">
          <div className="relative group max-w-full">
            <img 
              src={selectedFile.path} 
              alt={selectedFile.name} 
              className="max-w-full max-h-[80vh] rounded-xl shadow-2xl ring-1 ring-white/10 transition-transform group-hover:scale-[1.01] duration-500 object-contain" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-end p-6">
              <p className="text-sm text-white font-medium">{selectedFile.name}</p>
            </div>
          </div>
        </div>
      );
    case 'html':
      return (
        <div className="w-full h-full bg-white">
          <iframe
            srcDoc={typeof fileContent === 'string' ? fileContent : ''}
            className="w-full h-full border-none"
            title="HTML Viewer"
            sandbox="allow-scripts"
          />
        </div>
      );
    default:
      return (
        <div className="w-full h-full p-4 md:p-8 overflow-auto font-mono text-sm leading-relaxed text-white/40">
           <pre className="whitespace-pre-wrap break-all bg-white/5 p-6 md:p-8 rounded-2xl border border-white/5">
             {typeof fileContent === 'string' ? fileContent : 'Binary file format.'}
           </pre>
        </div>
      );
  }
};
