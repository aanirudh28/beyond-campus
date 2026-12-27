// Auto-save for one note. Lives outside React so closing the panel or switching
// student mid-save never drops what was typed.

export type SendResult =
  | { kind: 'saved'; rev: number }
  | { kind: 'conflict'; rev: number; body: string } // a newer version exists (another tab or device)
  | { kind: 'error'; message: string }

export type NoteState = {
  body: string
  status: 'saved' | 'dirty' | 'saving' | 'error' | 'conflict'
  error: string
}

const SAVE_DELAY = 1000
const RETRY_DELAY = 6000

export class NoteSaver {
  private state: NoteState
  private savedBody: string
  private rev: number
  private newer: { rev: number; body: string } | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private running: Promise<void> | null = null
  private listeners = new Set<() => void>()
  private send: (body: string, rev: number) => Promise<SendResult>
  private delay: number
  private retryDelay: number

  constructor(init: { body: string; rev: number }, send: (body: string, rev: number) => Promise<SendResult>, delay = SAVE_DELAY, retryDelay = RETRY_DELAY) {
    this.state = { body: init.body, status: 'saved', error: '' }
    this.savedBody = init.body
    this.rev = init.rev
    this.send = send
    this.delay = delay
    this.retryDelay = retryDelay
  }

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  getState = () => this.state
  /** True once everything typed is safely on the server. */
  get settled() { return this.state.status === 'saved' }

  private set(patch: Partial<NoteState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach(fn => fn())
  }

  private schedule(ms: number) {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => { void this.flush() }, ms)
  }

  edit(body: string) {
    // in a conflict we keep the typing but wait for the mentor to choose a version
    if (this.state.status === 'conflict') { this.set({ body }); return }
    this.set({ body, status: this.running ? 'saving' : 'dirty', error: '' })
    this.schedule(this.delay)
  }

  /** Save now. Resolves when there is nothing left to send, or a save failed. */
  flush(): Promise<void> {
    clearTimeout(this.timer)
    if (this.running) return this.running
    if (this.state.status === 'conflict') return Promise.resolve()
    if (this.state.body === this.savedBody) {
      if (this.state.status !== 'saved') this.set({ status: 'saved', error: '' })
      return Promise.resolve()
    }
    this.running = this.run().finally(() => { this.running = null })
    return this.running
  }

  private async run() {
    while (this.state.body !== this.savedBody) {
      const sent = this.state.body
      this.set({ status: 'saving', error: '' })
      let res: SendResult
      try { res = await this.send(sent, this.rev) } catch { res = { kind: 'error', message: 'No connection' } }

      if (res.kind === 'error') {
        this.set({ status: 'error', error: res.message })
        this.schedule(this.retryDelay)
        return
      }
      // A "conflict" with exactly our own text means an earlier save landed but its reply got lost.
      if (res.kind === 'conflict' && res.body !== sent) {
        clearTimeout(this.timer)
        this.newer = { rev: res.rev, body: res.body }
        this.set({ status: 'conflict' })
        return
      }
      this.rev = res.rev
      this.savedBody = sent
    }
    clearTimeout(this.timer)
    this.set({ status: 'saved', error: '' })
  }

  /** Settle a conflict: take the newer version, or keep both with this one on top. */
  resolve(choice: 'theirs' | 'both') {
    if (!this.newer) return
    const { rev, body } = this.newer
    this.newer = null
    this.rev = rev
    this.savedBody = body
    this.set({ body: choice === 'theirs' ? body : `${this.state.body}\n\n----- From the other device -----\n${body}`, status: choice === 'theirs' ? 'saved' : 'dirty' })
    if (choice === 'both') void this.flush()
  }
}
