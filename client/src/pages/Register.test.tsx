// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Register from './Register';

const registerRequest = vi.fn();
const login = vi.fn();
const navigate = vi.fn();

vi.mock('../api/auth', () => ({ registerRequest: (...a: unknown[]) => registerRequest(...a) }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login }) }));
vi.mock('react-router-dom', async (orig) => ({
  ...(await orig<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));

const type = (id: string, value: string) =>
  fireEvent.change(document.getElementById(id)!, { target: { value } });

const submit = (password: string, confirm: string) => {
  type('register-email', 'new@b.c');
  type('register-password', password);
  type('register-confirm', confirm);
  fireEvent.click(document.getElementById('register-submit')!);
};

describe('Register page', () => {
  beforeEach(() => render(<MemoryRouter><Register /></MemoryRouter>));
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('rejects mismatched passwords without calling the API', () => {
    submit('password1', 'password2');
    expect(screen.getByText('Passwords do not match.')).toBeTruthy();
    expect(registerRequest).not.toHaveBeenCalled();
  });

  it('registers as a student by default and signs the user in', async () => {
    registerRequest.mockResolvedValue({ token: 't', role: 'STUDENT', email: 'new@b.c' });
    submit('password1', 'password1');
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/dashboard'));
    expect(registerRequest).toHaveBeenCalledWith({ email: 'new@b.c', password: 'password1', role: 'STUDENT' });
    expect(login).toHaveBeenCalledWith('t', 'STUDENT', 'new@b.c');
  });

  it('sends the TEACHER role after switching the toggle', async () => {
    registerRequest.mockResolvedValue({ token: 't', role: 'TEACHER', email: 'new@b.c' });
    const teacherButton = document.querySelectorAll('.role-btn')[1] as HTMLButtonElement;
    fireEvent.click(teacherButton);
    expect(teacherButton.className).toContain('active');
    submit('password1', 'password1');
    await waitFor(() => expect(registerRequest).toHaveBeenCalledWith(expect.objectContaining({ role: 'TEACHER' })));
  });

  it('shows an error when registration fails', async () => {
    registerRequest.mockRejectedValue(new Error('409'));
    submit('password1', 'password1');
    expect(await screen.findByText(/Registration failed/)).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });
});
