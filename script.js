// --- Tab switching ---
const tabBtns = document.querySelectorAll('.tab-btn');
const panels = document.querySelectorAll('.panel');
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    panels.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// --- Helpers ---
function parseLong(str){
  if (str === null || str === undefined) return null;
  const cleaned = str.replace(/[^0-9]/g, '');
  if (cleaned === '') return null;
  try {
    return BigInt(cleaned);
  } catch(e){
    return null;
  }
}

function fmt(n){
  return n.toLocaleString('en-US');
}

// --- Skill chain UI (chips act as the selector) ---
const chips = document.querySelectorAll('.chip');
let selectedIndex = 0;

function syncChips(){
  chips.forEach(c => {
    c.classList.toggle('active', parseInt(c.dataset.idx,10) === selectedIndex);
  });
}
chips.forEach(c => {
  c.addEventListener('click', () => {
    selectedIndex = parseInt(c.dataset.idx, 10);
    syncChips();
    updateSkill();
  });
});

// --- Unit chips for Soul Gems (K/M/B/T/Qa/Qi) ---
const unitChips = document.querySelectorAll('.unit-chip');
let selectedUnit = 1000000n; // default M

function unitZeros(mult){
  if (mult === 1n) return 0;
  let n = mult, z = 0;
  while (n % 10n === 0n){ n /= 10n; z++; }
  return z;
}

function syncUnitChips(){
  unitChips.forEach(c => {
    c.classList.toggle('active', BigInt(c.dataset.unit) === selectedUnit);
  });
}
unitChips.forEach(c => {
  c.addEventListener('click', () => {
    selectedUnit = BigInt(c.dataset.unit);
    syncUnitChips();
    updateAmountPreview();
    updateSkill();
  });
});

// Parses a decimal-friendly amount (e.g. "5.5") combined with the chosen unit.
function parseAmountWithUnit(str){
  if (str === null || str === undefined) return null;
  const trimmed = str.trim();
  if (trimmed === '') return null;
  if (!/^[0-9]*\.?[0-9]*$/.test(trimmed)) return null;
  if (trimmed === '.') return null;

  let [intPart, fracPart] = trimmed.split('.');
  intPart = intPart === '' ? '0' : intPart;
  fracPart = fracPart || '';

  const zeros = unitZeros(selectedUnit);
  if (fracPart.length > zeros){
    fracPart = fracPart.slice(0, zeros);
  }

  try {
    const whole = BigInt(intPart) * selectedUnit;
    if (zeros === 0 || fracPart === ''){
      return whole;
    }
    const scale = 10n ** BigInt(zeros);
    const paddedFrac = fracPart.padEnd(zeros, '0');
    const fracTotal = (BigInt(paddedFrac) * selectedUnit) / scale;
    return whole + fracTotal;
  } catch(e){
    return null;
  }
}

function updateAmountPreview(){
  const val = parseAmountWithUnit(soulGemsInput.value);
  if (val === null){
    amountPreviewEl.textContent = '';
    return;
  }
  amountPreviewEl.innerHTML = `= <strong>${fmt(val)}</strong> Soul Gems`;
}

// --- Tab 1: Soul Gems -> Skill Level ---
const soulGemsInput = document.getElementById('soulGems');
const lowestLevelInput = document.getElementById('lowestLevel');
const skillResultEl = document.getElementById('skillResult');
const amountPreviewEl = document.getElementById('amountPreview');

function updateSkill(){
  const soulGemsVal = parseAmountWithUnit(soulGemsInput.value);
  const lowestLevelVal = parseLong(lowestLevelInput.value);

  if (soulGemsVal === null || lowestLevelVal === null){
    skillResultEl.textContent = `Final Level: 0`;
    return;
  }

  let soulGems = soulGemsVal;
  let level = lowestLevelVal + BigInt(selectedIndex);

  while (true){
    const costForFour = level * 1000n * 4n;
    if (soulGems >= costForFour){
      soulGems -= costForFour;
      level += 1n;
    } else {
      break;
    }
  }

  const finalLowestLevel = level - BigInt(selectedIndex);

  skillResultEl.textContent = `Final Level: ${fmt(finalLowestLevel)}`;
}

soulGemsInput.addEventListener('input', () => { updateAmountPreview(); updateSkill(); });
lowestLevelInput.addEventListener('input', updateSkill);

// --- Tab 2: Skill Level -> Soul Gems ---
const currentLvlInput = document.getElementById('currentLvl');
const targetLvlInput = document.getElementById('targetLvl');
const gemResultEl = document.getElementById('gemResult');

function updateGems(){
  const currentVal = parseLong(currentLvlInput.value);
  const targetVal = parseLong(targetLvlInput.value);

  if (currentVal === null || targetVal === null){
    gemResultEl.textContent = '0';
    return;
  }

  let current = currentVal;
  const target = targetVal;
  let gems = 0n;

  // safety cap to avoid locking up the tab on huge ranges
  let iterations = 0n;
  while (current < target && iterations < 2000000n){
    gems += current * 4000n;
    current += 1n;
    iterations += 1n;
  }

  gemResultEl.textContent = fmt(gems);
}

currentLvlInput.addEventListener('input', updateGems);
targetLvlInput.addEventListener('input', updateGems);

// init
syncChips();
syncUnitChips();
updateAmountPreview();
updateSkill();
updateGems();