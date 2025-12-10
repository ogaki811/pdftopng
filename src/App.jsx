import { useState, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';
import './App.css';

// Set up the worker
// We use the CDN for simplicity in standard React builds if local worker fails, 
// but in Vite, importing ?url is best.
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

        newImages.push({ page: i, url, blob });
        setProgress(Math.round((i / totalPages) * 100));

        // Update images incrementally for better UX
        setImages((prev) => [...prev, { page: i, url, blob }]);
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
    <div className="container">
      <header className="header">
        <h1>PDF to Image Converter</h1>
        <p className="subtitle">PDFをアップロードして、全ページを高画質画像(PNG)に素早く変換します。</p>
      </header>

      <main>
        <div className="upload-section card">
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            ref={fileInputRef}
            style={{ display: 'none' }}
          />
          <button
            className="upload-btn"
            onClick={() => fileInputRef.current.click()}
            disabled={isProcessing}
          >
            {isProcessing ? '処理中...' : 'PDFを選択'}
          </button>
          {isProcessing && (
            <div className="progress-container">
              <div className="progress-bar" style={{ width: `${progress}%` }}></div>
              <span>{progress}%</span>
            </div>
          )}
        </div>

        {images.length > 0 && (
          <div className="actions">
            <button className="download-btn" onClick={downloadAll}>
              全ての画像をZIPでダウンロード ({images.length}枚)
            </button>
          </div>
        )}

        <div className="gallery">
          {images.map((img) => (
            <div key={img.page} className="image-card">
              <div className="image-header">
                <span>Page {img.page}</span>
                <a href={img.url} download={`page-${img.page}.png`} className="download-icon">
                  ↓
                </a>
              </div>
              <img src={img.url} alt={`Page ${img.page}`} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;
