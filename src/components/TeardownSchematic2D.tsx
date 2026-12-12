import { Link } from 'react-router-dom';
import type { TeardownPartId } from '../types';
import { TEARDOWN_PARTS } from '../utils/teardownParts';

type TeardownSchematic2DProps = {
  activePartId: TeardownPartId;
  reasonLabel?: string;
  bannerUrl?: string;
  bannerAlt: string;
};

export function TeardownSchematic2D({
  activePartId,
  reasonLabel,
  bannerUrl,
  bannerAlt,
}: TeardownSchematic2DProps) {
  return (
    <div
      className="pcb-trace-grid border border-[#2A3342] p-4 sm:p-6"
      data-testid="teardown-2d-fallback"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#C87A3E]/40 pb-3">
        <div>
          <p className="font-mono-tech text-xs text-[#E0985D]">
            2D HARDWARE SCHEMATIC
          </p>
          {reasonLabel ? (
            <p className="mt-0.5 text-sm text-[#9AA7B8]">{reasonLabel}</p>
          ) : null}
        </div>
        <span className="font-mono-tech text-xs text-[#2777FF]">
          7 LAYER EXPLODED BUS
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        <div className="space-y-2">
          {TEARDOWN_PARTS.map((part) => {
            const isCurrent = part.id === activePartId;
            return (
              <Link
                key={part.id}
                to={part.to}
                className={`flex min-h-[52px] items-center justify-between gap-3 border px-3.5 py-2.5 transition-colors ${
                  isCurrent
                    ? 'border-[#2777FF] bg-[#0B0D10] text-[#E8EDF5]'
                    : 'border-[#C87A3E]/45 bg-[#12161C] text-[#E8EDF5] hover:border-[#2777FF]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs text-[#C87A3E]">
                      L0{part.layerOrder}
                    </span>
                    <span className="font-display font-semibold text-[#E8EDF5]">
                      {part.partLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#9AA7B8]">{part.summaryLine}</p>
                </div>
                <span className="shrink-0 font-mono-tech text-xs font-medium text-[#2777FF]">
                  {part.sectionLabel} &rarr;
                </span>
              </Link>
            );
          })}
        </div>

        <div className="border border-[#C87A3E]/45 bg-[#0B0D10] p-3">
          <p className="mb-2 font-mono-tech text-xs text-[#C87A3E]">
            LAYER 01 · DISPLAY FEED
          </p>
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt={bannerAlt}
              className="block h-auto w-full"
            />
          ) : (
            <div className="flex aspect-video items-center justify-center border border-[#232A35] text-xs text-[#9AA7B8]">
              Ex Baud Display Surface
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
