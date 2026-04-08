import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { WorkspaceFile } from '../types';
import { cn } from '../lib/utils';

interface Tab {
  id: string;
  file: WorkspaceFile;
  isActive: boolean;
}

interface TabManagerProps {
  tabs: Tab[];
  activeTabId: string | null;
  onTabClick: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onCloseAll: () => void;
  isMobile: boolean;
}

export const TabManager: React.FC<TabManagerProps> = ({
  tabs,
  activeTabId,
  onTabClick,
  onTabClose,
  onCloseAll,
  isMobile
}) => {
  const [scrollPosition, setScrollPosition] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const tabsContainerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkScroll = () => {
      if (tabsContainerRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = tabsContainerRef.current;
        setCanScrollLeft(scrollLeft > 0);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth);
      }
    };

    checkScroll();
    const container = tabsContainerRef.current;
    container?.addEventListener('scroll', checkScroll);
    return () => container?.removeEventListener('scroll', checkScroll);
  }, [tabs]);

  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabsContainerRef.current) {
      const scrollAmount = 200;
      const newScrollPosition = direction === 'left' 
        ? scrollPosition - scrollAmount 
        : scrollPosition + scrollAmount;
      
      tabsContainerRef.current.scrollTo({
        left: newScrollPosition,
        behavior: 'smooth'
      });
      setScrollPosition(newScrollPosition);
    }
  };

  const getFileIcon = (type: string) => {
    const iconMap: Record<string, string> = {
      'md': '📝',
      'html': '🌐',
      'js': '🟨',
      'jsx': '⚛️',
      'ts': '🔷',
      'tsx': '⚛️',
      'css': '🎨',
      'json': '📋',
      'pdf': '📄',
      'docx': '📘',
      'image': '🖼️',
      'txt': '📄'
    };
    return iconMap[type] || '📄';
  };

  const getFileName = (file: WorkspaceFile) => {
    const name = file.name;
    if (name.length > (isMobile ? 15 : 25)) {
      const ext = name.split('.').pop();
      const nameWithoutExt = name.substring(0, name.lastIndexOf('.'));
      return `${nameWithoutExt.substring(0, isMobile ? 10 : 20)}...${ext ? '.' + ext : ''}`;
    }
    return name;
  };

  if (tabs.length === 0) {
    return null;
  }

  return (
    <div className="bg-bg-surface border-b border-border-primary">
      <div className="flex items-center">
        {/* Left scroll button */}
        {!isMobile && canScrollLeft && (
          <button
            onClick={() => scrollTabs('left')}
            className="p-1 hover:bg-bg-subtle border-r border-border-primary transition-colors"
          >
            <ChevronLeft size={16} className="text-text-muted" />
          </button>
        )}

        {/* Tabs container */}
        <div
          ref={tabsContainerRef}
          className={cn(
            "flex overflow-x-auto scrollbar-hide flex-1",
            "scrollbar-hide::-webkit-scrollbar { display: none; }",
            "scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }"
          )}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={cn(
                "group relative flex items-center gap-2 px-3 py-2 border-r border-border-primary cursor-pointer transition-all duration-200 min-w-0",
                "hover:bg-bg-subtle",
                tab.isActive
                  ? "bg-bg-primary border-t-2 border-t-indigo-500"
                  : "bg-bg-surface border-t-2 border-t-transparent"
              )}
              onClick={() => onTabClick(tab.id)}
            >
              {/* File icon */}
              <span className="text-sm shrink-0">
                {getFileIcon(tab.file.type)}
              </span>

              {/* File name */}
              <span
                className={cn(
                  "text-xs font-medium truncate min-w-0",
                  tab.isActive
                    ? "text-text-primary"
                    : "text-text-muted"
                )}
              >
                {getFileName(tab.file)}
              </span>

              {/* Close button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTabClose(tab.id);
                }}
                className={cn(
                  "p-0.5 rounded transition-all duration-200 shrink-0",
                  "hover:bg-bg-primary hover:text-text-primary",
                  tab.isActive
                    ? "text-text-muted"
                    : "text-text-dim hover:text-text-primary"
                )}
              >
                <X size={isMobile ? 12 : 14} />
              </button>
            </div>
          ))}

          {/* Close all tabs button */}
          {tabs.length > 1 && (
            <div className="flex items-center px-2 py-2 border-r border-border-primary">
              <button
                onClick={onCloseAll}
                className={cn(
                  "px-2 py-1 text-xs font-medium rounded transition-all duration-200",
                  "bg-bg-subtle hover:bg-bg-primary text-text-muted hover:text-text-primary",
                  isMobile && "px-1 py-0.5 text-[10px]"
                )}
              >
                {isMobile ? 'Close All' : 'Close All Tabs'}
              </button>
            </div>
          )}
        </div>

        {/* Right scroll button */}
        {!isMobile && canScrollRight && (
          <button
            onClick={() => scrollTabs('right')}
            className="p-1 hover:bg-bg-subtle border-l border-border-primary transition-colors"
          >
            <ChevronRight size={16} className="text-text-muted" />
          </button>
        )}
      </div>

      {/* Mobile scroll indicators */}
      {isMobile && (canScrollLeft || canScrollRight) && (
        <div className="flex justify-between px-2 py-1 bg-bg-surface border-t border-border-primary">
          {canScrollLeft && (
            <button
              onClick={() => scrollTabs('left')}
              className="p-1 text-text-muted"
            >
              <ChevronLeft size={14} />
            </button>
          )}
          <div className="flex-1" />
          {canScrollRight && (
            <button
              onClick={() => scrollTabs('right')}
              className="p-1 text-text-muted"
            >
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
