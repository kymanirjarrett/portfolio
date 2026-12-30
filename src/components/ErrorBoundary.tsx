import { Component, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Shown in place of the children once they fail. Nothing by default. */
  fallback?: ReactNode
  onError?: () => void
}

/**
 * Keeps a failure where it happened. Without it, one file that fails to load (a dropped
 * connection, or an old tab after a deploy) takes the whole site down to a blank page.
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  // React already logs the error itself.
  componentDidCatch() {
    this.props.onError?.()
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
