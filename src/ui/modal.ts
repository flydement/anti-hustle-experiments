import { escapeHtml } from '../domain/format';

export function openDialog(dialog: HTMLDialogElement): void {
  if (!dialog.open) dialog.showModal();
  document.body.classList.add('modal-open');
}

export function closeDialog(dialog: HTMLDialogElement): void {
  dialog.close();
  if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
}

export function wireDialog(dialog: HTMLDialogElement): void {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!inside) closeDialog(dialog);
  });
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
  });
}

export function confirmAction(title: string, message: string, confirmLabel = '确认'): Promise<boolean> {
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `
    <div class="dialog-head"><h2>${escapeHtml(title)}</h2><button class="icon-btn" type="button" data-close aria-label="关闭">✕</button></div>
    <div class="dialog-body">
      <p>${escapeHtml(message)}</p>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-close>取消</button><button class="btn btn-primary" type="button" data-confirm>${escapeHtml(confirmLabel)}</button></div>
    </div>`;
  document.body.appendChild(dialog);
  wireDialog(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'confirm');
      dialog.remove();
    }, { once: true });
    dialog.querySelector('[data-confirm]')!.addEventListener('click', () => dialog.close('confirm'));
    dialog.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => dialog.close('cancel')));
    openDialog(dialog);
  });
}
