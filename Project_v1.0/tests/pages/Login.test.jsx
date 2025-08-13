// tests/pages/Login.test.jsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import axios from 'axios'
vi.mock('axios', () => ({ default: { post: vi.fn() } }))

let navigateMock
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => navigateMock }
})

import Login from '../../src/pages/Login.jsx'

const renderLogin = (props = {}) => {
  navigateMock = vi.fn()
  const setTokenFn = vi.fn()
  render(
    <MemoryRouter>
      <Login setTokenFn={setTokenFn} {...props} />
    </MemoryRouter>
  )
  return { setTokenFn }
}

describe('Login page', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  test('Form validation: empty email and password', async () => {
    renderLogin()
    await userEvent.click(screen.getByRole('button', { name: /login/i }))           // ← Next -> Login
    expect(await screen.findByText(/email is required/i)).toBeInTheDocument()
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument()
    expect(axios.post).not.toHaveBeenCalled()
  })

  test('Form validation: invalid email format', async () => {
    renderLogin()
    await userEvent.type(screen.getByPlaceholderText(/email@example\.com/i), 'abc')  // ← use placeholder
    await userEvent.type(screen.getByPlaceholderText(/enter your password/i), 'pass123')
    await userEvent.click(screen.getByRole('button', { name: /login/i }))           // ← Next -> Login
    expect(await screen.findByText(/enter a valid email/i)).toBeInTheDocument()
    expect(axios.post).not.toHaveBeenCalled()
  })

  test('Login success (non-admin) → save token and navigate to /dashboard', async () => {
    const { setTokenFn } = renderLogin()
    await userEvent.type(screen.getByPlaceholderText(/email@example\.com/i), 'a@b.com')
    await userEvent.type(screen.getByPlaceholderText(/enter your password/i), 'pass123')

    axios.post.mockResolvedValueOnce({ data: { token: 'tok123', user: { is_admin: false } } })
    await userEvent.click(screen.getByRole('button', { name: /login/i }))           // ← Next -> Login

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith('/api/login', { email: 'a@b.com', password: 'pass123' })
      expect(setTokenFn).toHaveBeenCalledWith('tok123')
      expect(localStorage.getItem('token')).toBe('tok123')
      expect(localStorage.getItem('is_admin')).toBe('false')
      expect(navigateMock).toHaveBeenCalledWith('/dashboard')
    })
  })

  test('Login success (admin) → navigate to /admin', async () => {
    renderLogin()
    await userEvent.type(screen.getByPlaceholderText(/email@example\.com/i), 'admin@x.com')
    await userEvent.type(screen.getByPlaceholderText(/enter your password/i), 'pass123')

    axios.post.mockResolvedValueOnce({ data: { token: 'admintok', user: { is_admin: true } } })
    await userEvent.click(screen.getByRole('button', { name: /login/i }))           // ← Next -> Login

    await waitFor(() => {
      expect(localStorage.getItem('is_admin')).toBe('true')
      expect(navigateMock).toHaveBeenCalledWith('/admin')
    })
  })

  test('Login failure → show error message from backend', async () => {
    renderLogin()
    await userEvent.type(screen.getByPlaceholderText(/email@example\.com/i), 'a@b.com')
    await userEvent.type(screen.getByPlaceholderText(/enter your password/i), 'bad')

    axios.post.mockRejectedValueOnce({ response: { data: { error: 'Invalid credentials' } } })
    await userEvent.click(screen.getByRole('button', { name: /login/i }))           // ← Next -> Login
    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument()
  })

  test('Click "Forgot Password" navigates', async () => {
    renderLogin()
    // allow both “Forgot Password?” (with ?) and without
    await userEvent.click(screen.getByRole('button', { name: /forgot password\??/i }))
    expect(navigateMock).toHaveBeenCalledWith('/ForgetPassword')
  })

  test('Click "Sign Up" navigates', async () => {
    renderLogin()
    await userEvent.click(screen.getByRole('button', { name: /sign up/i }))         // ← Create Account -> Sign Up
    expect(navigateMock).toHaveBeenCalledWith('/register')
  })
})
