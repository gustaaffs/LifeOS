// ==========================================================================
// LIFE OS 4.0 — VIEW: TAREFAS & ROTINA DA CASA
// ==========================================================================

let taskTab = 'hoje';
let taskOwnerFilter = 'all';

function renderTasksView(container) {
  const today = toLocalISODate();
  const todayDow = new Date().getDay();
  const allTasks = state.tasks || [];
  const checks = state.taskChecks || {};

  const todayTasks = allTasks.filter(t => {
    if (t.freq === 'once') return t.date === today;
    if (t.freq === 'weekly') return !Array.isArray(t.days) || t.days.includes(todayDow);
    return true;
  });

  const doneCount = todayTasks.filter(t => !!checks[today + '_' + t.id]).length;
  const pct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 100;

  const baseList = taskTab === 'hoje' ? todayTasks : allTasks;
  const visible = baseList.filter(t => taskOwnerFilter === 'all' || t.owner === taskOwnerFilter);

  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="page-eyebrow">Casa &amp; Rotina</div>
        <h1 class="page-heading">Tarefas</h1>
        <p class="page-sub">Rotina diária, semanal e pontual compartilhada entre o casal.</p>
      </div>
      <div class="actions-row">
        <button class="btn btn-primary btn-sm" onclick="openTaskModal()">
          <i data-lucide="plus"></i> Nova Tarefa
        </button>
      </div>
    </div>

    <div class="grid grid-3 mb-24">
      <div class="card">
        <div class="kpi-label"><span>Tarefas de Hoje</span></div>
        <div class="kpi-value mono">${todayTasks.length}</div>
        <div class="kpi-sub">${doneCount} concluídas · ${todayTasks.length - doneCount} pendentes</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Progresso do Dia</span><span class="badge badge-green">${pct}%</span></div>
        <div class="kpi-value mono text-green">${pct}%</div>
        <div class="progress mt-12"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Total Cadastrado</span></div>
        <div class="kpi-value mono">${allTasks.length}</div>
        <div class="kpi-sub">Diárias, semanais e pontuais</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="segmented">
          <button type="button" class="seg-btn ${taskTab === 'hoje' ? 'active' : ''}" onclick="taskTab = 'hoje'; renderCurrentView();">Hoje (${todayTasks.length})</button>
          <button type="button" class="seg-btn ${taskTab === 'todas' ? 'active' : ''}" onclick="taskTab = 'todas'; renderCurrentView();">Todas (${allTasks.length})</button>
        </div>
        <select class="select" style="width:auto;min-width:140px;" onchange="taskOwnerFilter = this.value; renderCurrentView();">
          <option value="all" ${taskOwnerFilter === 'all' ? 'selected' : ''}>Todos</option>
          <option value="casal" ${taskOwnerFilter === 'casal' ? 'selected' : ''}>Casal</option>
          <option value="gus" ${taskOwnerFilter === 'gus' ? 'selected' : ''}>${escapeHtml(state.name1)}</option>
          <option value="maria" ${taskOwnerFilter === 'maria' ? 'selected' : ''}>${escapeHtml(state.name2)}</option>
        </select>
      </div>

      ${!visible.length ? `
        <div class="empty">
          <div class="empty-icon"><i data-lucide="check-square"></i></div>
          <h4>Nenhuma tarefa encontrada</h4>
          <p>Adicione tarefas recorrentes da casa ou lembretes pontuais.</p>
          <button class="btn btn-primary btn-sm" onclick="openTaskModal()"><i data-lucide="plus"></i> Criar Tarefa</button>
        </div>
      ` : `
        <div class="list">
          ${visible.map(t => {
            const key = today + '_' + t.id;
            const isDone = !!checks[key];
            const freqText = t.freq === 'weekly'
              ? (Array.isArray(t.days) && t.days.length ? t.days.map(d => WEEKDAYS_SHORT[d]).join(', ') : 'Semanal')
              : (t.freq === 'once' ? fmtDate(t.date) : 'Diária');
            return `
              <div class="list-item">
                <div class="list-item-left">
                  <button type="button" class="check-btn ${isDone ? 'checked' : ''}" onclick="toggleTaskItemCheck('${escapeHtml(key)}')" aria-label="Marcar tarefa">
                    <i data-lucide="check"></i>
                  </button>
                  <div class="min-w-0">
                    <div class="list-item-title truncate ${isDone ? 'is-done' : ''}">${escapeHtml(t.name)}</div>
                    <div class="list-item-meta">
                      <span class="badge ${ownerBadgeClass(t.owner)}">${escapeHtml(ownerLabel(t.owner))}</span>
                      <span>${escapeHtml(freqText)}</span>
                      ${t.time ? `<span class="mono">${escapeHtml(t.time)}</span>` : ''}
                    </div>
                  </div>
                </div>
                <div class="list-item-right">
                  <button class="btn btn-ghost btn-icon" onclick="openTaskModal('${escapeHtml(t.id)}')" title="Editar">
                    <i data-lucide="pencil"></i>
                  </button>
                  <button class="btn btn-ghost btn-icon" onclick="deleteTaskItem('${escapeHtml(t.id)}')" title="Excluir">
                    <i data-lucide="trash-2" class="text-red"></i>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

function toggleTaskItemCheck(key) {
  if (!state.taskChecks) state.taskChecks = {};
  state.taskChecks[key] = !state.taskChecks[key];
  saveState();
  renderCurrentView();
}

function openTaskModal(editId = null) {
  const existing = editId ? (state.tasks || []).find(t => t.id === editId) : null;
  const freq = existing?.freq || 'daily';
  const days = Array.isArray(existing?.days) ? existing.days : [1, 2, 3, 4, 5];

  openModal({
    title: existing ? 'Editar Tarefa' : 'Nova Tarefa',
    submitLabel: existing ? 'Salvar' : 'Criar',
    bodyHtml: `
      <div class="field">
        <label class="label">Nome da Tarefa</label>
        <input type="text" name="name" class="input" value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Limpar caixa de areia, Mercado" required>
      </div>
      <div class="input-row">
        <div class="field">
          <label class="label">Responsável</label>
          <select name="owner" class="select">${ownerOptionsHtml(existing?.owner || 'casal')}</select>
        </div>
        <div class="field">
          <label class="label">Frequência</label>
          <select name="freq" class="select" onchange="onTaskFreqChange(this.value)">
            <option value="daily" ${freq === 'daily' ? 'selected' : ''}>Diária</option>
            <option value="weekly" ${freq === 'weekly' ? 'selected' : ''}>Semanal</option>
            <option value="once" ${freq === 'once' ? 'selected' : ''}>Pontual</option>
          </select>
        </div>
      </div>
      <div id="modalTaskDays" class="field ${freq === 'weekly' ? '' : 'hidden'}">
        <label class="label">Dias da Semana</label>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${WEEKDAYS_SHORT.map((lbl, idx) => `
            <label style="display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg-input);font-size:12px;cursor:pointer;">
              <input type="checkbox" name="days" value="${idx}" ${days.includes(idx) ? 'checked' : ''}> ${lbl}
            </label>
          `).join('')}
        </div>
      </div>
      <div class="input-row">
        <div id="modalTaskDate" class="field ${freq === 'once' ? '' : 'hidden'}">
          <label class="label">Data</label>
          <input type="date" name="date" class="input" value="${escapeHtml(existing?.date || toLocalISODate())}">
        </div>
        <div class="field">
          <label class="label">Horário (Opcional)</label>
          <input type="time" name="time" class="input" value="${escapeHtml(existing?.time || '')}">
        </div>
      </div>
    `,
    onSubmit(form) {
      const name = form.name.value.trim();
      if (!name) { showToast('Informe o nome da tarefa.', 'error'); return false; }
      const newFreq = form.freq.value;
      const checkedDays = Array.from(form.querySelectorAll('input[name="days"]:checked')).map(i => parseInt(i.value, 10));

      if (existing) {
        existing.name = name;
        existing.owner = form.owner.value;
        existing.freq = newFreq;
        existing.time = form.time.value;
        if (newFreq === 'weekly') existing.days = checkedDays.length ? checkedDays : [0, 1, 2, 3, 4, 5, 6];
        if (newFreq === 'once') existing.date = form.date.value || toLocalISODate();
      } else {
        const obj = { id: uid(), name, owner: form.owner.value, freq: newFreq, time: form.time.value, note: '' };
        if (newFreq === 'weekly') obj.days = checkedDays.length ? checkedDays : [0, 1, 2, 3, 4, 5, 6];
        if (newFreq === 'once') obj.date = form.date.value || toLocalISODate();
        state.tasks.push(obj);
      }
      saveState();
      showToast(existing ? 'Tarefa atualizada!' : 'Tarefa criada!', 'success');
      renderCurrentView();
    }
  });
}

function onTaskFreqChange(val) {
  document.getElementById('modalTaskDays')?.classList.toggle('hidden', val !== 'weekly');
  document.getElementById('modalTaskDate')?.classList.toggle('hidden', val !== 'once');
}

async function deleteTaskItem(id) {
  const ok = await confirmDialog({
    title: 'Excluir tarefa?',
    message: 'A tarefa será removida permanentemente.',
    confirmLabel: 'Excluir'
  });
  if (!ok) return;
  state.tasks = (state.tasks || []).filter(t => t.id !== id);
  saveState();
  showToast('Tarefa excluída.', 'info');
  renderCurrentView();
}
