import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import {
  MemoryRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { FirstAccessPage } from './FirstAccessPage'
import { FirstAccessTourProvider } from './FirstAccessTourProvider'
import { useFirstAccessTour } from './useFirstAccessTour'
import { saveFirstAccess, shouldShowFirstAccess } from './firstAccess'
import { Modal } from '../../shared/components/Modal'
import { tourSteps } from './tourSteps'
import { InformationHelp } from '../../shared/components/InformationHelp'

const mocks = vi.hoisted(() => ({
  user: null as User | null,
  toggle: vi.fn(),
  defer: vi.fn(),
  create: vi.fn(),
}))
vi.mock('../auth/hooks/useAuth', () => ({
  useAuth: () => ({ user: mocks.user }),
}))
vi.mock('../alerts/hooks/usePushNotifications', () => ({
  usePushNotifications: () => ({
    supported: true,
    configured: true,
    ready: true,
    enabled: false,
    busy: false,
    toggle: mocks.toggle,
  }),
  deferPushPrompt: mocks.defer,
}))

function Home() {
  const tour = useFirstAccessTour()
  if (!tour.active && shouldShowFirstAccess(mocks.user))
    return <Navigate to="/boas-vindas" replace />
  return (
    <main>
      <h1 data-tour="home-intro">Início do Valora</h1>
      <p data-tour="home-selected-wallet">Minha carteira selecionada</p>
      <section data-tour="home-balance">
        Resumo da carteira vazia
        <InformationHelp topic="balance" />
      </section>
      <section data-tour="home-profit">Lucro atual da carteira</section>
      <section data-tour="home-alerts">Alertas recentes</section>
    </main>
  )
}

function Wallets() {
  const [open, setOpen] = useState(false)
  return (
    <main>
      <h1>Carteiras</h1>
      <button data-tour="wallet-create" onClick={() => setOpen(true)}>
        Nova carteira
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Nova carteira">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            mocks.create()
            setOpen(false)
          }}
        >
          <label>
            Nome da carteira
            <input required />
          </label>
          <button type="submit">Criar</button>
          <button type="button" onClick={() => setOpen(false)}>
            Cancelar
          </button>
        </form>
      </Modal>
    </main>
  )
}

function Catalog() {
  const navigate = useNavigate()
  return (
    <main>
      <h1>Ativos</h1>
      <nav data-tour="asset-tabs">
        Posições · Composição · Lançamentos · Explorar
        <button onClick={() => navigate('/ativos/explorar')}>
          Abrir Explorar
        </button>
      </nav>
      <section data-tour="asset-explore">
        <div data-tour="catalog-search">
          <input type="search" aria-label="Buscar ativo por nome ou ticker" />
          <button onClick={() => navigate('/ativos/explorar/VALE3?q=VALE')}>
            VALE3 Vale
          </button>
        </div>
      </section>
    </main>
  )
}

function Location() {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <output aria-label="Endereço atual">{location.pathname}</output>
      <button
        data-tour="nav-assets"
        onClick={() => navigate('/ativos/posicoes')}
      >
        Ativos
      </button>
      <button
        data-tour="nav-performance"
        onClick={() => navigate('/desempenho/rentabilidade')}
      >
        Desempenho
      </button>
    </>
  )
}

function App() {
  return (
    <FirstAccessTourProvider>
      <Routes>
        <Route path="/boas-vindas" element={<FirstAccessPage />} />
        <Route path="/inicio" element={<Home />} />
        <Route path="/carteiras" element={<Wallets />} />
        <Route
          path="/alertas"
          element={
            <section data-tour="alerts-overview">
              <h1>Alertas e notificações</h1>
              <button data-tour="alerts-create">Novo alerta</button>
            </section>
          }
        />
        <Route path="/ativos/posicoes" element={<Catalog />} />
        <Route path="/ativos/explorar" element={<Catalog />} />
        <Route
          path="/ativos/explorar/:ticker"
          element={
            <main>
              <h1 data-tour="asset-hero">Ativo do catálogo</h1>
              <div data-tour="asset-quote">
                R$ 42,14 · -2,43% no último fechamento
              </div>
              <button data-tour="asset-favorite">Favoritar</button>
              <section data-tour="price-history">
                <button>1M</button>
                <button>3M</button>
              </section>
              <button data-tour="asset-alert">Criar alerta</button>
            </main>
          }
        />
        <Route
          path="/desempenho/:tab"
          element={
            <section data-tour="performance-content">Dados da carteira</section>
          }
        />
        <Route
          path="/analise/comparar"
          element={
            <section data-tour="asset-comparison">
              <input aria-label="Buscar para comparar" />
            </section>
          }
        />
        <Route path="/login" element={<h1>Entrar</h1>} />
      </Routes>
      <Location />
    </FirstAccessTourProvider>
  )
}

function open(path = '/boas-vindas') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function advanceTo(title: string) {
  await screen.findByRole('dialog', undefined, { timeout: 5000 })
  for (let index = 0; index < tourSteps.length; index++) {
    if (screen.queryByRole('heading', { name: title })) return
    fireEvent.click(
      screen.getByRole('button', { name: /^(Próximo|Ver .* no catálogo)$/ }),
    )
  }
  throw new Error('Etapa esperada não encontrada')
}

