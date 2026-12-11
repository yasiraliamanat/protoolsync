export type ToolCategory = 'to-pdf' | 'from-pdf' | 'edit-pdf' | 'image';

export type ToolId =
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'powerpoint-to-pdf'
  | 'jpg-to-pdf'
  | 'png-to-pdf'
  | 'webp-to-pdf'
  | 'html-to-pdf'
  | 'text-to-pdf'
  | 'pdf-to-word'
  | 'pdf-to-excel'
  | 'pdf-to-powerpoint'
  | 'pdf-to-jpg'
  | 'pdf-to-png'
  | 'pdf-to-text'
  | 'merge-pdf'
  | 'split-pdf'
  | 'compress-pdf'
  | 'rotate-pdf'
  | 'delete-pages'
  | 'unlock-pdf'
  | 'protect-pdf'
  | 'compress-image'
  | 'resize-image'
  | 'png-to-jpg'
  | 'jpg-to-png';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  id: ToolId;
  slug: string;
  category: ToolCategory;
  name: string;
  shortDesc: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  acceptAttr: string;
  acceptedLabels: string[];
  multiple: boolean;
  outputLabel: string;
  howToSteps: string[];
  faqs: ToolFaq[];
}

export const TRENDING_KEYWORDS = [
  'free pdf converter',
  'pdf to word free',
  'compress pdf online',
  'merge pdf free',
];

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  'to-pdf': 'To PDF',
  'from-pdf': 'From PDF',
  'edit-pdf': 'Edit PDF',
  image: 'Image Tools',
};

