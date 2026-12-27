// ==========================================================================
// LIFE OS 4.0 — ROUTER & APP CONTROLLER
// ==========================================================================

let currentRoute = 'inicio';

const ROUTES = {
  inicio:      { title: 'Início',        showMonth: true,  render: renderOverviewView },
  financas:    { title: 'Salários & Renda', showMonth: true, render: renderIncomeView },
  recorrentes: { title: 'Recorrentes',   showMonth: true,  render: renderRecurringView },
  cartoes:     { title: 'Cartões',       showMonth: true,  render: renderCardsView },
  cofrinhos:   { title: 'Cofrinhos',     showMonth: false, render: renderCofrinhosView },
  viagens:     { title: 'Viagens',       showMonth: false, render: renderTravelView },
  tarefas:     { title: 'Tarefas',       showMonth: false, render: renderTasksView },
  config:      { title: 'Configurações', showMonth: false, render: renderSettingsView }
};

function navigate(route) {
  if (!ROUTES[route]) route = 'inicio';
  currentRoute = route;

  const meta = ROUTES[route];
  const titleEl = document.getElementById('topbarTitle');
  if (titleEl) titleEl.textContent = meta.title;

  const monthEl = document.getElementById('topbarMonthPicker');
  if (monthEl) monthEl.classList.toggle('hidden', !meta.showMonth);

  document.querySelectorAll('.sidebar .nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.route === route);
  });

  const dockRoutes = ['inicio', 'financas', 'cartoes', 'viagens'];
  document.querySelectorAll('.mobile-dock .dock-item').forEach(el => {
    const r = el.dataset.route;
    const isMoreActive = r === 'mais' && !dockRoutes.includes(route);
    el.classList.toggle('active', r === route || isMoreActive);
  });

  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderCurrentView() {
  const container = document.getElementById('viewRoot');
  if (!container) return;

  const meta = ROUTES[currentRoute] || ROUTES.inicio;
  updateMonthDisplay();
  updateSidebarBadges();
  meta.render(container);
  refreshIcons();
}

function changeMonth(delta) {
  const [y, m] = currentMonth.split('-').map(Number);
  currentMonth = toLocalYearMonth(new Date(y, m - 1 + delta, 1));
  renderCurrentView();
}

function resetToCurrentMonth() {
  currentMonth = toLocalYearMonth();
  renderCurrentView();
}

function updateMonthDisplay() {
  const el = document.getElementById('monthDisplay');
  if (el) el.textContent = formatMonthYear(currentMonth);
}

function updateShellIdentity() {
  const sub = document.getElementById('brandSub');
  if (sub) sub.textContent = `${state.name1} & ${state.name2}`;
  const a1 = document.getElementById('avatar1');
  const a2 = document.getElementById('avatar2');
  if (a1) a1.textContent = (state.name1 || 'G').trim().charAt(0).toUpperCase();
  if (a2) a2.textContent = (state.name2 || 'M').trim().charAt(0).toUpperCase();
}

function updateSidebarBadges() {
  const today = toLocalISODate();
  const dow = new Date().getDay();
  const pendingTasks = (state.tasks || []).filter(t => {
    const isToday = t.freq === 'once' ? t.date === today : t.freq === 'weekly' ? (!Array.isArray(t.days) || t.days.includes(dow)) : true;
    return isToday && !(state.taskChecks && state.taskChecks[today + '_' + t.id]);
  }).length;

  const taskBadge = document.getElementById('navTasksBadge');
  if (taskBadge) {
    taskBadge.textContent = pendingTasks > 0 ? String(pendingTasks) : '';
    taskBadge.classList.toggle('hidden', pendingTasks === 0);
  }

  const activeRecur = (state.recurring || []).filter(r => r.active !== false).length;
  const recurBadge = document.getElementById('navRecurBadge');
  if (recurBadge) {
    recurBadge.textContent = activeRecur > 0 ? String(activeRecur) : '';
    recurBadge.classList.toggle('hidden', activeRecur === 0);
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  await loadInitialDataIfEmpty();
  updateShellIdentity();
  updateSyncUI(isDirty() ? 'dirty' : 'saved');
  navigate('inicio');
  checkRemoteUpdateSilent();

  window.addEventListener('lifeos-render', () => {
    updateShellIdentity();
    renderCurrentView();
  });
});
