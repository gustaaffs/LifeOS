// ==========================================================================
// LIFE OS 4.0 — VIEW: GASTOS RECORRENTES
// ==========================================================================

let recurFilterOwner = 'all';

function renderRecurringView(container) {
  const fin = calcMonthSummary(currentMonth);
  const actual = (state.monthActuals && state.monthActuals[currentMonth]) || {};
  const overrides = actual.recurOverrides || {};
  const paidMap = actual.paidRecur || {};

  const all = state.recurring || [];
  const activeList = all.filter(r => r.active !== false && (recurFilterOwner === 'all' || r.owner === recurFilterOwner));
  const pausedList = all.filter(r => r.active === false);

  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="page-eyebrow">Contas Fixas · ${escapeHtml(formatMonthYear(currentMonth))}</div>
        <h1 class="page-heading">Gastos Recorrentes</h1>
        <p class="page-sub">Contas mensais que se repetem automaticamente. Marque como pago ou ajuste exceções de valor só neste mês.</p>
      </div>
      <div class="actions-row">
        <button class="btn btn-primary btn-sm" onclick="openRecurringModal()">
          <i data-lucide="plus"></i> Novo Recorrente
        </button>
      </div>
    </div>

    <div class="grid grid-3 mb-24">
      <div class="card">
        <div class="kpi-label"><span>Total Fixo no Mês</span><i data-lucide="repeat" class="text-blue" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono">${fmtMoney(fin.recurringTotal)}</div>
        <div class="kpi-sub">${all.filter(r => r.active !== false).length} conta(s) ativa(s)</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Pago neste Mês</span><i data-lucide="check-circle-2" class="text-green" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono text-green">${fmtMoney(fin.recurringPaid)}</div>
        <div class="kpi-sub">${fin.recurringTotal > 0 ? Math.round((fin.recurringPaid / fin.recurringTotal) * 100) : 0}% quitado</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Falta Pagar</span><i data-lucide="clock" class="text-amber" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono text-amber">${fmtMoney(fin.recurringPending)}</div>
        <div class="kpi-sub">Pendente em ${escapeHtml(formatMonthYear(currentMonth))}</div>
      </div>
    </div>

    <div class="card mb-24">
      <div class="card-header">
        <span class="card-title"><i data-lucide="list-checks" class="text-blue"></i> Contas Ativas (${activeList.length})</span>
        <select class="select" style="width:auto;min-width:145px;" onchange="recurFilterOwner = this.value; renderCurrentView();">
          <option value="all" ${recurFilterOwner === 'all' ? 'selected' : ''}>Todos</option>
          <option value="casal" ${recurFilterOwner === 'casal' ? 'selected' : ''}>Casal</option>
          <option value="gus" ${recurFilterOwner === 'gus' ? 'selected' : ''}>${escapeHtml(state.name1)}</option>
          <option value="maria" ${recurFilterOwner === 'maria' ? 'selected' : ''}>${escapeHtml(state.name2)}</option>
        </select>
      </div>

      ${!activeList.length ? `
        <div class="empty">
          <div class="empty-icon"><i data-lucide="repeat"></i></div>
          <h4>Nenhum gasto recorrente ativo</h4>
          <p>Cadastre aluguel, internet, luz, assinaturas e contas que aparecem todo mês.</p>
          <button class="btn btn-primary btn-sm" onclick="openRecurringModal()"><i data-lucide="plus"></i> Cadastrar Primeiro</button>
        </div>
      ` : `
        <div class="list">
          ${activeList.map(r => {
            const hasOverride = overrides[r.id] !== undefined;
            const val = hasOverride ? Number(overrides[r.id]) : Number(r.value || 0);
            const isPaid = !!paidMap[r.id];
            return `
              <div class="list-item">
                <div class="list-item-left">
                  <button type="button" class="check-btn ${isPaid ? 'checked' : ''}" onclick="toggleRecurringPaid('${escapeHtml(r.id)}')" title="${isPaid ? 'Marcar como pendente' : 'Marcar como pago'}">
                    <i data-lucide="check"></i>
                  </button>
                  <div class="min-w-0">
                    <div class="list-item-title truncate ${isPaid ? 'is-done' : ''}">${escapeHtml(r.name)}</div>
                    <div class="list-item-meta">
                      <span class="badge ${ownerBadgeClass(r.owner)}">${escapeHtml(ownerLabel(r.owner))}</span>
                      <span>${escapeHtml(r.category || 'Casa')}</span>
                      ${hasOverride ? `<span class="badge badge-amber">Ajustado (padrão ${fmtMoney(r.value)})</span>` : ''}
                    </div>
                  </div>
                </div>
                <div class="list-item-right">
                  <span class="mono" style="font-weight:700;font-size:14px;">${fmtMoney(val)}</span>
                  <button class="btn btn-secondary btn-sm" onclick="openRecurringOverrideModal('${escapeHtml(r.id)}')" title="Ajustar valor apenas neste mês">
                    Mês
                  </button>
                  <button class="btn btn-ghost btn-icon" onclick="openRecurringModal('${escapeHtml(r.id)}')" title="Editar despesa fixa">
                    <i data-lucide="pencil"></i>
                  </button>
                  <button class="btn btn-ghost btn-icon" onclick="toggleRecurringActive('${escapeHtml(r.id)}')" title="Pausar despesa">
                    <i data-lucide="pause-circle"></i>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>

    ${pausedList.length ? `
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i data-lucide="pause-circle" class="dim"></i> Pausadas / Inativas (${pausedList.length})</span>
        </div>
        <div class="list">
          ${pausedList.map(r => `
            <div class="list-item" style="opacity:0.68;">
              <div class="list-item-left">
                <div class="min-w-0">
                  <div class="list-item-title truncate">${escapeHtml(r.name)}</div>
                  <div class="list-item-meta">
                    <span class="badge ${ownerBadgeClass(r.owner)}">${escapeHtml(ownerLabel(r.owner))}</span>
                    <span class="mono">${fmtMoney(r.value)}</span>
                  </div>
                </div>
              </div>
              <div class="list-item-right">
                <button class="btn btn-secondary btn-sm" onclick="toggleRecurringActive('${escapeHtml(r.id)}')">
                  <i data-lucide="play"></i> Reativar
                </button>
                <button class="btn btn-ghost btn-icon" onclick="deleteRecurringItem('${escapeHtml(r.id)}')" title="Excluir definitivamente">
                  <i data-lucide="trash-2" class="text-red"></i>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

function toggleRecurringPaid(id) {
  const rec = ensureMonthActual(currentMonth);
  if (!rec.paidRecur) rec.paidRecur = {};
  rec.paidRecur[id] = !rec.paidRecur[id];
  saveState();
  renderCurrentView();
}

function toggleRecurringActive(id) {
  const item = (state.recurring || []).find(r => r.id === id);
  if (!item) return;
  item.active = item.active === false ? true : false;
  saveState();
  showToast(item.active ? `"${item.name}" reativada!` : `"${item.name}" pausada.`, 'info');
  renderCurrentView();
}

function openRecurringOverrideModal(id) {
  const item = (state.recurring || []).find(r => r.id === id);
  if (!item) return;
  const actual = (state.monthActuals && state.monthActuals[currentMonth]) || {};
  const overrides = actual.recurOverrides || {};
  const currentVal = overrides[id] !== undefined ? Number(overrides[id]) : Number(item.value || 0);

  openModal({
    title: `Ajustar "${item.name}" no mês`,
    subtitle: `Vale apenas para ${formatMonthYear(currentMonth)}. Valor padrão: ${fmtMoney(item.value)}.`,
    submitLabel: 'Salvar Ajuste',
    bodyHtml: `
      <div class="field">
        <label class="label">Valor em ${escapeHtml(formatMonthYear(currentMonth))} (R$)</label>
        <input type="number" step="0.01" min="0" name="val" class="input mono" value="${currentVal}" required>
      </div>
      ${overrides[id] !== undefined ? `
        <button type="button" class="btn btn-ghost btn-sm" onclick="resetRecurringOverride('${escapeHtml(id)}')">
          <i data-lucide="rotate-ccw"></i> Voltar ao valor padrão (${fmtMoney(item.value)})
        </button>
      ` : ''}
    `,
    onSubmit(form) {
      const val = parseFloat(form.val.value);
      if (isNaN(val) || val < 0) {
        showToast('Informe um valor válido.', 'error');
        return false;
      }
      const rec = ensureMonthActual(currentMonth);
      if (!rec.recurOverrides) rec.recurOverrides = {};
      rec.recurOverrides[id] = val;
      saveState();
      showToast('Valor ajustado para este mês!', 'success');
      renderCurrentView();
    }
  });
}

function resetRecurringOverride(id) {
  const rec = state.monthActuals && state.monthActuals[currentMonth];
  if (rec && rec.recurOverrides) delete rec.recurOverrides[id];
  saveState();
  closeModal();
  showToast('Ajuste removido. Usando valor padrão.', 'info');
  renderCurrentView();
}

function openRecurringModal(editId = null) {
  const existing = editId ? (state.recurring || []).find(r => r.id === editId) : null;

  openModal({
    title: existing ? 'Editar Gasto Recorrente' : 'Novo Gasto Recorrente',
    subtitle: 'Se repete automaticamente em todos os meses enquanto estiver ativo.',
    submitLabel: existing ? 'Atualizar' : 'Cadastrar',
    bodyHtml: `
      <div class="field">
        <label class="label">Nome da Conta</label>
        <input type="text" name="name" class="input" value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Aluguel, Internet, Luz, Academia" required>
      </div>
      <div class="input-row">
        <div class="field">
          <label class="label">Valor Padrão Mensal (R$)</label>
          <input type="number" step="0.01" min="0" name="value" class="input mono" value="${existing ? Number(existing.value || 0) : ''}" placeholder="0.00" required>
        </div>
        <div class="field">
          <label class="label">Categoria</label>
          <select name="category" class="select">${categoryOptionsHtml(existing?.category || 'Casa')}</select>
        </div>
      </div>
      <div class="field">
        <label class="label">Responsável</label>
        <select name="owner" class="select">${ownerOptionsHtml(existing?.owner || 'casal')}</select>
      </div>
      ${existing ? `
        <div style="padding-top:10px;border-top:1px solid var(--border);margin-top:14px;">
          <button type="button" class="btn btn-danger btn-sm" onclick="closeModal(); deleteRecurringItem('${escapeHtml(existing.id)}')">
            <i data-lucide="trash-2"></i> Excluir gasto recorrente
          </button>
        </div>
      ` : ''}
    `,
    onSubmit(form) {
      const name = form.name.value.trim();
      const value = parseFloat(form.value.value) || 0;
      if (!name || value < 0) {
        showToast('Preencha nome e valor válido.', 'error');
        return false;
      }
      if (existing) {
        existing.name = name;
        existing.value = value;
        existing.category = form.category.value;
        existing.owner = form.owner.value;
      } else {
        state.recurring.push({
          id: uid(),
          name,
          value,
          category: form.category.value,
          owner: form.owner.value,
          type: 'expense',
          active: true
        });
      }
      saveState();
      showToast(existing ? 'Recorrente atualizado!' : 'Gasto recorrente cadastrado!', 'success');
      renderCurrentView();
    }
  });
}

async function deleteRecurringItem(id) {
  const ok = await confirmDialog({
    title: 'Excluir gasto recorrente?',
    message: 'Essa conta será removida permanentemente da lista de recorrentes.',
    confirmLabel: 'Excluir'
  });
  if (!ok) return;
  state.recurring = (state.recurring || []).filter(r => r.id !== id);
  saveState();
  showToast('Gasto recorrente excluído.', 'info');
  renderCurrentView();
}
