import { createPreview, previewReducer, type PreviewAction, type PreviewState } from './sunMoonPreview';

type Session = { state: PreviewState; reveal: PreviewState['lastDraw'] };

export function startSession(state = createPreview()): Session {
  // A rehearsal seed may have draw history. Only a new, accepted pull opens the dialog.
  return { state, reveal: null };
}

export function sessionReducer(session: Session, action: PreviewAction | { type: 'dismiss' }): Session {
  if (action.type === 'dismiss') return startSession(session.state);
  // Lock the preview even for two taps queued before showModal() has run.
  if (session.reveal) return session;
  const state = previewReducer(session.state, action);
  if (state === session.state) return session;
  return { state, reveal: action.type === 'draw' ? state.lastDraw : null };
}
