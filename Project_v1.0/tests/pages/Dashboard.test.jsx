// tests/pages/Dashboard.test.jsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

// --- mock axios (before importing the component) ---
import axios from 'axios'
vi.mock('axios', () => ({ default: { get: vi.fn() } }))

// --- mock useNavigate (preserve other exports) ---
let navigateMock
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => navigateMock }
})

// --- mock Logout: render only if token is truthy ---
vi.mock('../../src/pages/Logout.jsx', () => ({
  default: ({ token }) => (token ? <button aria-label="logout">Logout</button> : null),
}))

import Dashboard from '../../src/pages/Dashboard.jsx'

// Helper: render with Router
const renderDash = (props = {}) => {
  navigateMock = vi.fn()
  localStorage.clear()
  return render(
    <MemoryRouter>
      <Dashboard setToken={() => {}} {...props} />
    </MemoryRouter>
  )
}

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    axios.get.mockResolvedValue({ data: {} })
  })

  test('renders core UI and navigates via action buttons', async () => {
    axios.get
      .mockResolvedValueOnce({ data: { avatarUrl: '', username: 'u', email: 'e', organization: 'o' } })
      .mockResolvedValueOnce({ data: [] })

    renderDash({ token: 'tok' })

    expect(await screen.findByRole('heading', { name: /dashboard/i })).toBeInTheDocument()

    const srBtn = await screen.findByRole('button', { name: /start a new sr task/i })
    const histBtn = await screen.findByRole('button', { name: /view history/i })

    await userEvent.click(srBtn)
    expect(navigateMock).toHaveBeenCalledWith('/start')

    await userEvent.click(histBtn)
    expect(navigateMock).toHaveBeenCalledWith('/history')
  })

  test('fetches avatar when token is present and stores it in localStorage', async () => {
    axios.get
      .mockResolvedValueOnce({ data: { avatarUrl: 'https://img.test/u.png', username: 'u', email: 'e', organization: 'o' } })
      .mockResolvedValueOnce({ data: [] })

    renderDash({ token: 'tok' })

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledWith('/api/profile', {
        headers: { Authorization: 'Bearer tok' },
      })
    })

    await waitFor(() => {
      expect(localStorage.getItem('avatar')).toBe('https://img.test/u.png')
    })
  })

  test('opens Profile panel when clicking Profile in sidebar', async () => {
    axios.get
      .mockResolvedValueOnce({ data: { avatarUrl: '', username: 'u', email: 'e', organization: 'o' } })
      .mockResolvedValueOnce({ data: [] })

    renderDash({ token: 'tok' })

    expect(await screen.findByRole('heading', { name: /dashboard/i })).toBeInTheDocument()

    const profileBtn = screen.getByRole('button', { name: /profile/i })
    await userEvent.click(profileBtn)

    expect(await screen.findByRole('heading', { name: /profile/i })).toBeInTheDocument()
  })

  test('shows Logout with token; hides it without token; no fetch without token', async () => {
    axios.get
      .mockResolvedValueOnce({ data: { avatarUrl: '', username: 'u', email: 'e', organization: 'o' } })
      .mockResolvedValueOnce({ data: [] })
    const first = renderDash({ token: 'tok' })

    expect(await screen.findByRole('heading', { name: /dashboard/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument()
    first.unmount()

    vi.clearAllMocks()
    axios.get.mockClear()

    renderDash({ token: '' })
    expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument()
    expect(axios.get).not.toHaveBeenCalled()
  })
})
