// ==========================================================================
// LIFE OS — HOME / VISÃO GERAL "HOJE"
// ==========================================================================

function initHomeModule() {
  renderHomeView();
}

function getTodayGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function getUpcomingTrip() {
  const trips = Array.isArray(state.trips) ? state.trips : [];
  if (trips.length === 0) return null;

  const today = toLocalISODate();
  // Prioriza viagens futuras ou em andamento; senão mostra a mais recente
  const activeOrFuture = trips
    .filter(t => !t.endDate || t.endDate >= today)
    .sort((a, b) => (a.startDate || '9999-12-31').localeCompare(b.startDate || '9999-12-31'));

  if (activeOrFuture.length > 0) return activeOrFuture[0];
  return trips.slice().sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))[0];
}

function getDaysUntil(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - todayLocal) / (1000 * 60 * 60 * 24));
}

function getWeeklyStudyHours() {
  const study = state.study || { gus: { sessions: [] }, maria: { sessions: [] } };
  const now = new Date();
  const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const weekAgoStr = toLocalISODate(weekAgo);

  const sumRecent = (sessions) => (sessions || [])
    .filter(s => (s.date || '') >= weekAgoStr)
    .reduce((acc, s) => acc + (Number(s.hours) || 0), 0);

  const sumAll = (sessions) => (sessions || [])
    .reduce((acc, s) => acc + (Number(s.hours) || 0), 0);

  return {
    gusWeek: sumRecent(study.gus?.sessions),
    mariaWeek: sumRecent(study.maria?.sessions),
    gusTotal: sumAll(study.gus?.sessions),
    mariaTotal: sumAll(study.maria?.sessions)
  };
}

function toggleHomeTaskCheck(key) {
  if (!state.taskChecks) state.taskChecks = {};
  state.taskChecks[key] = !state.taskChecks[key];
  saveState();
  renderHomeView();
}

