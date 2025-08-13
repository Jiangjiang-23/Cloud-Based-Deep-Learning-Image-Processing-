// tests/pages/InferParameter.test.jsx
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

// ---- mock axios (must be done before importing the component) ----
import axios from 'axios'
vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  }
}))

// ---- mock useNavigate (preserve other exports) ----
let navigateMock
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

// ---- mock Logout subcomponent to avoid unrelated dependencies ----
vi.mock('../../src/pages/Logout.jsx', () => ({
  default: () => <div data-testid="logout" />
}))

// ---- mock EventSource (SSE) ----
class EventSourceMock {
  constructor(url) {
    this.url = url
    this.onmessage = null
    this._listeners = {}
    EventSourceMock.instances.push(this)
  }
  addEventListener(name, cb) {
    this._listeners[name] = cb
  }
  emitLine(line) {
    const payload = JSON.stringify({ line })
    this.onmessage && this.onmessage({ data: payload })
  }
  emitEnd() {
    this._listeners['end'] && this._listeners['end']()
  }
  close() {}
}
EventSourceMock.instances = []
vi.stubGlobal('EventSource', EventSourceMock)

// ---- adjust import path to your actual component path ----
import InferParameter from '../../src/pages/InferParameter.jsx'

// Helper: render component (with Router / token / setToken)
const renderInferPage = (props = {}) => {
  navigateMock = vi.fn()
  const setToken = vi.fn()
  render(
    <MemoryRouter>
      <InferParameter token="tok_abc" setToken={setToken} {...props} />
    </MemoryRouter>
  )
  return { setToken }
}

// Helper: mock GET requests based on URL
const mockGetRouting = ({ avatarUrl = '', histories = [], checkpoints = [] } = {}) => {
  axios.get.mockImplementation((url, config) => {
    if (url === '/api/profile') {
      if (!config?.headers?.Authorization) {
        return Promise.reject(new Error('missing token'))
      }
      return Promise.resolve({ data: { avatarUrl } })
    }
    if (url === '/api/history-list') {
      return Promise.resolve({ data: { histories } })
    }
    if (url === '/api/list-checkpoints') {
      return Promise.resolve({ data: { checkpoints } })
    }
    return Promise.resolve({ data: {} })
  })
}

describe('InferParameter page', () => {
  beforeEach(() => {
    // JSDOM does not implement scrollIntoView; mock it so effects won't crash.
    window.HTMLElement.prototype.scrollIntoView = vi.fn()
    localStorage.clear()
    vi.clearAllMocks()
    EventSourceMock.instances.length = 0
  })

  test('Initial render: load avatar, histories, and checkpoints, auto-select last item', async () => {
    mockGetRouting({
      avatarUrl: 'https://x.y/a.png',
      histories: ['history_1', 'history_2'],
      checkpoints: ['10.pt', '20.pt'],
    })

    renderInferPage()

    // Title
    expect(await screen.findByRole('heading', { name: /infer stage2 parameters/i })).toBeInTheDocument()

    // MUI Select uses role="combobox"; prefer label-based query for stability
    const historyCombo = await screen.findByLabelText(/history/i)
    expect(historyCombo).toHaveAttribute('role', 'combobox')
    expect(historyCombo).toHaveTextContent('history_2')

    const ckptCombo = screen.getByLabelText(/stage2 checkpoint/i)
    expect(ckptCombo).toHaveAttribute('role', 'combobox')
    expect(ckptCombo).toHaveTextContent('20.pt')

    // Start button becomes enabled after async lists are loaded & selections are set
    const startBtn = await screen.findByRole('button', { name: /start stage2 inference/i })
    await waitFor(() => expect(startBtn).toBeEnabled())
  })

  test('Start inference: open SSE, send POST /api/inference, show 100% on completion', async () => {
    mockGetRouting({
      histories: ['h1', 'h2'],
      checkpoints: ['5.pt', '20.pt'],
    })
    axios.post.mockResolvedValue({ data: { ok: true } })

    renderInferPage()

    // Wait until button is really enabled (lists loaded and selected)
    const startBtn = await screen.findByRole('button', { name: /start stage2 inference/i })
    await waitFor(() => expect(startBtn).toBeEnabled())

    await userEvent.click(startBtn)

    // 1) SSE should be opened with correct params
    await waitFor(() => {
      expect(EventSourceMock.instances.length).toBe(1)
      const es = EventSourceMock.instances[0]
      expect(es.url).toMatch(/history_id=h2/)
      expect(es.url).toMatch(/token=tok_abc/)
    })

    // 2) POST request should be sent with correct body
    await waitFor(() => {
      expect(axios.post).toHaveBeenCalledWith(
        '/api/inference',
        { stage: 'stage2', history_id: 'h2', checkpoint_epoch: 20 },
        expect.objectContaining({ headers: expect.any(Object), timeout: 0 })
      )
    })

    // Simulate SSE log, progress, and completion
    const es = EventSourceMock.instances[0]
    es.emitLine('INFER_PROGRESS 3/10')
    es.emitLine('some running logs...')
    es.emitLine('__INFER_DONE__')
    es.emitEnd()

    // Final progress should be 100%
    await waitFor(() => {
      expect(screen.getByText(/inference progress:\s*100%/i)).toBeInTheDocument()
    })
  })

  test('Start failure: backend error should show error message in Snackbar', async () => {
    mockGetRouting({
      histories: ['hx'],
      checkpoints: ['8.pt'],
    })

    axios.post.mockRejectedValue({
      response: { data: { error: 'Start inference failed' } }
    })

    renderInferPage()

    const startBtn = await screen.findByRole('button', { name: /start stage2 inference/i })
    await waitFor(() => expect(startBtn).toBeEnabled())
    await userEvent.click(startBtn)

    // Error message should appear
    expect(await screen.findByText(/start inference failed/i)).toBeInTheDocument()
  })

  test('Start button should be disabled if no history or checkpoint selected', async () => {
    // Empty lists → button should be disabled
    mockGetRouting({ histories: [], checkpoints: [] })
    renderInferPage()

    const startBtn = await screen.findByRole('button', { name: /start stage2 inference/i })
    expect(startBtn).toBeDisabled()
  })
})
