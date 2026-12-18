import React, { useEffect, useRef, useCallback } from "react";
import { useState } from "react";
import { FiPlus, FiBookmark, FiArrowRight, FiArrowLeft, FiSearch, FiSun, FiPenTool, FiUser } from "react-icons/fi";
import { RiDeleteBin6Line } from "react-icons/ri";
import { PiHighlighterCircleBold } from "react-icons/pi";
import { PiNotePencilBold } from "react-icons/pi";
import { MdOutlineRecordVoiceOver } from "react-icons/md";
import { LuNotebookText } from "react-icons/lu";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";
import { Highlight } from "./Highlight";
import { Notes } from "./Notes";
import { Link, useNavigate } from "react-router-dom";
import { PDFViewer } from "./PDFViewer";
import { useSearchParams } from "react-router-dom";
import { FiChevronUp, FiChevronDown } from "react-icons/fi";

import { useReadingPing, localDate, readingNowId, markBookOpened } from "../lib/activity";
import { HIGHLIGHT_COLORS } from "../lib/highlightColors";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
const API_URL = import.meta.env.VITE_API_URL;
// taking the first page and converting it into cover page
const generateCover = async (file) => {
  const arrayBuffer = await file.arrayBuffer();

  const pdf = await pdfjs.getDocument({
    data: arrayBuffer,
  }).promise;

  const page = await pdf.getPage(1);

  const viewport = page.getViewport({ scale: 1 });

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  await page.render({
    canvasContext: context,
    viewport: viewport,
  }).promise;

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.8);
  });
};

