import mammoth from 'mammoth';
import { extractText } from 'unpdf';

export async function extractResumeText(buffer: Buffer, originalName: string, mimeType: string): Promise<string> {
  const lower = originalName.toLowerCase();

  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') {
    const result = await extractText(new Uint8Array(buffer));
    const joined = Array.isArray(result.text) ? result.text.join('\n') : String(result.text || '');
    return joined.replace(/\s+/g, ' ').trim();
  }

  if (
    lower.endsWith('.docx') ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || '').trim();
  }

  if (lower.endsWith('.txt') || mimeType === 'text/plain') {
    return buffer.toString('utf8').trim();
  }

  throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT resume.');
}