export const TOOLS: ToolDefinition[] = [
  // ================= TO PDF (8) =================
  {
    id: 'word-to-pdf',
    slug: 'word-to-pdf',
    category: 'to-pdf',
    name: 'Word to PDF',
    shortDesc: 'Convert DOCX and DOC documents into crisp, print-ready PDF files.',
    h1: 'Word to PDF Converter – Free Online Tool',
    seoTitle: 'Word to PDF Converter Free Online | ProToolSync',
    metaDescription:
      'Convert Word to PDF free online in seconds. Turn DOCX and DOC documents into clean PDFs up to 50 MB with ProToolSync.',
    keywords: ['word to pdf', 'docx to pdf', 'free pdf converter', 'pdf to word free', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.docx,.doc,.rtf',
    acceptedLabels: ['DOCX', 'DOC', 'RTF'],
    multiple: false,
    outputLabel: 'PDF',
    howToSteps: [
      'Upload your Microsoft Word (.docx or .doc) file up to 50 MB.',
      'Click Convert to PDF to format headings, paragraphs, and tables locally.',
      'Download your ready-to-share PDF document immediately.',
    ],
    faqs: [
      {
        question: 'Can I convert large Word documents up to 50 MB?',
        answer: 'Yes, ProToolSync processes documents directly in your browser and supports Word files up to 50 MB.',
      },
      {
        question: 'Is this Word to PDF free pdf converter safe for private files?',
        answer: 'Yes. Files are processed client-side in browser memory and are never uploaded to or stored on external servers.',
      },
      {
        question: 'Do I need to create an account?',
        answer: 'No registration, watermark, or email sign-up is required.',
      },
    ],
  },
  {
    id: 'excel-to-pdf',
    slug: 'excel-to-pdf',
    category: 'to-pdf',
    name: 'Excel to PDF',
    shortDesc: 'Turn XLSX, XLS, and CSV spreadsheets into structured PDF tables.',
    h1: 'Excel to PDF Converter – Free Spreadsheet to PDF',
    seoTitle: 'Excel to PDF Free Online Converter | ProToolSync',
    metaDescription:
      'Convert Excel XLSX, XLS, and CSV sheets to PDF online for free. Fast spreadsheet layout up to 50 MB on ProToolSync.',
    keywords: ['excel to pdf', 'xlsx to pdf', 'free pdf converter', 'csv to pdf', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.xlsx,.xls,.csv',
    acceptedLabels: ['XLSX', 'XLS', 'CSV'],
    multiple: false,
    outputLabel: 'PDF',
    howToSteps: [
      'Select or drag your Excel (.xlsx, .xls) or CSV workbook into the box.',
      'Click Convert to PDF to render worksheet columns cleanly onto pages.',
      'Download your formatted PDF table with one click.',
    ],
    faqs: [
      {
        question: 'Which spreadsheet formats are supported?',
        answer: 'You can convert XLSX, XLS, and CSV files up to 50 MB into multi-page PDF documents.',
      },
      {
        question: 'Will wide spreadsheets fit cleanly on the page?',
        answer: 'Columns are automatically scaled and wrapped in landscape orientation so data remains readable.',
      },
      {
        question: 'Is Excel to PDF completely free?',
        answer: 'Yes, every conversion on ProToolSync is 100% free with unlimited daily use.',
      },
    ],
  },
  {
    id: 'powerpoint-to-pdf',
    slug: 'powerpoint-to-pdf',
    category: 'to-pdf',
    name: 'PowerPoint to PDF',
    shortDesc: 'Convert PPTX and PPT slide decks into portable PDF handouts.',
    h1: 'PowerPoint to PDF Converter – Free Online Tool',
    seoTitle: 'PowerPoint to PDF Free Converter | ProToolSync',
    metaDescription:
      'Convert PPTX and PPT presentations to PDF online free. Create portable slide decks up to 50 MB quickly with ProToolSync.',
    keywords: ['powerpoint to pdf', 'pptx to pdf', 'free pdf converter', 'pdf to word free', 'merge pdf free'],
    acceptAttr: '.pptx,.ppt',
    acceptedLabels: ['PPTX', 'PPT'],
    multiple: false,
    outputLabel: 'PDF',
    howToSteps: [
      'Upload your PowerPoint (.pptx or .ppt) presentation up to 50 MB.',
      'Click Convert to PDF to extract slides into clean widescreen PDF pages.',
      'Save your presentation PDF for easy sharing across any device.',
    ],
    faqs: [
      {
        question: 'How are PPTX slides converted to PDF?',
        answer: 'Our converter parses slide XML structures inside your PPTX file and builds crisp 16:9 widescreen PDF pages.',
      },
      {
        question: 'Can I convert presentations up to 50 MB?',
        answer: 'Yes, our browser engine handles large slide decks up to 50 MB without upload delays.',
      },
      {
        question: 'Will recipients need PowerPoint to view the output?',
        answer: 'No, PDF files open universally on Windows, macOS, iOS, and Android browsers.',
      },
    ],
  },
  {
    id: 'jpg-to-pdf',
    slug: 'jpg-to-pdf',
    category: 'to-pdf',
    name: 'JPG to PDF',
    shortDesc: 'Combine one or more JPG images into a single clean PDF document.',
    h1: 'JPG to PDF Converter – Free Online Image to PDF',
    seoTitle: 'JPG to PDF Free Online Converter | ProToolSync',
    metaDescription:
      'Convert JPG and JPEG photos to PDF free online. Combine multiple images into one PDF up to 50 MB using ProToolSync.',
    keywords: ['jpg to pdf', 'jpeg to pdf', 'free pdf converter', 'merge pdf free', 'compress pdf online'],
    acceptAttr: '.jpg,.jpeg,image/jpeg',
    acceptedLabels: ['JPG', 'JPEG'],
    multiple: true,
    outputLabel: 'PDF',
    howToSteps: [
      'Select one or multiple JPG/JPEG images up to 50 MB total.',
      'Choose page orientation or margin settings if needed and click Convert.',
      'Download your multi-page PDF document immediately.',
    ],
    faqs: [
      {
        question: 'Can I combine multiple JPG images into one PDF?',
        answer: 'Yes, upload as many JPG files as you need and each photo becomes a dedicated page in one PDF.',
      },
      {
        question: 'Does JPG to PDF preserve original photo clarity?',
        answer: 'Yes, images are embedded at high resolution with proper aspect ratio scaling.',
      },
      {
        question: 'Can I compress the resulting PDF afterward?',
        answer: 'Yes, you can pass any file through our Compress PDF Online tool right after conversion.',
      },
    ],
  },
  {
    id: 'png-to-pdf',
    slug: 'png-to-pdf',
    category: 'to-pdf',
    name: 'PNG to PDF',
    shortDesc: 'Turn lossless PNG graphics and screenshots into PDF pages.',
    h1: 'PNG to PDF Converter – Free Online Tool',
    seoTitle: 'PNG to PDF Free Online Converter | ProToolSync',
    metaDescription:
      'Convert PNG images and screenshots to PDF free online. Fast multi-image PNG to PDF tool up to 50 MB at ProToolSync.',
    keywords: ['png to pdf', 'free pdf converter', 'image to pdf', 'merge pdf free', 'compress pdf online'],
    acceptAttr: '.png,image/png',
    acceptedLabels: ['PNG'],
    multiple: true,
    outputLabel: 'PDF',
    howToSteps: [
      'Drop one or several PNG screenshots or graphics up to 50 MB.',
      'Click Convert to PDF to embed each PNG cleanly onto a page.',
      'Download your finished PDF file instantly.',
    ],
    faqs: [
      {
        question: 'Are transparent PNG backgrounds supported?',
        answer: 'Yes, transparent PNG areas are cleanly composited onto crisp white PDF pages.',
      },
      {
        question: 'Can I upload multiple PNG files together?',
        answer: 'Yes, select multiple PNG images to merge them sequentially into one PDF.',
      },
      {
        question: 'Is there any watermark on the PDF?',
        answer: 'Never. ProToolSync delivers clean, unbranded PDFs.',
      },
    ],
  },
  {
    id: 'webp-to-pdf',
    slug: 'webp-to-pdf',
    category: 'to-pdf',
    name: 'WebP to PDF',
    shortDesc: 'Convert modern WebP web images into universally readable PDFs.',
    h1: 'WebP to PDF Converter – Free Online Tool',
    seoTitle: 'WebP to PDF Free Online Converter | ProToolSync',
    metaDescription:
      'Convert WebP images to PDF free online in seconds. Combine WebP files up to 50 MB into crisp PDFs with ProToolSync.',
    keywords: ['webp to pdf', 'free pdf converter', 'convert webp', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.webp,image/webp',
    acceptedLabels: ['WEBP'],
    multiple: true,
    outputLabel: 'PDF',
    howToSteps: [
      'Upload one or more .webp images up to 50 MB.',
      'Click Convert to PDF to decode and package them into PDF pages.',
      'Download your universal PDF document.',
    ],
    faqs: [
      {
        question: 'Why convert WebP to PDF?',
        answer: 'Many older desktop viewers and print shops do not accept WebP files, whereas PDF works everywhere.',
      },
      {
        question: 'Does it support batch WebP images?',
        answer: 'Yes, multiple WebP images are combined in order into one PDF file.',
      },
      {
        question: 'What is the maximum upload limit?',
        answer: 'You can convert WebP files up to 50 MB completely free.',
      },
    ],
  },
  {
    id: 'html-to-pdf',
    slug: 'html-to-pdf',
    category: 'to-pdf',
    name: 'HTML to PDF',
    shortDesc: 'Convert HTML web pages and markup files into clean PDF documents.',
    h1: 'HTML to PDF Converter – Free Web Page to PDF',
    seoTitle: 'HTML to PDF Free Online Converter | ProToolSync',
    metaDescription:
      'Convert HTML files into clean PDF documents free online. Preserve headings, lists, and text up to 50 MB with ProToolSync.',
    keywords: ['html to pdf', 'webpage to pdf', 'free pdf converter', 'pdf to word free', 'compress pdf online'],
    acceptAttr: '.html,.htm,text/html',
    acceptedLabels: ['HTML', 'HTM'],
    multiple: false,
    outputLabel: 'PDF',
    howToSteps: [
      'Upload your .html or .htm file up to 50 MB.',
      'Click Convert to PDF to render structured markup into clean pages.',
      'Download the generated PDF document.',
    ],
    faqs: [
      {
        question: 'Is HTML parsed safely?',
        answer: 'Yes, scripts are stripped automatically and safe semantic markup is rendered cleanly to PDF.',
      },
      {
        question: 'Can I convert invoices or reports saved as HTML?',
        answer: 'Yes, HTML receipts, reports, and documentation convert cleanly into standard Letter/A4 PDF pages.',
      },
      {
        question: 'Is there any usage cap?',
        answer: 'No, convert as many HTML files as you want for free.',
      },
    ],
  },
  {
    id: 'text-to-pdf',
    slug: 'text-to-pdf',
    category: 'to-pdf',
    name: 'Text to PDF',
    shortDesc: 'Transform plain TXT and Markdown notes into paginated PDF files.',
    h1: 'Text to PDF Converter – Free Online TXT to PDF',
    seoTitle: 'Text to PDF Free Online Converter | ProToolSync',
    metaDescription:
      'Convert TXT and Markdown text files to PDF free online. Clean typography and automatic pagination up to 50 MB.',
    keywords: ['text to pdf', 'txt to pdf', 'free pdf converter', 'merge pdf free', 'compress pdf online'],
    acceptAttr: '.txt,.md,.log,.csv,text/plain',
    acceptedLabels: ['TXT', 'MD', 'LOG'],
    multiple: false,
    outputLabel: 'PDF',
    howToSteps: [
      'Upload your .txt or .md text file up to 50 MB.',
      'Click Convert to PDF to wrap lines and paginate cleanly.',
      'Download your formatted PDF file right away.',
    ],
    faqs: [
      {
        question: 'Does Text to PDF wrap long lines automatically?',
        answer: 'Yes, long paragraphs wrap cleanly within page margins and flow across multiple pages.',
      },
      {
        question: 'Are UTF-8 characters supported?',
        answer: 'Yes, standard text files with common punctuation and symbols render cleanly.',
      },
      {
        question: 'How fast is the conversion?',
        answer: 'Instant—plain text files convert in milliseconds directly in your browser.',
      },
    ],
  },

  // ================= FROM PDF (6) =================
  {
    id: 'pdf-to-word',
    slug: 'pdf-to-word',
    category: 'from-pdf',
    name: 'PDF to Word',
    shortDesc: 'Extract text and structure from PDF files into editable DOCX documents.',
    h1: 'PDF to Word Free – Online PDF to DOCX Converter',
    seoTitle: 'PDF to Word Free Online Converter (DOCX) | ProToolSync',
    metaDescription:
      'Convert PDF to Word free online without email. Extract text into editable DOCX files up to 50 MB with ProToolSync.',
    keywords: ['pdf to word free', 'pdf to docx', 'free pdf converter', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'DOCX',
    howToSteps: [
      'Upload the PDF file you want to edit (up to 50 MB).',
      'Click Convert to Word to extract paragraphs and headings into DOCX format.',
      'Download your editable Word (.docx) document immediately.',
    ],
    faqs: [
      {
        question: 'Does PDF to Word free produce a real .docx file?',
        answer: 'Yes, it generates a genuine Microsoft Word (.docx) file compatible with Word, Google Docs, and LibreOffice.',
      },
      {
        question: 'Are my confidential contracts kept private?',
        answer: 'Yes, text extraction runs locally on your device so your PDF never leaves your browser.',
      },
      {
        question: 'What is the maximum PDF size for PDF to Word?',
        answer: 'You can convert PDF files up to 50 MB for free.',
      },
    ],
  },
  {
    id: 'pdf-to-excel',
    slug: 'pdf-to-excel',
    category: 'from-pdf',
    name: 'PDF to Excel',
    shortDesc: 'Pull tabular data and rows from PDFs into Microsoft Excel XLSX sheets.',
    h1: 'PDF to Excel Free – Convert PDF to XLSX Spreadsheet',
    seoTitle: 'PDF to Excel Free Online Converter (XLSX) | ProToolSync',
    metaDescription:
      'Convert PDF tables and text to Excel XLSX spreadsheets free online. Supports PDFs up to 50 MB at ProToolSync.',
    keywords: ['pdf to excel', 'pdf to xlsx', 'free pdf converter', 'pdf to word free', 'compress pdf online'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'XLSX',
    howToSteps: [
      'Select your PDF containing tables, invoices, or reports up to 50 MB.',
      'Click Convert to Excel to map positional rows and columns into cells.',
      'Download your editable .xlsx workbook.',
    ],
    faqs: [
      {
        question: 'How does PDF to Excel detect columns?',
        answer: 'Our parser analyzes X/Y text coordinates on each PDF page to align cells into spreadsheet rows and columns.',
      },
      {
        question: 'Can I open the output in Google Sheets or Excel?',
        answer: 'Yes, standard .xlsx workbooks open cleanly in Microsoft Excel, Google Sheets, and Apple Numbers.',
      },
      {
        question: 'Is there any limit on pages?',
        answer: 'All pages in your PDF (up to 50 MB file size) are extracted into structured rows.',
      },
    ],
  },
  {
    id: 'pdf-to-powerpoint',
    slug: 'pdf-to-powerpoint',
    category: 'from-pdf',
    name: 'PDF to PowerPoint',
    shortDesc: 'Turn PDF pages into widescreen PPTX presentation slides.',
    h1: 'PDF to PowerPoint Free – Convert PDF to PPTX Slides',
    seoTitle: 'PDF to PowerPoint Free Converter (PPTX) | ProToolSync',
    metaDescription:
      'Convert PDF pages to editable PowerPoint PPTX presentations free online. Fast browser conversion up to 50 MB.',
    keywords: ['pdf to powerpoint', 'pdf to pptx', 'free pdf converter', 'pdf to word free', 'merge pdf free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'PPTX',
    howToSteps: [
      'Upload your PDF document up to 50 MB.',
      'Click Convert to PowerPoint to turn each page into a widescreen slide.',
      'Download the ready-to-present .pptx file.',
    ],
    faqs: [
      {
        question: 'Will my PDF layout look identical in PowerPoint?',
        answer: 'Yes, each PDF page is rendered at high resolution onto its own 16:9 PPTX slide so layouts stay intact.',
      },
      {
        question: 'Can I edit and reorder slides afterward?',
        answer: 'Yes, open the .pptx file in PowerPoint or Google Slides to add notes, transitions, or reorder slides.',
      },
      {
        question: 'How big can my PDF be?',
        answer: 'ProToolSync supports PDF uploads up to 50 MB.',
      },
    ],
  },
  {
    id: 'pdf-to-jpg',
    slug: 'pdf-to-jpg',
    category: 'from-pdf',
    name: 'PDF to JPG',
    shortDesc: 'Render every PDF page into high-resolution JPG images.',
    h1: 'PDF to JPG Converter – Free High-Quality PDF Images',
    seoTitle: 'PDF to JPG Free Online Converter | ProToolSync',
    metaDescription:
      'Convert PDF to JPG images free online in high quality. Download single JPGs or a ZIP archive up to 50 MB on ProToolSync.',
    keywords: ['pdf to jpg', 'pdf to image', 'free pdf converter', 'compress pdf online', 'pdf to word free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'JPG / ZIP',
    howToSteps: [
      'Choose a PDF file up to 50 MB.',
      'Click Convert to JPG to render each page at sharp 2x resolution.',
      'Download your JPG image (or ZIP archive for multi-page PDFs).',
    ],
    faqs: [
      {
        question: 'What happens if my PDF has multiple pages?',
        answer: 'Single-page PDFs download directly as a .jpg file, while multi-page PDFs are neatly packaged in a .zip archive.',
      },
      {
        question: 'What resolution are the JPG images?',
        answer: 'Pages are rendered at crisp high-DPI quality suitable for presentations, web use, and sharing.',
      },
      {
        question: 'Can I compress the JPGs afterward?',
        answer: 'Yes, use our Compress Image tool anytime to reduce file size further.',
      },
    ],
  },
  {
    id: 'pdf-to-png',
    slug: 'pdf-to-png',
    category: 'from-pdf',
    name: 'PDF to PNG',
    shortDesc: 'Export crisp lossless PNG images from every page of your PDF.',
    h1: 'PDF to PNG Converter – Free Lossless PDF to Image',
    seoTitle: 'PDF to PNG Free Online Converter | ProToolSync',
    metaDescription:
      'Convert PDF pages to lossless PNG images free online. Sharp text and graphics up to 50 MB with ProToolSync.',
    keywords: ['pdf to png', 'free pdf converter', 'pdf to image', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'PNG / ZIP',
    howToSteps: [
      'Upload your PDF document up to 50 MB.',
      'Click Convert to PNG to export crisp lossless page renders.',
      'Download your PNG file or ZIP bundle.',
    ],
    faqs: [
      {
        question: 'Why choose PDF to PNG instead of JPG?',
        answer: 'PNG uses lossless compression, keeping diagrams, screenshots, and small PDF text razor-sharp.',
      },
      {
        question: 'Are multi-page PDFs supported?',
        answer: 'Yes, every page is converted and bundled into a convenient ZIP download.',
      },
      {
        question: 'Is PDF to PNG free for commercial documents?',
        answer: 'Yes, ProToolSync is completely free for personal, academic, and business use.',
      },
    ],
  },
  {
    id: 'pdf-to-text',
    slug: 'pdf-to-text',
    category: 'from-pdf',
    name: 'PDF to Text',
    shortDesc: 'Extract clean plain text from PDF documents into a TXT file.',
    h1: 'PDF to Text Converter – Free Online PDF Text Extractor',
    seoTitle: 'PDF to Text Free Online Extractor (TXT) | ProToolSync',
    metaDescription:
      'Extract plain text from PDF files free online. Convert multi-page PDFs into clean TXT documents up to 50 MB.',
    keywords: ['pdf to text', 'pdf to txt', 'free pdf converter', 'pdf to word free', 'merge pdf free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'TXT',
    howToSteps: [
      'Upload the PDF document you want to extract text from (up to 50 MB).',
      'Click Convert to Text to pull readable text across all pages.',
      'Download the clean .txt file or copy text directly.',
    ],
    faqs: [
      {
        question: 'Does PDF to Text keep page order intact?',
        answer: 'Yes, text is extracted page by page in reading order with clear page separators.',
      },
      {
        question: 'Can I extract text from large books or manuals?',
        answer: 'Yes, files up to 50 MB are supported directly inside your browser.',
      },
      {
        question: 'Is there an editable Word option too?',
        answer: 'Yes, try our PDF to Word Free tool if you need a formatted .docx document.',
      },
    ],
  },

  // ================= EDIT PDF (7) =================
  {
    id: 'merge-pdf',
    slug: 'merge-pdf',
    category: 'edit-pdf',
    name: 'Merge PDF',
    shortDesc: 'Combine multiple PDF documents into one organized PDF file.',
    h1: 'Merge PDF Free – Combine PDF Files Online',
    seoTitle: 'Merge PDF Free Online – Combine PDFs | ProToolSync',
    metaDescription:
      'Merge PDF free online in seconds. Combine unlimited PDF documents up to 50 MB into one file with ProToolSync.',
    keywords: ['merge pdf free', 'combine pdf', 'free pdf converter', 'compress pdf online', 'pdf to word free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: true,
    outputLabel: 'Merged PDF',
    howToSteps: [
      'Upload two or more PDF files (up to 50 MB total) and arrange their order.',
      'Click Merge PDF to join every page seamlessly.',
      'Download your single combined PDF file immediately.',
    ],
    faqs: [
      {
        question: 'Can I reorder files before merging PDFs?',
        answer: 'Yes, use the Up/Down controls on the uploaded file list to set the exact page sequence.',
      },
      {
        question: 'Does Merge PDF free lower document quality?',
        answer: 'No. Pages are copied losslessly at their original vector and image resolution.',
      },
      {
        question: 'How many PDFs can I combine at once?',
        answer: 'Combine as many PDF files as you need within the generous 50 MB upload limit.',
      },
    ],
  },
  {
    id: 'split-pdf',
    slug: 'split-pdf',
    category: 'edit-pdf',
    name: 'Split PDF',
    shortDesc: 'Extract specific page ranges or split every page into separate PDFs.',
    h1: 'Split PDF Online – Free PDF Page Splitter',
    seoTitle: 'Split PDF Free Online – Extract PDF Pages | ProToolSync',
    metaDescription:
      'Split PDF files online for free. Extract custom page ranges or separate every page into individual PDFs up to 50 MB.',
    keywords: ['split pdf', 'extract pdf pages', 'merge pdf free', 'free pdf converter', 'compress pdf online'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'PDF / ZIP',
    howToSteps: [
      'Upload a PDF document up to 50 MB.',
      'Enter specific page ranges (e.g., 1-3, 5) or choose Split All Pages.',
      'Download the extracted PDF or ZIP archive of split pages.',
    ],
    faqs: [
      {
        question: 'How do page ranges work in Split PDF?',
        answer: 'Type ranges like "1-3, 5, 8-10" to extract just those pages, or leave blank to split every page into its own PDF.',
      },
      {
        question: 'Are bookmarks and fonts preserved?',
        answer: 'Yes, pages are copied directly using lossless PDF page cloning.',
      },
      {
        question: 'Can I remove unwanted pages instead?',
        answer: 'Yes, check out our Delete Pages tool if you only want to drop specific pages.',
      },
    ],
  },
  {
    id: 'compress-pdf',
    slug: 'compress-pdf',
    category: 'edit-pdf',
    name: 'Compress PDF',
    shortDesc: 'Shrink PDF file sizes for faster email attachments and web uploads.',
    h1: 'Compress PDF Online – Free PDF Size Reducer',
    seoTitle: 'Compress PDF Online Free – Reduce PDF Size | ProToolSync',
    metaDescription:
      'Compress PDF online free without losing readability. Reduce large PDF files up to 50 MB for email and web with ProToolSync.',
    keywords: ['compress pdf online', 'reduce pdf size', 'free pdf converter', 'merge pdf free', 'pdf to word free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'Compressed PDF',
    howToSteps: [
      'Upload your oversized PDF file up to 50 MB.',
      'Choose a compression level (Recommended, Strong, or Light) and click Compress PDF.',
      'Compare the before/after size reduction and download your smaller PDF.',
    ],
    faqs: [
      {
        question: 'How much smaller will my compressed PDF be?',
        answer: 'Scanned or image-heavy PDFs typically shrink by 40% to 75% depending on your chosen quality level.',
      },
      {
        question: 'Which compression level should I pick?',
        answer: 'Recommended balances crisp readability and strong file reduction; Light keeps higher image DPI for print.',
      },
      {
        question: 'Is Compress PDF online completely free?',
        answer: 'Yes, compress PDFs up to 50 MB free with zero watermarks.',
      },
    ],
  },
  {
    id: 'rotate-pdf',
    slug: 'rotate-pdf',
    category: 'edit-pdf',
    name: 'Rotate PDF',
    shortDesc: 'Fix sideways or upside-down PDF pages permanently in seconds.',
    h1: 'Rotate PDF Online – Free Permanent PDF Rotator',
    seoTitle: 'Rotate PDF Free Online – Fix Page Orientation | ProToolSync',
    metaDescription:
      'Rotate PDF pages 90°, 180°, or 270° permanently online for free. Fix scanned documents up to 50 MB with ProToolSync.',
    keywords: ['rotate pdf', 'rotate pdf pages', 'free pdf converter', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'Rotated PDF',
    howToSteps: [
      'Upload the PDF whose orientation needs fixing (up to 50 MB).',
      'Select 90° Clockwise, 180°, or 270° Counter-Clockwise rotation.',
      'Click Rotate PDF and download the permanently corrected file.',
    ],
    faqs: [
      {
        question: 'Is the PDF rotation saved permanently?',
        answer: 'Yes, unlike viewer rotation, our tool writes the updated page rotation directly into the PDF file.',
      },
      {
        question: 'Can I rotate specific pages or all pages?',
        answer: 'You can rotate all pages at once or specify target page numbers like "1, 3-5".',
      },
      {
        question: 'Does rotating affect text quality?',
        answer: 'No, rotation updates page orientation metadata without re-compressing text or images.',
      },
    ],
  },
  {
    id: 'delete-pages',
    slug: 'delete-pages',
    category: 'edit-pdf',
    name: 'Delete Pages',
    shortDesc: 'Remove blank, cover, or unwanted pages from any PDF document.',
    h1: 'Delete Pages from PDF – Free Online Page Remover',
    seoTitle: 'Delete PDF Pages Free Online | ProToolSync',
    metaDescription:
      'Delete unwanted pages from PDF files free online. Remove blank or extra pages up to 50 MB quickly on ProToolSync.',
    keywords: ['delete pdf pages', 'remove pages from pdf', 'free pdf converter', 'merge pdf free', 'compress pdf online'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'Edited PDF',
    howToSteps: [
      'Upload your PDF document up to 50 MB.',
      'Enter the page numbers or ranges you want to delete (e.g., 2, 4-6).',
      'Click Delete Pages and download your cleaned PDF.',
    ],
    faqs: [
      {
        question: 'How do I specify which pages to delete?',
        answer: 'Enter comma-separated page numbers or ranges such as "1, 3, 5-7" to remove them cleanly.',
      },
      {
        question: 'Will my original file be altered?',
        answer: 'No, your original file stays untouched on your computer while you download a new edited copy.',
      },
      {
        question: 'Can I merge the cleaned PDF with another file?',
        answer: 'Yes, switch to Merge PDF Free anytime to combine documents.',
      },
    ],
  },
  {
    id: 'unlock-pdf',
    slug: 'unlock-pdf',
    category: 'edit-pdf',
    name: 'Unlock PDF',
    shortDesc: 'Remove password protection from authorized PDF files for easy access.',
    h1: 'Unlock PDF Free – Remove PDF Password Online',
    seoTitle: 'Unlock PDF Free Online – Remove PDF Password | ProToolSync',
    metaDescription:
      'Unlock password-protected PDF files free online. Remove open passwords you own up to 50 MB securely on ProToolSync.',
    keywords: ['unlock pdf', 'remove pdf password', 'free pdf converter', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'Unlocked PDF',
    howToSteps: [
      'Upload your password-protected PDF file up to 50 MB.',
      'Enter the PDF password so your browser can decrypt the pages locally.',
      'Click Unlock PDF to generate an unrestricted copy.',
    ],
    faqs: [
      {
        question: 'Do I need the current password to unlock a PDF?',
        answer: 'Yes, enter the authorized open password to decrypt the file and save an unlocked copy.',
      },
      {
        question: 'Is my password ever sent over the internet?',
        answer: 'Never. Decryption runs 100% locally in your browser memory.',
      },
      {
        question: 'Can I re-protect the PDF later with a new password?',
        answer: 'Yes, use our Protect PDF tool anytime to apply a new password.',
      },
    ],
  },
  {
    id: 'protect-pdf',
    slug: 'protect-pdf',
    category: 'edit-pdf',
    name: 'Protect PDF',
    shortDesc: 'Encrypt and lock sensitive PDF files with a strong open password.',
    h1: 'Protect PDF Online – Free PDF Password Encryption',
    seoTitle: 'Protect PDF Free Online – Add Password to PDF | ProToolSync',
    metaDescription:
      'Password-protect PDF files free online. Encrypt sensitive documents up to 50 MB directly in your browser on ProToolSync.',
    keywords: ['protect pdf', 'password protect pdf', 'encrypt pdf', 'free pdf converter', 'merge pdf free'],
    acceptAttr: '.pdf,application/pdf',
    acceptedLabels: ['PDF'],
    multiple: false,
    outputLabel: 'Protected PDF',
    howToSteps: [
      'Upload the PDF document you want to secure (up to 50 MB).',
      'Enter a strong password to require before opening the PDF.',
      'Click Protect PDF and download your encrypted PDF.',
    ],
    faqs: [
      {
        question: 'How does Protect PDF secure my document?',
        answer: 'It applies standard PDF encryption requiring your password before any PDF reader can open the file.',
      },
      {
        question: 'Should I save my password somewhere safe?',
        answer: 'Yes, ProToolSync never stores your files or passwords, so lost passwords cannot be recovered.',
      },
      {
        question: 'Does it work on sensitive tax or legal PDFs?',
        answer: 'Yes, encryption happens entirely on your own device without uploading files to external servers.',
      },
    ],
  },

  // ================= IMAGE TOOLS (4) =================
  {
    id: 'compress-image',
    slug: 'compress-image',
    category: 'image',
    name: 'Compress Image',
    shortDesc: 'Reduce JPG, PNG, and WebP file sizes while preserving sharp visuals.',
    h1: 'Compress Image Online – Free JPG, PNG & WebP Optimizer',
    seoTitle: 'Compress Image Free Online (JPG, PNG, WebP) | ProToolSync',
    metaDescription:
      'Compress JPG, PNG, and WebP images free online up to 50 MB. Fast client-side photo optimization with ProToolSync.',
    keywords: ['compress image', 'image compressor', 'compress pdf online', 'free pdf converter', 'merge pdf free'],
    acceptAttr: '.jpg,.jpeg,.png,.webp,image/*',
    acceptedLabels: ['JPG', 'PNG', 'WEBP'],
    multiple: false,
    outputLabel: 'Compressed Image',
    howToSteps: [
      'Upload a JPG, PNG, or WebP image up to 50 MB.',
      'Adjust the quality slider (e.g., 75% for optimal balance).',
      'Click Compress Image and download your lightweight photo.',
    ],
    faqs: [
      {
        question: 'Which image formats can I compress?',
        answer: 'JPG, JPEG, PNG, and WebP images are all supported up to 50 MB.',
      },
      {
        question: 'Can I see how much file size was saved?',
        answer: 'Yes, we show exact original size, compressed size, and percentage saved right after processing.',
      },
      {
        question: 'Are photos compressed without uploading?',
        answer: 'Yes, HTML5 Canvas compression processes every pixel locally on your device.',
      },
    ],
  },
  {
    id: 'resize-image',
    slug: 'resize-image',
    category: 'image',
    name: 'Resize Image',
    shortDesc: 'Change image width and height by exact pixels or percentage.',
    h1: 'Resize Image Online – Free Pixel & Aspect Ratio Resizer',
    seoTitle: 'Resize Image Free Online by Pixels | ProToolSync',
    metaDescription:
      'Resize JPG, PNG, and WebP images free online by exact width and height. Fast browser resizing up to 50 MB at ProToolSync.',
    keywords: ['resize image', 'image resizer', 'free pdf converter', 'compress pdf online', 'jpg to png'],
    acceptAttr: '.jpg,.jpeg,.png,.webp,image/*',
    acceptedLabels: ['JPG', 'PNG', 'WEBP'],
    multiple: false,
    outputLabel: 'Resized Image',
    howToSteps: [
      'Upload your image up to 50 MB to inspect its original dimensions.',
      'Enter a new pixel width or height (aspect ratio lock enabled by default).',
      'Click Resize Image and download the perfectly sized file.',
    ],
    faqs: [
      {
        question: 'Does Resize Image prevent stretching or distortion?',
        answer: 'Yes, Lock Aspect Ratio automatically calculates proportional height when you change width, or vice versa.',
      },
      {
        question: 'Can I resize images for social media or US passport portals?',
        answer: 'Yes, enter any exact pixel dimensions required by websites or forms.',
      },
      {
        question: 'Is original image format preserved?',
        answer: 'Yes, JPG stays JPG, PNG stays PNG, and WebP stays WebP.',
      },
    ],
  },
  {
    id: 'png-to-jpg',
    slug: 'png-to-jpg',
    category: 'image',
    name: 'PNG to JPG',
    shortDesc: 'Convert heavy PNG graphics into lightweight, universal JPG images.',
    h1: 'PNG to JPG Converter – Free Online Image Converter',
    seoTitle: 'PNG to JPG Free Online Converter | ProToolSync',
    metaDescription:
      'Convert PNG to JPG free online in one click. Turn large screenshots into fast JPG photos up to 50 MB on ProToolSync.',
    keywords: ['png to jpg', 'convert png to jpeg', 'free pdf converter', 'compress pdf online', 'jpg to png'],
    acceptAttr: '.png,image/png',
    acceptedLabels: ['PNG'],
    multiple: false,
    outputLabel: 'JPG',
    howToSteps: [
      'Upload your PNG image up to 50 MB.',
      'Click Convert to JPG to flatten transparency onto a clean white background.',
      'Download your smaller, share-ready JPG file.',
    ],
    faqs: [
      {
        question: 'What happens to transparent areas in a PNG?',
        answer: 'Transparent backgrounds are cleanly filled with solid white so nothing turns black in JPG format.',
      },
      {
        question: 'Why convert PNG to JPG?',
        answer: 'JPG files are often 60%–80% smaller than PNGs, making them ideal for emails and websites.',
      },
      {
        question: 'Can I convert the JPG into a PDF right after?',
        answer: 'Yes, use our JPG to PDF tool anytime.',
      },
    ],
  },
  {
    id: 'jpg-to-png',
    slug: 'jpg-to-png',
    category: 'image',
    name: 'JPG to PNG',
    shortDesc: 'Convert JPG and JPEG photos into lossless PNG image files.',
    h1: 'JPG to PNG Converter – Free Online Lossless Converter',
    seoTitle: 'JPG to PNG Free Online Converter | ProToolSync',
    metaDescription:
      'Convert JPG and JPEG photos to lossless PNG free online. Fast browser conversion up to 50 MB with ProToolSync.',
    keywords: ['jpg to png', 'jpeg to png', 'free pdf converter', 'compress pdf online', 'merge pdf free'],
    acceptAttr: '.jpg,.jpeg,image/jpeg',
    acceptedLabels: ['JPG', 'JPEG'],
    multiple: false,
    outputLabel: 'PNG',
    howToSteps: [
      'Select your JPG or JPEG photo up to 50 MB.',
      'Click Convert to PNG to re-encode into lossless PNG format.',
      'Download your crisp PNG image immediately.',
    ],
    faqs: [
      {
        question: 'Does JPG to PNG prevent further compression artifacts?',
        answer: 'Yes, saving in lossless PNG prevents additional quality loss during future edits.',
      },
      {
        question: 'Is JPG to PNG fast for large camera photos?',
        answer: 'Yes, our browser engine handles high-resolution photos up to 50 MB smoothly.',
      },
      {
        question: 'Is there any sign-up required?',
        answer: 'No, ProToolSync is 100% free and instant.',
      },
    ],
  },
];

export const TOOL_BY_SLUG: Record<string, ToolDefinition> = Object.fromEntries(
  TOOLS.map((t) => [t.slug, t])
);
