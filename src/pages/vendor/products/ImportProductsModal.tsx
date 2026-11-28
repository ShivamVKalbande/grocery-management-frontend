import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal, ModalFooter } from '../../../components/ui/Modal';
import { looksMangled, saveBlob, type ImportResult } from '../../../features/products/importTypes';
import { productsApi } from '../../../features/products/productsApi';
import { apiErrorMessage } from '../../../services/apiClient';

const ACTION: Record<string, { label: string; tone: 'leaf' | 'turmeric' | 'brick' | 'neutral' }> = {
  CREATE: { label: 'New', tone: 'leaf' },
  UPDATE: { label: 'Update', tone: 'turmeric' },
  UNCHANGED: { label: 'No change', tone: 'neutral' },
  ERROR: { label: 'Problem', tone: 'brick' },
};

/**
 * Add or update many products from a spreadsheet: pick a CSV file → see what will happen, row by row → import.
 * Nothing is saved until "Import", and not at all while any row has a problem.
 */
export function ImportProductsModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [fileName, setFileName] = useState('');
  const [csv, setCsv] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [onlyProblems, setOnlyProblems] = useState(false);

  const check = async (text: string) => {
    setBusy(true);
    try {
      setResult(await productsApi.importCsv(text, false));
    } catch (err) {
      toast.error(apiErrorMessage(err));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1_000_000) {
      toast.error('That file is over 1 MB. Split it into smaller files (up to 2,000 products each).');
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setCsv(text);
    setOnlyProblems(false);
    if (looksMangled(text)) toast.error('Some Hindi/Marathi letters look broken. In Excel use Save As → "CSV UTF-8", then pick the file again.', { duration: 9000 });
    await check(text);
  };

  const apply = async () => {
    setBusy(true);
    try {
      const done = await productsApi.importCsv(csv, true);
      setResult(done);
      if (done.applied) {
        toast.success(`Imported: ${done.summary.create} new, ${done.summary.update} updated`);
        queryClient.invalidateQueries({ queryKey: ['products'] });
        queryClient.invalidateQueries({ queryKey: ['categories'] });
        queryClient.invalidateQueries({ queryKey: ['inventory'] });
        onClose();
      }
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const download = async (template: boolean) => {
    try {
      saveBlob(await productsApi.exportCsv(template), template ? 'products-template.csv' : `products-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const s = result?.summary;
  const rows = result?.rows.filter((r) => !onlyProblems || r.action === 'ERROR' || r.warnings.length) ?? [];
  const changes = s ? s.create + s.update : 0;

  return (
    <Modal title="Import products from a spreadsheet" onClose={onClose} size="xl">
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>
          Start from{' '}
          <button type="button" className="link" onClick={() => download(true)}>
            the empty template
          </button>
          ,{' '}
          <a className="link" href="/samples/sample-grocery-products.csv" download>
            68 sample grocery products
          </a>
          , or{' '}
          <button type="button" className="link" onClick={() => download(false)}>
            your current products
          </button>
          .
        </li>
        <li>Fill it in with Excel or Google Sheets. In Excel, save with <span className="font-medium">Save As → CSV UTF-8</span> so Marathi and Hindi names stay readable.</li>
        <li>Pick the file below. You’ll see what will change before anything is saved.</li>
      </ol>
      <p className="mt-2 text-xs text-ink-soft">
        A product whose code already exists is updated (only the filled-in cells). Stock of existing products is never changed here: use Inventory. Missing categories are created.
      </p>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-ink/25 px-4 py-6 text-center hover:border-pen rounded-control">
        <span className="font-medium">{fileName ? `Chosen: ${fileName}` : 'Choose a CSV file'}</span>
        <span className="text-xs text-ink-soft">.csv, up to 2,000 products</span>
        <input type="file" accept=".csv,text/csv" aria-label="CSV file to import" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>

      {busy && !result && <p className="mt-4 text-sm text-ink-soft">Checking the file…</p>}

      {result && result.headerErrors.length > 0 && (
        <div className="mt-4 border border-brick/30 bg-brick-tint px-4 py-3 text-sm text-brick rounded-panel">
          {result.headerErrors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}

      {s && result.headerErrors.length === 0 && (
        <div className="mt-5">
          <div className="flex flex-wrap gap-2 text-sm" aria-label="Import summary">
            <Badge tone="leaf">{s.create} new</Badge>
            <Badge tone="turmeric">{s.update} to update</Badge>
            <Badge tone="neutral">{s.unchanged} unchanged</Badge>
            {s.errors > 0 && <Badge tone="brick">{s.errors} with problems</Badge>}
            {s.newCategories.length > 0 && <span className="text-ink-soft">New categories: {s.newCategories.join(', ')}</span>}
          </div>
          {s.errors > 0 && (
            <p className="mt-3 text-sm text-brick">Fix the rows marked “Problem” in your file and pick it again. Nothing is imported until every row is fine.</p>
          )}

          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} />
            Show only rows with problems or notes
          </label>

          <div className="mt-2 max-h-80 overflow-auto border border-ink/15 rounded-panel">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-paper-dim">
                <tr>
                  <th className="px-3 py-2 font-medium">Line</th>
                  <th className="px-3 py-2 font-medium">Product</th>
                  <th className="px-3 py-2 font-medium">What happens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {rows.map((r) => (
                  <tr key={r.line} className={r.action === 'ERROR' ? 'bg-brick-tint/50' : ''}>
                    <td className="num px-3 py-2 align-top text-ink-soft">{r.line}</td>
                    <td className="px-3 py-2 align-top">
                      <div className="font-medium">{r.name || '—'}</div>
                      <div className="num text-xs text-ink-soft">{r.productCode || 'no code'}</div>
                    </td>
                    <td className="px-3 py-2 align-top">
                      <Badge tone={ACTION[r.action].tone}>{ACTION[r.action].label}</Badge>
                      {r.action === 'UPDATE' && <span className="ml-2 text-xs text-ink-soft">{r.changes.join(', ')}</span>}
                      {r.errors.map((e) => (
                        <div key={e} className="mt-1 text-brick">
                          {e}
                        </div>
                      ))}
                      {r.warnings.map((w) => (
                        <div key={w} className="mt-1 text-xs text-turmeric-deep">
                          {w}
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-4 text-center text-ink-soft">
                      Nothing to show.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ModalFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="pen" loading={busy && !!result} disabled={!result?.ok || changes === 0} onClick={apply}>
          {changes > 0 ? `Import ${changes} product${changes === 1 ? '' : 's'}` : 'Nothing to import'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