export const Book = () => {
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page");

  const [search, setSearch] = useState("");
  const [books, setBooks] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(null);
  const [pageInput, setPageInput] = useState("1");
  const [activeTab, setActiveTab] = useState("highlight");
  const selectedTextRef = useRef("");
  const selectedRangeRef = useRef(null);
  const highlightAnchorRef = useRef(null);
  const [showColors, setShowColors] = useState(false);
  const [highlights, setHighlights] = useState([]);
  const [profileMenu, setProfileMenu] = useState(false);

  const [showMobileLibrary, setShowMobileLibrary] = useState(false);
  const [showMobileNotes, setShowMobileNotes] = useState(false);

  const navigate = useNavigate();
  const [showMeaning, setShowMeaning] = useState(false);
  const [meaningLoading, setMeaningLoading] = useState(false);
  const [selectedMeaningText, setSelectedMeaningText] = useState("");
  const [meanings, setMeanings] = useState([]);
  const [notes, setNotes] = useState([]);
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const token = localStorage.getItem("token");

        // No token → go to login
        if (!token) {
          navigate("/login");
          return;
        }

        const response = await fetch(`${API_URL}/api/books`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        // 🔴 Authentication failed
        if (response.status === 401) {
          console.log("❌ Token is invalid or expired");

          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("lastBookId");

          navigate("/login");
          return;
        }

        // Other backend errors
        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch books"
          );
        }

        // Safety check
        if (!Array.isArray(data)) {
          console.error(
            "❌ Expected books array but received:",
            data
          );

          setBooks([]);
          return;
        }

        setBooks(data);

        // The server decides which book is "being read", so phone and laptop agree.
        const lastBookId =
          readingNowId(data) || localStorage.getItem("lastBookId");

        const lastBook = data.find(
          (book) => book._id === lastBookId
        );

        if (lastBook) {
          localStorage.setItem("lastBookId", lastBook._id);
          setSelectedBook(lastBook);

          const page = lastBook.lastPage || 1;

          setPageNumber(page);
          setPageInput(String(page));

        } else if (data.length > 0) {

          const firstBook = data[0];

          setSelectedBook(firstBook);

          const page = firstBook.lastPage || 1;

          setPageNumber(page);
          setPageInput(String(page));

          localStorage.setItem(
            "lastBookId",
            firstBook._id
          );
          markBookOpened(firstBook._id);
        }

      } catch (error) {
        console.log("Failed to fetch books:", error);

        setBooks([]);
      }
    };

    fetchBooks();
  }, [navigate]);

  useEffect(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();

      const handleVoicesChanged = () => {
        window.speechSynthesis.getVoices();
      };

      window.speechSynthesis.addEventListener(
        "voiceschanged",
        handleVoicesChanged
      );

      return () => {
        window.speechSynthesis.removeEventListener(
          "voiceschanged",
          handleVoicesChanged
        );
      };
    }
  }, []);

  const pdfPageRef = useRef(null);
  const highlightsRef = useRef([]);
  // const restoredPageRef = useRef(null);

  useEffect(() => {
    if (!selectedBook) return;

    const savedHighlights = selectedBook.highlights || [];
    const savedNotes = selectedBook.notes || [];

    highlightsRef.current = savedHighlights;

    setHighlights(savedHighlights);
    setNotes(savedNotes);
  }, [selectedBook?._id]);



  const handleSelection = () => {
    // Give the browser a moment to finish the native text selection
    // on mobile before reading window.getSelection().
    setTimeout(() => {
      const selection = window.getSelection();

      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        return;
      }

      const text = selection.toString().trim();

      if (!text) {
        return;
      }

      const range = selection.getRangeAt(0);

      const startElement =
        range.startContainer.nodeType === Node.TEXT_NODE
          ? range.startContainer.parentElement
          : range.startContainer;

      const endElement =
        range.endContainer.nodeType === Node.TEXT_NODE
          ? range.endContainer.parentElement
          : range.endContainer;

      if (!startElement || !endElement) {
        console.log("Selection elements not found");
        return;
      }

      const textLayer = startElement.closest(".textLayer");

      if (!textLayer) {
        console.log("Text layer not found");
        return;
      }

      // Get all text before the selection
      const beforeRange = document.createRange();

      beforeRange.setStart(textLayer, 0);
      beforeRange.setEnd(
        range.startContainer,
        range.startOffset
      );

      // Get all text after the selection
      const afterRange = document.createRange();

      afterRange.setStart(
        range.endContainer,
        range.endOffset
      );

      afterRange.setEnd(
        textLayer,
        textLayer.childNodes.length
      );

      const beforeText = beforeRange.toString();
      const afterText = afterRange.toString();

      const beforeContext = beforeText.slice(-100);
      const afterContext = afterText.slice(0, 100);

      const anchor = {
        pageNumber: pageNumber,
        text: text,
        beforeContext: beforeContext,
        afterContext: afterContext,
      };

      // SAVE THE SELECTION
      selectedTextRef.current = text;
      selectedRangeRef.current = range.cloneRange();
      highlightAnchorRef.current = anchor;

      console.log("✅ MOBILE SELECTION:", text);
      console.log("✅ Range saved:", selectedRangeRef.current);
      console.log("✅ Highlight anchor:", anchor);
    }, 50);
  };

  const renderHighlightOnRange = (range, highlightId, color) => {
    if (!range || !pdfPageRef.current) return;

    const textLayer = pdfPageRef.current.querySelector(".textLayer");

    if (!textLayer) {
      console.log("Text layer not found");
      return;
    }

    const affectedNodes = [];

    const walker = document.createTreeWalker(
      textLayer,
      NodeFilter.SHOW_TEXT
    );

    let currentNode;

    while ((currentNode = walker.nextNode())) {
      if (range.intersectsNode(currentNode)) {
        affectedNodes.push(currentNode);
      }
    }

    affectedNodes.forEach((textNode) => {
      let start = 0;
      let end = textNode.length;

      const startContainer = range.startContainer;
      const endContainer = range.endContainer;

      if (textNode === startContainer) {
        start = range.startOffset;
      }

      if (textNode === endContainer) {
        end = range.endOffset;
      }

      if (start >= end) {
        return;
      }

      let selectedNode = textNode;

      // Split before selected text
      if (start > 0) {
        selectedNode = textNode.splitText(start);
      }

      // Split after selected text
      if (end - start < selectedNode.length) {
        selectedNode.splitText(end - start);
      }

      // IMPORTANT:
      // Use <mark>, NOT <span>.
      // PDF.js applies positioning CSS to .textLayer span.
      const highlight = document.createElement("mark");

      highlight.dataset.highlightId = highlightId;

      highlight.style.backgroundColor = color;
      highlight.style.color = "#000";
      highlight.style.borderRadius = "3px";
      highlight.style.padding = "1px 0";
      highlight.style.display = "inline";

      // Prevent PDF.js positioning rules from affecting it
      highlight.style.position = "static";
      highlight.style.transform = "none";

      highlight.style.boxDecorationBreak = "clone";
      highlight.style.webkitBoxDecorationBreak = "clone";

      selectedNode.parentNode.insertBefore(
        highlight,
        selectedNode
      );

      highlight.appendChild(selectedNode);
    });
  };

  const applyHighlight = async (color) => {
    if (!selectedRangeRef.current || !pdfPageRef.current) {
      console.log("No text selected");
      return;
    }

    const range = selectedRangeRef.current.cloneRange();

    // pdfPageRef should point to the *page wrapper* (position: relative),
    // the same element that contains both the canvas and .textLayer
    const pageRect = pdfPageRef.current.getBoundingClientRect();

    const rects = Array.from(range.getClientRects()).map((r) => ({
      x: ((r.left - pageRect.left) / pageRect.width) * 100,
      y: ((r.top - pageRect.top) / pageRect.height) * 100,
      w: (r.width / pageRect.width) * 100,
      h: (r.height / pageRect.height) * 100,
    }));

    const highlightData = {
      text: selectedTextRef.current,
      color,
      pageNumber,
      anchor: highlightAnchorRef.current,
      rects,
    };

    try {
      const response = await fetch(`${API_URL}/api/books/${selectedBook._id}/highlights`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(highlightData),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to save highlight");

      const savedHighlight = data.highlight; // now includes rects

      // Immediately show the highlight in the PDF
      renderHighlightOnRange(
        range,
        savedHighlight._id,
        savedHighlight.color
      );

      setHighlights((prev) => {
        const updated = [...prev, savedHighlight];
        highlightsRef.current = updated;
        return updated;
      });

      setSelectedBook((prev) => {
        if (!prev) return prev;

        return {
          ...prev,
          highlights: [
            ...(prev.highlights || []),
            savedHighlight,
          ],
        };
      });


      setBooks((prevBooks) =>
        prevBooks.map((book) =>
          book._id === selectedBook._id
            ? {
              ...book,
              highlights: [
                ...(book.highlights || []),
                savedHighlight,
              ],
            }
            : book
        )
      );
    } catch (error) {
      console.log("Failed to save highlight:", error);
    }

    setShowColors(false);
    window.getSelection()?.removeAllRanges();
    selectedRangeRef.current = null;
    selectedTextRef.current = "";
    highlightAnchorRef.current = null;
  };

  const restoreHighlights = useCallback(() => {
    if (!pdfPageRef.current) return;
    // const restoreKey = `${selectedBook._id}-${pageNumber}`;

    // if (restoredPageRef.current === restoreKey) {
    //   return;
    // }

    const textLayer = pdfPageRef.current.querySelector(".textLayer");

    if (!textLayer) {
      console.log("Text layer not ready");
      return;
    }

    const pageHighlights = highlightsRef.current.filter((highlight) => highlight.pageNumber === pageNumber);

    if (pageHighlights.length === 0) return;

    pageHighlights.forEach((savedHighlight) => {

      const existingHighlight =
        textLayer.querySelector(
          `[data-highlight-id="${savedHighlight._id}"]`
        );

      if (existingHighlight) {
        return;
      }

      const targetText = savedHighlight.text;

      const textNodes = [];

      const walker = document.createTreeWalker(textLayer, NodeFilter.SHOW_TEXT);

      let node;

      while ((node = walker.nextNode())) {
        textNodes.push(node);
      }

      /*
       * Build a normalized character map.
       *
       * Each character in normalizedText remembers
       * exactly which DOM text node + offset it came from.
       */
      let normalizedText = "";
      const charMap = [];

      let previousChar = "";

      textNodes.forEach((textNode, nodeIndex) => {
        const text = textNode.textContent;

        for (let i = 0; i < text.length; i++) {
          const char = text[i];

          if (/\s/.test(char)) {
            if (!normalizedText.endsWith(" ")) {
              normalizedText += " ";

              charMap.push({
                node: textNode,
                offset: i,
              });
            }

            continue;
          }

          /*
           * PDF.js can split text across different text nodes.
           * If the previous node ended with a normal character
           * and this node starts with a normal character,
           * preserve a space between them.
           */
          if (
            normalizedText.length > 0 &&
            previousChar &&
            !/\s/.test(previousChar) &&
            i === 0 &&
            !normalizedText.endsWith(" ")
          ) {
            normalizedText += " ";

            charMap.push({
              node: textNode,
              offset: i,
            });
          }

          normalizedText += char;

          charMap.push({
            node: textNode,
            offset: i,
          });

          previousChar = char;
        }
      });

      const normalizedTarget = targetText
        .replace(/\s+/g, " ")
        .trim();

      const normalizedBefore = (
        savedHighlight.anchor?.beforeContext || ""
      )
        .replace(/\s+/g, " ")
        .trim();

      const normalizedAfter = (
        savedHighlight.anchor?.afterContext || ""
      )
        .replace(/\s+/g, " ")
        .trim();

      normalizedText = normalizedText.trim();

      let startIndex = -1;
      let endIndex = -1;

      // --------------------------------------------------
      // Find the correct occurrence using surrounding context
      // --------------------------------------------------

      const candidates = [];

      let searchFrom = 0;

      while (true) {
        const candidateIndex = normalizedText.indexOf(
          normalizedTarget,
          searchFrom
        );

        if (candidateIndex === -1) {
          break;
        }

        const candidateBefore = normalizedText
          .slice(
            Math.max(0, candidateIndex - normalizedBefore.length),
            candidateIndex
          )
          .trim();

        const candidateAfter = normalizedText
          .slice(
            candidateIndex + normalizedTarget.length,
            candidateIndex +
            normalizedTarget.length +
            normalizedAfter.length
          )
          .trim();

        // Calculate how much of the saved context matches
        let beforeScore = 0;
        let afterScore = 0;

        if (normalizedBefore) {
          const maxBefore = Math.min(
            normalizedBefore.length,
            candidateBefore.length
          );

          for (let i = 1; i <= maxBefore; i++) {
            if (
              normalizedBefore[
              normalizedBefore.length - i
              ] === candidateBefore[
              candidateBefore.length - i
              ]
            ) {
              beforeScore++;
            } else {
              break;
            }
          }
        }

        if (normalizedAfter) {
          const maxAfter = Math.min(
            normalizedAfter.length,
            candidateAfter.length
          );

          for (let i = 0; i < maxAfter; i++) {
            if (
              normalizedAfter[i] === candidateAfter[i]
            ) {
              afterScore++;
            } else {
              break;
            }
          }
        }

        const totalScore = beforeScore + afterScore;

        candidates.push({
          index: candidateIndex,
          score: totalScore,
          beforeScore,
          afterScore,
        });

        searchFrom =
          candidateIndex +
          Math.max(1, normalizedTarget.length);
      }

      // --------------------------------------------------
      // Pick the occurrence with the strongest context match
      // --------------------------------------------------

      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score);

        const bestCandidate = candidates[0];

        startIndex = bestCandidate.index;
        endIndex =
          startIndex + normalizedTarget.length - 1;

        console.log(
          "🎯 OCCURRENCE MATCH:",
          bestCandidate
        );

        console.log(
          "📌 TOTAL OCCURRENCES:",
          candidates.length
        );
      } else {
        console.log(
          "❌ Could not find highlighted text:",
          targetText
        );
        return;
      }



      if (startIndex === -1) {
        console.log(
          "❌ Could not restore:",
          targetText
        );
        return;
      }

      const startInfo = charMap[startIndex];
      const endInfo = charMap[endIndex];

      if (!startInfo || !endInfo) {
        console.log("Could not map:", targetText);
        return;
      }

      const startNode = startInfo.node;
      const startOffset = startInfo.offset;

      const endNode = endInfo.node;
      const endOffset = endInfo.offset + 1;

      /*
       * Create the same Range that the user originally selected.
       */
      const range = document.createRange();

      range.setStart(startNode, startOffset);

      range.setEnd(endNode, endOffset);

      /*
       * IMPORTANT:
       * Don't wrap the whole multi-line Range in one span.
       *
       * Instead, split and wrap each affected text node.
       */
      const affectedNodes = [];

      const walker2 = document.createTreeWalker(textLayer, NodeFilter.SHOW_TEXT);

      let currentNode;

      while ((currentNode = walker2.nextNode())) {
        if (range.intersectsNode(currentNode)) {
          affectedNodes.push(currentNode);
        }
      }

      affectedNodes.forEach((textNode) => {
        let start = 0;
        let end = textNode.length;

        if (textNode === startNode) {
          start = startOffset;
        }

        if (textNode === endNode) {
          end = endOffset;
        }

        if (start >= end) {
          return;
        }

        let selectedNode = textNode;

        // Split before selected part
        if (start > 0) {
          selectedNode = textNode.splitText(start);
        }

        // Split after selected part
        if (end - start < selectedNode.length) {
          selectedNode.splitText(end - start);
        }

        const highlight = document.createElement("mark");

        highlight.dataset.highlightId = savedHighlight._id;

        highlight.style.backgroundColor = savedHighlight.color;
        highlight.style.color = "#000";
        highlight.style.borderRadius = "3px";
        highlight.style.padding = "1px 0";
        highlight.style.display = "inline";

        highlight.style.position = "static";
        highlight.style.transform = "none";

        highlight.style.boxDecorationBreak = "clone";
        highlight.style.webkitBoxDecorationBreak = "clone";

        selectedNode.parentNode.insertBefore(highlight, selectedNode);

        highlight.appendChild(selectedNode);
      });

      console.log("Restored:", targetText);
    });
    // restoredPageRef.current = restoreKey;
  }, [pageNumber, selectedBook]);

  // On phones, selecting text with long-press + the drag handles does not fire mouseup/touchend
  // on the page, so also watch the browser's own "selectionchange" event.
  const handleSelectionRef = useRef(null);
  handleSelectionRef.current = handleSelection;

  useEffect(() => {
    let timer = null;
    const onChange = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const sel = window.getSelection();
        const node = sel && sel.rangeCount ? sel.anchorNode : null;
        const el = node && (node.nodeType === Node.TEXT_NODE ? node.parentElement : node);
        if (el && el.closest && el.closest(".textLayer")) {
          handleSelectionRef.current?.();
        }
      }, 250);
    };
    document.addEventListener("selectionchange", onChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", onChange);
    };
  }, []);

  const speakSelectedText = () => {
    // Prefer the saved selection: on phones, tapping the Speak button can clear the live one.
    const text = (selectedTextRef.current || window.getSelection()?.toString() || "").trim();

    if (!text) {
      console.log("❌ No selected text");
      return;
    }

    const synth = window.speechSynthesis;

    if (!synth) {
      window.alert("Speech is not supported in this browser.");
      return;
    }

    const wantLang = /[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN";

    // Long text is read in short pieces: mobile engines often stop or fail on long utterances.
    const chunks = (text.replace(/\s+/g, " ").match(/[^.!?।\n]+[.!?।]?\s*/g) || [text])
      .reduce((out, part) => {
        const last = out[out.length - 1];
        if (last && (last + part).length <= 180) out[out.length - 1] = last + part;
        else out.push(part);
        return out;
      }, [])
      .map((c) => c.trim())
      .filter(Boolean);

    const pickVoice = () => {
      const voices = synth.getVoices() || [];
      const norm = (l) => (l || "").replace("_", "-").toLowerCase();
      return (
        voices.find((v) => norm(v.lang) === wantLang.toLowerCase()) ||
        voices.find((v) => norm(v.lang).startsWith(wantLang.slice(0, 2).toLowerCase())) ||
        null
      );
    };

    // attempt 0 asks for the right language/voice; if the phone has none, attempt 1 uses its default voice.
    const speakAll = (attempt) => {
      const voice = attempt === 0 ? pickVoice() : null;
      chunks.forEach((chunk, i) => {
        const u = new SpeechSynthesisUtterance(chunk);
        if (voice) {
          u.voice = voice;
          u.lang = voice.lang;
        } else if (attempt === 0) {
          u.lang = wantLang;
        }
        u.rate = 0.9;
        u.pitch = 1;
        u.volume = 1;
        if (i === 0) {
          u.onerror = (e) => {
            console.log("❌ Speech error:", e.error);
            if (attempt === 0 && e.error !== "canceled" && e.error !== "interrupted") {
              synth.cancel();
              setTimeout(() => speakAll(1), 80);
            }
          };
        }
        synth.speak(u);
      });
      // Some mobile browsers start in a paused state.
      if (synth.paused) synth.resume();
    };

    // Chrome on Android ignores speak() called right after cancel(), so wait a moment first.
    if (synth.speaking || synth.pending || synth.paused) {
      synth.cancel();
      setTimeout(() => speakAll(0), 120);
    } else {
      speakAll(0);
    }
  };

  const getMeaning = async () => {
    const text = selectedTextRef.current.trim();

    if (!text) {
      console.log("Please select some text first!");
      return;
    }

    setSelectedMeaningText(text);
    setShowMeaning(true);
    setMeaningLoading(true);
    setMeanings([]);

    try {
      const response = await fetch(`${API_URL}/api/books/meaning`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },

        body: JSON.stringify({
          text: text,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to get meaning");
      }

      setMeanings(Array.isArray(data.meanings) ? data.meanings : []);
    } catch (error) {
      console.log("Meaning error:", error);

      setMeanings([]);
    } finally {
      setMeaningLoading(false);
    }
  };

  const saveNote = async () => {
    console.log("SAVE NOTE CLICKED");
    const selectedText = selectedTextRef.current.trim();
    console.log("Selected text:", selectedText);
    console.log("Note text:", noteText);
    console.log("Page:", pageNumber);
    console.log("Anchor:", highlightAnchorRef.current);
    console.log("Book:", selectedBook?._id);

    if (!selectedText) {
      console.log("Please select some text first!");
      return;
    }

    if (!noteText.trim()) {
      console.log("Please write a note!");
      return;
    }

    const noteData = {
      text: noteText.trim(),
      selectedText: selectedText,
      pageNumber: pageNumber,
      anchor: highlightAnchorRef.current || {
        pageNumber: pageNumber,
        text: selectedText,
        beforeContext: "",
        afterContext: "",
      },
    };

    try {
      const response = await fetch(`${API_URL}/api/books/${selectedBook._id}/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(noteData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save note");
      }

      const savedNote = data.note;

      // Update notes
      setNotes((prev) => [...prev, savedNote]);

      // Update selected book
      setSelectedBook((prev) => ({
        ...prev,
        notes: [...(prev.notes || []), savedNote],
      }));

      // Update books
      setBooks((prevBooks) =>
        prevBooks.map((book) =>
          book._id === selectedBook._id
            ? {
              ...book,
              notes: [...(book.notes || []), savedNote],
            }
            : book,
        ),
      );

      // Clear everything
      setNoteText("");
      setShowNoteBox(false);

      window.getSelection()?.removeAllRanges();

      selectedRangeRef.current = null;
      selectedTextRef.current = "";
      highlightAnchorRef.current = null;

      console.log("Note saved:", savedNote);
    } catch (error) {
      console.log("Failed to save note:", error);
    }
  };

  const deleteNote = async (noteId) => {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/api/books/${selectedBook._id}/notes/${noteId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete note");
      }

      console.log(data.message);

      // Remove from notes state
      setNotes((prevNotes) => prevNotes.filter((note) => note._id !== noteId));

      // Remove from selected book
      setSelectedBook((prev) => {
        if (!prev) return prev;

        return {
          ...prev,
          notes: (prev.notes || []).filter((note) => note._id !== noteId),
        };
      });

      // Remove from books array
      setBooks((prevBooks) =>
        prevBooks.map((book) =>
          book._id === selectedBook._id
            ? {
              ...book,
              notes: (book.notes || []).filter((note) => note._id !== noteId),
            }
            : book,
        ),
      );
    } catch (error) {
      console.log("Error deleting note:", error);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);

    if (selectedBook) {
      saveTotalPages(numPages);
    }
  };
  const saveTotalPages = async (totalPages) => {
    if (!selectedBook) return;

    try {
      const response = await fetch(`${API_URL}/api/books/${selectedBook._id}/total-pages`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ totalPages }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save total pages");
      }

      setSelectedBook((prev) => (prev ? { ...prev, totalPages } : prev));

      setBooks((prevBooks) =>
        prevBooks.map((book) => (book._id === selectedBook._id ? { ...book, totalPages } : book)),
      );
    } catch (error) {
      console.log("Failed to save total pages:", error);
    }
  };

  const filterBook = books.filter((book) => {
    return book.title.toLowerCase().includes(search.toLowerCase());
  });

  const handleChange = (value) => {
    setSearch(value);
  };

  const fileInputRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";

    try {
      const coverBlob = await generateCover(file);
      const formData = new FormData();
      formData.append("pdf", file);
      formData.append("cover", coverBlob, `${file.name}.jpg`);

      console.log("PDF:", file);
      console.log("Cover:", coverBlob);

      const response = await fetch(`${API_URL}/api/books`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: formData,
      });

      const data = await response.json();

      console.log("Backend response:", data);
      const booksResponse = await fetch(`${API_URL}/api/books`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const booksData = await booksResponse.json();

      setBooks(booksData);
    } catch (error) {
      console.log("Upload failed!", error);
    }
  };


  const savePage = async (page) => {
    if (!selectedBook) return;

    try {
      const response = await fetch(
        `${API_URL}/api/books/${selectedBook._id}/page`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            pageNumber: page,
            date: localDate(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save page");
      }

      setBooks((prevBooks) =>
        prevBooks.map((book) =>
          book._id === data._id
            ? { ...book, lastPage: data.lastPage }
            : book
        )
      );

      setSelectedBook((prev) =>
        prev?._id === data._id
          ? { ...prev, lastPage: data.lastPage }
          : prev
      );
    } catch (error) {
      console.error("Failed to save page:", error);
    }
  };


  const handleFileOpen = (book) => {
    // restoredPageRef.current = null;
    setSelectedBook(book);
    localStorage.setItem("lastBookId", book._id);
    markBookOpened(book._id);
    const page = book.lastPage || 1;
    setPageNumber(page);
    setPageInput(String(page));
  };

  const goToHighlightPage = (page) => {
    // restoredPageRef.current = null;

    // Only temporarily change the displayed page
    setPageNumber(page);
    setPageInput(String(page));
  };

  const goToPage = () => {
    const page = Number(pageInput);
    // restoredPageRef.current = null;

    if (page >= 1 && page <= numPages) {
      setPageNumber(page);
      savePage(page);
    }
  };
  const prevBtn = () => {
    if (pageNumber === 1) return;
    const prevPage = pageNumber - 1;

    // restoredPageRef.current = null;

    setPageNumber(prevPage);
    setPageInput(prevPage.toString());
    savePage(prevPage);
  };

  const nextBtn = () => {
    if (pageNumber === numPages) return;

    const nextPage = pageNumber + 1;

    // restoredPageRef.current = null;

    setPageNumber(nextPage);
    setPageInput(nextPage.toString());
    savePage(nextPage);
  };

  const deleteBook = async (id) => {
    try {
      const response = await fetch(`${API_URL}/api/books/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      console.log("delete status:", response.status);
      const data = await response.json();
      console.log("Delete response", data);

      if (!response.ok) {
        throw new Error(data.message || "Error deleting book");
      }

      const index = books.findIndex((book) => book._id === id);

      const updateBooks = books.filter((book) => book._id !== id);

      setBooks(updateBooks);

      if (selectedBook?._id == id) {
        if (updateBooks.length > 0) {
          const nextBook = updateBooks[index] || updateBooks[index - 1];
          setSelectedBook(nextBook);
          setPageNumber(1);
          setPageInput("1");
        } else {
          setSelectedBook(null);
        }
      }
    } catch (error) {
      console.log(error);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("lastBookId");

    navigate("/login");
  };

  const removeHighlightFromPdf = (highlightId) => {
    if (!pdfPageRef.current) return;

    const highlightElements = pdfPageRef.current.querySelectorAll("[data-highlight-id]");

    highlightElements.forEach((element) => {
      if (element.dataset.highlightId === highlightId) {
        const parent = element.parentNode;

        while (element.firstChild) {
          parent.insertBefore(element.firstChild, element);
        }

        element.remove();
      }
    });
  };

  const handleDeleteHighlight = (highlightId) => {
    const currentBookId = selectedBook?._id;

    // Remove from highlights state
    setHighlights((prev) => {
      const updated = prev.filter(
        (highlight) => highlight._id !== highlightId
      );

      // VERY IMPORTANT:
      // Keep the ref synchronized
      highlightsRef.current = updated;

      return updated;
    });

    // Remove from books state
    setBooks((prevBooks) =>
      prevBooks.map((book) => {
        if (book._id !== currentBookId) {
          return book;
        }

        return {
          ...book,
          highlights: (book.highlights || []).filter(
            (highlight) => highlight._id !== highlightId
          ),
        };
      })
    );

    // Remove the visual highlight from the PDF
    removeHighlightFromPdf(highlightId);
  };

  const handlePdfClick = () => {
    if (showMeaning) {
      setShowMeaning(false);
    }
    setShowColors(false);
    setShowNoteBox(false);
  };

  const user = JSON.parse(localStorage.getItem("user"));
  const [showReadingDashboard, setShowReadingDashboard] = useState(false);
  const [showSelectionTools, setShowSelectionTools] = useState(true);

  // Reading time is now saved on the server (only while the tab is visible and the reader is active)
  useReadingPing(selectedBook?._id, true);

  const [zoom, setZoom] = useState(1);
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("focus", focus);
    return () => document.body.classList.remove("focus");
  }, [focus]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setFocus(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (

    <div className="h-full bg-bg font-inter text-ink overflow-hidden">
      <div className="flex h-full gap-3 md:gap-4">
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 md:gap-3 px-3 md:px-2 py-2 md:py-3">
            <Link to="/" className="shrink-0 rounded-full border border-line bg-panel px-3 py-2 text-sm text-gold" title="Back to library">← Library</Link>
            <h2 className="flex-1 min-w-0 truncate font-lora text-base md:text-lg">{selectedBook?.title || "Reader"}</h2>

            <div className="hidden md:flex items-center gap-1 h-11 rounded-full border border-line bg-panel px-2 font-inter">
              <button className="flex items-center gap-1 px-3 text-gold cursor-pointer" onClick={prevBtn}>
                <FiArrowLeft /> Prev
              </button>
              <div className="flex items-center gap-1 rounded-full bg-bg px-3 py-1 font-mono">
                <input
                  className="w-10 bg-transparent text-center outline-none"
                  type="number"
                  value={pageInput}
                  onKeyDown={(e) => { if (e.key === "Enter") goToPage(); }}
                  onChange={(e) => setPageInput(e.target.value)}
                />
                <span className="text-mute">/ {numPages}</span>
              </div>
              <button className="flex items-center gap-1 px-3 text-gold cursor-pointer" onClick={nextBtn}>
                Next <FiArrowRight />
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-line bg-panel px-1 h-11">
              <button className="h-9 w-9 rounded-full text-gold hover:bg-card" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))} title="Zoom out">A−</button>
              <button className="hidden sm:block min-w-[44px] text-xs text-mute" onClick={() => setZoom(1)} title="Reset zoom">{Math.round(zoom * 100)}%</button>
              <button className="h-9 w-9 rounded-full text-gold hover:bg-card" onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.1).toFixed(1)))} title="Zoom in">A+</button>
            </div>
            <button
              onClick={() => setFocus((f) => !f)}
              className={`h-11 shrink-0 rounded-full border px-4 text-sm font-medium ${focus ? "border-gold bg-gold text-on" : "border-line bg-panel text-gold"}`}
              title="Focus mode (Esc to exit)"
            >
              {focus ? "Exit focus ✕" : "⛶ Focus"}
            </button>
          </div>
          <div className="md:hidden flex items-center justify-center px-4 py-2 bg-bg">

            <div className="flex items-center justify-between w-full max-w-[320px] bg-panel rounded-full px-3 py-1">

              <button
                onClick={prevBtn}
                className="text-gold p-2"
              >
                <FiArrowLeft className="text-xl" />
              </button>

              <div className="flex items-center gap-1 font-mono text-sm">

                <input
                  className="w-8 text-center bg-transparent outline-none text-ink"
                  type="number"
                  value={pageInput}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      goToPage();
                    }
                  }}
                  onChange={(e) => setPageInput(e.target.value)}
                />

                <span className="text-gray-400">
                  / {numPages}
                </span>

              </div>

              <button
                onClick={nextBtn}
                className="text-gold p-2"
              >
                <FiArrowRight className="text-xl" />
              </button>

            </div>

          </div>

          {/* Mobile Highlights & Notes */}
          <div className="md:hidden px-3 py-2 bg-bg relative">

            {/* Button */}
            <button
              onClick={() => setShowMobileNotes((prev) => !prev)}
              className="w-full h-10 px-4 rounded-xl bg-panel border border-line flex items-center justify-between text-ink font-inter text-sm"
            >
              <span>Highlights & Notes</span>

              <FiChevronDown
                className={`text-gold transition-transform duration-200 ${showMobileNotes ? "rotate-180" : ""
                  }`}
              />
            </button>

            {/* Popup */}
            {showMobileNotes && (
              <div className="absolute left-3 right-3 top-full mt-2 z-[80]">

                <div className="bg-panel rounded-2xl border border-line shadow-[0_10px_35px_rgba(0,0,0,0.55)] overflow-hidden">

                  {/* Popup Header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-line">

                    <h2 className="text-ink font-lora text-base font-semibold">
                      Highlights & Notes
                    </h2>

                    <button
                      onClick={() => setShowMobileNotes(false)}
                      className="w-7 h-7 rounded-full bg-card flex items-center justify-center text-gold hover:bg-line"
                    >
                      ×
                    </button>

                  </div>

                  {/* Tabs */}
                  <div className="flex gap-2 px-3 pt-3">

                    <button
                      onClick={() => setActiveTab("highlight")}
                      className={`flex-1 py-2 rounded-lg text-xs font-inter transition ${activeTab === "highlight"
                        ? "bg-gold text-on"
                        : "bg-card text-mute"
                        }`}
                    >
                      Highlights
                    </button>

                    <button
                      onClick={() => setActiveTab("notes")}
                      className={`flex-1 py-2 rounded-lg text-xs font-inter transition ${activeTab === "notes"
                        ? "bg-gold text-on"
                        : "bg-card text-mute"
                        }`}
                    >
                      Notes
                    </button>

                  </div>

                  {/* Content */}
                  <div className="max-h-[260px] overflow-y-auto p-3 custom-scrollbar">

                    {activeTab === "highlight" ? (

                      <Highlight
                        highlights={highlights}
                        bookId={selectedBook?._id}
                        onDeleteHighlight={handleDeleteHighlight}
                        onRemoveHighlightFromPdf={removeHighlightFromPdf}
                        onGoToPage={goToHighlightPage}
                        pageNumber={pageNumber}
                      />

                    ) : (

                      <Notes
                        notes={notes}
                        onGoToPage={goToHighlightPage}
                        onDeleteNote={deleteNote}
                      />

                    )}

                  </div>

                </div>

              </div>
            )}

          </div>



          <div className="relative flex-1 overflow-y-auto flex justify-center mb-2" onMouseDown={handlePdfClick}>
            {selectedBook && (
              <PDFViewer
                pdfUrl={selectedBook.pdfUrl}
                zoom={zoom}
                focus={focus}
                pageNumber={pageNumber}
                pdfPageRef={pdfPageRef}
                onDocumentLoadSuccess={onDocumentLoadSuccess}
                onMouseUp={handleSelection}
                restoreHighlights={restoreHighlights}
              />
            )}
          </div>


          {!showReadingDashboard && !showSelectionTools && (
            <button
              onClick={() => setShowSelectionTools(true)}
              className="fixed bottom-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-card text-gold shadow-lg z-10 flex items-center justify-center hover:bg-line transition cursor-pointer"
              title="Show selection tools"
            >
              <FiChevronUp className="text-xl" />
            </button>
          )}
          {!showReadingDashboard && showSelectionTools && (
            <div className="fixed z-50 bottom-0 left-0 right-0 md:bottom-5 md:left-1/2 md:right-auto md:-translate-x-1/2 bg-panel font-inter rounded-t-[20px] md:rounded-[20px] shadow-[0_-8px_25px_rgba(0,0,0,0.35)] px-2 pt-3 pb-2 md:px-5 md:py-1 grid grid-cols-4 md:flex md:items-center md:justify-center md:gap-9 ">

              {/* Collapse button */}
              <button
                onClick={() => setShowSelectionTools(false)}
                className=" absolute -top-3 right-3 w-6 h-6 rounded-full bg-line text-gold flex items-center justify-center shadow-md cursor-pointer hover:bg-line ">
                <FiChevronDown className="text-sm" />
              </button>


              {/* Meaning */}
              <div className="relative min-w-0 flex justify-center">
                <button
                  className=" w-full flex flex-col items-center justify-center gap-1 cursor-pointer py-1 md:w-auto "
                  onClick={getMeaning}
                  onMouseDown={(e) => e.preventDefault()}
                >
                  <LuNotebookText className=" text-gold text-[22px] md:text-xl " />

                  <h2 className="text-[12px] md:text-sm text-ink">
                    Meaning
                  </h2>
                </button>

                {/* Meaning popup */}
                {showMeaning && (
                  <div className=" fixed left-3 right-3 bottom-[90px] w-auto max-h-[65vh] md:absolute md:left-1/2 md:right-auto md:bottom-full md:mb-3 md:-translate-x-1/2 md:w-80 md:max-h-72 bg-[#242424] border border-[#3A3A3A] rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.45)] z-[100] overflow-hidden ">

                    <div className="flex items-center justify-between px-4 py-3 border-b border-line">
                      <h3 className="text-gold text-base font-semibold">
                        Meaning
                      </h3>

                      <button
                        onClick={() => setShowMeaning(false)}
                        className="text-gray-500 hover:text-ink text-lg cursor-pointer"
                      >
                        ×
                      </button>
                    </div>

                    <div className="px-4 py-3 overflow-y-auto max-h-60 custom-scrollbar">

                      <div className="mb-4">
                        <span className="inline-block px-2.5 py-1 rounded-md bg-card border border-line text-ink text-sm font-medium">
                          {selectedMeaningText}
                        </span>
                      </div>

                      {meaningLoading ? (
                        <div className="flex items-center gap-2 text-gray-400 text-sm py-3">
                          <span className="animate-pulse">
                            Finding meaning...
                          </span>
                        </div>
                      ) : meanings.length === 0 ? (
                        <p className="text-gray-400 text-sm">
                          Meaning not found.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {meanings.map((item, index) => (
                            <div
                              key={index}
                              className="border-l-2 border-gold pl-3"
                            >
                              <p className="text-gold text-xs font-medium italic mb-1">
                                {item.partOfSpeech}
                              </p>

                              <p className="text-ink text-sm leading-relaxed">
                                {item.definition}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                    </div>
                  </div>
                )}
              </div>


              {/* Highlight */}
              <div className="relative min-w-0 flex justify-center">
                <button
                  className="
          w-full
          flex flex-col items-center justify-center
          gap-1
          cursor-pointer
          py-1
          md:w-auto
        "
                  onClick={(e) => {
                    e.preventDefault();

                    if (!selectedRangeRef.current) {
                      console.log("please select some text!");
                      return;
                    }

                    setShowColors(true);
                  }}
                >
                  <PiHighlighterCircleBold
                    className="text-gold text-[22px] md:text-xl"
                  />

                  <h2 className="text-[12px] md:text-sm text-ink">
                    Highlight
                  </h2>
                </button>

                {/* Highlight colors */}
                {showColors && (
                  <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 bg-panel border border-line p-2 rounded-xl flex gap-2 shadow-lg z-50">
                    {HIGHLIGHT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        title={c.label}
                        aria-label={`Highlight as ${c.label}`}
                        className="w-8 h-8 rounded-full cursor-pointer border-2 border-white/70"
                        style={{ background: c.hex }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => applyHighlight(c.hex)}
                      />
                    ))}
                  </div>
                )}
              </div>


              {/* Notes */}
              <div className="relative min-w-0 flex justify-center">
                <button
                  className="
          w-full
          flex flex-col items-center justify-center
          gap-1
          cursor-pointer
          py-1
          md:w-auto
        "
                  onClick={() => {
                    if (!selectedRangeRef.current) {
                      console.log("Please select some text first!");
                      return;
                    }

                    setShowNoteBox(true);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                >
                  <PiNotePencilBold
                    className="text-gold text-[22px] md:text-xl"
                  />

                  <h2 className="text-[12px] md:text-sm text-ink">
                    Notes
                  </h2>
                </button>

                {/* Note popup */}
                {showNoteBox && (
                  <div className=" fixed left-3 right-3 bottom-[90px] w-auto max-h-[65vh] md:absolute md:left-1/2 md:right-auto md:bottom-full md:mb-3 md:-translate-x-1/2 md:w-80 bg-[#242424] border border-[#3A3A3A] rounded-xl shadow-lg z-[100] p-4 ">

                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-gold font-semibold">
                        Add Note
                      </h3>

                      <button
                        onClick={() => setShowNoteBox(false)}
                        className="text-gray-500 hover:text-ink text-lg cursor-pointer"
                      >
                        ×
                      </button>
                    </div>

                    <div className="mb-3">
                      <p className="text-xs text-gray-400 mb-1">
                        Selected text
                      </p>

                      <p className="text-sm text-ink bg-card border border-line rounded-lg p-2">
                        {selectedTextRef.current}
                      </p>
                    </div>

                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Write your note..."
                      className="w-full h-24 resize-none bg-card border border-line rounded-lg p-2 text-sm text-ink outline-none focus:border-gold"
                    />

                    <button
                      onClick={saveNote}
                      className="w-full mt-3 py-2 rounded-lg bg-gold text-on font-medium cursor-pointer hover:opacity-90"
                    >
                      Save Note
                    </button>

                  </div>
                )}
              </div>


              {/* Speak */}
              <div className="relative min-w-0 flex justify-center">
                <button
                  type="button"
                  className="
          w-full
          flex flex-col items-center justify-center
          gap-1
          cursor-pointer
          py-1
          md:w-auto
        "
                  onClick={speakSelectedText}
                  onMouseDown={(e) => e.preventDefault()}
                >
                  <MdOutlineRecordVoiceOver
                    className="text-gold text-[22px] md:text-xl"
                  />

                  <h2 className="text-[12px] md:text-sm text-ink">
                    Speak
                  </h2>
                </button>
              </div>

            </div>
          )}
        </main>

        <aside data-notes className="hidden md:block w-80 shrink-0 my-3 mr-3 rounded-[20px] border border-line bg-panel overflow-hidden">
          <div className="flex flex-col m-5 gap-6">
            <h1 className="text-lg font-lora font-semibold">Highlights & Notes</h1>
            <div className="flex gap-2">
              {[["highlight", "🖍️ Highlights", highlights.length], ["notes", "📝 Notes", notes.length]].map(([key, label, count]) => (
                <button
                  key={key}
                  className={`flex-1 px-3 py-2 rounded-full cursor-pointer font-inter text-sm ${activeTab === key ? "bg-gold text-on font-semibold" : "bg-card text-gold"}`}
                  onClick={() => setActiveTab(key)}
                >
                  {label} {count}
                </button>
              ))}
            </div>

            {activeTab == "highlight" ? (
              <Highlight
                highlights={highlights}
                bookId={selectedBook?._id}
                onDeleteHighlight={handleDeleteHighlight}
                onRemoveHighlightFromPdf={removeHighlightFromPdf}
                onGoToPage={goToHighlightPage}
                pageNumber={pageNumber}
              />
            ) : (
              <Notes notes={notes} onGoToPage={goToHighlightPage} onDeleteNote={deleteNote} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Book;