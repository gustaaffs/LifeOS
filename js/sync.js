// ==========================================================================
// LIFE OS 4.0 — GITHUB JSON SYNC & LOCAL BACKUP
// ==========================================================================

function getGHConfig() {
  try {
    const raw = localStorage.getItem(GH_CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { repo: 'gustaaffs/LifeOS', branch: 'main', file: 'data.json' };
}

function hasGHConfig() {
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const cfg = getGHConfig();
  return !!(token && cfg.repo);
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const binary = atob(String(b64 || '').replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

function updateSyncUI(status, text) {
  const dot = document.getElementById('syncDot');
  const label = document.getElementById('syncText');
  const dirty = isDirty() && hasGHConfig();

  document.querySelectorAll('[data-sync-icon]').forEach(el => {
    el.classList.toggle('spin', status === 'syncing');
  });
  document.querySelectorAll('[data-push-btn]').forEach(btn => {
    btn.classList.toggle('btn-highlight', dirty);
  });

  if (!dot || !label) return;
  dot.className = 'sync-dot';

  if (status === 'syncing') {
    dot.classList.add('syncing');
    label.textContent = text || 'Sincronizando...';
  } else if (status === 'remote') {
    dot.classList.add('remote');
    label.textContent = text || 'Novidade no GitHub';
  } else if (status === 'error') {
    dot.classList.add('error');
    label.textContent = text || 'Erro de sync';
  } else if (status === 'dirty' || dirty) {
    dot.classList.add('dirty');
    label.textContent = text || 'Não enviado';
  } else {
    label.textContent = text || (hasGHConfig() ? 'Sincronizado' : 'Salvo local');
  }
}

async function checkRemoteUpdateSilent() {
  if (!hasGHConfig() || !navigator.onLine) return false;
  const lastSha = localStorage.getItem(GH_LAST_SHA_KEY);
  if (!lastSha) return false;

  try {
    const token = localStorage.getItem(GH_TOKEN_KEY) || '';
    const cfg = getGHConfig();
    const [owner, repo] = cfg.repo.split('/');
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${cfg.file || 'data.json'}?ref=${cfg.branch || 'main'}`,
      { headers: { Authorization: 'token ' + token, Accept: 'application/vnd.github.v3+json' } }
    );
    if (!res.ok) return false;
    const json = await res.json();
    if (json.sha && json.sha !== lastSha) {
      updateSyncUI('remote', 'Atualização no GitHub');
      showToast('Há dados mais novos no GitHub. Use "Puxar" para atualizar.', 'info');
      return true;
    }
  } catch (e) {}
  return false;
}

async function pullFromGitHub(silent = false) {
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const cfg = getGHConfig();
  if (!token || !cfg.repo) {
    if (!silent) showToast('Configure o Token e Repositório em Configurações.', 'error');
    return false;
  }

  if (!silent && isDirty()) {
    const ok = await confirmDialog({
      title: 'Sobrescrever alterações locais?',
      message: 'Você tem alterações locais não enviadas ao GitHub. Puxar agora vai substituí-las pela versão da nuvem.',
      confirmLabel: 'Puxar mesmo assim',
      danger: true
    });
    if (!ok) return false;
  }

  updateSyncUI('syncing', 'Baixando...');
  try {
    const [owner, repo] = cfg.repo.split('/');
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${cfg.file || 'data.json'}?ref=${cfg.branch || 'main'}`,
      { headers: { Authorization: 'token ' + token, Accept: 'application/vnd.github.v3+json' } }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = await res.json();
    const remoteData = JSON.parse(base64ToUtf8(json.content));
    state = normalizeState(remoteData);
    if (json.sha) localStorage.setItem(GH_LAST_SHA_KEY, json.sha);

    saveState({ fromSync: true });
    updateSyncUI('saved', 'Atualizado');
    if (!silent) showToast('Dados puxados do GitHub com sucesso!', 'success');
    window.dispatchEvent(new CustomEvent('lifeos-render'));
    return true;
  } catch (err) {
    console.error(err);
    updateSyncUI('error', 'Falha ao baixar');
    if (!silent) showToast('Erro ao puxar do GitHub: ' + err.message, 'error');
    return false;
  }
}

async function pushToGitHub(silent = false) {
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const cfg = getGHConfig();
  if (!token || !cfg.repo) {
    if (!silent) showToast('Configure o Token e Repositório em Configurações.', 'error');
    return false;
  }

  updateSyncUI('syncing', 'Enviando...');
  try {
    const [owner, repo] = cfg.repo.split('/');
    const branch = cfg.branch || 'main';
    const file = cfg.file || 'data.json';

    let currentSha = null;
    try {
      const getRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${file}?ref=${branch}`,
        { headers: { Authorization: 'token ' + token, Accept: 'application/vnd.github.v3+json' } }
      );
      if (getRes.ok) {
        const info = await getRes.json();
        currentSha = info.sha;
      }
    } catch (e) {}

    const lastSha = localStorage.getItem(GH_LAST_SHA_KEY);
    if (!silent && currentSha && lastSha && currentSha !== lastSha) {
      const ok = await confirmDialog({
        title: 'Conflito detectado no GitHub',
        message: 'O data.json remoto mudou desde sua última sincronização. Enviar agora vai sobrescrever os dados de outro dispositivo.',
        confirmLabel: 'Sobrescrever remoto',
        danger: true
      });
      if (!ok) {
        updateSyncUI('remote', 'Conflito evitado');
        return false;
      }
    }

    const body = {
      message: `Sync Life OS [${new Date().toISOString().replace('T', ' ').slice(0, 19)}]`,
      content: utf8ToBase64(JSON.stringify(state, null, 2)),
      branch
    };
    if (currentSha) body.sha = currentSha;

    const putRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${file}`, {
      method: 'PUT',
      headers: {
        Authorization: 'token ' + token,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || `HTTP ${putRes.status}`);
    }

    const putJson = await putRes.json().catch(() => ({}));
    if (putJson.content?.sha) localStorage.setItem(GH_LAST_SHA_KEY, putJson.content.sha);
    clearDirty();
    updateSyncUI('saved', 'Sincronizado');
    if (!silent) showToast('Dados enviados para o GitHub!', 'success');
    window.dispatchEvent(new CustomEvent('lifeos-render'));
    return true;
  } catch (err) {
    console.error(err);
    updateSyncUI('error', 'Erro ao enviar');
    if (!silent) showToast('Erro ao enviar ao GitHub: ' + err.message, 'error');
    return false;
  }
}

async function loadInitialDataIfEmpty() {
  if (localStorage.getItem(STORAGE_KEY)) return;
  try {
    const res = await fetch('data.json');
    if (res.ok) {
      state = normalizeState(await res.json());
      saveState({ fromSync: true });
    }
  } catch (e) {}
}

function exportDataBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lifeos-backup-${toLocalISODate()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Backup JSON exportado!', 'success');
}

function importDataBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || typeof parsed !== 'object') throw new Error('Formato inválido');
      state = normalizeState(parsed);
      saveState();
      showToast('Backup restaurado com sucesso!', 'success');
      window.dispatchEvent(new CustomEvent('lifeos-render'));
    } catch (err) {
      showToast('Erro ao importar: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}
