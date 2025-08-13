// tests/pages/History.test.jsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import axios from 'axios'

// Mock axios
vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
  }
}))

// Mock useNavigate
let navigateMock
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

// Mock Logout
vi.mock('../../src/pages/Logout.jsx', () => ({
  default: () => <div data-testid="logout" />
}))

import History from '../../src/pages/History.jsx'

const renderHistory = (props = {}) => {
  navigateMock = vi.fn()
  const setToken = vi.fn()
  render(
    <MemoryRouter>
      <History token="tok_abc" setToken={setToken} {...props} />
    </MemoryRouter>
  )
  return { setToken }
}

describe('History page', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  test('redirects to /login if no token', async () => {
    renderHistory({ token: '' })
    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith('/login')
    })
  })

  test('loads avatar and training history list', async () => {
    axios.get
      .mockResolvedValueOnce({ data: { avatarUrl: 'https://x.y/a.png' } }) // profile
      .mockResolvedValueOnce({
        data: [
          { history_id: 'h1', preprocess_status: 'preprocessed', createtime: '2025-08-14' },
          { history_id: 'h2', preprocess_status: 'unpreprocessed' }
        ]
      }) // history

    renderHistory()

    expect(await screen.findByRole('heading', { name: /training history/i })).toBeInTheDocument()

    // Shows both items
    expect(await screen.findByText(/ID: h1/i)).toBeInTheDocument()
    expect(screen.getByText(/ID: h2/i)).toBeInTheDocument()

    // Avatar loaded
    expect(screen.getByAltText(/user avatar/i)).toHaveAttribute('src', 'https://x.y/a.png')
  })

  test('shows no history message', async () => {
    axios.get
      .mockResolvedValueOnce({ data: {} }) // profile
      .mockResolvedValueOnce({ data: [] }) // history

    renderHistory()

    expect(await screen.findByText(/no training history found/i)).toBeInTheDocument()
  })

  test('clicking "USE THIS MODEL" navigates correctly', async () => {
    axios.get
      .mockResolvedValueOnce({ data: {} }) // profile
      .mockResolvedValueOnce({
        data: [
          { history_id: 'h1', preprocess_status: 'preprocessed' },
          { history_id: 'h2', preprocess_status: 'unpreprocessed' }
        ]
      }) // history

    renderHistory()

    const buttons = await screen.findAllByRole('button', { name: /use this model/i })
    await userEvent.click(buttons[0])
    expect(navigateMock).toHaveBeenCalledWith('/preprocess?history_id=h1')

    await userEvent.click(buttons[1])
    expect(navigateMock).toHaveBeenCalledWith('/preview?history_id=h2')
  })
})
