function isTyping(target: EventTarget | null): boolean {
  const element = target instanceof HTMLElement ? target : null;
  return Boolean(element?.closest('input, textarea, select, [contenteditable="true"]'));
}

/** Slash focuses search, Escape clears it, and arrow keys turn the page. */
export function bindBrowseKeys(search: HTMLInputElement | null, onPage: (delta: number) => void): void {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const typing = isTyping(event.target);
    if (event.key === '/' && search && !typing) {
      event.preventDefault();
      search.focus();
      search.select();
      return;
    }
    if (event.key === 'Escape' && search && document.activeElement === search) {
      event.preventDefault();
      if (search.value) {
        search.value = '';
        search.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        search.blur();
      }
      return;
    }
    if (typing) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onPage(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onPage(1);
    }
  });
}
