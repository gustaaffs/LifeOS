// ==========================================================================
// LIFE OS 4.0 — VIEW: SALÁRIOS, RENDA EXTRA & LANÇAMENTOS DO MÊS
// ==========================================================================

let entryFilterType = 'all';
let entryFilterOwner = 'all';
let entrySearchTerm = '';

function renderIncomeView(container) {
  const fin = calcMonthSummary(currentMonth);

  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="page-eyebrow">Finanças · ${escapeHtml(formatMonthYear(currentMonth))}</div>
        <h1 class="page-heading">Salários &amp; Renda Extra</h1>
        <p class="page-sub">Configure o salário base global, ajuste exceções do mês e lance rendas extras ou gastos avulsos.</p>
      </div>
      <div class="actions-row">
        <button class="btn btn-secondary btn-sm" onclick="openSalaryEditModal('global')">
          <i data-lucide="globe" class="text-blue"></i> Salário Global
        </button>
        <button class="btn btn-primary btn-sm" onclick="openQuickEntryModal('income')">
          <i data-lucide="plus"></i> Renda Extra
        </button>
        <button class="btn btn-secondary btn-sm" onclick="openQuickEntryModal('expense')">
          <i data-lucide="minus-circle" class="text-red"></i> Gasto Avulso
        </button>
      </div>
    </div>

    <!-- Cards de Renda do Casal -->
    <div class="grid grid-3 mb-24">
      <div class="card card-hero">
        <div class="kpi-label">
          <span>Renda Total do Mês</span>
          <span class="badge badge-green">100%</span>
        </div>
        <div class="kpi-value mono">${fmtMoney(fin.totalIncome)}</div>
        <div class="kpi-sub">
          Salários: <strong class="mono">${fmtMoney(fin.salaryGus + fin.salaryMaria)}</strong> · Extras: <strong class="mono text-green">${fmtMoney(fin.extraIncomeTotal)}</strong>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div class="kpi-label">
            <span>${escapeHtml(state.name1)}</span>
            <span class="badge badge-gus">${(fin.propGus * 100).toFixed(0)}%</span>
          </div>
          <div class="kpi-value mono text-blue">${fmtMoney(fin.salaryGus)}</div>
          <div class="kpi-sub">
            ${fin.isCustomGus
              ? `<span class="text-amber">Ajustado neste mês</span> (padrão ${fmtMoney(state.salaries?.gus)})`
              : 'Salário global padrão'}
            ${fin.extraIncomeGus > 0 ? `<br><span class="text-green">+ ${fmtMoney(fin.extraIncomeGus)} de renda extra</span>` : ''}
          </div>
        </div>
        <div class="actions-row" style="padding-top:10px;border-top:1px solid var(--border);">
          <button class="btn btn-secondary btn-sm" style="flex:1;" onclick="openSalaryEditModal('month')">
            <i data-lucide="calendar" class="text-amber"></i> Ajustar mês
          </button>
          ${fin.isCustomGus ? `
            <button class="btn btn-ghost btn-sm" onclick="resetSingleMonthSalary('gus')" title="Voltar ao salário global">
              <i data-lucide="rotate-ccw"></i>
            </button>
          ` : ''}
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div class="kpi-label">
            <span>${escapeHtml(state.name2)}</span>
            <span class="badge badge-maria">${(fin.propMaria * 100).toFixed(0)}%</span>
          </div>
          <div class="kpi-value mono text-pink">${fmtMoney(fin.salaryMaria)}</div>
          <div class="kpi-sub">
            ${fin.isCustomMaria
              ? `<span class="text-amber">Ajustado neste mês</span> (padrão ${fmtMoney(state.salaries?.maria)})`
              : 'Salário global padrão'}
            ${fin.extraIncomeMaria > 0 ? `<br><span class="text-green">+ ${fmtMoney(fin.extraIncomeMaria)} de renda extra</span>` : ''}
          </div>
        </div>
        <div class="actions-row" style="padding-top:10px;border-top:1px solid var(--border);">
          <button class="btn btn-secondary btn-sm" style="flex:1;" onclick="openSalaryEditModal('month')">
            <i data-lucide="calendar" class="text-amber"></i> Ajustar mês
          </button>
          ${fin.isCustomMaria ? `
            <button class="btn btn-ghost btn-sm" onclick="resetSingleMonthSalary('maria')" title="Voltar ao salário global">
              <i data-lucide="rotate-ccw"></i>
            </button>
          ` : ''}
        </div>
      </div>
    </div>

    <!-- Rateio Proporcional -->
    <div class="card mb-24">
      <div class="card-header">
        <div>
          <span class="card-title"><i data-lucide="scale" class="text-purple"></i> Rateio Proporcional das Contas Comuns</span>
          <div class="muted" style="font-size:12px;margin-top:3px;">
            Soma recorrentes, cartões e avulsos marcados como <strong>Casal</strong>: <strong class="mono" style="color:var(--text-1)">${fmtMoney(fin.sharedTotal)}</strong>
          </div>
        </div>
      </div>
      <div class="grid grid-2">
        <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="text-blue" style="font-weight:600;">Parte de ${escapeHtml(state.name1)} (${(fin.propGus * 100).toFixed(1)}%)</span>
            <span class="mono" style="font-weight:700;font-size:15px;">${fmtMoney(fin.fairShareGus)}</span>
          </div>
          <div class="progress"><div class="progress-fill" style="width:${fin.propGus * 100}%;background:var(--blue);"></div></div>
        </div>
        <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="text-pink" style="font-weight:600;">Parte de ${escapeHtml(state.name2)} (${(fin.propMaria * 100).toFixed(1)}%)</span>
            <span class="mono" style="font-weight:700;font-size:15px;">${fmtMoney(fin.fairShareMaria)}</span>
          </div>
          <div class="progress"><div class="progress-fill" style="width:${fin.propMaria * 100}%;background:var(--pink);"></div></div>
        </div>
      </div>
    </div>

    <!-- Lista de Rendas Extras & Avulsos do Mês -->
    <div class="card">
      <div class="card-header">
        <span class="card-title"><i data-lucide="arrow-left-right" class="text-gold"></i> Rendas Extras &amp; Avulsos <span id="entriesCountLabel"></span></span>
        <div class="segmented">
          <button type="button" class="seg-btn ${entryFilterType === 'all' ? 'active' : ''}" onclick="setEntryTypeFilter('all')">Todos</button>
          <button type="button" class="seg-btn ${entryFilterType === 'income' ? 'active' : ''}" onclick="setEntryTypeFilter('income')">Rendas Extras</button>
          <button type="button" class="seg-btn ${entryFilterType === 'expense' ? 'active' : ''}" onclick="setEntryTypeFilter('expense')">Avulsos</button>
        </div>
      </div>

      <div class="filter-bar">
        <div class="search-wrap">
          <i data-lucide="search"></i>
          <input type="text" class="input" placeholder="Buscar descrição..." value="${escapeHtml(entrySearchTerm)}" oninput="entrySearchTerm = this.value; renderEntriesSublist();">
        </div>
        <select class="select" style="width:auto;min-width:150px;" onchange="entryFilterOwner = this.value; renderEntriesSublist();">
          <option value="all" ${entryFilterOwner === 'all' ? 'selected' : ''}>Todos</option>
          <option value="gus" ${entryFilterOwner === 'gus' ? 'selected' : ''}>${escapeHtml(state.name1)}</option>
          <option value="maria" ${entryFilterOwner === 'maria' ? 'selected' : ''}>${escapeHtml(state.name2)}</option>
          <option value="casal" ${entryFilterOwner === 'casal' ? 'selected' : ''}>Casal</option>
        </select>
      </div>

      <div id="entriesSublist"></div>
    </div>
  `;

  renderEntriesSublist();
}

function setEntryTypeFilter(t) {
  entryFilterType = t;
  renderCurrentView();
}

function renderEntriesSublist() {
  const wrap = document.getElementById('entriesSublist');
  const countEl = document.getElementById('entriesCountLabel');
  if (!wrap) return;

  const list = (state.entries || []).filter(e => {
    if (e.month !== currentMonth) return false;
    if (entryFilterType !== 'all' && e.type !== entryFilterType) return false;
    if (entryFilterOwner !== 'all' && e.owner !== entryFilterOwner) return false;
    if (entrySearchTerm && !(e.name || '').toLowerCase().includes(entrySearchTerm.toLowerCase())) return false;
    return true;
  });

  if (countEl) countEl.textContent = `(${list.length})`;

  if (!list.length) {
    wrap.innerHTML = `
      <div class="empty">
        <div class="empty-icon"><i data-lucide="sparkles"></i></div>
        <h4>Nenhum lançamento neste mês</h4>
        <p>Adicione uma renda extra (freela, bônus, 13º) ou gasto avulso fora das contas fixas e cartões.</p>
      </div>
    `;
    refreshIcons();
    return;
  }

  wrap.innerHTML = `
    <div class="list">
      ${list.map(e => {
        const isInc = e.type === 'income';
        const val = Number(e.actual ?? e.projected ?? 0);
        return `
          <div class="list-item">
            <div class="list-item-left">
              <span style="width:8px;height:8px;border-radius:99px;flex-shrink:0;background:${isInc ? 'var(--green)' : 'var(--red)'};"></span>
              <div class="min-w-0">
                <div class="list-item-title truncate">${escapeHtml(e.name)}</div>
                <div class="list-item-meta">
                  <span class="badge ${ownerBadgeClass(e.owner)}">${escapeHtml(ownerLabel(e.owner))}</span>
                  <span>${escapeHtml(e.category || (isInc ? 'Renda Extra' : 'Outros'))}</span>
                  ${e.note ? `<span class="truncate">· ${escapeHtml(e.note)}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="list-item-right">
              <span class="mono ${isInc ? 'text-green' : ''}" style="font-weight:700;">${isInc ? '+' : '-'}${fmtMoney(val)}</span>
              <button class="btn btn-ghost btn-icon" onclick="openQuickEntryModal('${e.type}', '${escapeHtml(e.id)}')" title="Editar">
                <i data-lucide="pencil"></i>
              </button>
              <button class="btn btn-ghost btn-icon" onclick="deleteMonthEntry('${escapeHtml(e.id)}')" title="Excluir">
                <i data-lucide="trash-2" class="text-red"></i>
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
  refreshIcons();
}

function openSalaryEditModal(scope = 'month') {
  const actual = (state.monthActuals && state.monthActuals[currentMonth]) || {};
  const isGlobal = scope === 'global';
  const gusVal = isGlobal ? (state.salaries?.gus || 0) : (actual.salaryGus ?? state.salaries?.gus ?? 0);
  const mariaVal = isGlobal ? (state.salaries?.maria || 0) : (actual.salaryMaria ?? state.salaries?.maria ?? 0);

  openModal({
    title: isGlobal ? 'Salário Global (Todo Mês)' : `Ajustar Salário · ${formatMonthYear(currentMonth)}`,
    subtitle: isGlobal
      ? 'Valor fixo aplicado automaticamente a todos os meses sem ajuste manual.'
      : 'Altera somente este mês (ex: férias, 13º, horas extras ou desconto).',
    submitLabel: isGlobal ? 'Salvar Global' : 'Salvar neste Mês',
    bodyHtml: `
      <div class="input-row">
        <div class="field">
          <label class="label">${escapeHtml(state.name1)} (R$)</label>
          <input type="number" step="0.01" min="0" name="salGus" value="${gusVal}" class="input mono" required>
        </div>
        <div class="field">
          <label class="label">${escapeHtml(state.name2)} (R$)</label>
          <input type="number" step="0.01" min="0" name="salMaria" value="${mariaVal}" class="input mono" required>
        </div>
      </div>
    `,
    onSubmit(form) {
      const g = parseFloat(form.salGus.value) || 0;
      const m = parseFloat(form.salMaria.value) || 0;
      if (isGlobal) {
        state.salaries = { gus: g, maria: m };
        showToast('Salário global atualizado!', 'success');
      } else {
        const rec = ensureMonthActual(currentMonth);
        rec.salaryGus = g;
        rec.salaryMaria = m;
        showToast(`Salário ajustado para ${formatMonthYear(currentMonth)}!`, 'success');
      }
      saveState();
      renderCurrentView();
    }
  });
}

function resetSingleMonthSalary(person) {
  const rec = state.monthActuals && state.monthActuals[currentMonth];
  if (!rec) return;
  if (person === 'gus') delete rec.salaryGus;
  if (person === 'maria') delete rec.salaryMaria;
  saveState();
  showToast('Ajuste removido. Usando salário global.', 'info');
  renderCurrentView();
}

function openQuickEntryModal(defaultType = 'income', editId = null) {
  const existing = editId ? (state.entries || []).find(e => e.id === editId) : null;
  const type = existing ? existing.type : defaultType;

  openModal({
    title: existing ? 'Editar Lançamento' : (type === 'income' ? 'Nova Renda Extra' : 'Novo Gasto Avulso'),
    subtitle: `Mês de referência: ${formatMonthYear(currentMonth)}`,
    submitLabel: existing ? 'Atualizar' : 'Salvar',
    bodyHtml: `
      <div class="field">
        <label class="label">Tipo</label>
        <select name="type" class="select">
          <option value="income" ${type === 'income' ? 'selected' : ''}>Renda Extra (+)</option>
          <option value="expense" ${type === 'expense' ? 'selected' : ''}>Gasto Avulso (-)</option>
        </select>
      </div>
      <div class="field">
        <label class="label">Descrição</label>
        <input type="text" name="name" class="input" value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Freelance, Bônus, Farmácia" required>
      </div>
      <div class="input-row">
        <div class="field">
          <label class="label">Valor (R$)</label>
          <input type="number" step="0.01" min="0.01" name="amount" class="input mono" value="${existing ? Number(existing.actual ?? existing.projected ?? 0) : ''}" placeholder="0.00" required>
        </div>
        <div class="field">
          <label class="label">Responsável</label>
          <select name="owner" class="select">${ownerOptionsHtml(existing?.owner || (type === 'income' ? 'gus' : 'casal'))}</select>
        </div>
      </div>
      <div class="input-row">
        <div class="field">
          <label class="label">Categoria</label>
          <select name="category" class="select">${categoryOptionsHtml(existing?.category || (type === 'income' ? 'Renda Extra' : 'Outros'))}</select>
        </div>
        <div class="field">
          <label class="label">Observação</label>
          <input type="text" name="note" class="input" value="${escapeHtml(existing?.note || '')}" placeholder="Opcional">
        </div>
      </div>
    `,
    onSubmit(form) {
      const val = parseFloat(form.amount.value) || 0;
      const name = form.name.value.trim();
      if (!name || val <= 0) {
        showToast('Informe descrição e valor válido.', 'error');
        return false;
      }
      if (existing) {
        existing.type = form.type.value;
        existing.name = name;
        existing.actual = val;
        existing.projected = val;
        existing.owner = form.owner.value;
        existing.category = form.category.value;
        existing.note = form.note.value.trim();
      } else {
        state.entries.push({
          id: uid(),
          name,
          month: currentMonth,
          type: form.type.value,
          actual: val,
          projected: val,
          owner: form.owner.value,
          category: form.category.value,
          note: form.note.value.trim()
        });
      }
      saveState();
      showToast(existing ? 'Lançamento atualizado!' : 'Lançamento salvo!', 'success');
      renderCurrentView();
    }
  });
}

async function deleteMonthEntry(id) {
  const ok = await confirmDialog({
    title: 'Excluir lançamento?',
    message: 'Este registro será removido do mês selecionado.',
    confirmLabel: 'Excluir'
  });
  if (!ok) return;
  state.entries = (state.entries || []).filter(e => e.id !== id);
  saveState();
  showToast('Lançamento excluído.', 'info');
  renderCurrentView();
}
