import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import Workouts from '../src/components/Workouts.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('loads suggestions for the selected email', async () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const title = String(input).includes('hubot') ? 'Strength Circuit' : 'Intervals';
    return new Response(JSON.stringify({ suggestions: [{ title, reason: 'Matches your goal' }] }), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(<Workouts />);
  expect(await screen.findByText('Intervals')).toBeInTheDocument();

  const email = screen.getByLabelText('User email');
  await user.clear(email);
  await user.type(email, 'hubot@example.com');
  await user.click(screen.getByRole('button', { name: 'Show suggestions' }));

  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/workouts/suggestions/hubot%40example.com'));
  expect(await screen.findByText('Strength Circuit')).toBeInTheDocument();
});
