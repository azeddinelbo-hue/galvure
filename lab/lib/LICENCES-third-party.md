# Third-party code in shell/lib (loaded only when a PDF, AI or TIFF file is opened; all allow commercial use and redistribution)
- `pdf.min.js`, `pdf.worker.min.js`: PDF.js 3.11.174, Mozilla, Apache License 2.0 (https://github.com/mozilla/pdf.js). Renders PDF and PDF-compatible Illustrator (.ai) files in the browser.
- `UTIF.js`: UTIF.js (utif2 4.1.0), Photopea, MIT. Decodes TIFF.
- `pako_inflate.min.js`: pako 2.1.0, MIT and zlib licence (https://github.com/nodeca/pako). Used by UTIF for compressed TIFF.
Ship this file and the licence texts with any sold package. Nothing is fetched from the network; the files sit next to the tool in `lib/`.

- ag-psd (MIT): lib/ag-psd.js, LICENSE-ag-psd.txt. Reads and writes PSD.