let account = 0
it.each([false, true])(
  'explica o acesso às carteiras conforme o dispositivo (mobile: %s)',
  async (mobile) => {
    vi.mocked(window.matchMedia).mockImplementation((media: string) =>
      Object.assign(new EventTarget(), {
        matches: mobile && media === '(max-width: 767px)',
        media,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }),
    )
    open()
    await advanceTo('Acesse suas carteiras')
    if (mobile) {
      expect(
        screen.getByText(/Deslize essa área da direita para a esquerda/),
      ).toBeInTheDocument()
      expect(
        screen.queryByText(/Clique em Carteiras na barra lateral/),
      ).not.toBeInTheDocument()
      expect(
        document.querySelector('.guided-tour-focus'),
      ).not.toBeInTheDocument()
    } else
      expect(
        screen.getByText(/Clique em Carteiras na barra lateral/),
      ).toBeInTheDocument()
  },
)

beforeEach(() => {
  mocks.user = {
    id: 'tour-user-' + ++account,
    aud: 'authenticated',
    app_metadata: {},
    user_metadata: { valora_first_access: true },
    created_at: '2026-11-29T00:00:00Z',
  }
  sessionStorage.clear()
  localStorage.clear()
  mocks.toggle.mockReset()
  mocks.defer.mockReset()
  mocks.create.mockReset()
  vi.stubGlobal('Notification', { permission: 'default' })
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) =>
      Object.assign(new EventTarget(), {
        matches: false,
        media,
        onchange: null,
      }),
    ),
  )
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const height = this.classList.contains('guided-tour-card') ? 280 : 60
      return {
        top: 100,
        left: 40,
        width: 300,
        height,
        right: 340,
        bottom: 100 + height,
        x: 40,
        y: 100,
        toJSON: () => ({}),
      }
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