function renderHomeView() {
  const container = document.getElementById('homeTabContent');
  if (!container) return;

  const today = toLocalISODate();
  const todayDow = new Date().getDay();
  const todayLabel = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  // 1. Finanças do mês atual
  const thisMonth = toLocalYearMonth();
  const fin = typeof getMonthFinancials === 'function'
    ? getMonthFinancials(thisMonth)
    : { netBalance: 0, totalIncome: 0, totalExpenses: 0, savingsPct: 0 };

  // 2. Tarefas de hoje
  const allTasks = state.tasks || [];
  const checks = state.taskChecks || {};
  const todayTasks = allTasks.filter(t => {
    if (t.freq === 'once') return t.date === today;
    if (t.freq === 'daily') return true;
    if (t.freq === 'weekly') {
      if (Array.isArray(t.days)) return t.days.includes(todayDow);
      return true;
    }
    return true;
  });
  const pendingTasks = todayTasks.filter(t => !checks[today + '_' + t.id]);
  const doneCount = todayTasks.length - pendingTasks.length;
  const taskPct = todayTasks.length > 0 ? Math.round((doneCount / todayTasks.length) * 100) : 100;

  // 3. Próxima viagem
  const trip = getUpcomingTrip();
  let tripHtml = '';
  if (trip) {
    const tripSpent = (trip.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    const tripBudget = Number(trip.budget) || 0;
    const tripPct = tripBudget > 0 ? Math.min(Math.round((tripSpent / tripBudget) * 100), 100) : 0;
    const daysLeft = getDaysUntil(trip.startDate);
    let countdownText = 'Datas a definir';
    if (daysLeft !== null) {
      if (daysLeft > 1) countdownText = `Faltam ${daysLeft} dias`;
      else if (daysLeft === 1) countdownText = 'É amanhã!';
      else if (daysLeft === 0) countdownText = 'Começa hoje!';
      else if (trip.endDate && trip.endDate >= today) countdownText = 'Em andamento';
      else countdownText = `Realizada em ${fmtDate(trip.startDate)}`;
    }
    tripHtml = `
      <div class="flex items-start justify-between gap-3 mb-3">
        <div class="min-w-0">
          <div class="text-lg font-bold text-white truncate">${escapeHtml(trip.name)}</div>
          <div class="text-xs text-slate-400 truncate mt-0.5">${escapeHtml(trip.destination || 'Destino a definir')}</div>
        </div>
        <span class="badge badge-casal shrink-0">${escapeHtml(countdownText)}</span>
      </div>
      <div class="grid grid-cols-2 gap-3 text-xs mb-3">
        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
          <span class="text-slate-500 block">Gasto</span>
          <span class="font-mono font-bold text-white text-sm">${fmtMoney(tripSpent)}</span>
        </div>
        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
          <span class="text-slate-500 block">Orçamento</span>
          <span class="font-mono font-bold text-amber-300 text-sm">${tripBudget > 0 ? fmtMoney(tripBudget) : '—'}</span>
        </div>
      </div>
      ${tripBudget > 0 ? `
        <div class="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-1">
          <div class="h-1.5 rounded-full ${tripSpent > tripBudget ? 'bg-rose-500' : 'bg-emerald-400'}" style="width: ${tripPct}%"></div>
        </div>
        <div class="text-[11px] text-slate-500 font-mono">${tripPct}% do orçamento utilizado</div>
      ` : ''}
    `;
  } else {
    tripHtml = `
      <div class="text-center py-6">
        <p class="text-sm text-slate-400 mb-3">Nenhuma viagem planejada ainda.</p>
        <button class="btn btn-secondary btn-sm" onclick="showPage('viagens'); openNewTripModal();">
          <i data-lucide="plus" class="w-3.5 h-3.5 text-amber-400"></i> Planejar Viagem
        </button>
      </div>
    `;
  }

  // 4. Estudos
  const study = getWeeklyStudyHours();
  const totalWeek = study.gusWeek + study.mariaWeek;

  // 5. Aviso de alterações locais não sincronizadas
  const dirtyBanner = (typeof isDirty === 'function' && isDirty() && typeof hasGHConfig === 'function' && hasGHConfig())
    ? `
      <div class="mb-6 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 text-xs text-amber-200">
          <i data-lucide="cloud-off" class="w-4 h-4 text-amber-400 shrink-0"></i>
          <span>Você tem alterações locais ainda não enviadas para o GitHub.</span>
        </div>
        <button class="btn btn-primary btn-sm text-xs" onclick="pushToGitHub()">
          <i data-lucide="upload-cloud" class="w-3.5 h-3.5"></i> Enviar agora
        </button>
      </div>
    ` : '';

  container.innerHTML = `
    ${dirtyBanner}

    <!-- Cabeçalho de Boas-Vindas & Ações Rápidas -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
      <div>
        <div class="text-xs font-mono uppercase tracking-wider text-amber-400 mb-1">${escapeHtml(todayLabel)}</div>
        <h3 class="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
          ${getTodayGreeting()}, ${escapeHtml(state.name1)} &amp; ${escapeHtml(state.name2)}
        </h3>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button class="btn btn-primary btn-sm" onclick="openNewEntryModal()">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i> Lançamento
        </button>
        <button class="btn btn-secondary btn-sm" onclick="openNewTaskModal()">
          <i data-lucide="check-square" class="w-3.5 h-3.5 text-emerald-400"></i> Tarefa
        </button>
        <button class="btn btn-secondary btn-sm" onclick="openManualStudySessionModal()">
          <i data-lucide="book-open" class="w-3.5 h-3.5 text-sky-400"></i> Estudo
        </button>
      </div>
    </div>

    <!-- Grid Principal: Saldo do Mês + Estudos da Semana -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
      <!-- Saldo do Mês -->
      <div class="surface-card p-6 lg:col-span-2 bg-gradient-to-br from-slate-900 to-slate-950 border-amber-500/20 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="text-xs font-mono uppercase text-slate-400">Saldo de ${escapeHtml(formatMonthYear(thisMonth))}</span>
            <span class="badge ${fin.netBalance >= 0 ? 'badge-green' : 'badge-red'}">
              ${fin.savingsPct}% poupado
            </span>
          </div>
          <div class="text-3xl md:text-4xl font-extrabold font-mono tracking-tight ${fin.netBalance >= 0 ? 'text-white' : 'text-rose-400'}">
            ${fmtMoney(fin.netBalance)}
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-4 mt-5 pt-4 border-t border-slate-800/80">
          <div class="flex items-center gap-6 text-xs">
            <div>
              <span class="text-emerald-400 font-mono font-bold text-sm block">${fmtMoney(fin.totalIncome)}</span>
              <span class="text-slate-400">Receitas</span>
            </div>
            <div class="h-6 w-px bg-slate-800"></div>
            <div>
              <span class="text-rose-400 font-mono font-bold text-sm block">${fmtMoney(fin.totalExpenses)}</span>
              <span class="text-slate-400">Gastos</span>
            </div>
          </div>

          <button class="btn btn-ghost btn-sm text-xs text-amber-400" onclick="showPage('financas')">
            Ver Finanças →
          </button>
        </div>
      </div>

      <!-- Horas de Estudo -->
      <div class="surface-card p-6 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-mono uppercase text-slate-400 flex items-center gap-1.5">
              <i data-lucide="book-open" class="w-3.5 h-3.5 text-sky-400"></i> Estudos (7 dias)
            </span>
            <button class="text-[11px] text-amber-400 hover:underline" onclick="showPage('estudos')">Abrir →</button>
          </div>
          <div class="text-3xl font-extrabold font-mono text-white">${totalWeek.toFixed(1)}h</div>
          <div class="text-xs text-slate-500 mt-1">Acumulado geral: ${(study.gusTotal + study.mariaTotal).toFixed(1)}h</div>
        </div>

        <div class="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-800/80 text-xs">
          <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <span class="text-sky-400 font-semibold block truncate">${escapeHtml(state.name1)}</span>
            <span class="font-mono font-bold text-white text-sm">${study.gusWeek.toFixed(1)}h</span>
          </div>
          <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <span class="text-pink-400 font-semibold block truncate">${escapeHtml(state.name2)}</span>
            <span class="font-mono font-bold text-white text-sm">${study.mariaWeek.toFixed(1)}h</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Grid Secundário: Tarefas Pendentes de Hoje + Próxima Viagem -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Tarefas Pendentes de Hoje -->
      <div class="surface-card p-6">
        <div class="flex items-center justify-between gap-2 mb-4">
          <div>
            <h4 class="text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <i data-lucide="check-square" class="w-4 h-4 text-emerald-400"></i> Tarefas de Hoje
            </h4>
            <p class="text-xs text-slate-500 mt-0.5">${doneCount} de ${todayTasks.length} concluídas (${taskPct}%)</p>
          </div>
          <button class="btn btn-ghost btn-sm text-xs text-amber-400" onclick="showPage('casa')">
            Ver todas →
          </button>
        </div>

        <div class="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-4">
          <div class="bg-emerald-400 h-1.5 rounded-full transition-all duration-300" style="width: ${taskPct}%"></div>
        </div>

        ${todayTasks.length === 0 ? `
          <div class="text-center py-8 text-slate-500 text-sm">
            Nenhuma tarefa agendada para hoje.
          </div>
        ` : pendingTasks.length === 0 ? `
          <div class="text-center py-8 text-emerald-400 text-sm font-medium">
            Tudo concluído por hoje! Bom descanso.
          </div>
        ` : `
          <div class="space-y-2.5">
            ${pendingTasks.slice(0, 6).map(t => {
              const key = today + '_' + t.id;
              const badgeClass = t.owner === 'gus' ? 'badge-gus' : t.owner === 'maria' ? 'badge-maria' : 'badge-casal';
              const ownerName = escapeHtml(t.owner === 'gus' ? state.name1 : t.owner === 'maria' ? state.name2 : 'Casal');
              return `
                <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-3 hover:border-slate-700 transition">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="task-check-box" onclick="toggleHomeTaskCheck('${escapeHtml(key)}')" title="Marcar como concluída"></div>
                    <div class="min-w-0">
                      <span class="text-sm font-medium text-white block truncate">${escapeHtml(t.name)}</span>
                      <div class="flex items-center gap-2 mt-0.5">
                        <span class="badge ${badgeClass}">${ownerName}</span>
                        ${t.time ? `<span class="text-[11px] text-slate-500 font-mono">🕒 ${escapeHtml(t.time)}</span>` : ''}
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
            ${pendingTasks.length > 6 ? `<div class="text-xs text-center text-slate-500 pt-1">+ ${pendingTasks.length - 6} pendente(s) em Casa &amp; Rotina</div>` : ''}
          </div>
        `}
      </div>

      <!-- Próxima Viagem -->
      <div class="surface-card p-6 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-4">
            <h4 class="text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <i data-lucide="plane" class="w-4 h-4 text-amber-400"></i> Próxima Viagem
            </h4>
            <button class="btn btn-ghost btn-sm text-xs text-amber-400" onclick="showPage('viagens')">
              Abrir módulo →
            </button>
          </div>
          ${tripHtml}
        </div>
      </div>
    </div>
  `;

  if (window.lucide) lucide.createIcons();
}

// Re-renderiza "Hoje" automaticamente quando o usuário altera dados pelos atalhos rápidos
window.addEventListener('lifeos-state-changed', () => {
  if (typeof currentPage !== 'undefined' && currentPage === 'hoje') {
    renderHomeView();
  }
});
