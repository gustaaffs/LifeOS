// ==========================================================================
// LIFE OS 4.0 — VIEW: CARTÕES & FATURAS TOTAIS
// ==========================================================================

let cardsHistoryChart = null;

function renderCardsView(container) {
  const fin = calcMonthSummary(currentMonth);
  const cards = state.cards || [];
  const monthInvoices = (state.cardInvoices || []).filter(ci => ci.month === currentMonth);
  const paidMap = (state.monthActuals && state.monthActuals[currentMonth] && state.monthActuals[currentMonth].paidInvoices) || {};

  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="page-eyebrow">Cartões de Crédito · ${escapeHtml(formatMonthYear(currentMonth))}</div>
        <h1 class="page-heading">Cartões &amp; Faturas</h1>
        <p class="page-sub">Cadastre seus cartões e lance apenas o valor total da fatura fechada de cada mês.</p>
      </div>
      <div class="actions-row">
        <button class="btn btn-secondary btn-sm" onclick="openCardModal()">
          <i data-lucide="plus"></i> Novo Cartão
        </button>
        <button class="btn btn-primary btn-sm" onclick="openInvoiceModal()">
          <i data-lucide="file-plus"></i> Lançar Fatura
        </button>
      </div>
    </div>

    <div class="grid grid-3 mb-24">
      <div class="card">
        <div class="kpi-label"><span>Total de Faturas</span><i data-lucide="credit-card" class="text-gold" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono">${fmtMoney(fin.cardsTotal)}</div>
        <div class="kpi-sub">${cards.length} cartão(ões) cadastrado(s)</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Faturas Pagas</span><i data-lucide="check-circle-2" class="text-green" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono text-green">${fmtMoney(fin.cardsPaid)}</div>
        <div class="kpi-sub">${fin.cardsTotal > 0 ? Math.round((fin.cardsPaid / fin.cardsTotal) * 100) : 0}% pago</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Em Aberto</span><i data-lucide="clock" class="text-amber" style="width:14px;height:14px;"></i></div>
        <div class="kpi-value mono text-amber">${fmtMoney(fin.cardsPending)}</div>
        <div class="kpi-sub">Pendente em ${escapeHtml(formatMonthYear(currentMonth))}</div>
      </div>
    </div>

    ${!cards.length ? `
      <div class="card mb-24">
        <div class="empty">
          <div class="empty-icon"><i data-lucide="credit-card"></i></div>
          <h4>Nenhum cartão cadastrado</h4>
          <p>Cadastre os cartões do casal para acompanhar o valor total das faturas mês a mês.</p>
          <button class="btn btn-primary btn-sm" onclick="openCardModal()"><i data-lucide="plus"></i> Cadastrar Primeiro Cartão</button>
        </div>
      </div>
    ` : `
      <div class="grid grid-3 mb-24">
        ${cards.map(card => {
          const inv = monthInvoices.find(i => i.cardId === card.id);
          const val = inv ? Number(inv.value || 0) : 0;
          const isPaid = !!paidMap[card.id];
          return `
            <div class="credit-card" style="--card-accent: ${escapeHtml(card.color || '#e2c174')};">
              <div class="credit-card-top">
                <div class="min-w-0">
                  <div class="credit-card-name truncate">${escapeHtml(card.name)}</div>
                  <div class="list-item-meta" style="margin-top:4px;">
                    <span class="badge ${ownerBadgeClass(card.owner)}">${escapeHtml(ownerLabel(card.owner))}</span>
                    <span class="mono">Fecha dia ${card.closingDay || 1}</span>
                  </div>
                </div>
                <div class="credit-card-chip"></div>
              </div>

              <div class="credit-card-box">
                <div>
                  <div class="dim" style="font-size:10.5px;font-family:var(--font-mono);text-transform:uppercase;">Fatura do Mês</div>
                  <div class="mono ${isPaid && val > 0 ? 'text-green' : ''}" style="font-size:20px;font-weight:700;margin-top:2px;">${fmtMoney(val)}</div>
                  ${inv?.note ? `<div class="muted truncate" style="font-size:11px;max-width:170px;">${escapeHtml(inv.note)}</div>` : ''}
                </div>
                ${val > 0 ? `
                  <button type="button" class="check-btn ${isPaid ? 'checked' : ''}" onclick="toggleInvoicePaid('${escapeHtml(card.id)}')" title="${isPaid ? 'Marcar como em aberto' : 'Marcar fatura como paga'}">
                    <i data-lucide="check"></i>
                  </button>
                ` : '<span class="badge badge-neutral">Sem valor</span>'}
              </div>

              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <button class="btn btn-secondary btn-sm" style="flex:1;" onclick="openInvoiceModal('${escapeHtml(card.id)}')">
                  <i data-lucide="${val > 0 ? 'pencil' : 'plus'}"></i> ${val > 0 ? 'Editar Fatura' : 'Lançar Fatura'}
                </button>
                <button class="btn btn-ghost btn-icon" onclick="openCardModal('${escapeHtml(card.id)}')" title="Configurar cartão">
                  <i data-lucide="settings-2"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}

    <!-- Histórico de Faturas (6 meses) -->
    <div class="card">
      <div class="card-header">
        <span class="card-title"><i data-lucide="trending-up" class="text-gold"></i> Evolução das Faturas (Últimos 6 Meses)</span>
      </div>
      <div class="chart-box">
        <canvas id="cardsHistoryCanvas"></canvas>
      </div>
    </div>
  `;

  renderCardsHistoryChart();
}

function renderCardsHistoryChart() {
  const canvas = document.getElementById('cardsHistoryCanvas');
  if (!canvas || !window.Chart) return;
  if (cardsHistoryChart) cardsHistoryChart.destroy();

  const [y, m] = currentMonth.split('-').map(Number);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    months.push(toLocalYearMonth(new Date(y, m - 1 - i, 1)));
  }

  const totals = months.map(ym => calcMonthSummary(ym).cardsTotal);

  cardsHistoryChart = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: months.map(formatShortMonth),
      datasets: [{
        label: 'Total em Faturas',
        data: totals,
        backgroundColor: 'rgba(226, 193, 116, 0.85)',
        borderRadius: 7,
        maxBarThickness: 38
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1c1c26',
          borderColor: 'rgba(255,255,255,0.12)',
          borderWidth: 1,
          callbacks: { label: ctx => ` Total: ${fmtMoney(ctx.raw)}` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#8c8c9e', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8c8c9e', font: { size: 10 }, callback: v => 'R$ ' + v } }
      }
    }
  });
}

function toggleInvoicePaid(cardId) {
  const rec = ensureMonthActual(currentMonth);
  if (!rec.paidInvoices) rec.paidInvoices = {};
  rec.paidInvoices[cardId] = !rec.paidInvoices[cardId];
  saveState();
  renderCurrentView();
}

function openCardModal(editId = null) {
  const existing = editId ? (state.cards || []).find(c => c.id === editId) : null;

  openModal({
    title: existing ? 'Editar Cartão' : 'Cadastrar Cartão',
    subtitle: 'Personalize o titular, fechamento e cor do cartão.',
    submitLabel: existing ? 'Salvar' : 'Cadastrar',
    bodyHtml: `
      <div class="field">
        <label class="label">Nome do Cartão</label>
        <input type="text" name="name" class="input" value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Itaú (Gus), Mercado Pago, Nubank" required>
      </div>
      <div class="input-row">
        <div class="field">
          <label class="label">Dia de Fechamento</label>
          <input type="number" min="1" max="31" name="closingDay" class="input mono" value="${existing?.closingDay || 10}" required>
        </div>
        <div class="field">
          <label class="label">Titular</label>
          <select name="owner" class="select">${ownerOptionsHtml(existing?.owner || 'casal')}</select>
        </div>
      </div>
      <div class="field">
        <label class="label">Cor de Destaque</label>
        <input type="color" name="color" class="input" style="height:40px;padding:4px;cursor:pointer;" value="${escapeHtml(existing?.color || '#60a5fa')}">
      </div>
      ${existing ? `
        <div style="padding-top:10px;border-top:1px solid var(--border);margin-top:14px;">
          <button type="button" class="btn btn-danger btn-sm" onclick="closeModal(); deleteCardItem('${escapeHtml(existing.id)}')">
            <i data-lucide="trash-2"></i> Excluir cartão
          </button>
        </div>
      ` : ''}
    `,
    onSubmit(form) {
      const name = form.name.value.trim();
      const closingDay = Math.min(31, Math.max(1, parseInt(form.closingDay.value, 10) || 1));
      if (!name) {
        showToast('Informe o nome do cartão.', 'error');
        return false;
      }
      if (existing) {
        existing.name = name;
        existing.closingDay = closingDay;
        existing.owner = form.owner.value;
        existing.color = form.color.value;
      } else {
        state.cards.push({
          id: uid(),
          name,
          closingDay,
          owner: form.owner.value,
          color: form.color.value
        });
      }
      saveState();
      showToast(existing ? 'Cartão atualizado!' : 'Cartão cadastrado!', 'success');
      renderCurrentView();
    }
  });
}

function openInvoiceModal(preselectedCardId = null) {
  const cards = state.cards || [];
  if (!cards.length) {
    showToast('Cadastre um cartão primeiro!', 'error');
    openCardModal();
    return;
  }

  const targetCardId = preselectedCardId || cards[0].id;
  const existingInv = (state.cardInvoices || []).find(ci => ci.cardId === targetCardId && ci.month === currentMonth);

  openModal({
    title: 'Lançar Valor da Fatura',
    subtitle: `Referência: ${formatMonthYear(currentMonth)}`,
    submitLabel: 'Salvar Fatura',
    bodyHtml: `
      <div class="field">
        <label class="label">Cartão</label>
        <select name="cardId" class="select" onchange="onInvoiceCardChange(this)">
          ${cards.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === targetCardId ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(ownerLabel(c.owner))})</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label class="label">Valor Total da Fatura (R$)</label>
        <input type="number" step="0.01" min="0" name="value" class="input mono" value="${existingInv ? Number(existingInv.value) : ''}" placeholder="0.00" required>
      </div>
      <div class="field">
        <label class="label">Observação (Opcional)</label>
        <input type="text" name="note" class="input" value="${escapeHtml(existingInv?.note || '')}" placeholder="Ex: Inclui parcela do celular">
      </div>
    `,
    onSubmit(form) {
      const cardId = form.cardId.value;
      const value = parseFloat(form.value.value);
      if (isNaN(value) || value < 0) {
        showToast('Informe um valor válido.', 'error');
        return false;
      }
      const note = form.note.value.trim();
      const inv = (state.cardInvoices || []).find(ci => ci.cardId === cardId && ci.month === currentMonth);
      if (inv) {
        inv.value = value;
        inv.note = note;
      } else {
        state.cardInvoices.push({ id: uid(), cardId, month: currentMonth, value, note });
      }
      saveState();
      showToast('Fatura salva com sucesso!', 'success');
      renderCurrentView();
    }
  });
}

function onInvoiceCardChange(selectEl) {
  const form = selectEl.form;
  if (!form) return;
  const inv = (state.cardInvoices || []).find(ci => ci.cardId === selectEl.value && ci.month === currentMonth);
  form.value.value = inv ? Number(inv.value) : '';
  form.note.value = inv?.note || '';
}

async function deleteCardItem(id) {
  const ok = await confirmDialog({
    title: 'Excluir cartão?',
    message: 'O cartão será removido da lista. Faturas antigas vinculadas deixarão de aparecer.',
    confirmLabel: 'Excluir'
  });
  if (!ok) return;
  state.cards = (state.cards || []).filter(c => c.id !== id);
  state.cardInvoices = (state.cardInvoices || []).filter(ci => ci.cardId !== id);
  saveState();
  showToast('Cartão excluído.', 'info');
  renderCurrentView();
}
