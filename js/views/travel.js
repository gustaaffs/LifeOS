// ==========================================================================
// LIFE OS 4.0 — VIEW: VIAGENS & ACERTO DO CASAL
// ==========================================================================

let activeTripId = null;
let tripFilterCat = 'all';
let tripFilterPayer = 'all';
let tripDonutChart = null;
let tripDailyChart = null;

function renderTravelView(container) {
  const trips = state.trips || [];

  if (!trips.length) {
    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="page-eyebrow">Planejamento</div>
          <h1 class="page-heading">Viagens</h1>
        </div>
      </div>
      <div class="card">
        <div class="empty">
          <div class="empty-icon"><i data-lucide="plane"></i></div>
          <h4>Nenhuma viagem cadastrada</h4>
          <p>Controle orçamento, despesas por categoria, gasto diário e acerto de contas entre ${escapeHtml(state.name1)} e ${escapeHtml(state.name2)}.</p>
          <button class="btn btn-primary btn-sm" onclick="openTripModal()"><i data-lucide="plus"></i> Criar Primeira Viagem</button>
        </div>
      </div>
    `;
    return;
  }

  const trip = trips.find(t => t.id === activeTripId) || trips[0];
  activeTripId = trip.id;

  const expenses = trip.expenses || [];
  const totalSpent = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const budget = Number(trip.budget || 0);
  const remaining = budget > 0 ? budget - totalSpent : 0;
  const pctUsed = budget > 0 ? Math.min(999, Math.round((totalSpent / budget) * 100)) : 0;

  const paidGus = expenses.filter(e => e.payer === 'gus').reduce((s, e) => s + Number(e.amount || 0), 0);
  const paidMaria = expenses.filter(e => e.payer === 'maria').reduce((s, e) => s + Number(e.amount || 0), 0);
  const paidCasal = expenses.filter(e => e.payer === 'casal').reduce((s, e) => s + Number(e.amount || 0), 0);

  const diff = paidGus - paidMaria;
  let splitMsg = 'Contas individuais 100% equilibradas!';
  if (diff > 0.01) splitMsg = `${escapeHtml(state.name2)} deve repassar <strong class="mono">${fmtMoney(diff / 2)}</strong> para ${escapeHtml(state.name1)}.`;
  else if (diff < -0.01) splitMsg = `${escapeHtml(state.name1)} deve repassar <strong class="mono">${fmtMoney(Math.abs(diff) / 2)}</strong> para ${escapeHtml(state.name2)}.`;

  const catTotals = {};
  expenses.forEach(e => {
    const c = e.category || 'outros';
    catTotals[c] = (catTotals[c] || 0) + Number(e.amount || 0);
  });

  const filtered = expenses
    .filter(e => (tripFilterCat === 'all' || e.category === tripFilterCat) && (tripFilterPayer === 'all' || e.payer === tripFilterPayer))
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="page-eyebrow">Viagens &amp; Roteiros</div>
        <h1 class="page-heading">${escapeHtml(trip.name)}</h1>
        <p class="page-sub">
          ${escapeHtml(trip.destination || 'Destino a definir')}
          ${trip.startDate ? ` · ${fmtDate(trip.startDate)} a ${fmtDate(trip.endDate)}` : ''}
        </p>
      </div>
      <div class="actions-row">
        <select class="select" style="width:auto;min-width:170px;" onchange="activeTripId = this.value; renderCurrentView();">
          ${trips.map(t => `<option value="${escapeHtml(t.id)}" ${t.id === trip.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
        </select>
        <button class="btn btn-secondary btn-sm" onclick="openTripModal()"><i data-lucide="plus"></i> Nova</button>
        <button class="btn btn-ghost btn-icon" onclick="openTripModal('${escapeHtml(trip.id)}')" title="Editar viagem"><i data-lucide="pencil"></i></button>
        <button class="btn btn-primary btn-sm" onclick="openTripExpenseModal('${escapeHtml(trip.id)}')"><i data-lucide="plus"></i> Despesa</button>
      </div>
    </div>

    <!-- KPIs da Viagem -->
    <div class="grid grid-4 mb-24">
      <div class="card">
        <div class="kpi-label"><span>Orçamento</span></div>
        <div class="kpi-value mono">${fmtMoney(budget)}</div>
        <div class="kpi-sub">${trip.notes ? escapeHtml(trip.notes) : 'Previsto para a viagem'}</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>Total Gasto</span></div>
        <div class="kpi-value mono text-red">${fmtMoney(totalSpent)}</div>
        <div class="kpi-sub">${expenses.length} lançamento(s)</div>
      </div>
      <div class="card">
        <div class="kpi-label"><span>${remaining >= 0 ? 'Saldo Restante' : 'Acima do Orçamento'}</span></div>
        <div class="kpi-value mono ${remaining >= 0 ? 'text-green' : 'text-red'}">${fmtMoney(Math.abs(remaining))}</div>
        <div class="kpi-sub">${budget > 0 ? `${pctUsed}% utilizado` : 'Sem orçamento definido'}</div>
      </div>
      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <div class="kpi-label"><span>Consumo</span><span class="mono">${pctUsed}%</span></div>
          <div class="progress mt-12">
            <div class="progress-fill" style="width:${Math.min(pctUsed, 100)}%;background:${pctUsed > 100 ? 'var(--red)' : pctUsed > 80 ? 'var(--amber)' : 'var(--green)'};"></div>
          </div>
        </div>
        <button class="btn btn-primary btn-sm mt-12" style="width:100%;" onclick="openTripExpenseModal('${escapeHtml(trip.id)}')">
          <i data-lucide="plus-circle"></i> Lançar Despesa
        </button>
      </div>
    </div>

    <!-- Rateio + Categorias -->
    <div class="grid grid-asymmetric mb-24">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i data-lucide="pie-chart" class="text-green"></i> Gastos por Categoria</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-around;gap:20px;">
          <div class="chart-box-sm"><canvas id="tripDonutCanvas"></canvas></div>
          <div class="grid grid-2" style="flex:1;min-width:220px;gap:8px;">
            ${['combustivel', 'hospedagem', 'alimentacao', 'passeio', 'compras', 'outros'].map(c => {
              const meta = getTripCategoryMeta(c);
              const val = catTotals[c] || 0;
              return `
                <div class="list-item" style="padding:8px 10px;">
                  <div style="display:flex;align-items:center;gap:7px;min-width:0;">
                    <span style="width:8px;height:8px;border-radius:99px;background:${meta.color};flex-shrink:0;"></span>
                    <span class="truncate" style="font-size:12px;">${escapeHtml(meta.short)}</span>
                  </div>
                  <span class="mono" style="font-size:12px;font-weight:600;">${fmtMoney(val)}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div class="card-header" style="margin-bottom:12px;">
            <span class="card-title"><i data-lucide="users" class="text-purple"></i> Acerto do Casal</span>
          </div>
          <div class="list">
            <div class="list-item" style="padding:10px 12px;">
              <span class="text-blue" style="font-weight:600;font-size:13px;">${escapeHtml(state.name1)}</span>
              <span class="mono" style="font-weight:700;">${fmtMoney(paidGus)}</span>
            </div>
            <div class="list-item" style="padding:10px 12px;">
              <span class="text-pink" style="font-weight:600;font-size:13px;">${escapeHtml(state.name2)}</span>
              <span class="mono" style="font-weight:700;">${fmtMoney(paidMaria)}</span>
            </div>
            <div class="list-item" style="padding:10px 12px;">
              <span class="text-purple" style="font-weight:600;font-size:13px;">Casal (Conjunto)</span>
              <span class="mono" style="font-weight:700;">${fmtMoney(paidCasal)}</span>
            </div>
          </div>
        </div>
        <div style="padding:10px 12px;border-radius:var(--radius-sm);background:var(--gold-soft);border:1px solid var(--gold-border);font-size:12px;color:var(--gold-hover);">
          ${splitMsg}
        </div>
      </div>
    </div>

    <!-- Gráfico Diário -->
    <div class="card mb-24">
      <div class="card-header">
        <span class="card-title"><i data-lucide="bar-chart-2" class="text-blue"></i> Gastos por Dia</span>
        <div class="actions-row">
          <span class="badge badge-green" id="tripDailyAvgBadge">Média: R$ 0,00/dia</span>
          <span class="badge badge-gus" id="tripDailyPeakBadge">Pico: R$ 0,00</span>
        </div>
      </div>
      <div class="chart-box"><canvas id="tripDailyCanvas"></canvas></div>
    </div>

    <!-- Lista de Despesas -->
    <div class="card">
      <div class="card-header">
        <span class="card-title"><i data-lucide="receipt" class="text-gold"></i> Despesas (${filtered.length})</span>
        <div class="actions-row">
          <select class="select" style="width:auto;" onchange="tripFilterCat = this.value; renderCurrentView();">
            <option value="all" ${tripFilterCat === 'all' ? 'selected' : ''}>Todas categorias</option>
            <option value="combustivel" ${tripFilterCat === 'combustivel' ? 'selected' : ''}>Transporte</option>
            <option value="hospedagem" ${tripFilterCat === 'hospedagem' ? 'selected' : ''}>Hospedagem</option>
            <option value="alimentacao" ${tripFilterCat === 'alimentacao' ? 'selected' : ''}>Alimentação</option>
            <option value="passeio" ${tripFilterCat === 'passeio' ? 'selected' : ''}>Passeios</option>
            <option value="compras" ${tripFilterCat === 'compras' ? 'selected' : ''}>Compras</option>
            <option value="outros" ${tripFilterCat === 'outros' ? 'selected' : ''}>Outros</option>
          </select>
          <select class="select" style="width:auto;" onchange="tripFilterPayer = this.value; renderCurrentView();">
            <option value="all" ${tripFilterPayer === 'all' ? 'selected' : ''}>Todos</option>
            <option value="gus" ${tripFilterPayer === 'gus' ? 'selected' : ''}>${escapeHtml(state.name1)}</option>
            <option value="maria" ${tripFilterPayer === 'maria' ? 'selected' : ''}>${escapeHtml(state.name2)}</option>
            <option value="casal" ${tripFilterPayer === 'casal' ? 'selected' : ''}>Casal</option>
          </select>
        </div>
      </div>

      ${!filtered.length ? `
        <div class="empty"><p>Nenhuma despesa encontrada para os filtros selecionados.</p></div>
      ` : `
        <!-- Mobile Cards -->
        <div class="mobile-only list" style="flex-direction:column;">
          ${filtered.map(e => {
            const meta = getTripCategoryMeta(e.category);
            return `
              <div class="list-item">
                <div class="list-item-left">
                  <div class="min-w-0">
                    <div class="list-item-title truncate">${escapeHtml(e.description)}</div>
                    <div class="list-item-meta">
                      <span class="badge ${ownerBadgeClass(e.payer)}">${escapeHtml(ownerLabel(e.payer))}</span>
                      <span>${escapeHtml(meta.short)}</span>
                      <span class="mono">${fmtDate(e.date)}</span>
                    </div>
                  </div>
                </div>
                <div class="list-item-right">
                  <span class="mono" style="font-weight:700;">${fmtMoney(e.amount)}</span>
                  <button class="btn btn-ghost btn-icon" onclick="deleteTripExpenseItem('${escapeHtml(trip.id)}', '${escapeHtml(e.id)}')">
                    <i data-lucide="trash-2" class="text-red"></i>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Desktop Table -->
        <div class="desktop-only table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Pago por</th>
                <th class="num">Valor</th>
                <th class="num">Ações</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(e => {
                const meta = getTripCategoryMeta(e.category);
                return `
                  <tr>
                    <td class="mono muted">${fmtDate(e.date)}</td>
                    <td>
                      <div style="font-weight:500;">${escapeHtml(e.description)}</div>
                      ${e.notes ? `<div class="muted" style="font-size:11.5px;">${escapeHtml(e.notes)}</div>` : ''}
                    </td>
                    <td><span class="badge badge-neutral" style="border-color:${meta.color}50;color:${meta.color};">${escapeHtml(meta.short)}</span></td>
                    <td><span class="badge ${ownerBadgeClass(e.payer)}">${escapeHtml(ownerLabel(e.payer))}</span></td>
                    <td class="num mono" style="font-weight:700;">${fmtMoney(e.amount)}</td>
                    <td class="num">
                      <button class="btn btn-ghost btn-icon" onclick="openTripExpenseModal('${escapeHtml(trip.id)}', '${escapeHtml(e.id)}')" title="Editar">
                        <i data-lucide="pencil"></i>
                      </button>
                      <button class="btn btn-ghost btn-icon" onclick="deleteTripExpenseItem('${escapeHtml(trip.id)}', '${escapeHtml(e.id)}')" title="Excluir">
                        <i data-lucide="trash-2" class="text-red"></i>
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;

  renderTripCharts(catTotals, expenses);
}

function renderTripCharts(catTotals, expenses) {
  if (!window.Chart) return;
  const donutEl = document.getElementById('tripDonutCanvas');
  if (donutEl) {
    if (tripDonutChart) tripDonutChart.destroy();
    const cats = ['combustivel', 'hospedagem', 'alimentacao', 'passeio', 'compras', 'outros'];
    const labels = [], data = [], colors = [];
    cats.forEach(c => {
      if ((catTotals[c] || 0) > 0) {
        const m = getTripCategoryMeta(c);
        labels.push(m.short);
        data.push(catTotals[c]);
        colors.push(m.color);
      }
    });
    tripDonutChart = new Chart(donutEl.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['Sem gastos'],
        datasets: [{ data: data.length ? data : [1], backgroundColor: colors.length ? colors : ['#242430'], borderColor: '#121218', borderWidth: 3 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${fmtMoney(ctx.raw)}` } } }
      }
    });
  }

  const barEl = document.getElementById('tripDailyCanvas');
  if (barEl) {
    if (tripDailyChart) tripDailyChart.destroy();
    const byDay = {};
    (expenses || []).forEach(e => {
      const d = e.date || 'Sem data';
      byDay[d] = (byDay[d] || 0) + Number(e.amount || 0);
    });
    const dates = Object.keys(byDay).sort();
    const vals = dates.map(d => byDay[d]);
    const total = vals.reduce((a, b) => a + b, 0);
    const avg = dates.length ? total / dates.length : 0;
    const peak = vals.length ? Math.max(...vals) : 0;

    const avgEl = document.getElementById('tripDailyAvgBadge');
    const peakEl = document.getElementById('tripDailyPeakBadge');
    if (avgEl) avgEl.textContent = `Média: ${fmtMoney(avg)}/dia`;
    if (peakEl) peakEl.textContent = `Pico: ${fmtMoney(peak)}`;

    tripDailyChart = new Chart(barEl.getContext('2d'), {
      type: 'bar',
      data: {
        labels: dates.length ? dates.map(d => d.includes('-') ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d) : ['Sem dados'],
        datasets: [{ data: vals.length ? vals : [0], backgroundColor: 'rgba(96, 165, 250, 0.8)', borderRadius: 6, maxBarThickness: 34 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${fmtMoney(ctx.raw)}` } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#8c8c9e', font: { size: 11 } } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8c8c9e', font: { size: 10 }, callback: v => 'R$ ' + v } }
        }
      }
    });
  }
}

function openTripModal(editId = null) {
  const existing = editId ? (state.trips || []).find(t => t.id === editId) : null;
  openModal({
    title: existing ? 'Editar Viagem' : 'Nova Viagem',
    submitLabel: existing ? 'Salvar' : 'Criar Viagem',
    bodyHtml: `
      <div class="field">
        <label class="label">Nome da Viagem</label>
        <input type="text" name="name" class="input" value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Itália 2027, Búzios" required>
      </div>
      <div class="field">
        <label class="label">Destino / Cidades</label>
        <input type="text" name="destination" class="input" value="${escapeHtml(existing?.destination || '')}" placeholder="Ex: Roma, Florença">
      </div>
      <div class="input-row">
        <div class="field"><label class="label">Início</label><input type="date" name="startDate" class="input" value="${escapeHtml(existing?.startDate || '')}"></div>
        <div class="field"><label class="label">Retorno</label><input type="date" name="endDate" class="input" value="${escapeHtml(existing?.endDate || '')}"></div>
      </div>
      <div class="field">
        <label class="label">Orçamento Previsto (R$)</label>
        <input type="number" step="0.01" min="0" name="budget" class="input mono" value="${existing?.budget || ''}" placeholder="0.00">
      </div>
      <div class="field">
        <label class="label">Anotações</label>
        <textarea name="notes" rows="2" class="textarea" placeholder="Hospedagem, roteiro...">${escapeHtml(existing?.notes || '')}</textarea>
      </div>
      ${existing ? `
        <div style="padding-top:10px;border-top:1px solid var(--border);margin-top:14px;">
          <button type="button" class="btn btn-danger btn-sm" onclick="closeModal(); deleteTripItem('${escapeHtml(existing.id)}')">
            <i data-lucide="trash-2"></i> Excluir viagem
          </button>
        </div>
      ` : ''}
    `,
    onSubmit(form) {
      const name = form.name.value.trim();
      if (!name) { showToast('Informe o nome da viagem.', 'error'); return false; }
      if (existing) {
        existing.name = name;
        existing.destination = form.destination.value.trim();
        existing.startDate = form.startDate.value;
        existing.endDate = form.endDate.value;
        existing.budget = parseFloat(form.budget.value) || 0;
        existing.notes = form.notes.value.trim();
      } else {
        const created = {
          id: uid(),
          name,
          destination: form.destination.value.trim(),
          startDate: form.startDate.value,
          endDate: form.endDate.value,
          budget: parseFloat(form.budget.value) || 0,
          notes: form.notes.value.trim(),
          status: 'planned',
          expenses: []
        };
        state.trips.push(created);
        activeTripId = created.id;
      }
      saveState();
      showToast(existing ? 'Viagem atualizada!' : 'Viagem criada!', 'success');
      renderCurrentView();
    }
  });
}

function openTripExpenseModal(tripId, expId = null) {
  const trip = (state.trips || []).find(t => t.id === tripId);
  if (!trip) return;
  const existing = expId ? (trip.expenses || []).find(e => e.id === expId) : null;

  openModal({
    title: existing ? 'Editar Despesa' : 'Nova Despesa da Viagem',
    subtitle: trip.name,
    submitLabel: existing ? 'Atualizar' : 'Lançar',
    bodyHtml: `
      <div class="field">
        <label class="label">Descrição</label>
        <input type="text" name="description" class="input" value="${escapeHtml(existing?.description || '')}" placeholder="Ex: Gasolina, Jantar, Passeio" required>
      </div>
      <div class="input-row">
        <div class="field"><label class="label">Valor (R$)</label><input type="number" step="0.01" min="0.01" name="amount" class="input mono" value="${existing?.amount || ''}" required></div>
        <div class="field"><label class="label">Data</label><input type="date" name="date" class="input" value="${escapeHtml(existing?.date || toLocalISODate())}"></div>
      </div>
      <div class="input-row">
        <div class="field">
          <label class="label">Categoria</label>
          <select name="category" class="select">
            ${['combustivel', 'hospedagem', 'alimentacao', 'passeio', 'compras', 'outros'].map(c => `<option value="${c}" ${(existing?.category || 'alimentacao') === c ? 'selected' : ''}>${escapeHtml(getTripCategoryMeta(c).label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="label">Pago por</label>
          <select name="payer" class="select">${ownerOptionsHtml(existing?.payer || 'casal')}</select>
        </div>
      </div>
      <div class="field">
        <label class="label">Observações</label>
        <input type="text" name="notes" class="input" value="${escapeHtml(existing?.notes || '')}" placeholder="Opcional">
      </div>
    `,
    onSubmit(form) {
      const description = form.description.value.trim();
      const amount = parseFloat(form.amount.value) || 0;
      if (!description || amount <= 0) { showToast('Informe descrição e valor.', 'error'); return false; }
      if (!trip.expenses) trip.expenses = [];
      if (existing) {
        existing.description = description;
        existing.amount = amount;
        existing.date = form.date.value || toLocalISODate();
        existing.category = form.category.value;
        existing.payer = form.payer.value;
        existing.notes = form.notes.value.trim();
      } else {
        trip.expenses.push({
          id: uid(),
          description,
          amount,
          date: form.date.value || toLocalISODate(),
          category: form.category.value,
          payer: form.payer.value,
          notes: form.notes.value.trim()
        });
      }
      saveState();
      showToast(existing ? 'Despesa atualizada!' : 'Despesa lançada!', 'success');
      renderCurrentView();
    }
  });
}

async function deleteTripItem(id) {
  const ok = await confirmDialog({
    title: 'Excluir viagem?',
    message: 'Todas as despesas registradas nesta viagem serão apagadas.',
    confirmLabel: 'Excluir'
  });
  if (!ok) return;
  state.trips = (state.trips || []).filter(t => t.id !== id);
  activeTripId = state.trips[0]?.id || null;
  saveState();
  showToast('Viagem excluída.', 'info');
  renderCurrentView();
}

async function deleteTripExpenseItem(tripId, expId) {
  const trip = (state.trips || []).find(t => t.id === tripId);
  if (!trip) return;
  const ok = await confirmDialog({
    title: 'Remover despesa?',
    message: 'Essa despesa será removida da viagem.',
    confirmLabel: 'Remover'
  });
  if (!ok) return;
  trip.expenses = (trip.expenses || []).filter(e => e.id !== expId);
  saveState();
  showToast('Despesa removida.', 'info');
  renderCurrentView();
}
