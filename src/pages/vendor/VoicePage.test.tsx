import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { voiceApi } from '../../features/voice/voiceApi';
import VoicePage from './VoicePage';

vi.mock('../../features/voice/voiceApi', () => ({ voiceApi: { command: vi.fn(), confirm: vi.fn() } }));
const command = vi.mocked(voiceApi.command);
const confirm = vi.mocked(voiceApi.confirm);

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <VoicePage />
    </QueryClientProvider>
  );
const send = async (text: string) => {
  await userEvent.type(screen.getByLabelText('Command'), text);
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
};

beforeEach(() => vi.clearAllMocks());

describe('vendor voice commands', () => {
  it('shows a preview first and changes nothing until Confirm is pressed', async () => {
    command.mockResolvedValue({ requiresConfirmation: true, preview: 'Add 20 KG Sugar to stock?', confirmationToken: 'tok-123' });
    confirm.mockResolvedValue({ action: 'ADD_STOCK' });
    renderPage();

    await send('Add 20 kilograms sugar to stock');
    expect(await screen.findByText('Add 20 KG Sugar to stock?')).toBeTruthy();
    expect(command.mock.calls[0][0]).toBe('Add 20 kilograms sugar to stock');
    expect(confirm).not.toHaveBeenCalled(); // previewing must never apply the change

    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(confirm.mock.calls[0][0]).toBe('tok-123');
    expect(await screen.findByText(/Done: Add 20 KG Sugar to stock\?/)).toBeTruthy();
  });

  it('Cancel discards the preview without calling confirm', async () => {
    command.mockResolvedValue({ requiresConfirmation: true, preview: 'Remove 0.5 KG Sugar?', confirmationToken: 'tok-9' });
    renderPage();
    await send('Remove 500 grams sugar because it is damaged');
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Remove 0.5 KG Sugar?')).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('answers a stock question straight away, with nothing to confirm', async () => {
    command.mockResolvedValue({ requiresConfirmation: false, message: 'Sugar stock is currently 21.500 KG.' });
    renderPage();
    await send('How much sugar is available?');
    expect(await screen.findByText('Sugar stock is currently 21.500 KG.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull();
  });

  it('shows the server\'s explanation when a command isn\'t understood', async () => {
    command.mockRejectedValue(new AxiosError('bad', '400', undefined, undefined, { status: 400, data: { error: { message: 'Command not recognized. Try: …' } } } as never));
    renderPage();
    await send('do something vague');
    expect(await screen.findByText(/Command not recognized/)).toBeTruthy();
  });

  it('tells you when a confirmation has expired instead of failing silently', async () => {
    command.mockResolvedValue({ requiresConfirmation: true, preview: 'Change Sugar price?', confirmationToken: 'old' });
    confirm.mockRejectedValue(new AxiosError('bad', '400', undefined, undefined, { status: 400, data: { error: { message: 'This confirmation has expired or is invalid — please repeat the voice command' } } } as never));
    renderPage();
    await send('Change sugar price to 52 rupees');
    await userEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText(/expired or is invalid/)).toBeTruthy();
  });
});
