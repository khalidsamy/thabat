import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

const StatCard = ({ title, value, icon, subtitle, className = "", variant = "grid" }) => {
  const isList = variant === "list";

  return (
    <motion.div
      whileTap={{ scale: 0.99 }}
      className={`relative overflow-hidden border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] transition-colors ${
        isList
          ? 'flex items-center gap-3 rounded-xl p-3'
          : 'flex flex-col justify-between rounded-2xl p-4'
      } ${className}`}
    >
      <div className={`flex shrink-0 items-center justify-center rounded-lg bg-[color:var(--theme-accent-soft)] text-[color:var(--theme-accent)] ${
        isList ? 'h-9 w-9' : 'mb-3 h-9 w-9'
      }`}>
        {icon && React.cloneElement(icon, { className: isList ? 'h-4 w-4' : 'h-4 w-4' })}
      </div>

      <div className={`flex-1 ${isList ? 'flex items-center justify-between gap-2' : 'flex flex-col'}`}>
        <div className="min-w-0">
          <h3 className={`font-semibold text-[color:var(--theme-text-muted)] ${
            isList ? 'mb-0.5 text-[10px]' : 'mb-1 text-[11px]'
          }`}>
            {title}
          </h3>
          <p className={`${isList ? 'text-base' : 'text-2xl'} font-bold leading-tight text-foreground`}>
            {value !== undefined ? value : '--'}
          </p>
        </div>

        {isList ? (
          <ChevronRight className="h-4 w-4 shrink-0 text-[color:var(--theme-text-muted)]" />
        ) : (
          subtitle && (
            <p className="mt-3 border-t border-[color:var(--theme-border)] pt-2 text-[11px] text-[color:var(--theme-text-muted)]">
              {subtitle}
            </p>
          )
        )}
      </div>
    </motion.div>
  );
};

export default StatCard;
