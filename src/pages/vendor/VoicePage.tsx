import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/Button';
import { voiceApi } from '../../features/voice/voiceApi';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';
import { apiErrorMessage } from '../../services/apiClient';

type Outcome =
  | { kind: 'answer'; message: string }
  | { kind: 'confirm'; preview: string; token: string }
  | { kind: 'done'; preview: string }
  | { kind: 'error'; message: string };

const EXAMPLES = [
  'Add Tata Salt, one kilogram, purchase price 24 rupees, selling price 30 rupees, stock 50',
  'Add 20 kg sugar to stock',
  'Remove 500 grams sugar because it is damaged',
  'How much sugar do we have?',
  'Change sugar price to 52',
];

/**
 * Speak or type a command. Nothing changes until you press Confirm: the server only returns a preview for
 * anything that edits data, and the change happens on the separate confirm call. Speech-to-text runs in the
 * browser (Chrome/Edge); only the resulting text is sent. Typing always works.
 */
export default function VoicePage() {
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const command = useMutation({
    mutationFn: voiceApi.command,
    onSuccess: (r) => setOutcome(r.requiresConfirmation ? { kind: 'confirm', preview: r.preview, token: r.confirmationToken } : { kind: 'answer', message: r.message }),
    onError: (err) => setOutcome({ kind: 'error', message: apiErrorMessage(err) }),
  });

  const confirm = useMutation({
    mutationFn: (v: { token: string; preview: string }) => voiceApi.confirm(v.token),
    onSuccess: (_r, v) => {
      for (const key of ['products', 'inventory', 'categories', 'reports']) queryClient.invalidateQueries({ queryKey: [key] });
      toast.success('Done');
      setOutcome({ kind: 'done', preview: v.preview });
      setText('');
    },
    onError: (err) => setOutcome({ kind: 'error', message: apiErrorMessage(err) }),
  });

  const send = (value: string) => {
    const t = value.trim();
    if (!t) return;
    setOutcome(null);
    command.mutate(t);
  };

  const { supported, listening, start, stop } = useVoiceSearch(
    (transcript) => {
      setText(transcript);
      send(transcript);
    },
    (message) => toast.error(message)
  );

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-4xl font-bold">Voice commands</h1>
      <p className="mt-2 text-ink-soft">Say or type a command. You'll see exactly what will happen and must confirm before anything changes.</p>

      <form
        className="mt-6 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <div className="flex-1">
          <label htmlFor="voice-text" className="text-sm font-medium text-ink-soft">
            Command
          </label>
          <input
            id="voice-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Add 20 kilograms sugar to stock"
            className="field field-lg w-full"
          />
        </div>
        {supported && (
          <button
            type="button"
            onClick={listening ? stop : start}
            aria-pressed={listening}
            className={`h-11 rounded-control border px-3 text-sm font-medium ${listening ? 'border-brick bg-brick-tint text-brick' : 'border-ink/25 hover:border-ink/60'}`}
          >
            {listening ? 'Listening…' : 'Speak'}
          </button>
        )}
        <Button type="submit" variant="pen" className="h-11" loading={command.isPending}>
          Send
        </Button>
      </form>

      <div aria-live="polite" className="mt-6">
        {outcome?.kind === 'answer' && <p className="border border-leaf/40 bg-leaf-tint px-4 py-3 rounded-panel">{outcome.message}</p>}

        {outcome?.kind === 'confirm' && (
          <div className="border border-turmeric/50 bg-turmeric-tint px-4 py-4 rounded-panel">
            <p className="text-sm text-ink-soft">Please confirm:</p>
            <p className="mt-1 text-lg font-medium">{outcome.preview}</p>
            <div className="mt-4 flex gap-3">
              <Button variant="pen" loading={confirm.isPending} onClick={() => confirm.mutate({ token: outcome.token, preview: outcome.preview })}>
                Confirm
              </Button>
              <Button variant="outline" onClick={() => setOutcome(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {outcome?.kind === 'done' && <p className="border border-leaf/40 bg-leaf-tint px-4 py-3 rounded-panel">Done: {outcome.preview}</p>}
        {outcome?.kind === 'error' && <p className="border border-brick/40 bg-brick-tint px-4 py-3 text-brick rounded-panel">{outcome.message}</p>}
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold">Things you can say</h2>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {EXAMPLES.map((ex) => (
          <li key={ex}>
            <button className="text-left link" onClick={() => setText(ex)}>
              {ex}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-ink-soft">Say the number and unit first, like “20 kg sugar”. The product name must match one you've already added. Grams and kilograms (and ml and litres) are converted to the product's own unit for you, and the confirmation shows the exact amount that will be saved. English only for now. If the mic button isn't shown, your browser doesn't support speech recognition — typing works the same.</p>
    </div>
  );
}
