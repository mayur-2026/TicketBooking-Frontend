import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCodeImgProps {
  token: string;
  label: string;
  invalidated?: boolean | undefined;
}

export function QrCodeImage({ token, label, invalidated = false }: QrCodeImgProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(token, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#111827",
        light: "#ffffff",
      },
    }).then((url) => {
      if (active) setDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-xl border bg-white p-2 ${
        invalidated ? "opacity-40 grayscale" : ""
      }`}
    >
      {dataUrl ? (
        <img src={dataUrl} alt={`QR code for ${label}`} className="h-32 w-32 object-contain" />
      ) : (
        <div className="flex h-32 w-32 items-center justify-center text-xs text-muted-foreground">
          Generating QR...
        </div>
      )}
    </div>
  );
}
