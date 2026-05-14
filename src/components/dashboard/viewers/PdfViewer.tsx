"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MinusSquare, PlusSquareIcon, Presentation, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { pdfjs, Document, Page } from "react-pdf";
// import "react-pdf/dist/esm/Page/AnnotationLayer.css";
// import "react-pdf/dist/esm/Page/TextLayer.css";
import DocumentLoader from "../DocumentLoader";
import DocumentLoadError from "../DocumentLoadError";
// import 'react-pdf/dist/Page/AnnotationLayer.css';
// import 'react-pdf/dist/Page/TextLayer.css';
import { Card } from "@/components/ui/card";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const maxWidth = 800;

type Props = {
  url: string;
  width: number;
  currentSlide?: number;
  setCurrentSlide?: React.Dispatch<React.SetStateAction<number>>;
};

export default function PdfViewer({ url, width, currentSlide, setCurrentSlide }: Props) {
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (setCurrentSlide) {
      setCurrentSlide(currentPage - 1);
    }
  }, [currentPage, setCurrentSlide]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isFullscreen) return;
      if (e.key === "ArrowRight") {
        setCurrentPage((prev) => Math.min(prev + 1, numPages));
      } else if (e.key === "ArrowLeft") {
        setCurrentPage((prev) => Math.max(prev - 1, 1));
      } else if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen, numPages]);

  const scrollToPage = (page: number) => {
    if (pageRefs.current[page - 1] && containerRef.current) {
      pageRefs.current[page - 1]?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };
  const handleNextPage = () => {
    setCurrentPage((prev) => {
      const nextPage = Math.min(prev + 1, numPages);
      scrollToPage(nextPage);
      return nextPage;
    });
  };

  const handleScroll = () => {
    if (containerRef.current) {
      const scrollTop = containerRef.current.scrollTop;
      const pageHeight =
        pageRefs.current[0]?.getBoundingClientRect().height ?? 0;
      const currentPage = Math.floor(scrollTop / pageHeight) + 1;
      setCurrentPage(currentPage);
    }
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => {
      const prevPage = Math.max(prev - 1, 1);
      scrollToPage(prevPage);
      return prevPage;
    });
  };

  function onDocumentLoadSuccess({ numPages }: { numPages: number }): void {
    setNumPages(numPages);
  }

  const zoomIn = () => {
    setZoom((prev) => {
      if (prev != 1.5) {
        return prev + 0.25;
      } else {
        return prev;
      }
    });
  };

  const zoomOut = () => {
    setZoom((prev) => {
      if (prev != 0.5) {
        return prev - 0.25;
      } else {
        return prev;
      }
    });
  };
  return (
    <>
      <div className="w-full flex justify-end mb-2">
        <Button onClick={() => setIsFullscreen(true)} variant="default">
          <Presentation className="mr-2 h-4 w-4" /> Present
        </Button>
      </div>
      <div className="relative group flex-col items-center ">
        <div
          ref={containerRef}
          className="overflow-scroll h-[550px] rounded-md flex-col items-stretch scroll-smooth"
          onScroll={handleScroll}
        >
          <Document
            file={url}
            onLoadSuccess={onDocumentLoadSuccess}
            loading={<DocumentLoader />}
            error={<DocumentLoadError message="Error Loading Pdf File" />}
          >
            {Array.from(new Array(numPages), (_el, index) => (
              <Card
                className="my-4 relative rounded-xl overflow-hidden bg-white shadow-md border-gray-200"
                key={`page_${index + 1}`}
                ref={(el: HTMLDivElement | null) => {
                  pageRefs.current[index] = el;
                }}
              >
                <Page
                  scale={zoom}
                  pageNumber={index + 1}
                  width={maxWidth}
                  loading={<DocumentLoader />}
                  renderAnnotationLayer={false}
                  renderTextLayer={false}
                  className={"flex justify-center "}
                  canvasBackground="white"
                />
                <div className="absolute bottom-4 right-4 text-sm font-medium text-gray-500 select-none">
                  {index + 1}
                </div>
              </Card>
            ))}
          </Document>
        </div>
        <div className="w-full flex justify-center absolute  bottom-20 z-30 opacity-0 group-hover:opacity-100 transition-opacity ">
          <div className="w-auto flex justify-stretch gap-2 items-center bg-primary/80 backdrop-blur-sm hover:bg-primary/85 rounded-md ">
            <Button
              variant={"ghost"}
              size={"icon"}
              className="cursor-pointer hover:bg-muted/35 transition-all"
              onClick={zoomOut}
            >
              <MinusSquare className="text-slate-800" />
            </Button>
            <span className="block text-white font-semibold">
              {Math.floor(zoom * 100)}%
            </span>
            <Button
              variant={"ghost"}
              size={"icon"}
              className="cursor-pointer hover:bg-muted/35 transition-all"
              onClick={zoomIn}
            >
              <PlusSquareIcon className="text-slate-800" />
            </Button>
          </div>
        </div>
        <div className="navigation w-auto mt-2 flex gap-2 justify-center items-center">
          <Button
            onClick={handlePrevPage}
            disabled={currentPage <= 1}
            variant={"default"}
          >
            Previous
          </Button>
          <div>
            <span className="font-semibold">
              Page &nbsp;
              <Input
                value={currentPage}
                type="number"
                onChange={(e) => {
                  const val: number = parseInt(e.target.value, 10);
                  scrollToPage(val);
                  setCurrentPage(val);
                }}
                min={0}
                max={numPages}
                className="max-w-max text-center p-1 inline outline-gray-50 h-7 "
                size={numPages.toString().length}
              />
              &nbsp;of {numPages}
            </span>
          </div>

          <Button onClick={handleNextPage} disabled={currentPage >= numPages}>
            Next
          </Button>
        </div>
      </div>

      {isFullscreen && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col justify-center items-center">
          <div className="absolute top-6 right-6 z-[110]">
            <Button variant="secondary" onClick={() => setIsFullscreen(false)}>
              <X className="mr-2 h-4 w-4" /> Exit
            </Button>
          </div>
          <div className="flex-1 w-full h-full flex items-center justify-center p-8 overflow-hidden">
            <Document file={url} loading={<DocumentLoader />}>
              <Card className="rounded-xl overflow-hidden bg-white shadow-2xl border-none">
                <Page
                  pageNumber={currentPage}
                  width={800}
                  renderAnnotationLayer={false}
                  renderTextLayer={false}
                  className={"flex justify-center object-contain max-h-[80vh]"}
                  canvasBackground="white"
                />
              </Card>
            </Document>
          </div>
          <div className="absolute bottom-8 w-full flex justify-center text-white/50 text-xl font-medium tracking-wide">
            Slide {currentPage} of {numPages}
          </div>
        </div>
      )}
    </>
  );
}
