import React, { memo, useEffect, useState } from "react";
import { Document, Page } from "react-pdf";

export const PDFViewer = memo(function PDFViewer({
  pdfUrl,
  pageNumber,
  pdfPageRef,
  onDocumentLoadSuccess,
  onMouseUp,
  restoreHighlights,
  onTouchEnd,
  zoom = 1,
  focus = false
}) {

  const [pageWidth, setPageWidth] = useState(1000);

  useEffect(() => {
    const updatePageWidth = () => {
      if (window.innerWidth < 768) {
        // Mobile
        setPageWidth(window.innerWidth - 20);
      } else {
        // Desktop — fit between the sidebar and the notes panel (full width in focus mode)
        const room = focus ? window.innerWidth - 80 : window.innerWidth - 232 - 340 - 40;
        setPageWidth(Math.max(480, Math.min(1000, room)));
      }
    };

    updatePageWidth();

    window.addEventListener("resize", updatePageWidth);

    return () => {
      window.removeEventListener("resize", updatePageWidth);
    };
  }, [focus]);

  return (
    <div
      className="relative"
      ref={pdfPageRef}
      onMouseUp={onMouseUp}
      onTouchEnd={onMouseUp}
    >
      <Document
        file={pdfUrl}
        onLoadSuccess={onDocumentLoadSuccess}
      >
        <Page
          pageNumber={pageNumber}
          width={Math.round(pageWidth * zoom)}
          onRenderTextLayerSuccess={restoreHighlights}
        />
      </Document>
    </div>
  );
});