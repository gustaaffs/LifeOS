// ==========================================================================
// LIFE OS 4.0 — VIEW: CONFIGURAÇÕES (ESTILO SaaS 2 COLUNAS)
// ==========================================================================

function renderSettingsView(container) {
  const cfg = getGHConfig();
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const connected = hasGHConfig();
  const dirty = isDirty();

  container.innerHTML = `
    <div class="page-head" style="padding-bottom:18px;border-bottom:1px solid var(--border);">
      <div>
        <div class="page-eyebrow">Sistema</div>
        <h1 class="page-heading">Configurações</h1>
        <p class="page-sub">Perfil do casal, sincronização com GitHub, backup manual e aplicativo PWA.</p>
      </div>
      <div class="actions-row">
        <span class="badge ${connected ? 'badge-green' : 'badge-neutral'}">${connected ? 'GitHub conectado' : 'Modo local'}</span>
        ${dirty && connected ? '<span class="badge badge-amber">Não enviado</span>' : ''}
      </div>
    </div>

    <!-- Perfil & Salários Padrão -->
    <div class="settings-row">
      <div class="settings-meta">
        <h4>Perfil &amp; Salário Base</h4>
        <p>Nomes exibidos em todo o app e salário fixo aplicado automaticamente a cada novo mês.</p>
      </div>
      <div class="card">
        <div class="input-row">
          <div class="field"><label class="label">Nome 1</label><input type="text" id="setName1" class="input" value="${escapeHtml(state.name1)}"></div>
          <div class="field"><label class="label">Nome 2</label><input type="text" id="setName2" class="input" value="${escapeHtml(state.name2)}"></div>
        </div>
        <div class="input-row">
          <div class="field"><label class="label">Salário Global ${escapeHtml(state.name1)} (R$)</label><input type="number" step="0.01" id="setSal1" class="input mono" value="${Number(state.salaries?.gus || 0)}"></div>
          <div class="field"><label class="label">Salário Global ${escapeHtml(state.name2)} (R$)</label><input type="number" step="0.01" id="setSal2" class="input mono" value="${Number(state.salaries?.maria || 0)}"></div>
        </div>
        <div style="display:flex;justify-content:flex-end;padding-top:12px;border-top:1px solid var(--border);">
          <button class="btn btn-primary btn-sm" onclick="saveProfileSettings()">
            <i data-lucide="check"></i> Salvar Perfil
          </button>
        </div>
      </div>
    </div>

    <!-- Sincronização GitHub -->
    <div class="settings-row">
      <div class="settings-meta">
        <h4>Sincronização GitHub</h4>
        <p>Consome e atualiza o arquivo <code>data.json</code> no seu repositório usando um Personal Access Token salvo apenas localmente.</p>
      </div>
      <div class="card">
        <div class="field">
          <label class="label">GitHub Personal Access Token (PAT)</label>
          <div style="position:relative;">
            <input type="password" id="setGhToken" class="input mono" style="padding-right:38px;" value="${escapeHtml(token)}" placeholder="ghp_xxxxxxxxxxxx">
            <button type="button" class="btn btn-ghost btn-icon" style="position:absolute;right:4px;top:50%;transform:translateY(-50%);width:28px;height:28px;" onclick="toggleSettingsToken()">
              <i id="setTokenEye" data-lucide="eye"></i>
            </button>
          </div>
        </div>
        <div class="input-row-3">
          <div class="field"><label class="label">Repositório</label><input type="text" id="setGhRepo" class="input mono" value="${escapeHtml(cfg.repo)}"></div>
          <div class="field"><label class="label">Branch</label><input type="text" id="setGhBranch" class="input mono" value="${escapeHtml(cfg.branch)}"></div>
          <div class="field"><label class="label">Arquivo</label><input type="text" id="setGhFile" class="input mono" value="${escapeHtml(cfg.file)}"></div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:12px;border-top:1px solid var(--border);">
          <div class="actions-row">
            <button class="btn btn-secondary btn-sm" onclick="pullFromGitHub()"><i data-lucide="download-cloud" data-sync-icon class="text-blue"></i> Puxar</button>
            <button data-push-btn class="btn btn-secondary btn-sm" onclick="pushToGitHub()"><i data-lucide="upload-cloud" data-sync-icon class="text-gold"></i> Enviar</button>
          </div>
          <button class="btn btn-primary btn-sm" onclick="saveGitHubSettings()">
            <i data-lucide="save"></i> Salvar Conexão
          </button>
        </div>
      </div>
    </div>

    <!-- Backup & PWA -->
    <div class="settings-row">
      <div class="settings-meta">
        <h4>Backup &amp; Aplicativo</h4>
        <p>Exporte seus dados em JSON ou instale o Life OS na tela inicial do celular para uso offline.</p>
      </div>
      <div class="card" style="padding:0;overflow:hidden;">
        <div style="padding:16px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--border);">
          <div>
            <div style="font-weight:600;font-size:13.5px;">Backup local (.json)</div>
            <div class="muted" style="font-size:12px;">Baixe ou restaure uma cópia completa dos dados.</div>
          </div>
          <div class="actions-row">
            <button class="btn btn-secondary btn-sm" onclick="exportDataBackup()"><i data-lucide="download" class="text-green"></i> Exportar</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              <i data-lucide="upload" class="text-blue"></i> Importar
              <input type="file" accept=".json" class="hidden" onchange="importDataBackup(event)">
            </label>
          </div>
        </div>
        <div style="padding:16px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:600;font-size:13.5px;">Instalar aplicativo (PWA)</div>
            <div class="muted" style="font-size:12px;">Abre em tela cheia no celular e funciona offline.</div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="promptInstallPWA()"><i data-lucide="smartphone" class="text-gold"></i> Instalar App</button>
        </div>
      </div>
    </div>

    <!-- Zona de Perigo -->
    <div class="settings-row">
      <div class="settings-meta">
        <h4 class="text-red">Zona de Perigo</h4>
        <p>Apaga os dados salvos apenas neste navegador. Não altera o arquivo no GitHub.</p>
      </div>
      <div class="card" style="border-color:var(--red-border);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:600;font-size:13.5px;">Resetar dados locais</div>
          <div class="muted" style="font-size:12px;">Limpa o <code>localStorage</code> deste dispositivo.</div>
        </div>
        <button class="btn btn-danger btn-sm" onclick="resetLocalStorageData()">
          <i data-lucide="trash-2"></i> Resetar Local
        </button>
      </div>
    </div>
  `;
}

