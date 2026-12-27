// ==========================================================================
// LIFE OS 4.0 — VIEW: INÍCIO (VISÃO GERAL EXECUTIVA)
// ==========================================================================

let overviewChart = null;

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function getOverviewUpcomingTrip() {
  const trips = state.trips || [];
  if (!trips.length) return null;
  const today = toLocalISODate();
  const future = trips
    .filter(t => !t.endDate || t.endDate >= today)
    .sort((a, b) => (a.startDate || '9999-12-31').localeCompare(b.startDate || '9999-12-31'));
  return future[0] || trips.slice().sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))[0];
}

function toggleOverviewTask(key) {
  if (!state.taskChecks) state.taskChecks = {};
  state.taskChecks[key] = !state.taskChecks[key];
  saveState();
  renderCurrentView();
}

function renderOverviewView(container) {
  const fin = calcMonthSummary(currentMonth);
  const today = toLocalISODate();
  const todayDow = new Date().getDay();
  const todayFormatted = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  // Tarefas de hoje
  const todayTasks = (state.tasks || []).filter(t => {
    if (t.freq === 'once') return t.date === today;
    if (t.freq === 'weekly') return !Array.isArray(t.days) || t.days.includes(todayDow);
    return true;
  });
  const pendingTasks = todayTasks.filter(t => !state.taskChecks[today + '_' + t.id]);
  const doneCount = todayTasks.length - pendingTasks.length;
  const taskPct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 100;

  // Cofrinhos resumo
  const cofrinhos = state.cofrinhos || [];
  const totalCofrinhos = cofrinhos.reduce((acc, c) => acc + (c.deposits || []).reduce((s, d) => s + Number(d.num || 0), 0), 0);

  // Próxima viagem
  const trip = getOverviewUpcomingTrip();
  const tripSpent = trip ? (trip.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0) : 0;

  // Banner dirty
  const dirtyBanner = (isDirty() && hasGHConfig()) ? `
    <div class="banner">
      <div style="display:flex;align-items:center;gap:8px;">
        <i data-lucide="cloud-off" style="width:16px;height:16px;flex-shrink:0;"></i>
        <span>Você tem alterações locais pendentes de envio ao GitHub.</span>
      </div>
      <button class="btn btn-primary btn-sm" onclick="pushToGitHub()">
        <i data-lucide="upload-cloud"></i> Enviar agora
      </button>
    </div>
  ` : '';

  container.innerHTML = `
    ${dirtyBanner}

    <div class="page-head">
      <div>
        <div class="page-eyebrow">${escapeHtml(todayFormatted)}</div>
        <h1 class="page-heading">${getGreeting()}, ${escapeHtml(state.name1)} &amp; ${escapeHtml(state.name2)}</h1>
      </div>
      <div class="actions-row">
        <button class="btn btn-primary btn-sm" onclick="openQuickEntryModal('income')">
          <i data-lucide="plus"></i> Renda Extra
        </button>
        <button class="btn btn-secondary btn-sm" onclick="openInvoiceModal()">
          <i data-lucide="credit-card" style="color:var(--gold)"></i> Fatura
        </button>
        <button class="btn btn-secondary btn-sm" onclick="openRecurringModal()">
          <i data-lucide="repeat" style="color:var(--blue)"></i> Recorrente
        </button>
      </div>
    </div>

    <!-- Hero Financeiro + Resumo dos Pilares -->
    <div class="grid grid-asymmetric mb-24">
      <div class="card card-hero" style="display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
        <div>
          <div class="kpi-label">
            <span>Saldo Livre · ${escapeHtml(formatMonthYear(currentMonth))}</span>
            <span class="badge ${fin.netBalance >= 0 ? 'badge-green' : 'badge-red'}">${fin.savingsPct}% livre</span>
          </div>
          <div class="kpi-value kpi-value-xl mono ${fin.netBalance >= 0 ? '' : 'text-red'}">${fmtMoney(fin.netBalance)}</div>
          <div class="kpi-sub">
            Comprometimento da renda: <strong class="mono" style="color:var(--text-1)">${fin.commitmentPct}%</strong>
          </div>
          <div class="progress mt-12">
            <div class="progress-fill" style="width:${Math.min(fin.commitmentPct, 100)}%;background:${fin.commitmentPct > 90 ? 'var(--red)' : fin.commitmentPct > 75 ? 'var(--amber)' : 'var(--gold)'};"></div>
          </div>
        </div>

        <div class="grid grid-3" style="padding-top:14px;border-top:1px solid var(--border);gap:12px;">
          <div>
            <div class="dim" style="font-size:11px;font-family:var(--font-mono);text-transform:uppercase;">Receitas</div>
            <div class="mono text-green" style="font-size:15px;font-weight:700;margin-top:2px;">${fmtMoney(fin.totalIncome)}</div>
          </div>
          <div>
            <div class="dim" style="font-size:11px;font-family:var(--font-mono);text-transform:uppercase;">Recorrentes</div>
            <div class="mono" style="font-size:15px;font-weight:700;margin-top:2px;">${fmtMoney(fin.recurringTotal)}</div>
          </div>
          <div>
            <div class="dim" style="font-size:11px;font-family:var(--font-mono);text-transform:uppercase;">Cartões</div>
            <div class="mono text-amber" style="font-size:15px;font-weight:700;margin-top:2px;">${fmtMoney(fin.cardsTotal)}</div>
          </div>
        </div>
      </div>

      <!-- Rateio Proporcional do Casal -->
      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div class="card-header" style="margin-bottom:12px;">
            <span class="card-title"><i data-lucide="scale" class="text-purple"></i> Rateio do Casal</span>
            <button class="btn btn-ghost btn-sm" onclick="navigate('financas')">Detalhes →</button>
          </div>
          <div class="kpi-sub" style="margin-top:0;margin-bottom:12px;">
            Contas comuns em ${escapeHtml(formatMonthYear(currentMonth))}: <strong class="mono" style="color:var(--text-1)">${fmtMoney(fin.sharedTotal)}</strong>
          </div>
          <div class="list">
            <div class="list-item" style="padding:10px 12px;">
              <div>
                <div style="font-size:13px;font-weight:600;" class="text-blue">${escapeHtml(state.name1)}</div>
                <div class="muted mono" style="font-size:11px;">${(fin.propGus * 100).toFixed(1)}% da renda</div>
              </div>
              <div class="mono" style="font-weight:700;font-size:14px;">${fmtMoney(fin.fairShareGus)}</div>
            </div>
            <div class="list-item" style="padding:10px 12px;">
              <div>
                <div style="font-size:13px;font-weight:600;" class="text-pink">${escapeHtml(state.name2)}</div>
                <div class="muted mono" style="font-size:11px;">${(fin.propMaria * 100).toFixed(1)}% da renda</div>
              </div>
              <div class="mono" style="font-weight:700;font-size:14px;">${fmtMoney(fin.fairShareMaria)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Gráfico 6 meses + Cofrinhos/Viagem -->
    <div class="grid grid-asymmetric mb-24">
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i data-lucide="bar-chart-3" class="text-green"></i> Fluxo dos Últimos 6 Meses</span>
          <span class="muted mono" style="font-size:11px;">Receitas vs. Gastos</span>
        </div>
        <div class="chart-box">
          <canvas id="overviewFlowChart"></canvas>
        </div>
      </div>

      <div class="grid" style="gap:16px;">
        <!-- Cofrinhos -->
        <div class="card">
          <div class="card-header" style="margin-bottom:10px;">
            <span class="card-title"><i data-lucide="piggy-bank" class="text-green"></i> Cofrinhos</span>
            <button class="btn btn-ghost btn-sm" onclick="navigate('cofrinhos')">Abrir →</button>
          </div>
          <div class="kpi-value mono" style="font-size:22px;margin-top:2px;">${fmtMoney(totalCofrinhos)}</div>
          <div class="kpi-sub">${cofrinhos.length} meta(s) ativa(s)</div>
        </div>

        <!-- Próxima Viagem -->
        <div class="card">
          <div class="card-header" style="margin-bottom:10px;">
            <span class="card-title"><i data-lucide="plane" class="text-gold"></i> Viagens</span>
            <button class="btn btn-ghost btn-sm" onclick="navigate('viagens')">Abrir →</button>
          </div>
          ${trip ? `
            <div style="font-size:15px;font-weight:700;" class="truncate">${escapeHtml(trip.name)}</div>
            <div class="muted" style="font-size:12px;margin-top:2px;">${escapeHtml(trip.destination || 'Destino a definir')}</div>
            <div class="mono" style="font-size:12px;margin-top:8px;color:var(--text-2);">
              Gasto: <strong>${fmtMoney(tripSpent)}</strong> ${Number(trip.budget) > 0 ? `de ${fmtMoney(trip.budget)}` : ''}
            </div>
          ` : `
            <div class="muted" style="font-size:12.5px;">Nenhuma viagem cadastrada ainda.</div>
          `}
        </div>
      </div>
    </div>

    <!-- Tarefas de Hoje -->
    <div class="card">
      <div class="card-header">
        <div>
          <span class="card-title"><i data-lucide="check-square" class="text-green"></i> Tarefas de Hoje</span>
          <div class="muted" style="font-size:12px;margin-top:3px;">${doneCount} de ${todayTasks.length} concluídas (${taskPct}%)</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="navigate('tarefas')">Ver todas →</button>
      </div>
      <div class="progress mb-16">
        <div class="progress-fill" style="width:${taskPct}%"></div>
      </div>
      ${todayTasks.length === 0 ? `
        <div class="muted" style="font-size:13px;text-align:center;padding:12px 0;">Nenhuma tarefa agendada para hoje.</div>
      ` : pendingTasks.length === 0 ? `
        <div class="text-green" style="font-size:13px;text-align:center;padding:12px 0;font-weight:600;">Tudo concluído por hoje!</div>
      ` : `
        <div class="list">
          ${pendingTasks.slice(0, 5).map(t => {
            const key = today + '_' + t.id;
            return `
              <div class="list-item">
                <div class="list-item-left">
                  <button type="button" class="check-btn" onclick="toggleOverviewTask('${escapeHtml(key)}')" aria-label="Concluir tarefa">
                    <i data-lucide="check"></i>
                  </button>
                  <div class="min-w-0">
                    <div class="list-item-title truncate">${escapeHtml(t.name)}</div>
                    <div class="list-item-meta">
                      <span class="badge ${ownerBadgeClass(t.owner)}">${escapeHtml(ownerLabel(t.owner))}</span>
                      ${t.time ? `<span class="mono">${escapeHtml(t.time)}</span>` : ''}
                    </div>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;

  renderOverviewChart();
}

function renderOverviewChart() {
  const canvas = document.getElementById('overviewFlowChart');
  if (!canvas || !window.Chart) return;
  if (overviewChart) overviewChart.destroy();

  const [y, m] = currentMonth.split('-').map(Number);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    months.push(toLocalYearMonth(new Date(y, m - 1 - i, 1)));
  }

  const incomes = months.map(ym => calcMonthSummary(ym).totalIncome);
  const expenses = months.map(ym => calcMonthSummary(ym).totalExpenses);

  overviewChart = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: months.map(formatShortMonth),
      datasets: [
        { label: 'Receitas', data: incomes, backgroundColor: 'rgba(52, 211, 153, 0.82)', borderRadius: 6, maxBarThickness: 26 },
        { label: 'Gastos', data: expenses, backgroundColor: 'rgba(251, 113, 133, 0.82)', borderRadius: 6, maxBarThickness: 26 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#8c8c9e', font: { size: 11 } } },
        tooltip: {
          backgroundColor: '#1c1c26',
          borderColor: 'rgba(255,255,255,0.12)',
          borderWidth: 1,
          callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${fmtMoney(ctx.raw)}` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#8c8c9e', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8c8c9e', font: { size: 10 }, callback: v => 'R$ ' + v } }
      }
    }
  });
}
