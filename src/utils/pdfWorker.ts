import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export { pdfjsLib };

export async function getPdfPageCount(file: File, password?: string): Promise<number> {
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data, password });
  const pdf = await loadingTask.promise;
  const count = pdf.numPages;
  await pdf.cleanup();
  return count;
}
