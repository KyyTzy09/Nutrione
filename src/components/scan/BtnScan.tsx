"use client";

import {
  Image as ImageIcon,
  Camera,
  Loader2,
  Upload,
  RefreshCw,
  VideoOff,
} from "lucide-react";
import {
  useRef,
  ChangeEvent,
  DragEvent,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useCreateFoodScan } from "@/hooks/ScanHook";
import { FoodScanDto } from "@/common/dto/foodscanDto";

type ScanMode = "upload" | "camera";

export default function BtnScan() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<ScanMode>("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [error, setError] = useState<string | null>(null);

  const { mutate: foodScanMutation, isPending } = useCreateFoodScan(setError);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (facing: "environment" | "user") => {
      stopCamera();
      setCameraError(null);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError(
          "Browser tidak mendukung akses kamera langsung. Gunakan mode Upload Foto."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch {
        setCameraError(
          "Izin kamera ditolak atau kamera tidak ditemukan. Pastikan izin kamera aktif di browser."
        );
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (mode === "camera") {
      void startCamera(facingMode);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [mode, facingMode, startCamera, stopCamera]);

  const submitFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar (JPG, PNG, atau WebP).");
      return;
    }
    setError(null);
    const dto: FoodScanDto = { image: file };
    foodScanMutation(dto);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    submitFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraReady || isPending) return;

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Gagal mengambil gambar dari kamera.");
          return;
        }
        const file = new File([blob], `nutriscan-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        stopCamera();
        submitFile(file);
      },
      "image/jpeg",
      0.9
    );
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isPending) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isPending) return;
    submitFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Mode Switcher: Upload Foto vs Kamera Langsung */}
      <div className="inline-flex w-fit items-center gap-1 rounded-2xl bg-[#F6F6F3] p-1 border border-border/70">
        <button
          type="button"
          onClick={() => setMode("upload")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
            mode === "upload"
              ? "bg-[#FFE766] text-[#141413] shadow-xs"
              : "text-muted-foreground hover:text-[#141413]"
          }`}
        >
          <Upload className="h-4 w-4" strokeWidth={2.3} />
          Upload
        </button>

        <button
          type="button"
          onClick={() => setMode("camera")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
            mode === "camera"
              ? "bg-[#141413] text-[#FFE766] shadow-xs"
              : "text-muted-foreground hover:text-[#141413]"
          }`}
        >
          <Camera className="h-4 w-4" strokeWidth={2.3} />
          Kamera
        </button>
      </div>

      {/* MODE 1: UPLOAD / DRAG & DROP */}
      {mode === "upload" ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !isPending && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isPending) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`group flex flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed px-6 py-10 sm:py-12 text-center transition-all cursor-pointer select-none ${
            isDragging
              ? "border-[#141413] bg-[#FFE766]"
              : "border-[#D6D2C8] dark:border-[#42424E] bg-[#F8F7F3] dark:bg-[#2A2A31] hover:border-[#141413]/50 dark:hover:border-[#FFE766]/50 hover:bg-[#F3F2EC] dark:hover:bg-[#32323B]"
          } ${isPending ? "opacity-70 pointer-events-none" : ""}`}
        >
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3 ${
              isDragging
                ? "bg-[#141413] text-[#FFE766]"
                : "bg-[#FFE766] text-[#141413]"
            }`}
          >
            {isPending ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : (
              <Upload className="h-7 w-7" strokeWidth={2.3} />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-base sm:text-lg font-extrabold text-[#141413]">
              {isPending
                ? "Mengunggah & menganalisis makanan..."
                : isDragging
                ? "Lepaskan foto di sini untuk scan"
                : "Tarik & lepas foto makanan ke sini"}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground">
              atau klik untuk memilih gambar (JPG, PNG, WebP) · foto dari atas
              agar porsi terbaca akurat
            </p>
          </div>

          <span className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#141413] px-6 text-sm font-bold text-white shadow-xs">
            <ImageIcon className="h-4 w-4 text-[#FFE766]" strokeWidth={2.2} />
            Pilih Foto Makanan
          </span>
        </div>
      ) : (
        /* MODE 2: LIVE CAMERA VIEWFINDER */
        <div className="space-y-3">
          <div className="relative aspect-[16/10] sm:aspect-[16/9] max-h-[380px] w-full overflow-hidden rounded-3xl bg-[#141413] border border-border">
            {cameraError ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#FFE766]">
                  <VideoOff className="h-6 w-6" />
                </span>
                <p className="max-w-sm text-sm font-semibold text-white/90">
                  {cameraError}
                </p>
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  className="rounded-xl bg-[#FFE766] px-4 py-2 text-xs font-extrabold text-[#141413] hover:bg-[#F5D63D] cursor-pointer"
                >
                  Coba Akses Lagi
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
                {/* NutriOne Viewfinder Corner Brackets */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-5"
                >
                  <span className="absolute top-0 left-0 h-7 w-7 border-t-[3px] border-l-[3px] border-[#FFE766] rounded-tl-xl" />
                  <span className="absolute top-0 right-0 h-7 w-7 border-t-[3px] border-r-[3px] border-[#FFE766] rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 h-7 w-7 border-b-[3px] border-l-[3px] border-[#FFE766] rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 h-7 w-7 border-b-[3px] border-r-[3px] border-[#FFE766] rounded-br-xl" />
                </div>

                {!cameraReady && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#141413]/75 text-white gap-2 text-sm font-semibold">
                    <Loader2 className="h-5 w-5 animate-spin text-[#FFE766]" />
                    Menyalakan kamera...
                  </div>
                )}
              </>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          {!cameraError && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setFacingMode((m) =>
                    m === "environment" ? "user" : "environment"
                  )
                }
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#ECECE8] hover:bg-[#E2E2DC] px-4 text-xs font-bold text-[#141413] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span className="hidden sm:inline">Ganti Kamera</span>
                <span className="sm:hidden">Putar</span>
              </button>

              <button
                type="button"
                disabled={!cameraReady || isPending}
                onClick={handleCapturePhoto}
                className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] px-5 sm:px-6 text-sm font-extrabold text-[#141413] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="hidden sm:inline">Menganalisis...</span>
                    <span className="sm:hidden">Proses...</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" strokeWidth={2.4} />
                    <span className="hidden sm:inline">Ambil Foto & Scan</span>
                    <span className="sm:hidden">Scan</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {error && (
        <p className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]">
          {error}
        </p>
      )}
    </div>
  );
}
