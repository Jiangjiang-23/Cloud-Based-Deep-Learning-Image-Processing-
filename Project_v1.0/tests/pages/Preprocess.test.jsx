// tests/pages/Preprocess.test.jsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('axios', () => {
  const get = vi.fn()
  const post = vi.fn()
  const create = vi.fn(() => ({
    get,
    post,
    interceptors: { request: { use: vi.fn() } },
  }))
  return { default: { get, post, create }, __esModule: true }
})
import axios from 'axios'

let navigateMock
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => navigateMock }
})

vi.mock('../../src/pages/Logout.jsx', () => ({
  default: ({ token }) => (token ? <button aria-label="logout">Logout</button> : null),
}))

global.URL.createObjectURL = vi.fn(() => 'blob:mock')

import Preprocess from '../../src/pages/Preprocess.jsx'

const setupDefaultAxiosGet = () => {
  axios.get.mockImplementation((url) => {
    if (url === '/api/profile') {
      return Promise.resolve({ data: { avatarUrl: 'https://img/u.png' } })
    }
    if (url?.startsWith('/api/preprocess-preview')) {
      return Promise.resolve({ data: { lr_h5: '/tmp/lr.h5', hr_h5: '/tmp/hr.h5' } })
    }
    if (url === '/api/h5-meta') {
      return Promise.resolve({ data: { shape: [3, 4, 5] } })
    }
    if (url === '/api/h5-slice') {
      return Promise.resolve({ data: new Blob(['PNG'], { type: 'image/png' }) })
    }
    if (url === '/api/preprocess-progress') {
      return Promise.resolve({ data: { status: 'idle', percent: 0 } })
    }
    return Promise.resolve({ data: {} })
  })
}

const renderPP = (token = 'tok', url = '/Preprocess?history_id=hid123') => {
  navigateMock = vi.fn()
  localStorage.clear()
  sessionStorage.clear()
  if (token) localStorage.setItem('token', token)

  setupDefaultAxiosGet()
  axios.post.mockResolvedValue({ data: {} })

  return render(
    <MemoryRouter initialEntries={[url]}>
      <Preprocess token={token} setToken={() => {}} />
    </MemoryRouter>
  )
}

describe('Preprocess page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  test('Initial render → images and controls are visible', async () => {
    renderPP()

    const imgs = await screen.findAllByRole('img', { name: /slice/i })
    expect(imgs.length).toBeGreaterThanOrEqual(2)

    expect(screen.getByRole('button', { name: /run preprocessing/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /go to train & infer/i })).toBeInTheDocument()

    expect(screen.getAllByRole('button', { name: /x|y|z/i }).length).toBeGreaterThanOrEqual(1)

    const labels = screen.getAllByText(/\d+\s*\/\s*\d+/)
    expect(labels.length).toBeGreaterThanOrEqual(2)
  })

  test('Run Preprocessing → POST /api/run_preprocess then refresh preview/meta/slice & reset slices', async () => {
    renderPP()

    await screen.findAllByRole('img', { name: /slice/i })

    axios.get.mockImplementation((url) => {
      if (url === '/api/preprocess-progress') {
        return Promise.resolve({ data: { status: 'done', percent: 100 } })
      }
      if (url?.startsWith('/api/preprocess-preview')) {
        return Promise.resolve({ data: { lr_h5: '/tmp/lr2.h5', hr_h5: '/tmp/hr2.h5' } })
      }
      if (url === '/api/h5-meta') {
        return Promise.resolve({ data: { shape: [2, 2, 2] } })
      }
      if (url === '/api/h5-slice') {
        return Promise.resolve({ data: new Blob(['PNG'], { type: 'image/png' }) })
      }
      if (url === '/api/profile') {
        return Promise.resolve({ data: { avatarUrl: 'https://img/u.png' } })
      }
      return Promise.resolve({ data: {} })
    })

    axios.post.mockResolvedValueOnce({ data: { ok: true } })

    const runBtn = screen.getByRole('button', { name: /run preprocessing/i })
    await userEvent.click(runBtn)

    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(
        '/api/run_preprocess',
        { history_id: 'hid123' },
        { headers: { Authorization: 'Bearer tok' } }
      )
    )

    await waitFor(() => {
      const labels = screen.getAllByText('1 / 2')
      expect(labels.length).toBeGreaterThanOrEqual(2)
    })
  })

  test('Go to Train & Infer → navigates with history_id', async () => {
    renderPP()
    const goBtn = screen.getByRole('button', { name: /go to train & infer/i })
    await userEvent.click(goBtn)
    expect(navigateMock).toHaveBeenCalledWith('/TrainAndInfer?history_id=hid123')
  })

  test('Without token → no requests; Logout hidden', async () => {
    renderPP('')
    expect(axios.get).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument()
  })
})