function toggleSettingsToken() {
  const input = document.getElementById('setGhToken');
  const eye = document.getElementById('setTokenEye');
  if (!input) return;
  const isText = input.type === 'text';
  input.type = isText ? 'password' : 'text';
  if (eye) {
    eye.setAttribute('data-lucide', isText ? 'eye' : 'eye-off');
    refreshIcons();
  }
}

function saveProfileSettings() {
  const n1 = document.getElementById('setName1')?.value.trim();
  const n2 = document.getElementById('setName2')?.value.trim();
  const s1 = parseFloat(document.getElementById('setSal1')?.value) || 0;
  const s2 = parseFloat(document.getElementById('setSal2')?.value) || 0;

  if (n1) state.name1 = n1;
  if (n2) state.name2 = n2;
  state.salaries = { gus: s1, maria: s2 };
  saveState();
  updateShellIdentity();
  showToast('Perfil e salários salvos!', 'success');
  renderCurrentView();
}

function saveGitHubSettings() {
  const token = document.getElementById('setGhToken')?.value.trim() || '';
  const repo = document.getElementById('setGhRepo')?.value.trim() || 'gustaaffs/LifeOS';
  const branch = document.getElementById('setGhBranch')?.value.trim() || 'main';
  const file = document.getElementById('setGhFile')?.value.trim() || 'data.json';

  localStorage.setItem(GH_TOKEN_KEY, token);
  localStorage.setItem(GH_CONFIG_KEY, JSON.stringify({ repo, branch, file }));
  updateSyncUI(isDirty() ? 'dirty' : 'saved');
  showToast('Conexão com GitHub salva!', 'success');
  renderCurrentView();
}

async function resetLocalStorageData() {
  const ok = await confirmDialog({
    title: 'Resetar todos os dados locais?',
    message: 'Isso limpa o navegador atual. Certifique-se de que seus dados estão salvos no GitHub ou em um backup.',
    confirmLabel: 'Resetar'
  });
  if (!ok) return;
  localStorage.removeItem(STORAGE_KEY);
  clearDirty();
  state = defaultState();
  saveState({ fromSync: true });
  showToast('Dados locais resetados.', 'info');
  navigate('inicio');
}
