import { useState } from 'react';
import { Button } from './ui/Button';

export interface IssuedTempPassword {
  tempPassword: string;
  tempPasswordExpiresAt: string;
}

/** Indian mobile → the number wa.me wants (country code, digits only). */
const whatsappNumber = (mobile: string) => {
  const digits = mobile.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
};

/**
 * Shown once, right after a temporary password is made. It is never shown again (only its hash is kept),
 * so the person who made it hands it over now: read it out, copy it, or send it on WhatsApp.
 */
export function TempPasswordCard({ name, mobile, issued, appName = 'the shop app' }: { name: string | null; mobile: string; issued: IssuedTempPassword; appName?: string }) {
  const [copied, setCopied] = useState(false);
  const expires = new Date(issued.tempPasswordExpiresAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const message =
    `Hello${name ? ` ${name}` : ''}, your sign-in for ${appName}:\n` +
    `Mobile: ${mobile}\nTemporary password: ${issued.tempPassword}\n` +
    `Sign in at ${window.location.origin}/login and choose your own password. This temporary password works until ${expires}.`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issued.tempPassword);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="border border-leaf/40 bg-leaf-tint p-5 rounded-panel" role="status" aria-label="Temporary password">
      <p className="text-sm text-ink-soft">
        Temporary password for <span className="font-medium text-ink">{name ?? mobile}</span> ({mobile})
      </p>
      <p className="num mt-2 select-all text-3xl font-medium tracking-[0.2em]" data-testid="temp-password">
        {issued.tempPassword}
      </p>
      <p className="mt-2 text-sm text-ink-soft">
        Works until {expires}. On first sign-in they choose their own password. <span className="font-medium text-ink">It won’t be shown again</span> —
        give it to them now.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" variant="outline" onClick={copy}>
          {copied ? 'Copied' : 'Copy password'}
        </Button>
        <a
          href={`https://wa.me/${whatsappNumber(mobile)}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center border border-leaf-deep px-4 py-2 text-sm font-medium text-leaf-deep hover:bg-leaf/10 rounded-control"
        >
          Send on WhatsApp
        </a>
      </div>
    </div>
  );
}