it('apresenta o Início real e permite pular sem criar dados ou pedir notificações', async () => {
  open('/inicio')
  expect(
    await screen.findByRole('heading', {
      name: 'Vamos conhecer o Valora?',
    }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('heading', { name: 'Início do Valora' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Resumo da carteira vazia')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Pular' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(shouldShowFirstAccess(mocks.user)).toBe(false)
  expect(mocks.toggle).not.toHaveBeenCalled()
  expect(mocks.create).not.toHaveBeenCalled()
  expect(
    sessionStorage.getItem('valora:guided-tour:' + mocks.user!.id),
  ).toBeNull()
})

it('percorre todas as telas sem exigir carteira, alerta ou ativação de push', async () => {
  open()
  await advanceTo('Seu próximo passo é explorar')
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent('/alertas')
  expect(mocks.toggle).not.toHaveBeenCalled()
  expect(mocks.create).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Começar a usar' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(shouldShowFirstAccess(mocks.user)).toBe(false)
})

it('explica as classes do catálogo e deixa consultar outras categorias', async () => {
  open()
  await advanceTo('Stocks, FIIs, BDRs… o que são?')
  expect(
    screen.getByText(/negociadas no mercado dos Estados Unidos/),
  ).toBeInTheDocument()
  fireEvent.change(screen.getByRole('combobox', { name: 'Tipo de ativo' }), {
    target: { value: '2' },
  })
  expect(
    screen.getByText(/fundos de investimento imobiliário/),
  ).toBeInTheDocument()
})

it('permite usar as abas reais sem forçar o retorno à rota anterior', async () => {
  open()
  await advanceTo('Encontre tudo sobre seus ativos')
  fireEvent.click(screen.getByRole('button', { name: 'Abrir Explorar' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
      '/ativos/explorar',
    ),
  )
  expect(
    screen.getByRole('heading', { name: 'Encontre tudo sobre seus ativos' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('combobox', { name: 'Tipo de ativo' }),
  ).toBeInTheDocument()
})

it('apresenta os botões informativos e retoma o guia após fechar a explicação real', async () => {
  open()
  await advanceTo('Tire suas dúvidas pelo botão de informação')
  expect(
    screen.getByText(/continuam disponíveis a qualquer momento/),
  ).toBeInTheDocument()
  fireEvent.click(
    await screen.findByRole('button', { name: 'Ver uma explicação' }),
  )
  const help = await screen.findByRole('dialog', {
    name: 'Patrimônio e valor investido',
  })
  await waitFor(() =>
    expect(screen.getByTestId('guided-tour')).not.toBeVisible(),
  )
  fireEvent.click(within(help).getByRole('button', { name: 'Fechar' }))
  await waitFor(() => expect(screen.getByTestId('guided-tour')).toBeVisible())
  expect(
    screen.getByRole('heading', {
      name: 'Tire suas dúvidas pelo botão de informação',
    }),
  ).toBeInTheDocument()
})

it('aponta para Desempenho antes da navegação e deixa alertas e notificações no final', async () => {
  open()
  await advanceTo('Abra Desempenho pelo menu')
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
    '/ativos/explorar/PETR4',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Desempenho' }))
  expect(
    await screen.findByRole('heading', { name: 'Acompanhe a rentabilidade' }),
  ).toBeInTheDocument()
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
    '/desempenho/rentabilidade',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('heading', { name: 'Entenda os seus proventos' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('heading', { name: 'Compare antes de tirar conclusões' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('heading', { name: 'Acesse alertas pelo sininho' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('heading', { name: 'Escolha quando quer ser avisado' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  fireEvent.click(screen.getByRole('button', { name: 'Começar a usar' }))
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent('/inicio')
})

it('aponta primeiro para Ativos e só muda de tela quando o usuário navega', async () => {
  open()
  await advanceTo('Abra seus ativos pelo menu')
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
    '/carteiras',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ativos' }))
  expect(
    await screen.findByRole('heading', {
      name: 'Encontre tudo sobre seus ativos',
    }),
  ).toBeInTheDocument()
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
    '/ativos/posicoes',
  )
})

it('leva o ativo escolhido na busca para as próximas dicas, inclusive ao voltar', async () => {
  open()
  await advanceTo('Busque pelo nome ou pelo código')
  fireEvent.click(screen.getByRole('button', { name: 'Digitar na busca' }))
  expect(screen.getByRole('searchbox')).toHaveFocus()
  await waitFor(() =>
    expect(screen.getByText(/O código, chamado ticker/)).not.toBeVisible(),
  )
  fireEvent.click(screen.getByRole('button', { name: 'VALE3 Vale' }))
  expect(
    await screen.findByRole('heading', {
      name: 'Conheça o ativo que você escolheu',
    }),
  ).toBeInTheDocument()
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
    '/ativos/explorar/VALE3',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('heading', { name: 'Guarde o ativo nos favoritos' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('heading', { name: 'Registre uma compra ou venda' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(
    screen.getByRole('heading', { name: 'Veja como o preço mudou' }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }))
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
    '/ativos/explorar/VALE3',
  )
})

it('abre o formulário existente e só cria a carteira após a confirmação', async () => {
  open()
  await advanceTo('Organize seus investimentos em carteiras')
  fireEvent.click(
    await screen.findByRole('button', { name: 'Criar uma carteira' }),
  )
  const dialog = within(screen.getByRole('dialog', { name: 'Nova carteira' }))
  await waitFor(() =>
    expect(screen.getByTestId('guided-tour')).not.toBeVisible(),
  )
  expect(mocks.create).not.toHaveBeenCalled()
  fireEvent.change(dialog.getByRole('textbox'), {
    target: { value: 'Minha carteira' },
  })
  fireEvent.click(dialog.getByRole('button', { name: 'Criar' }))
  expect(mocks.create).toHaveBeenCalledOnce()
  await waitFor(() => expect(screen.getByTestId('guided-tour')).toBeVisible())
  expect(
    screen.getByRole('heading', {
      name: 'Organize seus investimentos em carteiras',
    }),
  ).toBeInTheDocument()
})

it('pede permissão de notificações somente após o comando do usuário na última etapa', async () => {
  open()
  await advanceTo('Seu próximo passo é explorar')
  expect(mocks.toggle).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Ativar notificações' }))
  expect(mocks.toggle).toHaveBeenCalledOnce()
})

it('retoma o progresso da mesma conta e permite rever mesmo após concluir', async () => {
  sessionStorage.setItem(
    'valora:guided-tour:' + mocks.user!.id,
    JSON.stringify({ stepId: 'chart', ticker: 'VALE3', replay: false }),
  )
  const view = open('/inicio')
  expect(
    await screen.findByRole('heading', { name: 'Veja como o preço mudou' }),
  ).toBeInTheDocument()
  expect(screen.getByLabelText('Endereço atual')).toHaveTextContent(
    '/ativos/explorar/VALE3',
  )
  fireEvent.click(screen.getByRole('button', { name: 'Pular' }))
  view.unmount()
  saveFirstAccess(mocks.user!.id, 'completed')
  open('/boas-vindas?rever=1')
  expect(
    await screen.findByRole('heading', {
      name: 'Vamos conhecer o Valora?',
    }),
  ).toBeInTheDocument()
})

it('recalcula o balão quando a área visível diminui com o teclado', async () => {
  const viewport = Object.assign(new EventTarget(), {
    height: 720,
    width: 390,
    offsetTop: 0,
    offsetLeft: 0,
    scale: 1,
  })
  vi.stubGlobal('visualViewport', viewport)
  open()
  await advanceTo('Busque pelo nome ou pelo código')
  const card = screen.getByRole('dialog', {
    name: 'Busque pelo nome ou pelo código',
  })
  viewport.height = 380
  viewport.dispatchEvent(new Event('resize'))
  await waitFor(() =>
    expect(parseFloat(card.style.top) + 280).toBeLessThanOrEqual(380),
  )
  expect(
    parseFloat(card.style.left) + parseFloat(card.style.width),
  ).toBeLessThanOrEqual(390)
})
