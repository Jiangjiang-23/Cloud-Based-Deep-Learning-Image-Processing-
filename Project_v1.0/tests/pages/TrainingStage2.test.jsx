// tests/pages/TrainingStage2.test.jsx
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

// --- axios mocks (before importing component) ---
import axios from 'axios'
vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn() } }))

// --- mock useNavigate (preserve other exports) ---
let navigateMock
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => navigateMock }
})

// --- mock Logout: only renders when token is truthy ---
vi.mock('../../src/pages/Logout.jsx', () => ({
  default: ({ token }) => (token ? <button aria-label="logout">Logout</button> : null),
}))

// --- mock EventSource (SSE) ---
class MockEventSource {
  constructor(url) {
    this.url = url
    this.readyState = 0
    this.onopen = null
    this.onmessage = null
    this.onerror = null
    this._listeners = {}
    MockEventSource.instances.push(this)
    MockEventSource.last = this
  }
  addEventListener(type, cb) { this._listeners[type] = cb }
  close() { this.readyState = 2 }
  emitOpen() { this.onopen && this.onopen({}) }
  emitLine(line) { this.onmessage && this.onmessage({ data: JSON.stringify({ line }) }) }
  emitEnd() { this._listeners['end'] && this._listeners['end']({}) }
  emitError(e = {}) { this.onerror && this.onerror(e) }
}
MockEventSource.instances = []
MockEventSource.last = null
global.EventSource = MockEventSource

// --- mock fetch for preview image ---
const fetchMock = vi.fn()
global.fetch = fetchMock

// Adjust import if your path differs:
import TrainingStage2 from '../../src/pages/TrainingStage2.jsx'

// Helper: render with Router and a history_id in the URL
const renderStage2 = (props = {}, url = '/TrainingStage2?history_id=hid2') => {
  navigateMock = vi.fn()
  localStorage.clear()
  sessionStorage.clear()
  // default axios mocks to avoid console noise
  axios.get.mockResolvedValue({ data: {} })
  axios.post.mockResolvedValue({ data: {} })
  return render(
    <MemoryRouter initialEntries={[url]}>
      <TrainingStage2 setToken={() => {}} {...props} />
    </MemoryRouter>
  )
}

describe('TrainingStage2', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    sessionStorage.clear()
    fetchMock.mockReset()
  })

  test('auto-start on mount: posts /api/train-stage; opens SSE; NEXT enabled after __TRAIN_DONE__', async () => {
    // profile fetch (avatar)
    axios.get.mockResolvedValueOnce({ data: { avatarUrl: 'https://img/u.png' } })

    // put custom stage2 overrides into sessionStorage

    // auto-start request should succeed
    axios.post.mockResolvedValueOnce({ data: { ok: true } })

    renderStage2({ token: 'tok' })

    // verify profile fetch stored avatar
    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledWith('/api/profile', {
        headers: { Authorization: 'Bearer tok' },
      })
    })
    expect(localStorage.getItem('avatar')).toBe('https://img/u.png')

    // verify /api/train-stage called with merged, parsed payload
    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        '/api/train-stage',
        expect.objectContaining({ history_id: 'hid2', stage: 'stage2' }),
        { headers: { Authorization: 'Bearer tok' } }
      )
    })

    // SSE should be opened with token & history_id
    await waitFor(() => {
      expect(MockEventSource.last?.url).toMatch(/\/api\/train-stream\?/)
      expect(MockEventSource.last?.url).toContain('history_id=hid2')
      expect(MockEventSource.last?.url).toContain('token=tok')
    })
    await act(async () => { MockEventSource.last.emitOpen() })
    await act(async () => { MockEventSource.last.emitLine('training started') })

    // While running, NEXT is disabled
    const nextBtn = screen.getByRole('button', { name: /next/i })
    expect(nextBtn).toBeDisabled()

    // Finish training -> __TRAIN_DONE__ enables NEXT
    await act(async () => { MockEventSource.last.emitLine('__TRAIN_DONE__') })
    await waitFor(() => expect(nextBtn).toBeEnabled())

    // Navigate to TrainAndInfer when clicking NEXT
    await userEvent.click(nextBtn)
    expect(navigateMock).toHaveBeenCalledWith('/TrainAndInfer')
  })

  test('STOP then CONTINUE send the right requests and toggle states', async () => {
    // profile
    axios.get.mockResolvedValueOnce({ data: {} })
    // auto-start ok
    axios.post.mockResolvedValueOnce({ data: {} })

    renderStage2({ token: 'tok' })
    await act(async () => { MockEventSource.last?.emitOpen() })
    await act(async () => { MockEventSource.last?.emitLine('step 1') })

    const stopBtn = screen.getByRole('button', { name: /stop/i })
    const contBtn = screen.getByRole('button', { name: /continue/i })

    // Initially running: STOP enabled, CONTINUE disabled
    await waitFor(() => expect(stopBtn).toBeEnabled())
    expect(contBtn).toBeDisabled()

    // STOP
    await userEvent.click(stopBtn)
    expect(axios.post).toHaveBeenCalledWith(
      '/api/stop-training',
      { history_id: 'hid2', stage: 'stage2' },
      { headers: { Authorization: 'Bearer tok' } }
    )
    // After STOP: running=false => STOP disabled, CONTINUE enabled
    await waitFor(() => expect(stopBtn).toBeDisabled())
    await waitFor(() => expect(contBtn).toBeEnabled())

    // CONTINUE
    await userEvent.click(contBtn)
    expect(axios.post).toHaveBeenCalledWith(
      '/api/resume-training',
      { history_id: 'hid2', stage: 'stage2' },
      { headers: { Authorization: 'Bearer tok' } }
    )
  })

  test('when running=true, preview image is fetched and displayed', async () => {
    // profile + auto-start ok
    axios.get.mockResolvedValueOnce({ data: {} })
    axios.post.mockResolvedValueOnce({ data: {} })

    // preview POST success
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ image_base64: 'data:image/png;base64,AAA' }),
    })

    renderStage2({ token: 'tok' })
    MockEventSource.last?.emitOpen()

    const img = await screen.findByRole('img', { name: /preview/i })
    expect(img).toBeInTheDocument()
  })

  test('avatar click navigates to /profile; Logout visible only with token', async () => {
    // with token
    axios.get.mockResolvedValueOnce({ data: {} })
    let { container, unmount } = renderStage2({ token: 'tok' })
    const avatar1 = container.querySelector('[class*="MuiAvatar-root"]')
    expect(avatar1).toBeTruthy()
    await userEvent.click(avatar1)
    expect(navigateMock).toHaveBeenCalledWith('/profile')
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument()
    unmount()

    // without token
    vi.clearAllMocks()
    axios.get.mockClear()
    ;({ container } = renderStage2({ token: '' }))
    expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument()
    expect(axios.get).not.toHaveBeenCalled()
  })
})
