"use client";

import * as React from "react";
import { motion } from "motion/react";

import { cn } from "@/lib/utils";

export interface HoverExpandItem {
  label: string;
  /** e.g. country, year, category */
  sublabel?: string;
  image: string;
  imageAlt?: string;
  /** short descriptor shown when expanded */
  description?: string;
}

export interface HoverExpandProps {
  items: HoverExpandItem[];
  /**
   * Row height when collapsed, in pixels.
   * @default 68
   */
  collapsedHeight?: number;
  /**
   * Row height when expanded, in pixels.
   * @default 320
   */
  expandedHeight?: number;
  /**
   * Local change: show the whole image as a 4:5 portrait beside the text instead of a
   * full-width strip, so people are never cropped at the eyes.
   */
  portrait?: boolean;
  /** Local change: called when a row is clicked or activated with Enter. */
  onSelect?: (index: number) => void;
  /** Local change: label for the action shown in an open portrait row. */
  actionLabel?: string;
  className?: string;
}

const ease = [0.23, 1, 0.32, 1] as const;

export function HoverExpand({
  items,
  collapsedHeight = 68,
  expandedHeight = 320,
  portrait = false,
  onSelect,
  actionLabel = "Open",
  className,
}: HoverExpandProps) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  return (
    <div className={cn("flex flex-col w-full", className)}>
      <div className="w-full border-t border-current opacity-15" />

      {items.map((item, i) => {
        const isHovered = hoveredIndex === i;
        const isOtherHovered = hoveredIndex !== null && !isHovered;

        return (
          <React.Fragment key={i}>
            <motion.div
              className={cn("relative w-full overflow-hidden", onSelect ? "cursor-pointer" : "cursor-default")}
              animate={{
                height: isHovered ? expandedHeight : collapsedHeight,
                opacity: isOtherHovered ? 0.45 : 1,
              }}
              transition={{
                height: { type: "spring", stiffness: 280, damping: 32, mass: 0.9 },
                opacity: { duration: 0.22, ease: "easeOut" },
              }}
              onHoverStart={() => setHoveredIndex(i)}
              onHoverEnd={() => setHoveredIndex(null)}
              onTap={() => {
                // first tap on touch opens the row, a second tap (or a mouse click) selects
                if (onSelect && (isHovered || matchMedia("(hover: hover)").matches)) onSelect(i);
                else setHoveredIndex(isHovered ? null : i);
              }}
              onKeyDown={(e) => { if (e.key === "Enter" && onSelect) onSelect(i); }}
              onFocus={() => setHoveredIndex(i)}
              onBlur={() => setHoveredIndex(null)}
              tabIndex={0}
              role={onSelect ? "button" : undefined}
              aria-label={`${item.label}${item.sublabel ? `, ${item.sublabel}` : ""}${onSelect ? `. ${actionLabel}` : ""}`}
            >
              {portrait ? (
                <>
                  {/* the whole portrait, right-aligned, revealed from the bottom */}
                  <motion.div
                    className="absolute inset-y-0 right-0 aspect-[4/5] h-full max-w-[55%] overflow-hidden border-l border-current/20"
                    initial={false}
                    animate={{ clipPath: isHovered ? "inset(0% 0 0 0)" : "inset(100% 0 0 0)" }}
                    transition={{ duration: 0.5, ease }}
                  >
                    <motion.img
                      src={item.image}
                      alt={item.imageAlt ?? ""}
                      className="h-full w-full object-cover object-[center_25%]"
                      loading="lazy"
                      decoding="async"
                      initial={false}
                      animate={{ scale: isHovered ? 1 : 1.08 }}
                      transition={{ duration: 0.6, ease }}
                    />
                  </motion.div>

                  <div className={cn("absolute inset-y-0 left-0 flex flex-col px-5 py-4", isHovered ? "right-[min(55%,calc(var(--row-h)*0.8))]" : "right-0")} style={{ ["--row-h" as string]: `${expandedHeight}px` }}>
                    <div className="flex items-baseline justify-between gap-4" style={{ minHeight: collapsedHeight - 32 }}>
                      <motion.span
                        className="font-semibold tracking-tight truncate"
                        animate={{ fontSize: isHovered ? "clamp(1.6rem, 3.4vw, 3rem)" : "clamp(1.1rem, 2.2vw, 1.5rem)" }}
                        transition={{ duration: 0.35, ease }}
                        style={{ lineHeight: 1.05 }}
                      >
                        {item.label}
                      </motion.span>
                      {item.sublabel && !isHovered && <span className="shrink-0 text-sm opacity-55">{item.sublabel}</span>}
                    </div>
                    <motion.div
                      className="mt-auto"
                      initial={false}
                      animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 8 }}
                      transition={{ duration: 0.3, delay: isHovered ? 0.12 : 0, ease }}
                    >
                      {item.sublabel && <p className="text-lg opacity-80">{item.sublabel}</p>}
                      {item.description && <p className="mt-1 text-sm opacity-60">{item.description}</p>}
                      {onSelect && <span className="mt-4 inline-flex items-center gap-2 bg-current px-3 py-2 text-sm font-semibold"><span className="text-paper">▶ {actionLabel}</span></span>}
                    </motion.div>
                  </div>
                </>
              ) : (
                <>
                  <motion.div
                    className="absolute inset-0 w-full h-full"
                    initial={false}
                    animate={{ opacity: isHovered ? 1 : 0, scale: isHovered ? 1 : 1.06 }}
                    transition={{ opacity: { duration: 0.45, ease }, scale: { duration: 0.55, ease } }}
                  >
                    <img src={item.image} alt={item.imageAlt ?? ""} className="w-full h-full object-cover object-[center_28%]" loading="lazy" decoding="async" />
                    <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent" />
                  </motion.div>

                  <div className="absolute inset-0 flex items-end px-5 pb-4">
                    <div className="flex w-full items-end justify-between gap-4">
                      <div className="flex items-baseline gap-3 min-w-0">
                        <motion.span
                          className="font-semibold tracking-tight truncate"
                          style={{ fontSize: "clamp(1.1rem, 2.2vw, 1.5rem)" }}
                          animate={{ color: isHovered ? "#ffffff" : "#15121d" }}
                          transition={{ duration: 0.2 }}
                        >
                          {item.label}
                        </motion.span>
                        {item.description && (
                          <motion.span
                            className="text-sm text-white/70 truncate hidden sm:block"
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: isHovered ? 1 : 0, x: isHovered ? 0 : -8 }}
                            transition={{ duration: 0.3, delay: isHovered ? 0.12 : 0, ease }}
                          >
                            — {item.description}
                          </motion.span>
                        )}
                      </div>
                      {item.sublabel && (
                        <motion.span
                          className="text-sm shrink-0"
                          animate={{ color: isHovered ? "rgba(255,255,255,0.75)" : "#15121d", opacity: isHovered ? 1 : 0.45 }}
                          transition={{ duration: 0.2 }}
                        >
                          {item.sublabel}
                        </motion.span>
                      )}
                    </div>
                  </div>
                </>
              )}
            </motion.div>

            <div className="w-full border-t border-current opacity-15" />
          </React.Fragment>
        );
      })}
    </div>
  );
}
