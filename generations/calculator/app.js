'use strict';

// ── State ──────────────────────────────────────────────────────────────────
const state = {
  current:      '0',   // number currently being entered
  previous:     null,  // first operand
  operator:     null,  // pending operator
  justEvaled:   false, // true right after pressing =
  expression:   '',    // text shown in the expression row
};

// ── DOM refs ──────────────────────────────────────────────────────────────
const resultEl     = document.getElementById('result');
const expressionEl = document.getElementById('expression');

// ── Helpers ───────────────────────────────────────────────────────────────
function format(num) {
  const n = parseFloat(num);
  if (isNaN(n)) return num;                       // e.g. "Error"
  if (!isFinite(n)) return 'Error';
  // Use fixed notation up to 10 sig-figs to avoid floating-point artifacts
  const str = parseFloat(n.toPrecision(10)).toString();
  return str;
}

function setDisplay(value) {
  resultEl.textContent = value;
  // Shrink font for long strings
  const len = String(value).length;
  resultEl.classList.toggle('small',  len >= 10);
  resultEl.classList.toggle('xsmall', len >= 14);
}

function setExpression(text) {
  expressionEl.textContent = text;
}

function operatorSymbol(op) {
  return { '+': '+', '-': '−', '*': '×', '/': '÷' }[op] ?? op;
}

// ── Core logic ────────────────────────────────────────────────────────────
function calculate(a, op, b) {
  const x = parseFloat(a);
  const y = parseFloat(b);
  if (isNaN(x) || isNaN(y)) return 'Error';
  switch (op) {
    case '+': return format(x + y);
    case '-': return format(x - y);
    case '*': return format(x * y);
    case '/':
      if (y === 0) return 'Error';
      return format(x / y);
    default:  return 'Error';
  }
}

function handleNumber(digit) {
  if (state.justEvaled) {
    // Start fresh after an evaluation
    state.current    = digit;
    state.expression = '';
    state.justEvaled = false;
  } else if (state.current === '0' && digit !== '.') {
    state.current = digit;
  } else {
    if (state.current.length >= 16) return;      // max digits
    state.current += digit;
  }
  setDisplay(state.current);
}

function handleDecimal() {
  if (state.justEvaled) {
    state.current    = '0.';
    state.expression = '';
    state.justEvaled = false;
  } else if (!state.current.includes('.')) {
    state.current += '.';
  }
  setDisplay(state.current);
}

function handleOperator(op) {
  if (state.current === 'Error') return;

  // Chain: if we have a pending operator and a new number, calculate first
  if (state.operator && !state.justEvaled) {
    const result = calculate(state.previous, state.operator, state.current);
    state.previous   = result;
    state.current    = result;
    if (result === 'Error') {
      reset(); setDisplay('Error'); return;
    }
  } else {
    state.previous = state.current;
  }

  state.operator   = op;
  state.justEvaled = false;
  state.expression = `${format(state.previous)} ${operatorSymbol(op)}`;

  // Highlight the active operator button
  document.querySelectorAll('.btn-operator').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.value === op);
  });

  setExpression(state.expression);
  setDisplay(state.previous);

  // Next digit should replace the display
  state.current = '0';
}

function handleEquals() {
  if (!state.operator || state.justEvaled) return;
  if (state.current === 'Error' || state.previous === 'Error') return;

  const expr   = `${format(state.previous)} ${operatorSymbol(state.operator)} ${format(state.current)} =`;
  const result = calculate(state.previous, state.operator, state.current);

  setExpression(expr);
  setDisplay(result);

  state.current    = result;
  state.previous   = null;
  state.operator   = null;
  state.justEvaled = true;

  document.querySelectorAll('.btn-operator').forEach(b => b.classList.remove('active'));
}

function handleClear() {
  reset();
  setDisplay('0');
  setExpression('');
}

function handleToggleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  setDisplay(state.current);
}

function handlePercent() {
  if (state.current === 'Error') return;
  const val = parseFloat(state.current) / 100;
  state.current = format(val);
  setDisplay(state.current);
}

function reset() {
  state.current    = '0';
  state.previous   = null;
  state.operator   = null;
  state.justEvaled = false;
  state.expression = '';
  document.querySelectorAll('.btn-operator').forEach(b => b.classList.remove('active'));
}

// ── Event wiring ──────────────────────────────────────────────────────────
document.querySelector('.buttons').addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const { action, value } = btn.dataset;
  switch (action) {
    case 'number':      handleNumber(value);  break;
    case 'decimal':     handleDecimal();      break;
    case 'operator':    handleOperator(value);break;
    case 'equals':      handleEquals();       break;
    case 'clear':       handleClear();        break;
    case 'toggle-sign': handleToggleSign();   break;
    case 'percent':     handlePercent();      break;
  }
});

// ── Keyboard support ──────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) return;

  const key = e.key;
  if (/^[0-9]$/.test(key))            { handleNumber(key); flashKey(key); }
  else if (key === '.')               { handleDecimal(); flashKey('.'); }
  else if (key === '+')               { handleOperator('+'); flashKey('+'); }
  else if (key === '-')               { handleOperator('-'); flashKey('-'); }
  else if (key === '*')               { handleOperator('*'); flashKey('*'); }
  else if (key === '/')               { e.preventDefault(); handleOperator('/'); flashKey('/'); }
  else if (key === 'Enter' || key === '=') { handleEquals(); flashKey('='); }
  else if (key === 'Escape')          { handleClear(); }
  else if (key === 'Backspace')       { handleBackspace(); }
  else if (key === '%')               { handlePercent(); }
});

function handleBackspace() {
  if (state.justEvaled || state.current === 'Error') { handleClear(); return; }
  if (state.current.length <= 1 || (state.current.length === 2 && state.current.startsWith('-'))) {
    state.current = '0';
  } else {
    state.current = state.current.slice(0, -1);
  }
  setDisplay(state.current);
}

// Flash the corresponding button on keyboard press
function flashKey(key) {
  const map = { '+': '+', '-': '-', '*': '*', '/': '/', '=': null };
  let btn;
  if (key === '=') {
    btn = document.querySelector('[data-action="equals"]');
  } else if (['+', '-', '*', '/'].includes(key)) {
    btn = document.querySelector(`[data-action="operator"][data-value="${key}"]`);
  } else if (key === '.') {
    btn = document.querySelector('[data-action="decimal"]');
  } else {
    btn = document.querySelector(`[data-value="${key}"][data-action="number"]`);
  }
  if (!btn) return;
  btn.classList.add('pressed');
  setTimeout(() => btn.classList.remove('pressed'), 120);
}
