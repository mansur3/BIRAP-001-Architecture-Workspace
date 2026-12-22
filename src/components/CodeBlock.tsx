import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

interface CodeBlockProps {
  title: string;
  language: string;
  code: string;
  maxHeightClass?: string;
  downloadFileName?: string;
}

export function CodeBlock({
  title,
  language,
  code,
  maxHeightClass = 'max-h-[460px]',
  downloadFileName,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    if (!downloadFileName) return;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="border border-[#E2E8F0] rounded-lg bg-[#0F172A] overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#162032] border-b border-[#25324A]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-[#E2E8F0] truncate">{title}</span>
          <span className="text-[#475569]" aria-hidden="true">·</span>
          <span className="text-xs font-mono text-[#94A3B8] shrink-0">{language}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {downloadFileName && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:text-white bg-[#1E293B] hover:bg-[#334155] border border-[#334155] rounded transition-colors cursor-pointer whitespace-nowrap"
              aria-label={`Download ${downloadFileName}`}
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#E2E8F0] hover:text-white bg-[#1E3A5F] hover:bg-[#274B7A] rounded transition-colors cursor-pointer whitespace-nowrap"
            aria-label={`Copy ${title}`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#5EEAD4]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>
      <pre
        className={`p-4 text-[12.5px] leading-relaxed font-mono text-[#E2E8F0] overflow-auto ${maxHeightClass}`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
