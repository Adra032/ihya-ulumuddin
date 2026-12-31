import type { ReactNode } from 'react';

const ARABIC_CHAR_REGEX =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

const ARABIC_RUN_REGEX =
  /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF﴿﴾«»۝۞،؛؟ـ]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF﴿﴾«»۝۞،؛؟ـ]+)*)/g;

export function hasArabicChars(text: string): boolean {
  return ARABIC_CHAR_REGEX.test(text);
}

/**
 * Returns true when a paragraph is predominantly Arabic script
 * (e.g., a standalone Qur'anic verse, hadith matn, or Arabic supplication).
 */
export function isArabicBlockParagraph(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const arabicMatches =
    trimmed.match(
      /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g
    ) ?? [];
  const latinMatches = trimmed.match(/[A-Za-zÀ-ÿ]/g) ?? [];
  if (arabicMatches.length === 0) return false;
  return arabicMatches.length >= latinMatches.length;
}

export function renderBidiText(text: string): ReactNode {
  if (!hasArabicChars(text)) {
    return text;
  }

  const parts = text.split(ARABIC_RUN_REGEX);
  return parts.map((part, idx) => {
    if (ARABIC_CHAR_REGEX.test(part)) {
      return (
        <span key={idx} dir="rtl" lang="ar" className="arabic-inline">
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

interface BidiParagraphProps {
  text: string;
  isFirstParagraph?: boolean;
}

export function BidiParagraph({ text, isFirstParagraph }: BidiParagraphProps) {
  if (isArabicBlockParagraph(text)) {
    return (
      <p dir="rtl" lang="ar" className="arabic-block">
        {text}
      </p>
    );
  }

  const useDropCap = Boolean(isFirstParagraph && !hasArabicChars(text.slice(0, 6)));

  return (
    <p dir="auto" className={useDropCap ? 'drop-cap' : undefined}>
      {renderBidiText(text)}
    </p>
  );
}
