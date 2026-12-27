// ==========================================================================
// LIFE OS 4.0 — STORE, HELPERS & FINANCIAL ENGINE
// 100% compatível com o schema do data.json existente
// ==========================================================================

const STORAGE_KEY = 'lifeos_v6';
const GH_TOKEN_KEY = 'lifeos_gh_token';
const GH_CONFIG_KEY = 'lifeos_gh_config';
const GH_LAST_SHA_KEY = 'lifeos_gh_last_sha';
const DIRTY_KEY = 'lifeos_dirty';

const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const DEFAULT_CATEGORIES = [
  'Casa', 'Alimentação', 'Transporte', 'Saúde', 'Lazer', 'Dívida', 'Assinaturas', 'Outros'
];

function toLocalISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toLocalYearMonth(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatMonthYear(ym) {
  if (!ym || !String(ym).includes('-')) return ym || '';
  const [y, m] = String(ym).split('-');
  return `${MONTHS_PT[parseInt(m, 10) - 1] || m} ${y}`;
}

function formatShortMonth(ym) {
  if (!ym || !String(ym).includes('-')) return ym || '';
  const [y, m] = String(ym).split('-');
  const name = MONTHS_PT[parseInt(m, 10) - 1] || m;
  return `${name.slice(0, 3)}/${y.slice(2)}`;
}

function fmtMoney(val) {
  const num = Number(val || 0);
  return 'R$ ' + num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d) {
  if (!d) return '—';
  const parts = String(d).split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(d);
}

function escapeHtml(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
}

function ownerLabel(owner) {
  if (owner === 'gus') return state.name1 || 'Gus';
  if (owner === 'maria') return state.name2 || 'Maria';
  return 'Casal';
}

function ownerBadgeClass(owner) {
  if (owner === 'gus') return 'badge-gus';
  if (owner === 'maria') return 'badge-maria';
  return 'badge-casal';
}

function getAllCategories() {
  const set = new Set(DEFAULT_CATEGORIES);
  (state.rules || []).forEach(r => r && r.name && set.add(r.name));
  (state.recurring || []).forEach(r => r && r.category && set.add(r.category));
  (state.entries || []).forEach(e => e && e.category && set.add(e.category));
  return Array.from(set);
}

function getTripCategoryMeta(cat) {
  const map = {
    combustivel: { label: 'Combustível / Transporte', short: 'Transporte', icon: 'fuel', color: '#fbbf24' },
    hospedagem:  { label: 'Hospedagem',               short: 'Hospedagem', icon: 'bed', color: '#818cf8' },
    alimentacao: { label: 'Alimentação',              short: 'Alimentação', icon: 'utensils', color: '#34d399' },
    passeio:     { label: 'Passeios & Lazer',         short: 'Passeios', icon: 'ticket', color: '#f472b6' },
    compras:     { label: 'Compras & Souvenirs',      short: 'Compras', icon: 'shopping-bag', color: '#c084fc' },
    outros:      { label: 'Outros',                   short: 'Outros', icon: 'package', color: '#8c8c9e' }
  };
  return map[cat] || { label: cat || 'Outros', short: cat || 'Outros', icon: 'tag', color: '#8c8c9e' };
}

function isDirty() {
  try { return localStorage.getItem(DIRTY_KEY) === '1'; } catch (e) { return false; }
}
function markDirty() {
  try { localStorage.setItem(DIRTY_KEY, '1'); } catch (e) {}
}
function clearDirty() {
  try { localStorage.removeItem(DIRTY_KEY); } catch (e) {}
}

function defaultState() {
  return {
    name1: 'Gus',
    name2: 'Maria',
    salaries: { gus: 0, maria: 0 },
    rules: [
      { id: 'cat_casa',        name: 'Casa',        color: '#34d399' },
      { id: 'cat_cartao',      name: 'Cartão',      color: '#fbbf24' },
      { id: 'cat_divida',      name: 'Dívida',      color: '#fb7185' },
      { id: 'cat_alimentacao', name: 'Alimentação', color: '#f472b6' },
      { id: 'cat_transporte',  name: 'Transporte',  color: '#60a5fa' },
      { id: 'cat_lazer',       name: 'Lazer',       color: '#c084fc' },
      { id: 'cat_outros',      name: 'Outros',      color: '#8c8c9e' }
    ],
    monthActuals: {},
    entries: [],
    recurring: [],
    cards: [],
    cardInvoices: [],
    cofrinhos: [],
    tasks: [],
    taskChecks: {},
    trips: [],
    _cardModelMigrated: true
  };
}

let state = defaultState();
let currentMonth = toLocalYearMonth();

function normalizeState(rawObj) {
  const merged = Object.assign(defaultState(), rawObj || {});
  if (!merged.salaries) merged.salaries = { gus: 0, maria: 0 };
  if (!merged.monthActuals) merged.monthActuals = {};
  if (!Array.isArray(merged.entries)) merged.entries = [];
  if (!Array.isArray(merged.recurring)) merged.recurring = [];
  if (!Array.isArray(merged.cards)) merged.cards = [];
  if (!Array.isArray(merged.cardInvoices)) merged.cardInvoices = [];
  if (!Array.isArray(merged.cofrinhos)) merged.cofrinhos = [];
  if (!Array.isArray(merged.tasks)) merged.tasks = [];
  if (!merged.taskChecks) merged.taskChecks = {};
  if (!Array.isArray(merged.trips)) merged.trips = [];
  return merged;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = normalizeState(JSON.parse(raw));
      return state;
    }
  } catch (err) {
    console.error('Erro ao ler localStorage:', err);
  }
  state = defaultState();
  return state;
}

