// ==========================================================================
// LIFE OS — SYNC & PERSISTENCE ADAPTER (GitHub API, data.json & Backup)
// ==========================================================================

function getGHConfig() {
  try {
    const raw = localStorage.getItem(GH_CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    repo: 'gustaaffs/LifeOS',
    branch: 'main',
    file: 'data.json'
  };
}

function hasGHConfig() {
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const cfg = getGHConfig();
  return !!(token && cfg.repo);
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const binary = atob(b64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function setSyncSpinning(spinning) {
  document.querySelectorAll('[data-sync-icon]').forEach(icon => {
    icon.classList.toggle('animate-spin', spinning);
  });
}

function updateSyncIndicator(status, text) {
  const dot = document.getElementById('syncDot');
  const label = document.getElementById('syncText');
  const pushBtns = document.querySelectorAll('[data-push-btn]');

  if (!dot || !label) return;

  dot.className = 'w-2 h-2 rounded-full transition-all duration-300 ';

  const dirty = typeof isDirty === 'function' && isDirty();
  pushBtns.forEach(btn => {
    btn.classList.toggle('ring-1', dirty && hasGHConfig());
    btn.classList.toggle('ring-amber-400/60', dirty && hasGHConfig());
  });

  if (status === 'syncing') {
    dot.className += 'bg-amber-400 animate-pulse';
    label.textContent = text || 'Sincronizando...';
    setSyncSpinning(true);
  } else if (status === 'dirty' || (status === 'saved' && dirty && hasGHConfig())) {
    dot.className += 'bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.5)]';
    label.textContent = text || (hasGHConfig() ? 'Não enviado' : 'Salvo local');
    setSyncSpinning(false);
  } else if (status === 'saved') {
    dot.className += 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]';
    label.textContent = text || (hasGHConfig() ? 'Sincronizado' : 'Salvo local');
    setSyncSpinning(false);
  } else if (status === 'remote-newer') {
    dot.className += 'bg-sky-400 animate-pulse';
    label.textContent = text || 'Novidade no GitHub';
    setSyncSpinning(false);
  } else if (status === 'error') {
    dot.className += 'bg-rose-500';
    label.textContent = text || 'Erro sync';
    setSyncSpinning(false);
  } else {
    dot.className += 'bg-slate-400';
    label.textContent = text || 'Local';
    setSyncSpinning(false);
  }
}

// Verificação silenciosa de atualização remota ao abrir o app
async function checkRemoteUpdateSilent() {
  if (!hasGHConfig() || !navigator.onLine) return false;
  const lastSha = localStorage.getItem(GH_LAST_SHA_KEY);
  if (!lastSha) return false;

  try {
    const token = localStorage.getItem(GH_TOKEN_KEY) || '';
    const cfg = getGHConfig();
    const [owner, repo] = cfg.repo.split('/');
    const branch = cfg.branch || 'main';
    const file = cfg.file || 'data.json';

    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${file}?ref=${branch}`, {
      headers: {
        Authorization: 'token ' + token,
        Accept: 'application/vnd.github.v3+json'
      }
    });
    if (!res.ok) return false;
    const json = await res.json();
    if (json.sha && json.sha !== lastSha) {
      updateSyncIndicator('remote-newer', 'Atualização no GitHub');
      showToast('Há dados mais novos no GitHub. Clique em "Puxar" para atualizar.', 'info');
      return true;
    }
  } catch (e) {
    // Falha silenciosa quando offline
  }
  return false;
}

// Puxar dados do GitHub
async function pullFromGitHub(silent = false) {
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const cfg = getGHConfig();

  if (!token || !cfg.repo) {
    if (!silent) showToast('Configure o Token e Repositório nas Configurações', 'error');
    return false;
  }

  if (!silent && isDirty()) {
    const proceed = confirm(
      'Você tem alterações locais que ainda não foram enviadas para o GitHub.\n\nPuxar agora vai sobrescrever seus dados locais. Deseja continuar?'
    );
    if (!proceed) return false;
  }

  updateSyncIndicator('syncing', 'Baixando do GitHub...');
  try {
    const [owner, repo] = cfg.repo.split('/');
    const branch = cfg.branch || 'main';
    const file = cfg.file || 'data.json';

    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${file}?ref=${branch}`, {
      headers: {
        Authorization: 'token ' + token,
        Accept: 'application/vnd.github.v3+json'
      }
    });

    if (!res.ok) {
      throw new Error(`Status ${res.status}: ${res.statusText}`);
    }

    const json = await res.json();
    const decodedStr = base64ToUtf8(json.content || '');
    const remoteData = JSON.parse(decodedStr);

    state = Object.assign(defaultState(), remoteData);
    if (json.sha) {
      localStorage.setItem(GH_LAST_SHA_KEY, json.sha);
    }
    saveState({ fromSync: true });

    updateSyncIndicator('saved', 'Atualizado do GitHub');
    if (!silent) showToast('Dados atualizados com sucesso do GitHub!', 'success');

    window.dispatchEvent(new CustomEvent('lifeos-render-all'));
    return true;
  } catch (err) {
    console.error('Erro ao puxar do GitHub:', err);
    updateSyncIndicator('error', 'Falha ao baixar');
    if (!silent) showToast('Erro ao sincronizar: ' + err.message, 'error');
    return false;
  }
}

// Enviar dados para o GitHub (salvar no data.json do repositório)
async function pushToGitHub(silent = false) {
  const token = localStorage.getItem(GH_TOKEN_KEY) || '';
  const cfg = getGHConfig();

  if (!token || !cfg.repo) {
    if (!silent) showToast('Configure o Token e Repositório do GitHub em Configurações', 'error');
    return false;
  }

  updateSyncIndicator('syncing', 'Enviando ao GitHub...');
  try {
    const [owner, repo] = cfg.repo.split('/');
    const branch = cfg.branch || 'main';
    const file = cfg.file || 'data.json';

    // 1. Obter o SHA atual do arquivo no repositório
    let currentSha = null;
    try {
      const getRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${file}?ref=${branch}`, {
        headers: {
          Authorization: 'token ' + token,
          Accept: 'application/vnd.github.v3+json'
        }
      });
      if (getRes.ok) {
        const fileInfo = await getRes.json();
        currentSha = fileInfo.sha;
      }
    } catch (e) {
      console.warn('Não foi possível obter SHA existente, tentando criar:', e);
    }

    // Detectar se o arquivo remoto mudou desde o último pull/push local
    const lastSha = localStorage.getItem(GH_LAST_SHA_KEY);
    if (!silent && currentSha && lastSha && currentSha !== lastSha) {
      const force = confirm(
        'Atenção: o data.json no GitHub foi alterado por outro dispositivo desde sua última sincronização.\n\nEnviar agora vai sobrescrever a versão remota. Clique em Cancelar para usar "Puxar" primeiro.'
      );
      if (!force) {
        updateSyncIndicator('remote-newer', 'Conflito evitado');
        return false;
      }
    }

    // 2. Codificar JSON em Base64 UTF-8 seguro
    const jsonStr = JSON.stringify(state, null, 2);
    const encodedContent = utf8ToBase64(jsonStr);

    // 3. Fazer PUT commit
    const putBody = {
      message: `Sync Life OS [${new Date().toISOString().replace('T', ' ').slice(0, 19)}]`,
      content: encodedContent,
      branch: branch
    };
    if (currentSha) {
      putBody.sha = currentSha;
    }

    const putRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${file}`, {
      method: 'PUT',
      headers: {
        Authorization: 'token ' + token,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(putBody)
    });

    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || `Erro HTTP ${putRes.status}`);
    }

    const putJson = await putRes.json().catch(() => ({}));
    if (putJson.content && putJson.content.sha) {
      localStorage.setItem(GH_LAST_SHA_KEY, putJson.content.sha);
    }
    clearDirty();

    updateSyncIndicator('saved', 'GitHub Atualizado');
    if (!silent) showToast('Sincronizado e salvo no GitHub!', 'success');
    return true;
  } catch (err) {
    console.error('Erro ao enviar para o GitHub:', err);
    updateSyncIndicator('error', 'Erro ao salvar');
    if (!silent) showToast('Erro ao sincronizar com GitHub: ' + err.message, 'error');
    return false;
  }
}

