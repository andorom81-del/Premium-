// САКУРА-ДО: подписка и бюджет
var PLAN_KEY = 'sakura_plan';
var PLANS = {
  hanami:   { name: 'Ханами',   price: 0,     css: '' },
  premium:  { name: 'Премиум',  price: 12000, css: 'premium' },
  imperial: { name: 'Империал', price: 35000, css: 'imperial' }
};
var LEVEL = { hanami: 0, premium: 1, imperial: 2 };

function currentPlan() {
  var p = localStorage.getItem(PLAN_KEY);
  return PLANS[p] ? p : 'hanami';
}

function updateBadges() {
  var p = currentPlan();
  document.querySelectorAll('[data-plan-badge]').forEach(function (el) {
    el.className = 'badge-plan ' + PLANS[p].css;
    el.textContent = 'План: ' + PLANS[p].name + (PLANS[p].price ? ' — ' + PLANS[p].price.toLocaleString('ru-RU') + ' ₽/чел' : ' — бесплатно');
  });
}

function unlockSecrets() {
  var lvl = LEVEL[currentPlan()];
  document.querySelectorAll('.secret').forEach(function (card) {
    var need = LEVEL[card.getAttribute('data-required') || 'premium'];
    if (lvl >= need) {
      card.classList.remove('secret-locked');
      var lock = card.querySelector('.lock');
      if (lock) lock.textContent = '🔓';
    } else {
      card.classList.add('secret-locked');
      var lock2 = card.querySelector('.lock');
      if (lock2) lock2.textContent = '🔒';
    }
  });
}

// ----- модальное окно подписки -----
var chosenPlan = 'premium';
function openModal(plan) {
  chosenPlan = plan;
  var m = document.getElementById('modal');
  if (!m) return;
  document.getElementById('modalTitle').textContent = 'Подписка «' + PLANS[plan].name + '»';
  document.getElementById('modalPrice').textContent = PLANS[plan].price === 0
    ? 'Бесплатно — просто выберите и пользуйтесь'
    : PLANS[plan].price.toLocaleString('ru-RU') + ' ₽ / человек за поездку';
  document.getElementById('modalForm').style.display = 'block';
  document.getElementById('modalSuccess').style.display = 'none';
  m.classList.add('open');
}
function closeModal() {
  var m = document.getElementById('modal');
  if (m) m.classList.remove('open');
}
function doSubscribe() {
  localStorage.setItem(PLAN_KEY, chosenPlan);
  updateBadges(); unlockSecrets(); refreshBudget();
  var form = document.getElementById('modalForm');
  if (form) {
    form.style.display = 'none';
    var s = document.getElementById('modalSuccess');
    s.style.display = 'block';
    document.getElementById('successPlan').textContent = 'План «' + PLANS[chosenPlan].name + '» активирован!';
  }
}
function doUnsubscribe() {
  localStorage.removeItem(PLAN_KEY);
  updateBadges(); unlockSecrets(); refreshBudget();
}

// ----- калькулятор бюджета (только index.html) -----
function fmt(n) { return Math.round(n).toLocaleString('ru-RU') + ' ₽'; }

function computeBudget() {
  var peopleSel = document.getElementById('people');
  if (!peopleSel) return;
  var people = parseInt(peopleSel.value, 10);
  var rooms = Math.ceil(people / 2), nights = 6, days = 7;
  var perFlight = +document.getElementById('flight').value;
  var perHotel  = +document.getElementById('hotel').value;
  var perFood   = +document.getElementById('food').value;
  var perRail   = +document.getElementById('rail').value;
  var perExp    = +document.getElementById('exp').value;

  var c = {
    'Перелёт':        people * perFlight,
    'Отель':          rooms * perHotel * nights,
    'Еда':            people * perFood * days,
    'JR Pass':        people * perRail,
    'Впечатления':    people * perExp,
    'Подписка':       people * PLANS[currentPlan()].price
  };
  var total = 0;
  for (var k in c) total += c[k];

  document.getElementById('v-flight').textContent = fmt(perFlight) + ' /чел';
  document.getElementById('v-hotel').textContent  = fmt(perHotel) + ' /номер/ночь';
  document.getElementById('v-food').textContent   = fmt(perFood) + ' /чел/день';
  document.getElementById('v-rail').textContent   = fmt(perRail) + ' /чел';
  document.getElementById('v-exp').textContent    = fmt(perExp) + ' /чел';
  document.getElementById('roomsInfo').textContent = 'Комнаты: ' + people + ' чел → ' + rooms + ' номеров × ' + nights + ' ночей';

  document.getElementById('budgetTotal').textContent = fmt(total);
  document.getElementById('budgetPer').textContent = fmt(total / people) + ' на человека';

  var colors = { 'Перелёт': '#ff4f7e', 'Отель': '#f5b83d', 'Еда': '#2bb3a3', 'JR Pass': '#6a3b8f', 'Впечатления': '#ff8a5c', 'Подписка': '#3b82f6' };
  var C = 2 * Math.PI * 70, off = 0;
  var svg = document.getElementById('donut');
  svg.querySelectorAll('circle.seg').forEach(function (el) { el.remove(); });
  var legend = document.getElementById('legend');
  legend.innerHTML = '';
  for (var key in c) {
    if (!c[key]) continue;
    var frac = c[key] / total;
    var seg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    seg.setAttribute('class', 'seg');
    seg.setAttribute('cx', '100'); seg.setAttribute('cy', '100'); seg.setAttribute('r', '70');
    seg.setAttribute('fill', 'none');
    seg.setAttribute('stroke', colors[key]);
    seg.setAttribute('stroke-width', '34');
    seg.setAttribute('stroke-dasharray', (frac * C - 1.5) + ' ' + (C - frac * C + 1.5));
    seg.setAttribute('stroke-dashoffset', -off * C + C / 4);
    svg.appendChild(seg);
    off += frac;
    var li = document.createElement('span');
    li.innerHTML = '<i class="dot" style="background:' + colors[key] + '"></i>' + key + ' — ' + fmt(c[key]);
    legend.appendChild(li);
  }
}

// ----- инициализация -----
document.addEventListener('DOMContentLoaded', function () {
  updateBadges();
  unlockSecrets();
  document.querySelectorAll('[data-plan]').forEach(function (btn) {
    btn.addEventListener('click', function () { openModal(btn.getAttribute('data-plan')); });
  });
  var subBtn = document.getElementById('subscribeBtn');
  if (subBtn) subBtn.addEventListener('click', doSubscribe);
  var unsubBtn = document.getElementById('unsubscribeBtn');
  if (unsubBtn) unsubBtn.addEventListener('click', doUnsubscribe);
  var closeBtn = document.getElementById('modalClose');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  var back = document.getElementById('modalBack');
  if (back) back.addEventListener('click', function (e) { if (e.target === back) closeModal(); });
  ['flight', 'hotel', 'food', 'rail', 'exp', 'people'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', computeBudget);
  });
  refreshBudget();
});
function refreshBudget() { try { computeBudget(); } catch (e) {} }
