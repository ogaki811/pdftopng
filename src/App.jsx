import { useState, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';

// Set up the worker
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

function App() {
  const [images, setImages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      alert('PDFファイルを選択してください。');
      return;
    }
    processPdf(file);
  };

  const processPdf = async (file) => {
    setIsProcessing(true);
    setImages([]);
    setProgress(0);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const totalPages = pdf.numPages;
      const newImages = [];

      for (let i = 1; i <= totalPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 }); // High quality
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport: viewport }).promise;

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        const url = URL.createObjectURL(blob);

        const imageObj = { page: i, url, blob };
        newImages.push(imageObj);
        setProgress(Math.round((i / totalPages) * 100));

        // Update images incrementally
        setImages((prev) => [...prev, imageObj]);
      }
    } catch (error) {
      console.error("PDF Processing Error:", error);
      alert('PDFの処理中にエラーが発生しました。');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadAll = async () => {
    const zip = new JSZip();
    images.forEach((img) => {
      zip.file(`page-${img.page}.png`, img.blob);
    });

    const content = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = 'pdf-images.zip';
    link.click();
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4">
      <header className="text-center mb-16 pt-8">
        <h1 className="text-5xl font-extrabold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500 tracking-tight">
          PDF to Image Converter
        </h1>
        <p className="text-slate-400 text-lg font-medium">
          PDFをアップロードして、全ページを高画質画像(PNG)に素早く変換します。
        </p>
      </header>

      <main>
        <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-slate-700 rounded-2xl bg-slate-800/50 mb-12 hover:border-blue-500/50 transition-colors">
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            ref={fileInputRef}
            className="hidden"
          />
          <button
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-10 py-4 rounded-full font-bold text-lg shadow-lg hover:shadow-blue-500/25 transition-all transform hover:-translate-y-1 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            onClick={() => fileInputRef.current.click()}
            disabled={isProcessing}
          >
            {isProcessing ? '変換処理中...' : 'PDFファイルを選択'}
          </button>

          {isProcessing && (
            <div className="w-full max-w-md mt-8">
              <div className="flex justify-between text-sm text-blue-400 font-bold mb-2">
                <span>Processing...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-400 to-purple-500 transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {images.length > 0 && (
          <div className="flex justify-center mb-12">
            <button
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-500/30 hover:border-blue-500 px-6 py-3 rounded-lg font-semibold transition-all hover:-translate-y-0.5"
              onClick={downloadAll}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              全ての画像をZIPでダウンロード ({images.length}枚)
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 pb-20">
          {images.map((img) => (
            <div key={img.page} className="group bg-slate-800 rounded-xl overflow-hidden border border-slate-700 hover:border-blue-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10 hover:-translate-y-1">
              <div className="flex justify-between items-center px-4 py-3 bg-slate-900/50 border-b border-slate-700">
                <span className="text-sm font-medium text-slate-400">Page {img.page}</span>
                <a
                  href={img.url}
                  download={`page-${img.page}.png`}
                  className="text-blue-400 hover:bg-blue-500/10 p-1.5 rounded-md transition-colors"
                  title="画像をダウンロード"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </a>
              </div>
              <div className="p-2">
                <img src={img.url} alt={`Page ${img.page}`} className="w-full h-auto rounded-lg shadow-sm" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;
