import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEARCH_DELAY_MS, SearchBar } from './SearchBar';

vi.mock('../../../features/catalog/catalogApi', () => ({ catalogApi: { voiceSearch: vi.fn() } }));

let lastLang = '';
class FakeRecognition {
  lang = '';
  interimResults = false;
  maxAlternatives = 1;
  onresult = null;
  onerror = null;
  onend = null;
  start() {
    lastLang = this.lang;
  }
  stop() {}
}

beforeEach(() => {
  localStorage.clear();
  (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition = FakeRecognition;
});

describe('voice search language', () => {
  it('listens in the chosen language and remembers the choice', async () => {
    const { unmount } = render(<SearchBar onSearch={() => {}} />);
    await userEvent.selectOptions(screen.getByLabelText('Language for voice search'), 'mr-IN');
    expect(screen.getByRole("button", { name: "Search by voice" }).getAttribute("title")).toMatch(/मला साखर दाखवा/);
    await userEvent.click(screen.getByRole('button', { name: 'Search by voice' }));
    expect(lastLang).toBe('mr-IN');
    unmount();
    render(<SearchBar onSearch={() => {}} />);
    expect((screen.getByLabelText('Language for voice search') as HTMLSelectElement).value).toBe('mr-IN');
  });

  it('typed searches in any language go straight through', async () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('Search products'), 'चीनी{enter}');
    expect(onSearch).toHaveBeenCalledWith('चीनी');
  });
});

describe('search as you type', () => {
  afterEach(() => vi.useRealTimers());

  it('searches once, a moment after typing stops — not on every letter, and not on first load', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.type(screen.getByLabelText('Search products'), 'sugar');
    expect(onSearch).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(SEARCH_DELAY_MS + 50));
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('sugar');
  });

  it('Enter searches at once, without running the same search again after the pause', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.type(screen.getByLabelText('Search products'), 'rice{enter}');
    expect(onSearch).toHaveBeenCalledWith('rice');
    await act(() => vi.advanceTimersByTimeAsync(SEARCH_DELAY_MS + 50));
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('× clears the box and shows everything again', async () => {
    const onSearch = vi.fn();
    render(<SearchBar initial="dal" onSearch={onSearch} />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect((screen.getByLabelText('Search products') as HTMLInputElement).value).toBe('');
    expect(onSearch).toHaveBeenCalledWith('');
  });
});
