// V102.802: the one place that opens a PDF to read it. pdf.js 6.5.438 (legacy build, Apache-2.0) is served from libs/pdfjs/, not from a CDN.
// admin.html loads libs/pdfjs/pdf.min.mjs, which sets window.pdfjsLib. The wasm folder holds the readers for scans (JBIG2, JPEG 2000).
// src: { data: ArrayBuffer } or { url }. Close with pdf.loadingTask.destroy().
(function () {
    const BASE = new URL('libs/pdfjs/', document.baseURI).href;
    window.openPdf = async function (src) {
        if (!window.pdfjsLib) throw new Error('pdf.js did not load');
        pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.mjs?v=' + pdfjsLib.version;   // the page and its worker must be the same version
        return pdfjsLib.getDocument({ ...src, wasmUrl: BASE + 'wasm/' }).promise;
    };
})();