function saveState(options = {}) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (options.fromSync) clearDirty();
    else markDirty();

    window.dispatchEvent(new CustomEvent('lifeos-state-changed'));
    if (typeof updateSyncUI === 'function') {
      updateSyncUI(options.fromSync ? 'saved' : (isDirty() ? 'dirty' : 'saved'));
    }
  } catch (err) {
    console.error('Erro ao salvar state:', err);
  }
}

function ensureMonthActual(ym) {
  if (!state.monthActuals) state.monthActuals = {};
  if (!state.monthActuals[ym]) state.monthActuals[ym] = {};
  return state.monthActuals[ym];
}

// ===================== MOTOR DE CÁLCULO FINANCEIRO =====================

function calcMonthSummary(ym) {
  const actual = (state.monthActuals && state.monthActuals[ym]) || {};
  const recurOverrides = actual.recurOverrides || {};
  const paidRecur = actual.paidRecur || {};
  const paidInvoices = actual.paidInvoices || {};

  const salaryGus = actual.salaryGus !== undefined ? Number(actual.salaryGus) : Number(state.salaries?.gus || 0);
  const salaryMaria = actual.salaryMaria !== undefined ? Number(actual.salaryMaria) : Number(state.salaries?.maria || 0);

  const monthEntries = (state.entries || []).filter(e => e.month === ym);
  const extraIncomesList = monthEntries.filter(e => e.type === 'income');
  const extraExpensesList = monthEntries.filter(e => e.type === 'expense');

  const extraIncomeTotal = extraIncomesList.reduce((s, e) => s + Number(e.actual ?? e.projected ?? 0), 0);
  const extraIncomeGus = extraIncomesList.filter(e => e.owner === 'gus').reduce((s, e) => s + Number(e.actual ?? e.projected ?? 0), 0);
  const extraIncomeMaria = extraIncomesList.filter(e => e.owner === 'maria').reduce((s, e) => s + Number(e.actual ?? e.projected ?? 0), 0);
  const extraIncomeCasal = extraIncomesList.filter(e => e.owner === 'casal').reduce((s, e) => s + Number(e.actual ?? e.projected ?? 0), 0);

  const incomeGus = salaryGus + extraIncomeGus + (extraIncomeCasal / 2);
  const incomeMaria = salaryMaria + extraIncomeMaria + (extraIncomeCasal / 2);
  const totalIncome = salaryGus + salaryMaria + extraIncomeTotal;

  // Recorrentes ativos
  const activeRecurring = (state.recurring || []).filter(r => r.active !== false);
  let recurringTotal = 0;
  let recurringPaid = 0;
  let sharedTotal = 0;

  activeRecurring.forEach(r => {
    const val = recurOverrides[r.id] !== undefined ? Number(recurOverrides[r.id]) : Number(r.value || 0);
    recurringTotal += val;
    if (paidRecur[r.id]) recurringPaid += val;
    if (r.owner === 'casal') sharedTotal += val;
  });

  // Faturas de cartão do mês
  const monthInvoices = (state.cardInvoices || []).filter(ci => ci.month === ym);
  let cardsTotal = 0;
  let cardsPaid = 0;
  monthInvoices.forEach(inv => {
    const val = Number(inv.value || 0);
    cardsTotal += val;
    if (paidInvoices[inv.cardId]) cardsPaid += val;
    const card = (state.cards || []).find(c => c.id === inv.cardId);
    if (card && card.owner === 'casal') sharedTotal += val;
  });

  // Despesas avulsas
  let extraExpensesTotal = 0;
  extraExpensesList.forEach(e => {
    const val = Number(e.actual ?? e.projected ?? 0);
    extraExpensesTotal += val;
    if (e.owner === 'casal') sharedTotal += val;
  });

  const totalExpenses = recurringTotal + cardsTotal + extraExpensesTotal;
  const netBalance = totalIncome - totalExpenses;
  const savingsPct = totalIncome > 0 ? Math.round((netBalance / totalIncome) * 100) : 0;
  const commitmentPct = totalIncome > 0 ? Math.min(999, Math.round((totalExpenses / totalIncome) * 100)) : 0;

  // Rateio proporcional (sempre fecha em 100%)
  const indTotal = incomeGus + incomeMaria;
  const propGus = indTotal > 0 ? incomeGus / indTotal : 0.5;
  const propMaria = indTotal > 0 ? incomeMaria / indTotal : 0.5;

  return {
    ym,
    salaryGus,
    salaryMaria,
    isCustomGus: actual.salaryGus !== undefined,
    isCustomMaria: actual.salaryMaria !== undefined,
    extraIncomeTotal,
    extraIncomeGus,
    extraIncomeMaria,
    incomeGus,
    incomeMaria,
    totalIncome,
    recurringTotal,
    recurringPaid,
    recurringPending: Math.max(0, recurringTotal - recurringPaid),
    cardsTotal,
    cardsPaid,
    cardsPending: Math.max(0, cardsTotal - cardsPaid),
    extraExpensesTotal,
    totalExpenses,
    netBalance,
    savingsPct,
    commitmentPct,
    propGus,
    propMaria,
    sharedTotal,
    fairShareGus: sharedTotal * propGus,
    fairShareMaria: sharedTotal * propMaria
  };
}

state = loadState();
