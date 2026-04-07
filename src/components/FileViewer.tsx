import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import rehypeRaw from 'rehype-raw';
import mermaid from 'mermaid';
import {
  FileText, Info, AlertTriangle, AlertCircle, CheckCircle,
  HelpCircle, XCircle, Quote, Bug, Lightbulb, BookOpen,
  Star, FlaskConical, StickyNote, ShieldAlert, Zap
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTheme } from '../context/ThemeContext';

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

// ─── Mermaid ────────────────────────────────────────────────────────────────
const Mermaid = ({ chart }: { chart: string }) => {
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const render = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        const { svg: rendered } = await mermaid.render(id, chart);
        setSvg(rendered);
      } catch (err: any) {
        setError(err?.message || 'Mermaid render failed');
      }
    };
    render();
  }, [chart]);

  if (error) return (
    <div className="my-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm font-mono">
      ⚠️ Mermaid error: {error}
    </div>
  );

  return (
    <div
      className="mermaid-container bg-bg-subtle p-6 rounded-xl shadow-lg my-6 flex justify-center overflow-auto border border-border-subtle"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

// ─── Callout Config ──────────────────────────────────────────────────────────
const CALLOUT_CONFIG: Record<string, {
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  headerBg: string;
}> = {
  INFO: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/50', headerBg: 'bg-blue-500/10' },
  NOTE: { icon: StickyNote, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/50', headerBg: 'bg-blue-500/10' },
  TIP: { icon: Lightbulb, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', headerBg: 'bg-emerald-500/10' },
  HINT: { icon: Lightbulb, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', headerBg: 'bg-emerald-500/10' },
  SUCCESS: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', headerBg: 'bg-emerald-500/10' },
  CHECK: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', headerBg: 'bg-emerald-500/10' },
  DONE: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', headerBg: 'bg-emerald-500/10' },
  WARNING: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/50', headerBg: 'bg-amber-500/10' },
  CAUTION: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/50', headerBg: 'bg-amber-500/10' },
  ATTENTION: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/50', headerBg: 'bg-amber-500/10' },
  DANGER: { icon: ShieldAlert, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/50', headerBg: 'bg-red-500/10' },
  ERROR: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/50', headerBg: 'bg-red-500/10' },
  FAILURE: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/50', headerBg: 'bg-red-500/10' },
  FAIL: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/50', headerBg: 'bg-red-500/10' },
  BUG: { icon: Bug, color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/50', headerBg: 'bg-rose-500/10' },
  QUESTION: { icon: HelpCircle, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/50', headerBg: 'bg-orange-500/10' },
  HELP: { icon: HelpCircle, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/50', headerBg: 'bg-orange-500/10' },
  FAQ: { icon: HelpCircle, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/50', headerBg: 'bg-orange-500/10' },
  IMPORTANT: { icon: Star, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/50', headerBg: 'bg-indigo-500/10' },
  ABSTRACT: { icon: BookOpen, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/50', headerBg: 'bg-teal-500/10' },
  SUMMARY: { icon: BookOpen, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/50', headerBg: 'bg-teal-500/10' },
  TLDR: { icon: BookOpen, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/50', headerBg: 'bg-teal-500/10' },
  EXAMPLE: { icon: FlaskConical, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/50', headerBg: 'bg-purple-500/10' },
  QUOTE: { icon: Quote, color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/50', headerBg: 'bg-slate-500/10' },
  CITE: { icon: Quote, color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/50', headerBg: 'bg-slate-500/10' },
};

// ─── Callout Component ───────────────────────────────────────────────────────
interface CalloutProps {
  type: string;
  title: string;
  children: React.ReactNode;
}

const Callout: React.FC<CalloutProps> = ({ type, title, children }) => {
  const config = CALLOUT_CONFIG[type] ?? CALLOUT_CONFIG.INFO;
  const Icon = config.icon;
  const displayTitle = title.trim() || type.charAt(0) + type.slice(1).toLowerCase();

  return (
    <div className={cn(
      'my-8 rounded-2xl border-l-[5px] overflow-hidden shadow-xl transition-transform duration-200 hover:translate-x-0.5',
      config.bg, config.border
    )}>
      {/* Header */}
      <div className={cn(
        'flex items-center gap-2.5 px-5 py-3 border-b border-white/5',
        config.headerBg
      )}>
        <Icon size={17} className={cn('shrink-0', config.color)} />
        <span className={cn('text-xs font-bold uppercase tracking-widest', config.color)}>
          {displayTitle}
        </span>
      </div>
      {/* Body */}
      <div className="px-6 py-5 text-text-primary/90 leading-relaxed text-base">
        {children}
      </div>
    </div>
  );
};

// ─── Remark Callouts Plugin ──────────────────────────────────────────────────
// Walks the mdast, finds blockquotes whose first paragraph starts with [!TYPE],
// annotates the blockquote hast node with data-callout attributes, then removes
// the [!TYPE] tag line so it isn't rendered twice.
function remarkCallouts() {
  return (tree: any) => {
    function walk(node: any): void {
      if (node.type === 'blockquote') {
        const firstPara = node.children?.[0];
        if (firstPara?.type === 'paragraph') {
          const firstText = firstPara.children?.[0];
          if (firstText?.type === 'text') {
            const m = firstText.value.match(/^\[!(\w+)\]-?\s*(.*)/);
            if (m) {
              const calloutType = m[1].toUpperCase();
              const calloutTitle = m[2].trim();
              node.data = node.data ?? {};
              node.data.hProperties = {
                ...(node.data.hProperties ?? {}),
                'data-callout': calloutType,
                'data-callout-title': calloutTitle,
              };
              // Strip the [!TYPE] line from the text node
              const rest = firstText.value
                .replace(/^\[!\w+\]-?\s*[^\n]*\n?/, '')
                .trimStart();
              if (rest) {
                firstText.value = rest;
              } else {
                firstPara.children.splice(0, 1);
                if (firstPara.children.length === 0) {
                  node.children.splice(0, 1);
                }
              }
            }
          }
        }
      }
      (node.children ?? []).forEach(walk);
    }
    walk(tree);
  };
}

// ─── Preprocess Markdown ─────────────────────────────────────────────────────
// Converts ==text== → <mark>text</mark> (yellow highlight), skipping code blocks.
function preprocessMarkdown(content: string): string {
  let inFence = false;
  return content
    .split('\n')
    .map(line => {
      if (line.trimStart().startsWith('```')) inFence = !inFence;
      if (inFence) return line;
      return line.replace(/==([^=\n]+)==/g, '<mark>$1</mark>');
    })
    .join('\n');
}

// ─── Custom Blockquote Renderer ──────────────────────────────────────────────
const BlockquoteRenderer = ({
  children,
  node,
}: {
  children?: React.ReactNode;
  node?: any;
}) => {
  const calloutType = node?.properties?.['data-callout'] as string | undefined;
  const calloutTitle = (node?.properties?.['data-callout-title'] as string) ?? '';

  if (calloutType) {
    return (
      <Callout type={calloutType} title={calloutTitle}>
        {children}
      </Callout>
    );
  }

  return (
    <blockquote className="border-l-4 border-indigo-500/40 bg-bg-subtle px-6 py-4 rounded-r-2xl my-8 italic text-text-muted text-base shadow-inner">
      {children}
    </blockquote>
  );
};

// ─── FileViewer Props ────────────────────────────────────────────────────────
interface FileViewerProps {
  selectedFile: WorkspaceFile | null;
  fileContent: string | ArrayBuffer | null;
  loading: boolean;
  viewMode: 'rendered' | 'raw';
}

// ─── Main Component ──────────────────────────────────────────────────────────
export const FileViewer: React.FC<FileViewerProps> = ({
  selectedFile, fileContent, loading, viewMode
}) => {
  const { theme } = useTheme();

  if (!selectedFile) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-text-dim/20 gap-4">
        <FileText size={64} className="opacity-10" />
        <p className="text-xl font-medium">Select a file to preview</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-text-muted animate-pulse">Opening {selectedFile.name}…</p>
      </div>
    );
  }

  // ── RAW view ──────────────────────────────────────────────────────────────
  if (viewMode === 'raw' && selectedFile.type !== 'image' && selectedFile.type !== 'pdf') {
    return (
      <div className="w-full h-full p-4 md:p-8 overflow-auto font-mono text-sm leading-relaxed text-indigo-400/80">
        <pre className="whitespace-pre-wrap break-words bg-bg-surface/50 p-6 md:p-8 rounded-2xl border border-border-subtle shadow-inner">
          {typeof fileContent === 'string' ? fileContent : 'Binary file or no content available.'}
        </pre>
      </div>
    );
  }

  // ── Rendered views ────────────────────────────────────────────────────────
  switch (selectedFile.type) {
    case 'md':
      return (
        <div className="max-w-4xl mx-auto px-2 py-3 sm:px-4 sm:py-6 md:px-8 md:py-12 overflow-auto h-full custom-scrollbar">
          <div className={cn(
            "prose prose-indigo prose-lg max-w-none prose-pre:bg-transparent bg-bg-subtle px-3 py-5 sm:px-6 sm:py-8 md:p-12 rounded-2xl md:rounded-3xl border border-border-subtle shadow-2xl backdrop-blur-md",
            theme === 'dark' && "prose-invert"
          )}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkBreaks, remarkCallouts]}
              rehypePlugins={[rehypeRaw]}
              components={{
                // ── Code ──────────────────────────────────────────────────
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  if (match?.[1] === 'mermaid') {
                    return <Mermaid chart={String(children).replace(/\n$/, '')} />;
                  }
                  return (
                    <code
                      className={cn('bg-bg-subtle px-1.5 py-0.5 rounded text-indigo-400 font-mono text-xs md:text-sm', className)}
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
                // ── Headings ───────────────────────────────────────────────
                h1: ({ children }) => (
                  <h1 className="text-2xl sm:text-3xl md:text-5xl font-extrabold border-b border-border-subtle pb-4 mb-8 leading-tight bg-gradient-to-r from-text-primary to-text-muted bg-clip-text text-transparent">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mt-10 mb-6 text-text-primary/90 border-l-4 border-indigo-500/50 pl-4">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-lg sm:text-xl md:text-2xl font-semibold mt-8 mb-4 text-text-primary/80">{children}</h3>
                ),
                // ── Blockquote → Callout ───────────────────────────────────
                blockquote: ({ children, node }: any) => (
                  <BlockquoteRenderer node={node}>{children}</BlockquoteRenderer>
                ),
                // ── Paragraph ─────────────────────────────────────────────
                p: ({ children }) => (
                  <p className="leading-relaxed text-text-primary/70 mb-6 text-sm sm:text-base md:text-lg">{children}</p>
                ),
                // ── Lists ─────────────────────────────────────────────────
                ul: ({ children }) => (
                  <ul className="list-disc list-outside ml-4 sm:ml-6 space-y-2 text-text-primary/70 mb-6">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-outside ml-4 sm:ml-6 space-y-2 text-text-primary/70 mb-6">{children}</ol>
                ),
                li: ({ children }) => <li className="pl-1 text-sm sm:text-base">{children}</li>,
                // ── Table ─────────────────────────────────────────────────
                table: ({ children }) => (
                  <div className="my-8 overflow-x-auto rounded-xl border border-border-subtle shadow-xl">
                    <table className="w-full text-left border-collapse bg-bg-surface/50">{children}</table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-bg-subtle border-b border-border-subtle">{children}</thead>
                ),
                th: ({ children }) => (
                  <th className="px-3 sm:px-6 py-3 font-bold text-text-primary/90 text-xs sm:text-sm border-r border-border-subtle last:border-r-0">{children}</th>
                ),
                td: ({ children }) => (
                  <td className="px-3 sm:px-6 py-3 text-text-primary/70 text-xs sm:text-sm border-b border-border-subtle border-r border-border-subtle last:border-r-0">{children}</td>
                ),
                tr: ({ children }) => (
                  <tr className="hover:bg-bg-subtle/50 transition-colors">{children}</tr>
                ),
                hr: () => <hr className="my-10 border-border-subtle" />,
                a: ({ href, children }) => (
                  <a
                    href={href}
                    className="text-indigo-400 hover:text-indigo-300 underline underline-offset-4 decoration-indigo-500/30 hover:decoration-indigo-500 transition-all font-medium"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {children}
                  </a>
                ),
                // ── Inline Colors ────────────────────────────────────────
                span: ({ className, children }: any) => {
                  const colorMap: Record<string, string> = {
                    red: 'text-accent-red font-semibold',
                    blue: 'text-accent-blue font-semibold',
                    green: 'text-accent-green font-semibold',
                    orange: 'text-accent-orange font-semibold',
                    purple: 'text-accent-purple font-semibold',
                    yellow: 'text-yellow-400 font-semibold',
                  };
                  const colorClass = className ? colorMap[className.toLowerCase()] ?? '' : '';
                  return <span className={cn(colorClass)}>{children}</span>;
                },
                // ── Highlights (==text== → yellow, <mark class="red"> etc) ──
                mark: ({ className, children }: any) => {
                  const colorMap: Record<string, string> = {
                    red:    'bg-red-500/15 text-red-400 border-red-500/30',
                    blue:   'bg-blue-500/15 text-blue-400 border-blue-500/30',
                    green:  'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
                    orange: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
                    purple: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
                    yellow: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/30',
                  };
                  const cls = className ? colorMap[className.toLowerCase()] : undefined;
                  // Default (no class) = yellow — matches ==text== syntax
                  const finalCls = cls ?? 'bg-yellow-400/15 text-yellow-300 border-yellow-400/30';
                  return (
                    <mark className={cn('px-1.5 py-0.5 rounded-md border font-medium mx-0.5 not-italic', finalCls)}>
                      {children}
                    </mark>
                  );
                },
              }}
            >
              {preprocessMarkdown(typeof fileContent === 'string' ? fileContent : '')}
            </ReactMarkdown>
          </div>
        </div>
      );

    case 'pdf':
      return (
        <div className="w-full h-full bg-[#1a1a1a]">
          <iframe
            src={`${selectedFile.path}#toolbar=0&navpanes=0`}
            className="w-full h-full border-none"
            title="PDF Viewer"
          />
        </div>
      );

    case 'docx': {
      const docxCss = `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { font-size: 16px; }
        body {
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          background: #f8fafc;
          color: #1e293b;
          line-height: 1.8;
          padding: 1rem;
        }
        .doc-page {
          max-width: 760px;
          margin: 0 auto;
          background: #ffffff;
          border-radius: 12px;
          box-shadow: 0 4px 32px rgba(0,0,0,0.10);
          padding: clamp(1.25rem, 5vw, 3.5rem);
          min-height: 90vh;
        }
        /* ── Headings ── */
        h1 {
          font-size: clamp(1.5rem, 4vw, 2.4rem);
          font-weight: 800;
          color: #0f172a;
          border-bottom: 3px solid #6366f1;
          padding-bottom: 0.5rem;
          margin: 0 0 1.5rem;
          line-height: 1.2;
        }
        h2 {
          font-size: clamp(1.2rem, 3vw, 1.7rem);
          font-weight: 700;
          color: #1e293b;
          border-left: 4px solid #6366f1;
          padding-left: 0.75rem;
          margin: 2rem 0 1rem;
          line-height: 1.3;
        }
        h3 {
          font-size: clamp(1rem, 2.5vw, 1.3rem);
          font-weight: 600;
          color: #334155;
          margin: 1.5rem 0 0.75rem;
        }
        h4, h5, h6 {
          font-size: 1rem;
          font-weight: 600;
          color: #475569;
          margin: 1.25rem 0 0.5rem;
        }
        /* ── Paragraphs ── */
        p {
          margin-bottom: 1rem;
          color: #334155;
          font-size: clamp(0.875rem, 2vw, 1rem);
        }
        /* ── Lists ── */
        ul, ol {
          margin: 0.75rem 0 1rem 1.5rem;
          color: #334155;
        }
        ul { list-style-type: disc; }
        ol { list-style-type: decimal; }
        li {
          margin-bottom: 0.4rem;
          font-size: clamp(0.875rem, 2vw, 1rem);
          line-height: 1.7;
        }
        /* ── Tables ── */
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.5rem 0;
          font-size: clamp(0.75rem, 1.8vw, 0.9rem);
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 1px 8px rgba(0,0,0,0.06);
        }
        thead tr { background: #6366f1; color: #fff; }
        th {
          padding: 0.6rem 1rem;
          font-weight: 700;
          text-align: left;
          letter-spacing: 0.03em;
        }
        tbody tr:nth-child(even) { background: #f8fafc; }
        tbody tr:hover { background: #eef2ff; }
        td {
          padding: 0.55rem 1rem;
          border-bottom: 1px solid #e2e8f0;
          color: #334155;
          vertical-align: top;
        }
        /* ── Code ── */
        code {
          background: #f1f5f9;
          color: #6366f1;
          padding: 0.15rem 0.45rem;
          border-radius: 4px;
          font-family: 'Fira Code', 'Courier New', monospace;
          font-size: 0.875em;
        }
        pre {
          background: #0f172a;
          color: #e2e8f0;
          padding: 1.25rem;
          border-radius: 10px;
          overflow-x: auto;
          margin: 1.25rem 0;
          font-size: 0.875rem;
          line-height: 1.7;
        }
        pre code { background: none; color: inherit; padding: 0; }
        /* ── Blockquotes ── */
        blockquote {
          border-left: 4px solid #818cf8;
          background: #eef2ff;
          padding: 0.75rem 1.25rem;
          border-radius: 0 8px 8px 0;
          color: #4338ca;
          margin: 1.25rem 0;
          font-style: italic;
        }
        /* ── Links ── */
        a { color: #6366f1; text-decoration: underline; text-underline-offset: 3px; }
        a:hover { color: #4338ca; }
        /* ── Bold / Italic ── */
        strong, b { font-weight: 700; color: #0f172a; }
        em, i { font-style: italic; color: #475569; }
        /* ── HR ── */
        hr { border: none; border-top: 2px solid #e2e8f0; margin: 2rem 0; }
        /* ── Images ── */
        img { max-width: 100%; border-radius: 8px; margin: 1rem 0; }
        /* ── Highlights ── */
        mark { background: #fef9c3; color: #713f12; padding: 0.1rem 0.3rem; border-radius: 4px; }
        /* ── Mobile tweaks ── */
        @media (max-width: 600px) {
          body { padding: 0.5rem; }
          .doc-page { padding: 1rem 0.75rem; border-radius: 8px; }
          table { display: block; overflow-x: auto; white-space: nowrap; }
        }
      `;
      const docxHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>${docxCss}</style>
</head>
<body>
  <div class="doc-page">
    ${typeof fileContent === 'string' ? fileContent : ''}
  </div>
</body>
</html>`;
      return (
        <div className="w-full h-full bg-[#f8fafc]">
          <iframe
            srcDoc={docxHtml}
            className="w-full h-full border-none"
            title="DOCX Viewer"
            sandbox="allow-same-origin"
          />
        </div>
      );
    }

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
        <div className="w-full h-full p-4 md:p-8 overflow-auto font-mono text-sm leading-relaxed text-text-dim/40">
          <pre className="whitespace-pre-wrap break-words bg-bg-subtle p-6 md:p-8 rounded-2xl border border-border-subtle">
            {typeof fileContent === 'string' ? fileContent : 'Binary file format.'}
          </pre>
        </div>
      );
  }
};