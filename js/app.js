// ==========================================================================
// LIFE OS — APP CONTROLLER & SHELL NAVIGATION
// ==========================================================================

let currentPage = 'hoje';

function showPage(page) {
  currentPage = page;

  document.querySelectorAll('.app-page-section').forEach(el => {
    el.classList.toggle('hidden', el.dataset.page !== page);
  });

  document.querySelectorAll('.app-sidebar .nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });

  document.querySelectorAll('.mobile-nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });

  const monthNav = document.getElementById('topbarMonthNav');
  if (monthNav) {
    monthNav.classList.toggle('hidden', page !== 'financas');
  }

  const titleMap = {
    hoje: 'Hoje',
    financas: 'Finanças',
    viagens: 'Viagens',
    casa: 'Casa & Rotina',
    estudos: 'Estudos & Foco',
    config: 'Configurações'
  };
  const titleEl = document.getElementById('topbarPageTitle');
  if (titleEl) titleEl.textContent = titleMap[page] || 'Life OS';

  if (page === 'hoje' && typeof initHomeModule === 'function') {
    initHomeModule();
  } else if (page === 'financas' && typeof initFinanceModule === 'function') {
    initFinanceModule();
  } else if (page === 'viagens' && typeof initTravelModule === 'function') {
    initTravelModule();
  } else if (page === 'casa' && typeof initTasksModule === 'function') {
    initTasksModule();
  } else if (page === 'estudos' && typeof initStudyModule === 'function') {
    initStudyModule();
  } else if (page === 'config') {
    renderConfigView();
  }

  if (window.lucide) lucide.createIcons();
}

// ===================== CONFIGURAÇÕES (LAYOUT SaaS PROFISSIONAL) =====================

function toggleTokenVisibility() {
  const input = document.getElementById('cfgToken');
  const icon = document.getElementById('cfgTokenEyeIcon');
  if (!input) return;
  const showing = input.type === 'text';
  input.type = showing ? 'password' : 'text';
  if (icon) {
    icon.setAttribute('data-lucide', showing ? 'eye' : 'eye-off');
    if (window.lucide) lucide.createIcons();
  }
}

function renderConfigView() {
  const container = document.getElementById('configTabContent');
  if (!container) return;

  const cfg = getGHConfig();
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const connected = hasGHConfig();
  const dirty = typeof isDirty === 'function' && isDirty();
  const i1 = (state.name1 || 'G').trim().charAt(0).toUpperCase();
  const i2 = (state.name2 || 'M').trim().charAt(0).toUpperCase();

  container.innerHTML = `
    <div class="max-w-4xl mx-auto">
      <!-- Cabeçalho de Configurações -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div>
          <h3 class="text-xl font-bold text-white tracking-tight">Preferências do Sistema</h3>
          <p class="text-xs text-zinc-400 mt-1">Gerencie perfil do casal, sincronização em nuvem, backups e aplicativo.</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="badge ${connected ? 'badge-green' : 'badge-red'}">
            <span class="w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-rose-400'}"></span>
            ${connected ? 'GitHub conectado' : 'Modo local'}
          </span>
          ${dirty && connected ? `<span class="badge" style="background: rgba(251,191,36,0.12); color: #fcd34d; border: 1px solid rgba(251,191,36,0.25);">Não enviado</span>` : ''}
        </div>
      </div>

      <!-- Seção 1: Perfil do Casal & Salário Base -->
      <div class="settings-section">
        <div class="settings-meta">
          <h4>Perfil &amp; Renda Base</h4>
          <p>Define os nomes exibidos no app e o salário padrão aplicado automaticamente a cada novo mês.</p>
          <div class="flex items-center gap-2.5 mt-4">
            <div class="couple-avatars">
              <span class="couple-avatar couple-avatar-1" style="width:28px;height:28px;font-size:11px;">${escapeHtml(i1)}</span>
              <span class="couple-avatar couple-avatar-2" style="width:28px;height:28px;font-size:11px;">${escapeHtml(i2)}</span>
            </div>
            <span class="text-xs text-zinc-300 font-medium">${escapeHtml(state.name1)} &amp; ${escapeHtml(state.name2)}</span>
          </div>
        </div>
        <div class="surface-card p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-3">
              <div>
                <label class="form-label">Nome 1</label>
                <input type="text" id="cfgName1" value="${escapeHtml(state.name1)}" class="form-control">
              </div>
              <div>
                <label class="form-label">Salário Padrão ${escapeHtml(state.name1)} (R$)</label>
                <input type="number" step="0.01" id="cfgSal1" value="${Number(state.salaries?.gus) || 0}" class="form-control font-mono">
              </div>
            </div>
            <div class="space-y-3">
              <div>
                <label class="form-label">Nome 2</label>
                <input type="text" id="cfgName2" value="${escapeHtml(state.name2)}" class="form-control">
              </div>
              <div>
                <label class="form-label">Salário Padrão ${escapeHtml(state.name2)} (R$)</label>
                <input type="number" step="0.01" id="cfgSal2" value="${Number(state.salaries?.maria) || 0}" class="form-control font-mono">
              </div>
            </div>
          </div>
          <div class="flex items-center justify-between pt-3 border-t border-white/[0.06] gap-3 flex-wrap">
            <span class="text-[11px] text-zinc-500">Exceções mensais podem ser ajustadas direto em Finanças.</span>
            <button class="btn btn-primary btn-sm" onclick="saveIdentityConfig()">
              <i data-lucide="check" class="w-3.5 h-3.5"></i> Salvar perfil
            </button>
          </div>
        </div>
      </div>

      <!-- Seção 2: Sincronização GitHub -->
      <div class="settings-section">
        <div class="settings-meta">
          <h4>Sincronização GitHub</h4>
          <p>Mantém seu <code>data.json</code> atualizado via GitHub API usando um Personal Access Token salvo apenas neste navegador.</p>
        </div>
        <div class="surface-card p-5 space-y-4">
          <div>
            <label class="form-label">Personal Access Token (PAT)</label>
            <div class="relative">
              <input type="password" id="cfgToken" value="${escapeHtml(token)}" placeholder="ghp_xxxxxxxxxxxx" class="form-control font-mono text-xs pr-10">
              <button type="button" onclick="toggleTokenVisibility()" class="absolute right-2 top-1/2 -translate-y-1/2 btn btn-ghost btn-icon w-7 h-7" title="Mostrar ou ocultar token" aria-label="Mostrar ou ocultar token">
                <i id="cfgTokenEyeIcon" data-lucide="eye" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="form-label">Repositório</label>
              <input type="text" id="cfgRepo" value="${escapeHtml(cfg.repo || 'gustaaffs/LifeOS')}" class="form-control font-mono text-xs">
            </div>
            <div>
              <label class="form-label">Branch</label>
              <input type="text" id="cfgBranch" value="${escapeHtml(cfg.branch || 'main')}" class="form-control font-mono text-xs">
            </div>
            <div>
              <label class="form-label">Arquivo</label>
              <input type="text" id="cfgFile" value="${escapeHtml(cfg.file || 'data.json')}" class="form-control font-mono text-xs">
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
            <div class="flex items-center gap-2">
              <button class="btn btn-secondary btn-sm" onclick="pullFromGitHub()">
                <i data-lucide="download-cloud" data-sync-icon class="w-3.5 h-3.5 text-sky-400"></i> Puxar
              </button>
              <button data-push-btn class="btn btn-secondary btn-sm" onclick="pushToGitHub()">
                <i data-lucide="upload-cloud" data-sync-icon class="w-3.5 h-3.5 text-amber-300"></i> Enviar
              </button>
            </div>
            <button class="btn btn-primary btn-sm" onclick="saveGHConfig()">
              <i data-lucide="save" class="w-3.5 h-3.5"></i> Salvar conexão
            </button>
          </div>
        </div>
      </div>

      <!-- Seção 3: Backup & Aplicativo -->
      <div class="settings-section">
        <div class="settings-meta">
          <h4>Dados &amp; Aplicativo</h4>
          <p>Exporte uma cópia de segurança manual em JSON ou instale o Life OS como aplicativo nativo no celular.</p>
        </div>
        <div class="surface-card divide-y divide-white/[0.06]">
          <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="text-sm font-medium text-white">Backup manual (.json)</div>
              <div class="text-xs text-zinc-400">Baixe ou restaure todos os dados localmente.</div>
            </div>
            <div class="flex items-center gap-2">
              <button class="btn btn-secondary btn-sm" onclick="exportDataBackup()">
                <i data-lucide="download" class="w-3.5 h-3.5 text-emerald-400"></i> Exportar
              </button>
              <label class="btn btn-secondary btn-sm cursor-pointer">
                <i data-lucide="upload" class="w-3.5 h-3.5 text-sky-400"></i> Importar
                <input type="file" accept=".json" class="hidden" onchange="importDataBackup(event)">
              </label>
            </div>
          </div>

          <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="text-sm font-medium text-white">Instalar aplicativo (PWA)</div>
              <div class="text-xs text-zinc-400">Funciona offline durante viagens após o primeiro acesso.</div>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="promptInstallPWA()">
              <i data-lucide="smartphone" class="w-3.5 h-3.5 text-amber-300"></i> Instalar app
            </button>
          </div>
        </div>
      </div>

      <!-- Seção 4: Zona de Perigo -->
      <div class="settings-section">
        <div class="settings-meta">
          <h4 class="text-rose-400">Zona de Perigo</h4>
          <p>Remove todos os dados salvos no navegador atual. Não afeta o arquivo já enviado ao GitHub.</p>
        </div>
        <div class="surface-card p-4 border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="text-sm font-medium text-white">Resetar dados locais</div>
            <div class="text-xs text-zinc-400">Limpa o <code>localStorage</code> deste dispositivo.</div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="resetAllData()">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Resetar local
          </button>
        </div>
      </div>
    </div>
  `;

  if (window.lucide) lucide.createIcons();
}

function saveIdentityConfig() {
  const n1 = document.getElementById('cfgName1')?.value.trim();
  const n2 = document.getElementById('cfgName2')?.value.trim();
  const s1 = parseFloat(document.getElementById('cfgSal1')?.value) || 0;
  const s2 = parseFloat(document.getElementById('cfgSal2')?.value) || 0;

  if (n1) state.name1 = n1;
  if (n2) state.name2 = n2;
  if (!state.salaries) state.salaries = {};
  state.salaries.gus = s1;
  state.salaries.maria = s2;

  saveState();
  updateBrandLabels();
  renderConfigView();
  showToast('Perfil e salários padrão atualizados!', 'success');
}

function saveGHConfig() {
  const token = document.getElementById('cfgToken')?.value.trim() || '';
  const repo = document.getElementById('cfgRepo')?.value.trim() || '';
  const branch = document.getElementById('cfgBranch')?.value.trim() || 'main';
  const file = document.getElementById('cfgFile')?.value.trim() || 'data.json';

  localStorage.setItem(GH_TOKEN_KEY, token);
  localStorage.setItem(GH_CONFIG_KEY, JSON.stringify({ repo, branch, file }));

  showToast('Conexão com GitHub salva!', 'success');
  updateSyncIndicator(isDirty() ? 'dirty' : 'saved');
  renderConfigView();
}

function resetAllData() {
  if (confirm('Tem certeza absoluta que deseja resetar os dados locais? Certifique-se de ter um backup antes.')) {
    localStorage.removeItem(STORAGE_KEY);
    clearDirty();
    state = defaultState();
    saveState({ fromSync: true });
    showToast('Dados resetados com sucesso!', 'info');
    showPage('hoje');
  }
}

function updateBrandLabels() {
  const brandSub = document.getElementById('sidebarBrandSub');
  if (brandSub) brandSub.textContent = `${state.name1} & ${state.name2}`;

  const av1 = document.getElementById('sidebarAvatar1');
  const av2 = document.getElementById('sidebarAvatar2');
  if (av1) av1.textContent = (state.name1 || 'G').trim().charAt(0).toUpperCase();
  if (av2) av2.textContent = (state.name2 || 'M').trim().charAt(0).toUpperCase();
}

// ===================== MODAIS & TOAST =====================

function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('active');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('active');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop.active').forEach(m => m.classList.remove('active'));
  }
});
document.addEventListener('click', (e) => {
  if (e.target && e.target.classList && e.target.classList.contains('modal-backdrop') && e.target.classList.contains('active')) {
    e.target.classList.remove('active');
  }
});

function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const t = document.createElement('div');
  t.className = `toast toast-${type}`;

  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle-2';
  if (type === 'error') iconName = 'alert-triangle';

  t.innerHTML = `
    <i data-lucide="${iconName}" class="w-4 h-4 shrink-0"></i>
    <span>${escapeHtml(msg)}</span>
  `;
  container.appendChild(t);
  if (window.lucide) lucide.createIcons();

  requestAnimationFrame(() => {
    t.classList.add('show');
  });

  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => {
      if (t.parentNode) t.parentNode.removeChild(t);
    }, 300);
  }, 3500);
}

// ===================== INICIALIZAÇÃO DA APLICAÇÃO =====================

window.addEventListener('DOMContentLoaded', async () => {
  await loadInitialDataJsonIfEmpty();

  updateBrandLabels();
  updateSyncIndicator(isDirty() ? 'dirty' : 'saved');
  showPage('hoje');

  if (typeof checkRemoteUpdateSilent === 'function') {
    checkRemoteUpdateSilent();
  }

  window.addEventListener('lifeos-render-all', () => {
    updateBrandLabels();
    showPage(currentPage);
  });
});
