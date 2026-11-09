"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Crop,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  Check,
  Upload,
  RefreshCw,
  Image as ImageIcon,
  Sparkles,
  Maximize2,
  Sliders,
  Move,
  Info,
} from "lucide-react";

export interface PhotoCropperModalProps {
  isOpen: boolean;
  imageSrc: string; // File URL or base64 data
  target: "logo" | "header" | "footer" | "full";
  title?: string;
  onClose: () => void;
  onCropComplete?: (croppedBlob: Blob, croppedDataUrl: string) => Promise<void> | void;
  onApply?: (croppedBlob: Blob, croppedDataUrl: string) => Promise<void> | void;
}

interface AspectRatioOption {
  label: string;
  ratio: number | null; // width / height; null for free
  description: string;
  recommendedFor?: string;
}

export function PhotoCropperModal({
  isOpen,
  imageSrc,
  target,
  title,
  onClose,
  onCropComplete,
  onApply,
}: PhotoCropperModalProps) {
  // Preset Aspect Ratios per target
  const aspectRatios: AspectRatioOption[] = React.useMemo(() => {
    if (target === "logo") {
      return [
        { label: "1:1 Square", ratio: 1, description: "Standard ISO Logo (500x500)", recommendedFor: "logo" },
        { label: "Circle Mask", ratio: 1, description: "Circular Corporate Emblem", recommendedFor: "seal" },
        { label: "4:3 Classic", ratio: 4 / 3, description: "Classic Landscape Logo" },
        { label: "Free Crop", ratio: null, description: "Custom Dimensions" },
      ];
    }
    if (target === "header") {
      return [
        { label: "6:1 Standard Banner", ratio: 6 / 1, description: "ISO Letterhead Header (1200x200)", recommendedFor: "header" },
        { label: "5:1 Medium Header", ratio: 5 / 1, description: "Standard Corporate Banner (1200x240)" },
        { label: "8:1 Slim Banner", ratio: 8 / 1, description: "Slim Compact Header (1600x200)" },
        { label: "4:1 Deep Header", ratio: 4 / 1, description: "Deep Letterhead with Extra Space (1200x300)" },
        { label: "Free Crop", ratio: null, description: "Custom Aspect Ratio" },
      ];
    }
    if (target === "footer") {
      return [
        { label: "8:1 Standard Ribbon", ratio: 8 / 1, description: "Fluid Wave Ribbon (1600x200)", recommendedFor: "footer" },
        { label: "10:1 Slim Footer", ratio: 10 / 1, description: "Compact Footer Contacts (1500x150)" },
        { label: "6:1 Deep Footer", ratio: 6 / 1, description: "Detailed 3-Column Footer (1200x200)" },
        { label: "Free Crop", ratio: null, description: "Custom Dimensions" },
      ];
    }
    // Full stationery
    return [
      { label: "A4 Portrait (1:1.414)", ratio: 1 / 1.414, description: "Standard ISO 216 Paper", recommendedFor: "full" },
      { label: "Letter (1:1.294)", ratio: 8.5 / 11, description: "US Letter Format" },
      { label: "Free Crop", ratio: null, description: "Custom Bounds" },
    ];
  }, [target]);

  const [selectedRatio, setSelectedRatio] = useState<number | null>(
    aspectRatios[0].ratio
  );
  const [isCircleMask, setIsCircleMask] = useState(target === "logo" && aspectRatios[0].label.includes("Circle"));
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentImageSrc, setCurrentImageSrc] = useState(imageSrc);
  const [imageMeta, setImageMeta] = useState<{ width: number; height: number } | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update image source if prop changes
  useEffect(() => {
    setCurrentImageSrc(imageSrc);
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setPan({ x: 0, y: 0 });
  }, [imageSrc]);

  // Load image object
  useEffect(() => {
    if (!currentImageSrc) return;
    let isCancelled = false;
    const img = new Image();

    // IMPORTANT: Never set crossOrigin for blob:, data:, or relative URLs.
    // Setting crossOrigin on a blob: URI triggers CORS violation in Chromium and WebKit!
    if (
      currentImageSrc.startsWith("http://") ||
      currentImageSrc.startsWith("https://")
    ) {
      try {
        const urlObj = new URL(currentImageSrc);
        if (typeof window !== "undefined" && urlObj.origin !== window.location.origin) {
          img.crossOrigin = "anonymous";
        }
      } catch {
        // ignore
      }
    }

    img.onload = () => {
      if (isCancelled) return;
      imageRef.current = img;
      setImageMeta({ width: img.naturalWidth || 800, height: img.naturalHeight || 600 });
      setPan({ x: 0, y: 0 });
    };

    img.onerror = (err) => {
      if (isCancelled) return;
      console.warn("Primary image load failed in PhotoCropperModal, retrying:", err);
      // Fallback: try without crossOrigin
      if (img.crossOrigin) {
        const retryImg = new Image();
        retryImg.onload = () => {
          if (isCancelled) return;
          imageRef.current = retryImg;
          setImageMeta({ width: retryImg.naturalWidth || 800, height: retryImg.naturalHeight || 600 });
          setPan({ x: 0, y: 0 });
        };
        retryImg.src = currentImageSrc;
      }
    };

    img.src = currentImageSrc;

    return () => {
      isCancelled = true;
    };
  }, [currentImageSrc]);

  // Reset transforms
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setPan({ x: 0, y: 0 });
  };

  // Change Image from File Picker
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCurrentImageSrc(url);
    handleReset();
  };

  // Dragging to Pan Image
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return;
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    },
    [isDragging, dragStart]
  );

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((prev) => Math.min(4, Math.max(0.3, prev + delta)));
  };

  // Calculate Crop Box Geometry inside the container
  const getCropBoxGeometry = useCallback(() => {
    const container = containerRef.current;
    if (!container) return { width: 400, height: 200, left: 0, top: 0 };

    const cW = container.clientWidth;
    const cH = container.clientHeight;
    const padding = 32;

    const maxW = cW - padding * 2;
    const maxH = cH - padding * 2;

    let boxW = maxW;
    let boxH = maxH;

    if (selectedRatio) {
      if (maxW / maxH > selectedRatio) {
        boxH = maxH;
        boxW = boxH * selectedRatio;
      } else {
        boxW = maxW;
        boxH = boxW / selectedRatio;
      }
    } else {
      // Free aspect defaults to 75% of container
      boxW = maxW * 0.85;
      boxH = maxH * 0.7;
    }

    const left = (cW - boxW) / 2;
    const top = (cH - boxH) / 2;

    return { width: boxW, height: boxH, left, top };
  }, [selectedRatio]);

  // Generate cropped output blob and data URL via HTML5 canvas
  const generateCroppedCanvas = useCallback((): { blob: Promise<Blob>; dataUrl: string } | null => {
    const img = imageRef.current;
    const container = containerRef.current;
    if (!img || !container) return null;

    const cropBox = getCropBoxGeometry();

    // Determine target canvas resolution for high-DPI output
    let outputW = 1200;
    if (target === "logo") outputW = 800;
    else if (target === "header") outputW = 1600;
    else if (target === "footer") outputW = 1600;
    else outputW = 1800;

    const outputH = selectedRatio ? Math.round(outputW / selectedRatio) : Math.round(outputW * (cropBox.height / cropBox.width));

    const canvas = document.createElement("canvas");
    canvas.width = outputW;
    canvas.height = outputH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Ratio scale factor from container cropbox to actual canvas
    const scaleFactor = outputW / cropBox.width;

    ctx.save();

    // If circle mask requested for logo
    if (isCircleMask && target === "logo") {
      ctx.beginPath();
      ctx.arc(outputW / 2, outputH / 2, Math.min(outputW, outputH) / 2, 0, Math.PI * 2);
      ctx.clip();
    }

    // Apply translations & rotation
    ctx.translate(outputW / 2, outputH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, 1);

    // Apply pan offset
    const scaledPanX = pan.x * scaleFactor;
    const scaledPanY = pan.y * scaleFactor;

    // Calculate base image scale so that 100% zoom fits container nicely
    const baseFitScale = Math.min(cropBox.width / img.naturalWidth, cropBox.height / img.naturalHeight) * 1.35;
    const effectiveScale = baseFitScale * zoom * scaleFactor;

    const drawW = img.naturalWidth * effectiveScale;
    const drawH = img.naturalHeight * effectiveScale;

    ctx.drawImage(
      img,
      -drawW / 2 + scaledPanX * (flipH ? -1 : 1),
      -drawH / 2 + scaledPanY,
      drawW,
      drawH
    );

    ctx.restore();

    const dataUrl = canvas.toDataURL("image/png");

    const blobPromise = new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas toBlob failed"));
      }, "image/png");
    });

    return { blob: blobPromise, dataUrl };
  }, [getCropBoxGeometry, target, selectedRatio, isCircleMask, rotation, flipH, pan, zoom]);

  // Update live preview when controls change
  useEffect(() => {
    if (!isOpen || !imageMeta) return;
    const timer = setTimeout(() => {
      try {
        const res = generateCroppedCanvas();
        if (res) {
          setPreviewDataUrl(res.dataUrl);
        }
      } catch {
        // Ignore during transient states
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [isOpen, imageMeta, generateCroppedCanvas]);

  // Handle final crop submission
  const handleApplyCrop = async () => {
    setIsProcessing(true);
    try {
      const res = generateCroppedCanvas();
      if (!res) throw new Error("Could not compute crop canvas.");

      const blob = await res.blob;
      const callback = onCropComplete || onApply;
      if (callback) {
        await callback(blob, res.dataUrl);
      }
      onClose();
    } catch (err: any) {
      console.error("Crop error:", err);
      alert(err.message || "Failed to process crop.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  const cropBox = getCropBoxGeometry();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-slate-900 text-white rounded-2xl max-w-5xl w-full border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/30 text-blue-400 border border-blue-500/40 rounded-xl">
              <Crop className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-sm text-white tracking-wide">
                  {title || (target === "logo" ? "Company Logo & Seal Cropper" : target === "header" ? "Header Banner Studio Cropper" : "Footer Wave Ribbon Cropper")}
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {target.toUpperCase()} MODE
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Drag to position image, use zoom slider, rotate, and choose optimal aspect ratio for official print documents.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 cursor-pointer transition-colors"
              title="Pick a different image from your device"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Choose Photo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.png,.jpg,.jpeg,.webp,.svg,.gif,.bmp,.tiff,.tif,.ico,.avif,.jfif"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Aspect Ratio Toolbar */}
        <div className="px-5 py-2.5 bg-slate-950/40 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 font-semibold mr-1 text-[11px]">Aspect Ratio:</span>
            {aspectRatios.map((opt, i) => {
              const active = selectedRatio === opt.ratio && (!opt.label.includes("Circle") || isCircleMask);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSelectedRatio(opt.ratio);
                    setIsCircleMask(opt.label.includes("Circle"));
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? "bg-blue-600 text-white shadow-sm border border-blue-400"
                      : "bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700"
                  }`}
                >
                  {opt.label}
                  {opt.recommendedFor && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 font-mono">
                      ★ Rec
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
            <span>Dimensions:</span>
            <span className="text-emerald-400 font-bold">
              {Math.round(cropBox.width)} × {Math.round(cropBox.height)} px
            </span>
          </div>
        </div>

        {/* Main Work Area: Viewport + Live Mini-Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-[380px] max-h-[550px] overflow-hidden">
          {/* Cropper Viewport (8 cols) */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className={`lg:col-span-8 relative bg-slate-950 flex items-center justify-center overflow-hidden select-none cursor-${
              isDragging ? "grabbing" : "grab"
            } p-4`}
            style={{
              backgroundImage:
                "radial-gradient(circle, #1e293b 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          >
            {/* The Image inside the viewport */}
            {currentImageSrc && (
              <div
                className="absolute pointer-events-none transition-transform duration-75"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${
                    flipH ? -zoom : zoom
                  }, ${zoom})`,
                  transformOrigin: "center center",
                }}
              >
                <img
                  src={currentImageSrc}
                  alt="Cropping Target"
                  className="max-w-none select-none pointer-events-none shadow-2xl"
                  style={{
                    maxHeight: "420px",
                  }}
                  draggable={false}
                />
              </div>
            )}

            {/* Dark Mask Overlay with Cut-Out Hole for the Crop Box */}
            <div className="absolute inset-0 pointer-events-none">
              <svg className="w-full h-full">
                <defs>
                  <mask id="crop-mask">
                    <rect width="100%" height="100%" fill="white" />
                    {isCircleMask && target === "logo" ? (
                      <circle
                        cx={cropBox.left + cropBox.width / 2}
                        cy={cropBox.top + cropBox.height / 2}
                        r={Math.min(cropBox.width, cropBox.height) / 2}
                        fill="black"
                      />
                    ) : (
                      <rect
                        x={cropBox.left}
                        y={cropBox.top}
                        width={cropBox.width}
                        height={cropBox.height}
                        rx={target === "logo" ? 8 : 4}
                        fill="black"
                      />
                    )}
                  </mask>
                </defs>
                <rect
                  width="100%"
                  height="100%"
                  fill="rgba(2, 6, 23, 0.72)"
                  mask="url(#crop-mask)"
                />
              </svg>
            </div>

            {/* Bounding Crop Box Border & Guidelines */}
            <div
              className={`absolute pointer-events-none border-2 border-blue-400 shadow-[0_0_0_1px_rgba(255,255,255,0.2),0_0_20px_rgba(59,130,246,0.3)] ${
                isCircleMask && target === "logo" ? "rounded-full" : "rounded-md"
              }`}
              style={{
                width: `${cropBox.width}px`,
                height: `${cropBox.height}px`,
                left: `${cropBox.left}px`,
                top: `${cropBox.top}px`,
              }}
            >
              {/* Rule of Thirds Grid Lines */}
              <div className="w-full h-full grid grid-cols-3 grid-rows-3 opacity-30 pointer-events-none">
                <div className="border-r border-b border-white" />
                <div className="border-r border-b border-white" />
                <div className="border-b border-white" />
                <div className="border-r border-b border-white" />
                <div className="border-r border-b border-white" />
                <div className="border-b border-white" />
                <div className="border-r border-white" />
                <div className="border-r border-white" />
                <div />
              </div>

              {/* Corner Accent Markers */}
              <div className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-amber-400" />
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-amber-400" />
              <div className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-amber-400" />
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-amber-400" />

              {/* Center Crosshair */}
              <div className="absolute inset-0 flex items-center justify-center opacity-40">
                <div className="w-3 h-0.5 bg-white" />
                <div className="h-3 w-0.5 bg-white -ml-1.5" />
              </div>
            </div>

            {/* Hover Drag Hint */}
            <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-xs px-2.5 py-1 rounded text-[10px] text-slate-300 border border-slate-700/60 flex items-center gap-1.5 pointer-events-none">
              <Move className="w-3 h-3 text-blue-400" />
              <span>Click &amp; drag to position • Scroll wheel to zoom</span>
            </div>
          </div>

          {/* Right Column: Controls & Live Output Preview (4 cols) */}
          <div className="lg:col-span-4 bg-slate-900/90 border-l border-slate-800 p-4 flex flex-col justify-between space-y-4 overflow-y-auto text-xs">
            {/* Live Real-Time Mini-Preview Card */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Real-Time Crop Output Preview:
              </span>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col items-center justify-center min-h-[140px]">
                {previewDataUrl ? (
                  <div className="w-full flex items-center justify-center">
                    <img
                      src={previewDataUrl}
                      alt="Crop Result Preview"
                      className={`max-h-28 max-w-full object-contain shadow-lg ${
                        isCircleMask && target === "logo" ? "rounded-full" : "rounded-md"
                      }`}
                    />
                  </div>
                ) : (
                  <span className="text-slate-500 text-xs">Generating preview...</span>
                )}
                <span className="text-[10px] text-slate-500 font-mono mt-2">
                  High-DPI Ready • Alpha Transparency Preserved
                </span>
              </div>
            </div>

            {/* Transform Controls */}
            <div className="space-y-3 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Adjust Scale &amp; Orientation
              </span>

              {/* Zoom Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span className="flex items-center gap-1">
                    <ZoomIn className="w-3 h-3 text-blue-400" /> Zoom Level
                  </span>
                  <span className="font-mono font-bold text-blue-400">{Math.round(zoom * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.3, z - 0.1))}
                    className="p-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-300"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min="0.3"
                    max="3.5"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3.5, z + 0.1))}
                    className="p-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-300"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Rotate & Flip Buttons */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-semibold text-slate-300 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  title="Rotate 90 degrees counter-clockwise"
                >
                  <RotateCcw className="w-3 h-3" /> -90°
                </button>

                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-semibold text-slate-300 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  title="Rotate 90 degrees clockwise"
                >
                  <RotateCw className="w-3 h-3" /> +90°
                </button>

                <button
                  type="button"
                  onClick={() => setFlipH((f) => !f)}
                  className={`py-1.5 px-2 rounded text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    flipH ? "bg-blue-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                  }`}
                  title="Flip horizontally"
                >
                  <FlipHorizontal className="w-3 h-3" /> Flip
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-semibold text-slate-300 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  title="Reset zoom, rotation, and position"
                >
                  <RefreshCw className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>

            {/* Quick Tips */}
            <div className="p-2.5 bg-blue-950/40 rounded-xl border border-blue-900/60 text-[11px] text-blue-300 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 text-blue-400 mt-0.5" />
              <span>
                {target === "logo"
                  ? "Square 1:1 or Circle crop ensures sharp rendering on stamps, headers, and certificates."
                  : target === "header"
                  ? "6:1 banner ratio fits perfectly across official letterheads, payment certificates, and contracts."
                  : "8:1 ribbon provides an elegant, uninterrupted fluid wave footer for all enterprise forms."}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white rounded-xl border border-slate-700 hover:bg-slate-800 cursor-pointer transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleApplyCrop}
              disabled={isProcessing}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-lg cursor-pointer flex items-center gap-2 transition-all active:scale-98 disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing &amp; Uploading...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>Crop &amp; Apply to Letterhead (ቁረጥና ተግብር)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
