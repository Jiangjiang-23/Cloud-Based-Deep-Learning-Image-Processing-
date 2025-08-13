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
    // Provide a benign default to avoid console errors in tests that don’t care
    axios.get.mockResolvedValue({ data: {} })
  })

  test('renders core UI and navigates via action buttons', async () => {
    renderDash({ token: 'tok' })

    // Title
    expect(
      screen.getByRole('heading', { name: /choose a task/i })
    ).toBeInTheDocument()

    // Buttons
    const srBtn = screen.getByRole('button', { name: /super-resolution/i })
    const histBtn = screen.getByRole('button', { name: /view history/i })

    await userEvent.click(srBtn)
    expect(navigateMock).toHaveBeenCalledWith('/start')

    await userEvent.click(histBtn)
    expect(navigateMock).toHaveBeenCalledWith('/history')
  })

  test('fetches avatar when token is present and stores it in localStorage', async () => {
    axios.get.mockResolvedValueOnce({ data: { avatarUrl: 'https://img.test/u.png' } })
    renderDash({ token: 'tok' })

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledWith('/api/profile', {
        headers: { Authorization: 'Bearer tok' },
      })
    })

    // Avatar element exists; check localStorage side effect
    expect(localStorage.getItem('avatar')).toBe('https://img.test/u.png')
  })

  test('clicking avatar navigates to /profile', async () => {
    axios.get.mockResolvedValueOnce({ data: { avatarUrl: '' } })
    const { container } = renderDash({ token: 'tok' })

    // MUI Avatar fallback is an SVG without accessible name,
    // so target the avatar container instead of role="img"
    const avatarRoot = container.querySelector('[class*="MuiAvatar-root"]')
    expect(avatarRoot).toBeTruthy()

    await userEvent.click(avatarRoot)
    expect(navigateMock).toHaveBeenCalledWith('/profile')
  })

    test('shows Logout with token; hides it without token; no fetch without token', async () => {
    // With token → Logout is shown
    const first = renderDash({ token: 'tok' })
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument()

    // Unmount the first render before rendering again
    first.unmount()

    // Without token → Logout hidden and no fetch made
    vi.clearAllMocks()
    axios.get.mockClear()

    renderDash({ token: '' })
    expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument()
    expect(axios.get).not.toHaveBeenCalled()
    })
})
