import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrCodeCard({
  url,
  roomCode,
  code,
  size = 220,
  imgClassName = 'w-44 h-44 sm:w-48 sm:h-48',
  className = '',
}) {
  const [dataUrl, setDataUrl] = useState('');
  const [hasError, setHasError] = useState(false);

  const resolvedCode = roomCode || code || '';
  const altText = resolvedCode
    ? `Código QR para unirse a la sala ${resolvedCode}`
    : 'Código QR para unirse a la sala';

  useEffect(() => {
    let cancelled = false;

    if (!url) {
      setDataUrl('');
      setHasError(false);
      return undefined;
    }

    setHasError(false);
    QRCode.toDataURL(url, {
      width: size,
      margin: 2,
      color: {
        dark: '#0D110E',
        light: '#F5F1E6',
      },
    })
      .then((generatedUrl) => {
        if (!cancelled) {
          setDataUrl(generatedUrl);
          setHasError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDataUrl('');
          setHasError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [url, size]);

  return (
    <div
      className={`inline-flex flex-col items-center justify-center rounded-2xl bg-[#F5F1E6] border border-[rgba(236,231,218,0.20)] p-3 ${className}`}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={altText}
          width={size}
          height={size}
          className={`${imgClassName} block rounded-lg select-none`}
        />
      ) : (
        <div
          className={`${imgClassName} rounded-lg flex items-center justify-center text-center px-3 text-xs font-semibold text-[#12100B]`}
          role={hasError ? 'alert' : 'status'}
        >
          {hasError ? 'No se pudo generar el código QR.' : 'Generando QR...'}
        </div>
      )}
    </div>
  );
}
