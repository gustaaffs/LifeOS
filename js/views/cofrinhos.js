// ==========================================================================
// LIFE OS 4.0 — VIEW: COFRINHOS & METAS
// ==========================================================================

function renderCofrinhosView(container) {
  const list = state.cofrinhos || [];
  const totalSavedAll = list.reduce((sum, c) => sum + (c.deposits || []).reduce((s, d) => s + Number(d.num || 0), 0), 0);
  const totalTargetAll = list.reduce((sum, c) => sum + Number(c.total || 0), 0);
  const globalPct = totalTargetAll > 0 ? Math.min(100, Math.round((totalSavedAll / totalTargetAll) * 100)) : 0;

  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="page-eyebrow">Metas &amp; Reservas</div>
        <h1 class="page-heading">Cofrinhos</h1>
        <p class="page-sub">Acompanhe o progresso das reservas e objetivos financeiros do casal.</p>
      </div>
      <div class="actions-row">
        <button class="btn btn-primary btn-sm" onclick="openCofrinhoModal()">
          <i data-lucide="plus"></i> Novo Cofrinho
        </button>
      </div>
    </div>

    <div class="grid grid-3 mb-24">
      <div class="card card-hero">
        <div class="kpi-label"><span>Total Acumulado</span><i data-lucide="piggy-bank" class="text-green" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono text-green">${fmtMoney(totalSavedAll)}</div>
        <div class="kpi-sub">${list.length} cofrinho(s) ativo(s)</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Soma das Metas</span><i data-lucide="target" class="text-gold" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono">${fmtMoney(totalTargetAll)}</div>
        <div class="kpi-sub">Falta: ${fmtMoney(Math.max(0, totalTargetAll - totalSavedAll))}</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Progresso Geral</span><span class="badge badge-green">${globalPct}%</span></div>
        <div class="kpi-value mono">${globalPct}%</div>
        <div class="progress mt-12"><div class="progress-fill" style="width:${globalPct}%"></div></div>
      </div>
    </div>

    ${!list.length ? `
      <div class="card">
        <div class="empty">
          <div class="empty-icon"><i data-lucide="piggy-bank"></i></div>
          <h4>Nenhum cofrinho criado</h4>
          <p>Crie cofrinhos para reserva de emergência, carro, viagem ou compras planejadas.</p>
          <button class="btn btn-primary btn-sm" onclick="openCofrinhoModal()"><i data-lucide="plus"></i> Criar Primeiro Cofrinho</button>
        </div>
      </div>
    ` : `
      <div class="grid grid-3">
        ${list.map(cof => {
          const deposits = cof.deposits || [];
          const saved = deposits.reduce((s, d) => s + Number(d.num || 0), 0);
          const target = Number(cof.total || 0);
          const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
          const remaining = Math.max(0, target - saved);
          const recent = deposits.slice(-3).reverse();

          return `
            <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
              <div>
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px;">
                  <div style="font-size:15.5px;font-weight:700;" class="truncate">${escapeHtml(cof.name)}</div>
                  <span class="badge ${pct >= 100 ? 'badge-green' : 'badge-neutral'}">${pct}%</span>
                </div>

                <div class="mono" style="font-size:24px;font-weight:700;">${fmtMoney(saved)}</div>
                <div class="muted" style="font-size:12px;margin-top:2px;">
                  Meta: <span class="mono">${fmtMoney(target)}</span> · Falta: <span class="mono">${fmtMoney(remaining)}</span>
                </div>

                <div class="progress mt-12">
                  <div class="progress-fill" style="width:${pct}%"></div>
                </div>

                ${recent.length ? `
                  <div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--border);">
                    <div class="dim mono" style="font-size:10px;text-transform:uppercase;margin-bottom:6px;">Últimos aportes</div>
                    ${recent.map((dep, rIdx) => {
                      const realIdx = deposits.length - 1 - rIdx;
                      return `
                        <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;padding:3px 0;">
                          <span class="muted mono">${fmtDate(dep.date)}</span>
                          <div style="display:flex;align-items:center;gap:6px;">
                            <span class="mono text-green">+${fmtMoney(dep.num)}</span>
                            <button class="btn btn-ghost btn-icon" style="width:22px;height:22px;" onclick="removeCofrinhoDeposit('${escapeHtml(cof.id)}', ${realIdx})" title="Remover aporte">
                              <i data-lucide="x" style="width:12px;height:12px;"></i>
                            </button>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                ` : ''}
              </div>

              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:12px;border-top:1px solid var(--border);">
                <button class="btn btn-primary btn-sm" style="flex:1;" onclick="openCofrinhoDepositModal('${escapeHtml(cof.id)}')">
                  <i data-lucide="plus"></i> Guardar Valor
                </button>
                <button class="btn btn-ghost btn-icon" onclick="openCofrinhoModal('${escapeHtml(cof.id)}')" title="Editar meta">
                  <i data-lucide="pencil"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function openCofrinhoModal(editId = null) {
  const existing = editId ? (state.cofrinhos || []).find(c => c.id === editId) : null;

  openModal({
    title: existing ? 'Editar Cofrinho' : 'Novo Cofrinho',
    subtitle: 'Defina um nome e o valor total da meta.',
    submitLabel: existing ? 'Salvar' : 'Criar',
    bodyHtml: `
      <div class="field">
        <label class="label">Nome da Meta</label>
        <input type="text" name="name" class="input" value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Viagem Itália, Reserva, Carro" required>
      </div>
      <div class="field">
        <label class="label">Valor Total da Meta (R$)</label>
        <input type="number" step="0.01" min="0" name="total" class="input mono" value="${existing ? Number(existing.total || 0) : ''}" placeholder="0.00" required>
      </div>
      ${existing ? `
        <div style="padding-top:10px;border-top:1px solid var(--border);margin-top:14px;">
          <button type="button" class="btn btn-danger btn-sm" onclick="closeModal(); deleteCofrinhoItem('${escapeHtml(existing.id)}')">
            <i data-lucide="trash-2"></i> Excluir cofrinho
          </button>
        </div>
      ` : ''}
    `,
    onSubmit(form) {
      const name = form.name.value.trim();
      const total = parseFloat(form.total.value) || 0;
      if (!name) {
        showToast('Informe o nome do cofrinho.', 'error');
        return false;
      }
      if (existing) {
        existing.name = name;
        existing.total = total;
      } else {
        state.cofrinhos.push({ id: uid(), name, total, deposits: [] });
      }
      saveState();
      showToast(existing ? 'Cofrinho atualizado!' : 'Cofrinho criado!', 'success');
      renderCurrentView();
    }
  });
}

function openCofrinhoDepositModal(cofId) {
  const cof = (state.cofrinhos || []).find(c => c.id === cofId);
  if (!cof) return;

  openModal({
    title: `Guardar em "${cof.name}"`,
    subtitle: 'Registre um novo aporte neste cofrinho.',
    submitLabel: 'Guardar',
    bodyHtml: `
      <div class="input-row">
        <div class="field">
          <label class="label">Valor (R$)</label>
          <input type="number" step="0.01" min="0.01" name="num" class="input mono" placeholder="0.00" required>
        </div>
        <div class="field">
          <label class="label">Data</label>
          <input type="date" name="date" class="input" value="${toLocalISODate()}">
        </div>
      </div>
    `,
    onSubmit(form) {
      const num = parseFloat(form.num.value) || 0;
      if (num <= 0) {
        showToast('Informe um valor maior que zero.', 'error');
        return false;
      }
      if (!cof.deposits) cof.deposits = [];
      cof.deposits.push({ num, date: form.date.value || toLocalISODate() });
      saveState();
      showToast('Aporte registrado no cofrinho!', 'success');
      renderCurrentView();
    }
  });
}

async function removeCofrinhoDeposit(cofId, idx) {
  const cof = (state.cofrinhos || []).find(c => c.id === cofId);
  if (!cof || !Array.isArray(cof.deposits)) return;
  const ok = await confirmDialog({
    title: 'Remover aporte?',
    message: 'Este depósito será removido do histórico do cofrinho.',
    confirmLabel: 'Remover'
  });
  if (!ok) return;
  cof.deposits.splice(idx, 1);
  saveState();
  showToast('Aporte removido.', 'info');
  renderCurrentView();
}

async function deleteCofrinhoItem(id) {
  const ok = await confirmDialog({
    title: 'Excluir cofrinho?',
    message: 'O cofrinho e todo o histórico de aportes serão apagados.',
    confirmLabel: 'Excluir'
  });
  if (!ok) return;
  state.cofrinhos = (state.cofrinhos || []).filter(c => c.id !== id);
  saveState();
  showToast('Cofrinho excluído.', 'info');
  renderCurrentView();
}
