import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ProductNames } from '../../components/ProductNames';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal, ModalFooter } from '../../components/ui/Modal';
import { masterApi, type MasterImportResult, type MasterItem, type MasterStatus } from '../../features/master/masterApi';
import { MasterItemModal } from '../../features/master/MasterItemModal';
import { apiErrorMessage } from '../../services/apiClient';

type Tab = 'PENDING' | 'ALL';

/**
 * Platform admin: the master product list every shop picks from. Shop suggestions wait here for approval (the
 * suggesting shop can already sell them). Approve, reject with a reason the shop sees, or — for a duplicate —
 * merge it into the existing item. Changes to names reach every shop that uses the item.
 */
export default function AdminMasterPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('PENDING');
  const [q, setQ] = useState('');
  const query = useDeferredValue(q.trim());
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ item?: MasterItem; sizeOf?: MasterItem } | null>(null);
  const [rejecting, setRejecting] = useState<MasterItem | null>(null);
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const status: MasterStatus | undefined = tab === 'PENDING' ? 'PENDING' : undefined;
  const { data, isLoading } = useQuery({
    queryKey: ['master', 'admin', { status, query, page }],
    queryFn: () => masterApi.adminList({ status, q: query || undefined, page, limit: 50 }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['master'] });

  const act = async (m: MasterItem, fn: () => Promise<unknown>, done: string) => {
    setBusy(m.id);
    try {
      await fn();
      toast.success(done);
      await refresh();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold">Master product list</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">Product details every shop can pick from. Shops add their own prices and stock.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setImporting(true)}>
            Import CSV
          </Button>
          <Button onClick={() => setEditing({})}>Add item</Button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-6">
        <div role="tablist" className="flex gap-1">
          {(['PENDING', 'ALL'] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
              className={`rounded-control px-4 py-2 text-sm font-medium ${tab === t ? 'bg-ink text-paper' : 'border border-ink/20 hover:border-ink/60'}`}
            >
              {t === 'PENDING' ? `Waiting for approval${data?.waitingForApproval ? ` (${data.waitingForApproval})` : ''}` : 'All items'}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Find"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Find by name, brand, size"
          className="field w-72"
        />
      </div>

      <div className="mt-5 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {isLoading && <p className="px-4 py-6 text-center text-ink-soft">Loading…</p>}
        {!isLoading && data?.data.length === 0 && (
          <p className="px-4 py-6 text-center text-ink-soft">{tab === 'PENDING' ? 'Nothing waiting. Shops’ suggestions appear here.' : 'No items yet. Add some, or import a CSV.'}</p>
        )}
        {data?.data.map((m) => (
          <div key={m.id} className={`flex flex-wrap items-start gap-x-6 gap-y-2 px-4 py-3 ${m.sizeOf ? 'pl-10' : ''}`}>
            <div className="min-w-56 flex-1">
              <ProductNames name={m.sizeOf ? `↳ ${m.name}` : m.name} size={m.sizeLabel} nameMr={m.sizeOf ? null : m.nameMr} nameHi={m.sizeOf ? null : m.nameHi} />
              <p className="text-xs text-ink-soft">
                {[m.brand, m.categoryName, m.unit].filter(Boolean).join(' · ')}
                {m.createdByShop ? ` · suggested by ${m.createdByShop.name}` : ''}
                {m.usedByShops ? ` · in ${m.usedByShops} ${m.usedByShops === 1 ? 'shop' : 'shops'}` : ''}
              </p>
              {m.similar && m.similar.length > 0 && (
                <div className="mt-2 border-l-2 border-turmeric pl-3 text-sm">
                  <p className="text-turmeric-deep">Already in the list with this name:</p>
                  {m.similar.map((s) => (
                    <div key={s.id} className="flex items-center gap-3">
                      <span>
                        {s.name} {s.sizeLabel && <span className="text-ink-soft">{s.sizeLabel}</span>}
                      </span>
                      <button
                        className="link"
                        disabled={busy === m.id}
                        onClick={() => act(m, () => masterApi.merge(m.id, s.id), `Merged into ${s.name}${s.sizeLabel ? ` ${s.sizeLabel}` : ''}`)}
                      >
                        Same item — merge into this
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {m.status === 'REJECTED' && <p className="mt-1 text-sm text-brick">Not approved: {m.rejectReason}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {m.status === 'PENDING' && <Badge tone="turmeric">Waiting</Badge>}
              {m.status === 'REJECTED' && <Badge tone="brick">Rejected</Badge>}
              {m.status !== 'APPROVED' && (
                <>
                  <Button variant="pen" disabled={busy === m.id} onClick={() => act(m, () => masterApi.approve(m.id), `${m.name} approved — every shop can pick it now`)}>
                    Approve
                  </Button>
                  {m.status === 'PENDING' && (
                    <Button variant="outline" disabled={busy === m.id} onClick={() => setRejecting(m)}>
                      Reject
                    </Button>
                  )}
                </>
              )}
              <button className="text-sm link" onClick={() => setEditing({ item: m })}>
                Edit
              </button>
              {m.status === 'APPROVED' && !m.sizeOf && m.sizeLabel && (
                <button className="text-sm text-ink-soft underline underline-offset-2 hover:text-ink" onClick={() => setEditing({ sizeOf: m })}>
                  + Size
                </button>
              )}
              {!m.usedByShops && (
                <button
                  className="text-sm text-ink-soft underline underline-offset-2 hover:text-brick"
                  onClick={() => {
                    if (confirm(`Remove ${m.name}${m.sizeLabel ? ` ${m.sizeLabel}` : ''} from the master list?`)) act(m, () => masterApi.remove(m.id), 'Removed');
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {data && data.totalPages > 1 && (
        <div className="mt-3 flex items-center gap-4 text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="underline disabled:opacity-40">
            ← Previous
          </button>
          <span className="text-ink-soft">
            Page {page} of {data.totalPages}
          </span>
          <button disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="underline disabled:opacity-40">
            Next →
          </button>
        </div>
      )}

      {editing && (
        <MasterItemModal
          title={editing.item ? `Edit — ${editing.item.name}` : editing.sizeOf ? `Add a size — ${editing.sizeOf.name}` : 'Add item'}
          item={editing.item}
          sizeOf={editing.sizeOf}
          intro={editing.item?.usedByShops ? `In ${editing.item.usedByShops} shop(s): they get these changes straight away.` : undefined}
          submitLabel={editing.item ? 'Save' : 'Add'}
          onSubmit={async (input) => {
            if (editing.item) await masterApi.adminUpdate(editing.item.id, input);
            else await masterApi.adminCreate(input);
            setEditing(null);
            toast.success('Saved');
            await refresh();
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {rejecting && <RejectModal item={rejecting} onClose={() => setRejecting(null)} onDone={refresh} />}
      {importing && <ImportModal onClose={() => setImporting(false)} onDone={refresh} />}
    </div>
  );
}

function RejectModal({ item, onClose, onDone }: { item: MasterItem; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  return (
    <Modal title={`Reject — ${item.name}`} onClose={onClose} accent="turmeric">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-ink-soft">Why? The shop sees this and can fix it.</span>
        <input
          aria-label="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Please add the pack size"
          className="field"
        />
      </label>
      <ModalFooter>
        <Button
          variant="ink"
          loading={saving}
          disabled={!reason.trim()}
          onClick={async () => {
            setSaving(true);
            try {
              await masterApi.reject(item.id, reason.trim());
              toast.success('Rejected — the shop will see why');
              onDone();
              onClose();
            } catch (err) {
              toast.error(apiErrorMessage(err));
            } finally {
              setSaving(false);
            }
          }}
        >
          Reject
        </Button>
      </ModalFooter>
    </Modal>
  );
}

function ImportModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [csv, setCsv] = useState('');
  const [result, setResult] = useState<MasterImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (apply: boolean) => {
    setBusy(true);
    try {
      const r = await masterApi.importCsv(csv, apply);
      setResult(r);
      if (r.applied) {
        toast.success(`${r.summary.create} items added`);
        onDone();
      }
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const template = async () => {
    const text = await masterApi.templateCsv();
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'master-products-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Modal title="Import master list from CSV" onClose={onClose} accent="pen" size="xl">
      <p className="text-sm text-ink-soft">
        Columns: name, size, name_marathi, name_hindi, brand, category, unit, other_words, description. Rows with the same name become sizes of one item. Items already in
        the list are skipped. Nothing is saved until you press Import.{' '}
        <button className="link" onClick={template}>
          Download the template
        </button>
      </p>
      <input
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV file"
        className="mt-4 text-sm"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) {
            setCsv(await f.text());
            setResult(null);
          }
        }}
      />
      {result && (
        <div className="mt-4 text-sm">
          {result.error ? (
            <p className="text-brick">{result.error}</p>
          ) : (
            <p className="font-medium">
              {result.applied ? 'Imported: ' : 'Check: '}
              {result.summary.create} new · {result.summary.skip} already there · {result.summary.errors} with problems
            </p>
          )}
          {result.rows.filter((r) => r.action === 'ERROR').length > 0 && (
            <ul className="mt-2 max-h-48 overflow-y-auto border border-brick/30 bg-brick-tint/40 p-2 rounded-panel">
              {result.rows
                .filter((r) => r.action === 'ERROR')
                .map((r) => (
                  <li key={r.line}>
                    Line {r.line} ({r.name || 'no name'}): {r.errors.join('; ')}
                  </li>
                ))}
            </ul>
          )}
        </div>
      )}
      <ModalFooter>
        <Button variant="outline" disabled={!csv || busy} onClick={() => run(false)}>
          Check file
        </Button>
        <Button variant="pen" disabled={!csv || busy || !result || result.applied || result.summary.errors > 0 || result.summary.create === 0} onClick={() => run(true)}>
          Import {result && !result.applied ? result.summary.create : ''}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
