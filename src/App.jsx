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

  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    validateAndProcess(file);
  };

  const validateAndProcess = (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      alert('PDFファイルを選択してください。');
      return;
    }
    processPdf(file);
  }

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndProcess(e.dataTransfer.files[0]);
    }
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
    <div className="w-full max-w-7xl mx-auto px-4 py-8 relative">
      {/* Background Blobs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-purple-500/20 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-blue-500/20 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[-20%] left-[20%] w-[40rem] h-[40rem] bg-indigo-500/20 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      <header className="text-center mb-20 pt-10 animate-fade-in relative">
        <div className="inline-block p-2 mb-4 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 text-xs font-semibold text-blue-300 uppercase tracking-wider">
          v1.0.0 • High Performance PDF Converter
        </div>
        <h1 className="text-6xl md:text-7xl font-black mb-6 tracking-tight">
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 drop-shadow-sm">
            PDF to PNG
          </span>
        </h1>
        <p className="text-slate-400 text-lg md:text-xl font-light max-w-2xl mx-auto leading-relaxed">
          Unlock your documents. Convert PDF pages into high-fidelity images instantly.
          <br className="hidden md:block" /> Secure, private, and lightning fast.
        </p>
      </header>

      <main className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <div
          className={`group relative flex flex-col items-center justify-center p-16 glass-panel rounded-3xl mb-16 transition-all duration-300 cursor-pointer ${isDragging ? 'border-blue-500 scale-105 bg-white/10' : 'hover:border-blue-500/30'
            }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isProcessing && fileInputRef.current.click()}
        >
          <div className={`absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10 transition-opacity duration-500 rounded-3xl ${isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}></div>

          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            ref={fileInputRef}
            className="hidden"
          />

          <div className="relative z-10 flex flex-col items-center">
            <div className={`w-20 h-20 mb-6 bg-slate-800 rounded-2xl flex items-center justify-center shadow-lg transition-transform duration-300 ${isDragging ? 'scale-125' : 'group-hover:scale-110'
              }`}>
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-10 w-10 text-blue-400 transition-colors duration-300 ${isDragging ? 'text-purple-400' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>

            <button
              className={`glass-button px-12 py-4 rounded-full text-lg mb-4 pointer-events-none ${isDragging ? 'scale-105 shadow-purple-500/40' : ''}`}
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing files...' : (isDragging ? 'Drop file here' : 'Select PDF File')}
            </button>
            <p className="text-slate-500 text-sm">or drag and drop file here</p>
          </div>

          {isProcessing && (
            <div className="absolute bottom-0 left-0 w-full h-1 bg-slate-800/50 overflow-hidden rounded-b-3xl">
              <div
                className="h-full bg-gradient-to-r from-blue-400 via-purple-500 to-blue-400 animate-pulse"
                style={{ width: `${progress}%`, transition: 'width 0.3s ease-out' }}
              ></div>
            </div>
          )}
        </div>

        {images.length > 0 && (
          <div className="flex justify-center mb-16 animate-fade-in">
            <button
              className="flex items-center gap-3 bg-slate-900/80 hover:bg-slate-800 text-white border border-white/10 px-8 py-4 rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-purple-500/20 hover:-translate-y-1 backdrop-blur-md"
              onClick={downloadAll}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              <span>Download ZIP Package <span className="text-slate-400 ml-2 text-sm font-normal">({images.length} pages)</span></span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-8 pb-20">
          {images.map((img, index) => (
            <div
              key={img.page}
              className="group glass-panel rounded-2xl overflow-hidden hover:border-purple-500/30 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-purple-500/20"
              style={{ animation: `fadeIn 0.5s ease-out forwards ${index * 0.1}s`, opacity: 0 }}
            >
              <div className="flex justify-between items-center px-5 py-4 border-b border-white/5 bg-white/5 backdrop-blur-md">
                <span className="text-sm font-bold text-slate-300 font-mono">PAGE {String(img.page).padStart(2, '0')}</span>
                <a
                  href={img.url}
                  download={`page-${img.page}.png`}
                  className="text-slate-400 hover:text-white hover:bg-white/10 p-2 rounded-lg transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </a>
              </div>
              <div className="p-3 relative">
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 flex items-end justify-center pb-6 pointer-events-none">
                  <span className="text-white text-xs font-semibold tracking-wider uppercase">High Quality PNG</span>
                </div>
                <img src={img.url} alt={`Page ${img.page}`} className="w-full h-auto rounded-lg shadow-inner" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;
