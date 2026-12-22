import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  rightMeta?: ReactNode;
}

export function PageHeader({ title, subtitle, rightMeta }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
      <div>
        <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#0F172A] dark:text-white">
          {title}
        </h1>
        <p className="text-[13.5px] text-[#475569] dark:text-[#94A3B8] mt-1">
          {subtitle}
        </p>
      </div>
      {rightMeta && <div className="shrink-0">{rightMeta}</div>}
    </div>
  );
}
