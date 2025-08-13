// tests/pages/TrainingStage1.test.jsx
import { render, screen, waitFor } from '@testing-library/react'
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
import TrainingStage1 from '../../src/pages/TrainingStage1.jsx'

// Helper: render with Router and a history_id in the URL
const renderStage = (props = {}, url = '/TrainingStage1?history_id=hid1') => {
  navigateMock = vi.fn()
  localStorage.clear()
  // Default axios mocks
  axios.get.mockResolvedValue({ data: {} })
  axios.post.mockResolvedValue({ data: {} })
  return render(
    <MemoryRouter initialEntries={[url]}>
      <TrainingStage1 setToken={() => {}} {...props} />
    </MemoryRouter>
  )
}

describe('TrainingStage1', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    fetchMock.mockReset()
  })

  test('initial probe sets UI & shows latest log; buttons reflect running=false', async () => {
    // /api/profile
    axios.get.mockResolvedValueOnce({ data: { avatarUrl: '' } })
    // /api/train-progress
    axios.get.mockResolvedValueOnce({ data: { running: false, last_log: 'hello-log' } })

    renderStage({ token: 'tok' })

    expect(
      screen.getByRole('heading', { name: /trainingstage\s*1/i })
    ).toBeInTheDocument()

    // Latest Log shows the backend value
    await screen.findByText(/hello-log/i)

    // Buttons state when not running:
    const stopBtn = screen.getByRole('button', { name: /stop/i })
    const contBtn = screen.getByRole('button', { name: /continue/i })
    const nextBtn = screen.getByRole('button', { name: /next/i })
    expect(stopBtn).toBeDisabled()
    expect(contBtn).toBeEnabled()
    // isStopped=true -> NEXT enabled
    expect(nextBtn).toBeEnabled()

    // train-progress probed with correct params
    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledWith('/api/train-progress', {
        params: { history_id: 'hid1', stage: 'stage1' },
        headers: { Authorization: 'Bearer tok' },
      })
    })
  })

  test('CONTINUE → opens SSE; STOP → posts stop & toggles state', async () => {
    // profile + train-progress (running=false initially)
    axios.get.mockResolvedValueOnce({ data: { avatarUrl: '' } })
    axios.get.mockResolvedValueOnce({ data: { running: false } })

    renderStage({ token: 'tok' })

    const contBtn = screen.getByRole('button', { name: /continue/i })
    await userEvent.click(contBtn)

    // resume-training called
    expect(axios.post).toHaveBeenCalledWith(
      '/api/resume-training',
      { history_id: 'hid1', stage: 'stage1' },
      { headers: { Authorization: 'Bearer tok' } }
    )

    // SSE opened with token & history_id
    await waitFor(() => {
      expect(MockEventSource.last?.url).toMatch(/\/api\/train-stream\?/)
      expect(MockEventSource.last?.url).toContain('history_id=hid1')
      expect(MockEventSource.last?.url).toContain('token=tok')
    })

    // Simulate SSE connection open
    MockEventSource.last.emitOpen()

    // Now STOP should be enabled; clicking it sends stop request
    const stopBtn = screen.getByRole('button', { name: /stop/i })
    expect(stopBtn).toBeEnabled()
    await userEvent.click(stopBtn)
    expect(axios.post).toHaveBeenCalledWith(
      '/api/stop-training',
      { history_id: 'hid1', stage: 'stage1' },
      { headers: { Authorization: 'Bearer tok' } }
    )
  })

  test('when running=true → preview image fetched and displayed', async () => {
    // profile
    axios.get.mockResolvedValueOnce({ data: { avatarUrl: '' } })
    // train-progress (running=true)
    axios.get.mockResolvedValueOnce({ data: { running: true } })

    // preview POST
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ image_base64: 'data:image/png;base64,AAA' }),
    })

    renderStage({ token: 'tok' })

    // preview image appears
    const img = await screen.findByRole('img', { name: /sr preview/i })
    expect(img).toBeInTheDocument()
  })

  test('NEXT → starts inference via SSE and navigates to Stage2 after __INFER_DONE__', async () => {
    // profile + train-progress (running=false → isStopped=true)
    axios.get.mockResolvedValueOnce({ data: { avatarUrl: '' } })
    axios.get.mockResolvedValueOnce({ data: { running: false } })
    // inference start request
    axios.post.mockResolvedValueOnce({ data: { ok: true } })

    renderStage({ token: 'tok' })

    const nextBtn = screen.getByRole('button', { name: /next/i })
    await waitFor(() => expect(nextBtn).toBeEnabled())

    // Confirm dialog returns true
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)

    await userEvent.click(nextBtn)

    // An SSE should be created for inference logs too
    await waitFor(() => {
      expect(MockEventSource.last).toBeTruthy()
    })

    // Simulate a few inference lines, then done
    MockEventSource.last.emitLine('Starting inference for the yz plane')
    MockEventSource.last.emitLine('__INFER_DONE__')

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalled()
      expect(navigateMock).toHaveBeenCalledWith('/TrainingStage2?history_id=hid1')
    })
  })
})
