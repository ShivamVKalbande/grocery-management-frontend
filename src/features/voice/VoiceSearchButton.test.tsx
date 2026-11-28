import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { catalogApi } from '../catalog/catalogApi';
import { VoiceSearchButton } from './VoiceSearchButton';

vi.mock('../catalog/catalogApi', () => ({ catalogApi: { voiceSearch: vi.fn() } }));

// A stand-in for the browser's speech engine: records the language and "hears" what the test says.
let lastRec: { lang: string; onresult: ((e: unknown) => void) | null; onend: (() => void) | null } | null = null;
class FakeRecognition {
  lang = '';
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: unknown) => void) | null = null;
  onerror = null;
  onend: (() => void) | null = null;
  start() {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    lastRec = this;
  }
  stop() {
    this.onend?.();
  }
}
const hear = (text: string) => {
  lastRec!.onresult!({ results: [[{ transcript: text }]] });
  lastRec!.onend?.();
};

beforeEach(() => {
  (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition = FakeRecognition;
  localStorage.clear();
  vi.mocked(catalogApi.voiceSearch).mockResolvedValue({ query: 'साखर', data: [], total: 0, page: 1, limit: 10 } as never);
});
afterEach(() => {
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  lastRec = null;
});

describe('voice search on shop screens', () => {
  it('listens in the chosen language and fills the search with the product name', async () => {
    const onTerm = vi.fn();
    render(<VoiceSearchButton onTerm={onTerm} />);
    await userEvent.selectOptions(screen.getByLabelText('Language for voice search'), 'mr-IN');
    await userEvent.click(screen.getByRole('button', { name: 'Search by voice' }));
    expect(lastRec!.lang).toBe('mr-IN');
    hear('मला साखर दाखवा');
    await waitFor(() => expect(onTerm).toHaveBeenCalledWith('साखर'));
    expect(catalogApi.voiceSearch).toHaveBeenCalledWith('मला साखर दाखवा');
    expect(localStorage.getItem('voiceSearchLang')).toBe('mr-IN'); // remembered on this device
  });

  it('is not shown where the browser cannot listen', () => {
    delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    render(<VoiceSearchButton onTerm={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Search by voice' })).toBeNull();
  });
});
