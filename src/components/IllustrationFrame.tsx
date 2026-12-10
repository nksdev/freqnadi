import { useState } from 'react';
import { AudioWaveform } from 'lucide-react';

interface IllustrationFrameProps {
  src: string;
  alt: string;
  title?: string;
  aspectClass?: string;
  className?: string;
}

export function IllustrationFrame({
  src,
  alt,
  title,
  aspectClass = 'aspect-[16/9]',
  className = '',
}: IllustrationFrameProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-teal-950/80 via-slate-900 to-slate-950 flex flex-col items-center justify-center gap-3 p-6 text-center ${aspectClass} ${className}`}
      >
        <AudioWaveform className="w-8 h-8 text-teal-300/80" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-200">{title || alt}</p>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-900 ${aspectClass} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-[1.02]"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}
