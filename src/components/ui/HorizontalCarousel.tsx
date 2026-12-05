import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalCarouselProps {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}

export function HorizontalCarousel({
  children,
  className = '',
  ariaLabel = 'Horizontal carousel',
}: HorizontalCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollState();
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);

    const mo = new MutationObserver(updateScrollState);
    mo.observe(el, { childList: true, subtree: false });

    window.addEventListener('resize', updateScrollState);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('resize', updateScrollState);
    };
  }, [updateScrollState]);

  const scrollByPage = (direction: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(240, Math.round(el.clientWidth * 0.82)) * direction;
    el.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <div className="group/carousel relative" role="region" aria-label={ariaLabel}>
      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        tabIndex={0}
        className={`flex gap-4 overflow-x-auto no-scrollbar scroll-smooth focus:outline-none ${className}`}
      >
        {children}
      </div>

      {/* Left edge gradient + floating chevron */}
      {canScrollLeft && (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2 bg-gradient-to-r from-[#0a0a0a]/80 via-[#0a0a0a]/30 to-transparent opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={(e) => scrollByPage(-1, e)}
            aria-label="Scroll left"
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-black/75 border border-white/15 text-white/90 shadow-lg backdrop-blur-md hover:bg-black/90 hover:scale-105 transition-all cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Right edge gradient + floating chevron */}
      {canScrollRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 bg-gradient-to-l from-[#0a0a0a]/80 via-[#0a0a0a]/30 to-transparent opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={(e) => scrollByPage(1, e)}
            aria-label="Scroll right"
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-black/75 border border-white/15 text-white/90 shadow-lg backdrop-blur-md hover:bg-black/90 hover:scale-105 transition-all cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
