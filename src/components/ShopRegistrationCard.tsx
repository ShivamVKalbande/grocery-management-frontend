import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { registrationLink } from '../features/shops/registrationLink';
import { Button } from './ui/Button';

/**
 * The shop's registration link and QR code, with copy / download / print. Used by the shop owner
 * (My shop) and the platform admin (shop page). Everything is generated in the browser; nothing is uploaded.
 */
export function ShopRegistrationCard({ shopName, shopCode }: { shopName: string; shopCode: string }) {
  const link = registrationLink(shopCode);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(link, { width: 480, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1f1d1a', light: '#ffffff' } })
      .then((url) => !cancelled && setQr(url))
      .catch(() => !cancelled && setQr(null));
    return () => {
      cancelled = true;
    };
  }, [link]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied');
    } catch {
      toast.error('Couldn’t copy. Select the link and copy it by hand.');
    }
  };

  const printPoster = () => {
    if (!qr) return;
    const w = window.open('', '_blank', 'width=600,height=800');
    if (!w) {
      toast.error('Allow pop-ups for this site to print the poster.');
      return;
    }
    // Built with DOM methods (not an HTML string) so a shop name can never be interpreted as markup.
    const doc = w.document;
    doc.title = `${shopName} – register`;
    const style = doc.createElement('style');
    style.textContent =
      'body{font-family:system-ui,sans-serif;text-align:center;padding:40px;color:#1f1d1a}h1{font-size:34px;margin:0 0 8px}p{font-size:18px;margin:6px 0}img{width:340px;height:340px;margin:24px auto;display:block}.code{font-size:22px;letter-spacing:2px;font-weight:600}';
    doc.head.appendChild(style);
    const h1 = doc.createElement('h1');
    h1.textContent = shopName;
    const p1 = doc.createElement('p');
    p1.textContent = 'Scan to register and order from us';
    const img = doc.createElement('img');
    img.src = qr;
    img.alt = 'Registration QR code';
    const p2 = doc.createElement('p');
    p2.textContent = 'Or open the app and enter shop code';
    const code = doc.createElement('p');
    code.className = 'code';
    code.textContent = shopCode;
    doc.body.append(h1, p1, img, p2, code);
    img.onload = () => {
      w.focus();
      w.print();
    };
  };

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <div className="h-44 w-44 shrink-0 border border-ink/15 bg-white p-1 rounded-panel">
        {qr ? <img src={qr} alt={`QR code to register with ${shopName}`} className="h-full w-full" /> : <div className="h-full w-full animate-pulse bg-paper-dim" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-soft">Shop code</p>
        <p className="num text-xl font-medium tracking-wider">{shopCode}</p>
        <p className="mt-3 text-sm text-ink-soft">Registration link</p>
        <p className="num break-all text-sm">{link}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={copy}>
            Copy link
          </Button>
          {qr && (
            <a
              href={qr}
              download={`${shopCode}-register-qr.png`}
              className="inline-flex items-center justify-center border border-ink/30 px-5 py-2.5 font-medium hover:border-ink rounded-panel"
            >
              Download QR
            </a>
          )}
          <Button variant="outline" onClick={printPoster} disabled={!qr}>
            Print poster
          </Button>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Anyone who registers through this link or code becomes a customer of {shopName} only. The link uses this website’s address, so share it from the
          live site, not from a test copy.
        </p>
      </div>
    </div>
  );
}
