// ==========================================================================
// LIFE OS 4.0 — UI ENGINE (MODALS, BOTTOM SHEETS, CONFIRM, TOASTS)
// ==========================================================================

let activeModalSubmit = null;

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function showToast(msg, type = 'info') {
  const stack = document.getElementById('toastStack');
  if (!stack) return;

  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const icon = type === 'success' ? 'check-circle-2' : type === 'error' ? 'alert-triangle' : 'info';
  el.innerHTML = `<i data-lucide="${icon}"></i><span>${escapeHtml(msg)}</span>`;
  stack.appendChild(el);
  refreshIcons();

  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

function openModal({ title, subtitle = '', bodyHtml = '', submitLabel = 'Salvar', cancelLabel = 'Cancelar', danger = false, hideFooter = false, onSubmit = null }) {
  const backdrop = document.getElementById('appModal');
  if (!backdrop) return;

  activeModalSubmit = onSubmit;

  backdrop.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-handle"></div>
      <div class="modal-head">
        <div class="min-w-0">
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          ${subtitle ? `<p class="modal-sub">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button type="button" class="btn btn-ghost btn-icon" onclick="closeModal()" aria-label="Fechar">
          <i data-lucide="x"></i>
        </button>
      </div>
      <form id="dynamicModalForm">
        <div class="modal-body">${bodyHtml}</div>
        ${hideFooter ? '' : `
          <div class="modal-foot">
            <button type="button" class="btn btn-ghost btn-sm" onclick="closeModal()">${escapeHtml(cancelLabel)}</button>
            ${onSubmit ? `<button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm">${escapeHtml(submitLabel)}</button>` : ''}
          </div>
        `}
      </form>
    </div>
  `;

  const form = document.getElementById('dynamicModalForm');
  if (form && onSubmit) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const result = onSubmit(form);
      if (result !== false) closeModal();
    });
  }

  refreshIcons();
  requestAnimationFrame(() => backdrop.classList.add('open'));
}

function closeModal() {
  const backdrop = document.getElementById('appModal');
  if (!backdrop) return;
  backdrop.classList.remove('open');
  activeModalSubmit = null;
}

function confirmDialog({ title = 'Confirmar ação', message = '', confirmLabel = 'Confirmar', danger = true }) {
  return new Promise((resolve) => {
    const backdrop = document.getElementById('appModal');
    if (!backdrop) return resolve(false);

    backdrop.innerHTML = `
      <div class="modal-card" role="alertdialog" aria-modal="true" style="max-width: 420px;">
        <div class="modal-handle"></div>
        <div class="modal-head">
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn btn-ghost btn-icon" id="confirmCancelX" aria-label="Fechar">
            <i data-lucide="x"></i>
          </button>
        </div>
        <div class="modal-body">
          <p style="font-size: 13.5px; color: var(--text-2); line-height: 1.55;">${escapeHtml(message)}</p>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-ghost btn-sm" id="confirmCancelBtn">Cancelar</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" id="confirmOkBtn">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `;

    const finish = (val) => {
      closeModal();
      resolve(val);
    };

    document.getElementById('confirmCancelBtn').onclick = () => finish(false);
    document.getElementById('confirmCancelX').onclick = () => finish(false);
    document.getElementById('confirmOkBtn').onclick = () => finish(true);

    refreshIcons();
    requestAnimationFrame(() => backdrop.classList.add('open'));
  });
}

function openMobileMoreSheet() {
  const dirty = isDirty() && hasGHConfig();
  openModal({
    title: 'Mais módulos',
    subtitle: `${state.name1} & ${state.name2}`,
    hideFooter: true,
    bodyHtml: `
      <div class="more-grid" style="margin-bottom: 16px;">
        <button type="button" class="more-tile" onclick="closeModal(); navigate('recorrentes')">
          <i data-lucide="repeat"></i>
          <span>Recorrentes</span>
          <small>Contas fixas do mês</small>
        </button>
        <button type="button" class="more-tile" onclick="closeModal(); navigate('cofrinhos')">
          <i data-lucide="piggy-bank"></i>
          <span>Cofrinhos</span>
          <small>Metas e reservas</small>
        </button>
        <button type="button" class="more-tile" onclick="closeModal(); navigate('tarefas')">
          <i data-lucide="check-square"></i>
          <span>Tarefas</span>
          <small>Rotina da casa</small>
        </button>
        <button type="button" class="more-tile" onclick="closeModal(); navigate('config')">
          <i data-lucide="settings"></i>
          <span>Configurações</span>
          <small>Perfil, GitHub e PWA</small>
        </button>
      </div>
      <div class="card" style="padding: 12px 14px; background: rgba(255,255,255,0.025);">
        <div class="sync-head" style="margin-bottom: 8px;">
          <span>Sincronização GitHub</span>
          <span class="badge ${dirty ? 'badge-amber' : (hasGHConfig() ? 'badge-green' : 'badge-neutral')}">
            ${dirty ? 'Não enviado' : (hasGHConfig() ? 'Conectado' : 'Local')}
          </span>
        </div>
        <div class="sync-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal(); pullFromGitHub()">
            <i data-lucide="download-cloud" style="color: var(--blue)"></i> Puxar
          </button>
          <button type="button" class="btn ${dirty ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="closeModal(); pushToGitHub()">
            <i data-lucide="upload-cloud"></i> Enviar
          </button>
        </div>
      </div>
    `
  });
}

function ownerOptionsHtml(selected = 'casal', includeCouple = true) {
  return `
    ${includeCouple ? `<option value="casal" ${selected === 'casal' ? 'selected' : ''}>Casal (Conjunto)</option>` : ''}
    <option value="gus" ${selected === 'gus' ? 'selected' : ''}>${escapeHtml(state.name1)}</option>
    <option value="maria" ${selected === 'maria' ? 'selected' : ''}>${escapeHtml(state.name2)}</option>
  `;
}

function categoryOptionsHtml(selected = 'Casa') {
  return getAllCategories()
    .map(c => `<option value="${escapeHtml(c)}" ${c === selected ? 'selected' : ''}>${escapeHtml(c)}</option>`)
    .join('');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

document.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'appModal' && e.target.classList.contains('open')) {
    closeModal();
  }
});
