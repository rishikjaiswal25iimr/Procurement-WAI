import { Component } from 'react';
import { STORAGE_KEY } from '../state/schema.js';

export class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('ProcureIQ error', error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ padding: 32, fontFamily: 'system-ui', maxWidth: 640 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600 }}>ProcureIQ hit an unexpected error</h1>
        <p style={{ margin: '12px 0', color: '#475569' }}>{String(this.state.error?.message || this.state.error)}</p>
        <button type="button" style={{ padding: '8px 14px', background: '#0d9488', color: 'white', borderRadius: 8 }}
          onClick={() => { try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ } window.location.href = '/'; }}>
          Reset saved data and reload
        </button>
      </div>
    );
  }
}
