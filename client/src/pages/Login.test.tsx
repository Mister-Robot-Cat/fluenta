// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';

const loginRequest = vi.fn();
const login = vi.fn();
const navigate = vi.fn();

vi.mock('../api/auth', () => ({ loginRequest: (...a: unknown[]) => loginRequest(...a) }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login }) }));
vi.mock('react-router-dom', async (orig) => ({
  ...(await orig<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));

const fill = (email: string, password: string) => {
  fireEvent.change(document.getElementById('login-email')!, { target: { value: email } });
  fireEvent.change(document.getElementById('login-password')!, { target: { value: password } });
  fireEvent.click(document.getElementById('login-submit')!);
};

describe('Login page', () => {
  beforeEach(() => render(<MemoryRouter><Login /></MemoryRouter>));
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('signs in, stores the session and goes to the dashboard', async () => {
    loginRequest.mockResolvedValue({ token: 't', role: 'STUDENT', email: 'a@b.c' });
    fill('a@b.c', 'secret123');
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/dashboard'));
    expect(loginRequest).toHaveBeenCalledWith({ email: 'a@b.c', password: 'secret123' });
    expect(login).toHaveBeenCalledWith('t', 'STUDENT', 'a@b.c');
  });

  it('shows an error and stays on the page when credentials are rejected', async () => {
    loginRequest.mockRejectedValue(new Error('401'));
    fill('a@b.c', 'wrong');
    expect(await screen.findByText(/Invalid email or password/)).toBeTruthy();
    expect(login).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('disables the button while the request is pending', async () => {
    let resolve!: (v: unknown) => void;
    loginRequest.mockReturnValue(new Promise((r) => { resolve = r; }));
    fill('a@b.c', 'x');
    const button = document.getElementById('login-submit') as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(true));
    expect(button.textContent).toBe('Signing in...');
    resolve({ token: 't', role: 'STUDENT', email: 'a@b.c' });
    await waitFor(() => expect(button.disabled).toBe(false));
  });

  it('links to the registration page', () => {
    expect(screen.getByText('Sign up').getAttribute('href')).toBe('/register');
  });
});
