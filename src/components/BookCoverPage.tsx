import React, { useState } from 'react';
import {
  type ChurchBook,
  COVER_IMAGE_PATH,
} from '../types/marriage';

interface BookCoverPageProps {
  book: ChurchBook;
  logoDataUrl: string | null;
  compact?: boolean;
  isPrintPage?: boolean;
}

export const BookCoverPage: React.FC<BookCoverPageProps> = ({
  book,
  logoDataUrl,
  compact = false,
  isPrintPage = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const locationLine = [book.town, book.county ? `${book.county} County` : '']
    .filter(Boolean)
    .join(', ');
  const hasChurchOverlay = Boolean(
    logoDataUrl || book.churchName.trim() || book.denomination.trim() || locationLine,
  );

  return (
    <div
      className={`relative overflow-hidden select-none bg-[#4c0712] text-[#f6e2a2] flex flex-col items-center justify-center ${
        isPrintPage
          ? 'print-page print-page-cover w-[210mm] h-[297mm]'
          : compact
            ? 'w-full aspect-[210/297] rounded-[2px] shadow-md'
            : 'w-full max-w-[680px] aspect-[210/297] mx-auto shadow-lg'
      }`}
    >
      {/* Subtle burgundy leather tone gradient background so image transitions seamlessly */}
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#610c19_0%,#4c0712_58%,#33040b_100%)]"
        aria-hidden="true"
      />

      {/* Centered Uploaded Burgundy Faux-Leather Cover Image (1224x1285 natural aspect ratio, zero cropping) */}
      {!imgFailed ? (
        <div
          className={`relative z-10 w-full flex items-center justify-center ${
            hasChurchOverlay ? (compact ? '-mt-8' : '-mt-24') : ''
          }`}
        >
          <img
            src={COVER_IMAGE_PATH}
            alt="Deep burgundy faux-leather book cover reading Certificate of Marriage"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-auto max-h-full object-contain object-center"
          />
          {/* Soft top/bottom vignette to blend cover image smoothly into A4 burgundy canvas */}
          <div
            className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#4c0712] to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#4c0712] to-transparent pointer-events-none"
            aria-hidden="true"
          />
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center px-8 text-center">
          <div className="font-doc-serif font-bold tracking-wider text-[#dfb953] text-3xl sm:text-5xl leading-tight">
            <div>CERTIFICATE</div>
            <div className="my-2">OF</div>
            <div>MARRIAGE</div>
          </div>
        </div>
      )}

      {/* Clean cover surface — no decorative inner border or patterns */}

      {/* Clean Lower-Third Church Identity & Optional Cover-Only Logo Panel */}
      {hasChurchOverlay && (
        <div
          className={`absolute z-20 left-0 right-0 flex justify-center ${
            compact ? 'bottom-5 px-4' : 'bottom-12 sm:bottom-16 px-10 sm:px-14'
          }`}
        >
          <div
            className={`w-full bg-[#38070f]/90 border border-[#d4af37]/65 text-center backdrop-blur-[1px] ${
              compact ? 'p-2' : 'p-5 sm:p-6'
            }`}
          >
            {logoDataUrl && (
              <div className={`flex justify-center ${compact ? 'mb-1' : 'mb-3'}`}>
                <img
                  src={logoDataUrl}
                  alt="Church logo (cover only)"
                  className={`object-contain bg-white/95 p-1 ${
                    compact ? 'w-7 h-7' : 'w-16 h-16 sm:w-20 sm:h-20'
                  }`}
                />
              </div>
            )}
            {book.churchName.trim() && (
              <div
                className={`font-doc-serif font-bold tracking-wide text-[#f6e2a2] truncate ${
                  compact ? 'text-[10px]' : 'text-lg sm:text-2xl'
                }`}
              >
                {book.churchName}
              </div>
            )}
            {book.denomination.trim() && (
              <div
                className={`text-[#ebdcc3] truncate ${
                  compact ? 'text-[7px] mt-0.5' : 'text-xs sm:text-sm mt-1'
                }`}
              >
                {book.denomination}
              </div>
            )}
            {locationLine && (
              <div
                className={`text-[#d8c4a6] truncate ${
                  compact ? 'text-[6.5px]' : 'text-[11px] sm:text-xs mt-0.5'
                }`}
              >
                {locationLine}
              </div>
            )}
            {book.bookReference.trim() && (
              <div
                className={`font-mono text-[#d4af37] tracking-wider uppercase ${
                  compact
                    ? 'text-[6px] mt-1'
                    : 'text-[10px] sm:text-[11px] mt-2.5 pt-2 border-t border-[#d4af37]/30'
                }`}
              >
                50 Entries · Triplicate · Ref: {book.bookReference}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
