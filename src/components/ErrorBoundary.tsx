import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** Menangkap error render supaya layar tidak putih total; menampilkan pesan error. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Evenlyns] render error:', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (error) {
      return (
        <div className="grid min-h-screen place-items-center bg-bg px-4">
          <div className="card max-w-md text-center">
            <h1 className="font-display text-xl font-extrabold">Halaman gagal dimuat</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Terjadi error saat menampilkan halaman ini. Coba muat ulang. Kalau masih terjadi,
              kirimkan pesan error di bawah ini.
            </p>
            <pre className="mt-3 max-h-40 overflow-auto rounded-xl bg-surface-2 p-3 text-left text-[11px] break-words text-danger">
              {error.message}
            </pre>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                Muat ulang
              </button>
              <a className="btn btn-outline" href="/">
                Kembali ke beranda
              </a>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
