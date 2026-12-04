"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ImageUp } from "lucide-react";
import { Button } from "@/components/shadcn/ui/button";
import { Spinner } from "@/components/shadcn/ui/spinner";
import { useScanPayContext } from "@/components/features/scan-pay/context";
import { decodeQrFromFile, getQrDecoder } from "@/components/features/scan-pay/hooks/qrDecoder";
import { isIosHomeScreenApp } from "@/components/features/scan-pay/utils";

/** capture: không mở camera trong web, chụp bằng camera của máy qua ô chọn file (không hỏi quyền) */
type CameraStatus = "starting" | "scanning" | "denied" | "unavailable" | "capture";

/** Quét mỗi 250ms: đủ nhanh mà không nóng máy */
const SCAN_INTERVAL_MS = 250;

const CAMERA_MESSAGES: Record<Exclude<CameraStatus, "scanning">, string> = {
    capture: "Bấm để chụp mã QR bằng camera của máy",
    starting: "Đang mở camera…",
    denied: "Chưa có quyền dùng camera. Cho phép camera trong cài đặt trình duyệt, hoặc chọn ảnh QR.",
    unavailable: "Không mở được camera trên thiết bị này. Hãy chọn ảnh QR.",
};

/**
 * Bước 1: quét VietQR bằng camera sau, hoặc chọn ảnh QR (ảnh chụp màn hình, ảnh gửi qua Zalo).
 * Web app ngoài màn hình chính iOS: mặc định chụp bằng camera của máy (`<input capture>`) để
 * không bị hỏi quyền camera mỗi lần mở app; vẫn bấm "Quét trực tiếp" được. Ảnh chụp không lưu
 * vào thư viện ảnh, chỉ giải mã trên máy.
 */
export default function QrScanner() {
    const { handleDetected } = useScanPayContext();
    const videoRef = useRef<HTMLVideoElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const captureInputRef = useRef<HTMLInputElement>(null);
    const [status, setStatus] = useState<CameraStatus>("starting");
    const [error, setError] = useState<string | null>(null);
    const [isReadingFile, setIsReadingFile] = useState(false);
    /** Người dùng chọn quét trực tiếp dù đang ở web app iOS */
    const [forceLive, setForceLive] = useState(false);

    useEffect(() => {
        let stopped = false;
        let stream: MediaStream | null = null;
        let timer: ReturnType<typeof setTimeout> | undefined;
        // Cùng một mã sai thì không báo lại mỗi lần quét
        let lastRejected = "";

        const scanLoop = async () => {
            const video = videoRef.current;
            if (stopped || !video) return;
            try {
                if (video.readyState >= video.HAVE_CURRENT_DATA) {
                    const decode = await getQrDecoder();
                    const text = await decode(video, video.videoWidth, video.videoHeight);
                    if (stopped) return;
                    if (text && text !== lastRejected) {
                        const message = handleDetected(text);
                        if (!message) return; // Hợp lệ: chuyển sang bước xác nhận, component bị gỡ
                        lastRejected = text;
                        setError(message);
                    }
                }
            } catch {
                // Khung hình lỗi (camera vừa tắt...) thì thử lại lượt sau
            }
            timer = setTimeout(scanLoop, SCAN_INTERVAL_MS);
        };

        const start = async () => {
            if (!forceLive && isIosHomeScreenApp()) {
                setStatus("capture");
                return;
            }
            setStatus("starting");
            if (!navigator.mediaDevices?.getUserMedia) {
                setStatus("unavailable");
                return;
            }
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: "environment" } },
                    audio: false,
                });
            } catch (cameraError) {
                if (stopped) return;
                const name = (cameraError as { name?: string })?.name;
                setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
                return;
            }
            if (stopped) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }
            const video = videoRef.current;
            if (!video) return;
            video.srcObject = stream;
            await video.play().catch(() => undefined);
            setStatus("scanning");
            void scanLoop();
        };

        void start();
        return () => {
            stopped = true;
            clearTimeout(timer);
            stream?.getTracks().forEach((track) => track.stop());
        };
    }, [handleDetected, forceLive]);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        setIsReadingFile(true);
        setError(null);
        try {
            const text = await decodeQrFromFile(file);
            if (!text) {
                setError("Không tìm thấy mã QR trong ảnh. Thử cắt ảnh sát mã QR hơn.");
                return;
            }
            const message = handleDetected(text);
            if (message) setError(message);
        } catch {
            setError("Không đọc được ảnh này");
        } finally {
            setIsReadingFile(false);
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-md flex-col gap-4">
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-black">
                <video
                    ref={videoRef}
                    className="size-full object-cover"
                    playsInline
                    muted
                    aria-label="Khung quét mã QR"
                />
                {status === "capture" ? (
                    <button
                        type="button"
                        className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-white/85"
                        onClick={() => captureInputRef.current?.click()}
                        disabled={isReadingFile}
                    >
                        {isReadingFile ? <Spinner /> : <Camera className="size-10" />}
                        <span>{isReadingFile ? "Đang đọc mã QR…" : CAMERA_MESSAGES.capture}</span>
                    </button>
                ) : status === "scanning" ? (
                    // Khung ngắm: vùng giữa sáng, viền ngoài tối
                    <div className="pointer-events-none absolute inset-[15%] rounded-lg border-2 border-white/80 shadow-[0_0_0_100vmax_rgb(0_0_0/0.35)]" />
                ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-white/85">
                        {status === "starting" ? <Spinner /> : <CameraOff className="size-8" />}
                        <p>{CAMERA_MESSAGES[status]}</p>
                    </div>
                )}
            </div>

            {error ? (
                <p role="alert" className="rounded-md border border-warn/40 bg-warn-soft px-3 py-2 text-sm text-warn">
                    {error}
                </p>
            ) : (
                <p className="text-center text-sm text-muted-foreground">
                    {status === "capture"
                        ? "Chụp rõ mã VietQR chuyển khoản. Mã có sẵn số tiền thì không cần nhập lại."
                        : "Đưa mã VietQR chuyển khoản vào khung. Mã có sẵn số tiền thì không cần nhập lại."}
                </p>
            )}

            <input
                ref={captureInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
            />
            {status === "capture" ? (
                <Button size="lg" onClick={() => captureInputRef.current?.click()} disabled={isReadingFile}>
                    {isReadingFile ? <Spinner data-icon="inline-start" /> : <Camera data-icon="inline-start" />}
                    Chụp mã QR
                </Button>
            ) : null}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
            />
            <Button
                variant="outline"
                size="lg"
                onClick={() => fileInputRef.current?.click()}
                disabled={isReadingFile}
            >
                {isReadingFile ? <Spinner data-icon="inline-start" /> : <ImageUp data-icon="inline-start" />}
                Chọn ảnh QR
            </Button>
            {status === "capture" ? (
                <Button variant="ghost" size="sm" onClick={() => setForceLive(true)}>
                    Quét trực tiếp (sẽ hỏi quyền camera)
                </Button>
            ) : null}
        </div>
    );
}
