// Only page decoration listens to these attributes. The boards own the
// lifetime from visible lift until release, cancellation, or unmount.
export function isBoardPieceDragging() {
  return document.body.hasAttribute('data-basic-mouse-drag') ||
    document.body.hasAttribute('data-weird-piece-drag');
}
