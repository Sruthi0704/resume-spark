// Client-side text extraction from PDF or DOCX files.

export async function extractResumeText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    return extractPdfText(file);
  }
  if (
    name.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return extractDocxText(file);
  }
  throw new Error("Unsupported file. Please upload a PDF or DOCX file.");
}

async function extractPdfText(file: File): Promise<string> {
  // Use pdfjs legacy build to avoid worker setup complications.
  const pdfjs: typeof import("pdfjs-dist") = await import(
    /* @vite-ignore */ "pdfjs-dist/legacy/build/pdf.mjs"
  );
  // Disable worker — runs on main thread; acceptable for typical resumes.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (pdfjs as any).GlobalWorkerOptions.workerSrc = "";

  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({
    data: buf,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    disableWorker: true,
    isEvalSupported: false,
    useSystemFonts: true,
  } as never).promise;

  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text +=
      content.items
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((it: any) => ("str" in it ? it.str : ""))
        .join(" ") + "\n\n";
  }
  return text.trim();
}

async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import("mammoth/mammoth.browser");
  const buf = await file.arrayBuffer();
  const { value } = await mammoth.extractRawText({ arrayBuffer: buf });
  return value.trim();
}