// Carregar data.json local inicial se localStorage estiver vazio
async function loadInitialDataJsonIfEmpty() {
  const hasLocal = localStorage.getItem(STORAGE_KEY);
  if (!hasLocal) {
    try {
      const res = await fetch('data.json');
      if (res.ok) {
        const initialJson = await res.json();
        state = Object.assign(defaultState(), initialJson);
        saveState({ fromSync: true });
        console.log('Dados iniciais carregados com sucesso do data.json local');
        window.dispatchEvent(new CustomEvent('lifeos-render-all'));
      }
    } catch (e) {
      console.log('Nenhum data.json encontrado ou erro de CORS local:', e);
    }
  }
}

// Exportar Backup para arquivo .json local
function exportDataBackup() {
  const jsonStr = JSON.stringify(state, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lifeos-backup-${toLocalISODate()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Backup exportado com sucesso!', 'success');
}

// Importar Backup de arquivo .json
function importDataBackup(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (typeof parsed === 'object' && parsed !== null) {
        state = Object.assign(defaultState(), parsed);
        saveState();
        showToast('Dados restaurados com sucesso!', 'success');
        window.dispatchEvent(new CustomEvent('lifeos-render-all'));
      } else {
        throw new Error('Arquivo com formato inválido');
      }
    } catch (err) {
      showToast('Erro ao ler arquivo JSON: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
}
