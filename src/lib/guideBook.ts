export const GUIDE_BOOK_PDF_URL = '/Buku-Panduan-Mitra-Pemandu-ZHS.pdf';

export function downloadGuideBookPdf(): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = GUIDE_BOOK_PDF_URL;
  link.download = 'Buku-Panduan-Mitra-Pemandu-ZHS.pdf';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
