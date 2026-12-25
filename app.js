const core = CargaCore;
const shipments = core.createShipments();
const byId = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
let selected = shipments[0].id;
let view = 'dashboard';
let paused = false;
let zoom = 1;
let acknowledged = new Set();
let lastTick = Date.now();
let installPrompt;

function svgElement(tag, attributes) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}
function statusBadge(status) {
  const span = document.createElement('span');
  span.className = 'status ' + status;
  span.textContent = core.statuses[status].label;
  return span;
}
function showToast(message) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 2600);
}
function selectShipment(id, navigate = true) {
  if (!shipments.some(item => item.id === id)) return;
  selected = id;
  if (navigate) changeView('dashboard');
  render();
}
function changeView(next) {
  view = next;
  const titles = {
    dashboard: ['Visão geral', 'Visão geral das cargas', 'Acompanhe a movimentação da frota em um só lugar.'],
    shipments: ['Cargas', 'Todas as cargas', 'Consulte e filtre os registros da frota.'],
    alerts: ['Alertas', 'Alertas da operação', 'Acompanhe as ocorrências que precisam de atenção.']
  };
  const [crumb, title, subtitle] = titles[next];
  byId('crumb').textContent = crumb;
  byId('pageTitle').textContent = title;
  byId('pageSubtitle').textContent = subtitle;
  byId('dashboardView').hidden = next !== 'dashboard';
  byId('shipmentsView').hidden = next === 'alerts';
  byId('alertsView').hidden = next !== 'alerts';
  document.querySelector('.metrics').hidden = next !== 'dashboard';
  document.querySelectorAll('.nav').forEach(button => {
    button.classList.toggle('active', button.dataset.view === next);
    button.setAttribute('aria-current', button.dataset.view === next ? 'page' : 'false');
  });
  if (location.hash !== '#' + next) history.replaceState(null, '', '#' + next);
}
function renderMap() {
  const item = shipments.find(shipment => shipment.id === selected);
  const routes = byId('routes');
  const markers = byId('markers');
  routes.replaceChildren();
  markers.replaceChildren();
  const path = item.points.map(point => point.join(',')).join(' ');
  routes.append(svgElement('polyline', {points:path, fill:'none', stroke:'#fff', 'stroke-width':12, 'stroke-linejoin':'round', 'stroke-linecap':'round'}));
  routes.append(svgElement('polyline', {points:path, fill:'none', stroke:'#f05a47', 'stroke-width':7, 'stroke-linejoin':'round', 'stroke-linecap':'round'}));
  for (const point of [item.points[0], item.points[item.points.length-1]]) {
    routes.append(svgElement('circle', {cx:point[0],cy:point[1],r:8,fill:'#fff',stroke:'#e75d3d','stroke-width':4}));
  }
  const colors = {transit:'#007f84', delayed:'#e57418', delivered:'#8745c8', loading:'#3768c8'};
  const ordered = [...shipments.filter(s => s.id !== selected), item];
  for (const shipment of ordered) {
    const [x,y] = core.positionAt(shipment.points, shipment.progress);
    const group = svgElement('g', {transform:'translate('+x+' '+y+')',class:'vehicle',tabindex:'0',role:'button','aria-label':'Selecionar carga '+shipment.id});
    if (shipment.id === selected) group.append(svgElement('circle',{r:22,fill:'#ffffffaa',stroke:colors[shipment.status],'stroke-width':3}));
    group.append(svgElement('circle',{r:15,fill:colors[shipment.status],stroke:'#fff','stroke-width':3,filter:'url(#shadow)'}));
    const truck = svgElement('path',{d:'M-9 -5H2V4H-9z M2 -2H6L9 1V4H2z',fill:'#fff'});
    group.append(truck);
    group.append(svgElement('circle',{cx:-5,cy:5,r:2.4,fill:'#fff',stroke:colors[shipment.status],'stroke-width':1}));
    group.append(svgElement('circle',{cx:5,cy:5,r:2.4,fill:'#fff',stroke:colors[shipment.status],'stroke-width':1}));
    group.addEventListener('click', () => selectShipment(shipment.id, false));
    group.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectShipment(shipment.id, false); } });
    markers.append(group);
  }
  const width = 1000 / zoom, height = 440 / zoom;
  const center = zoom === 1 ? [500,220] : core.positionAt(item.points,item.progress);
  const x = Math.max(0,Math.min(1000-width,center[0]-width/2));
  const y = Math.max(0,Math.min(440-height,center[1]-height/2));
  byId('mapSvg').setAttribute('viewBox',[x,y,width,height].join(' '));
}
function renderDetail() {
  const item = shipments.find(shipment => shipment.id === selected);
  byId('detailId').textContent = item.id;
  byId('detailStatus').replaceChildren(statusBadge(item.status));
  byId('origin').textContent = item.origin;
  byId('destination').textContent = item.destination;
  const percent = Math.floor(item.progress * 100);
  byId('percent').textContent = percent + '%';
  byId('progressBar').style.width = percent + '%';
  byId('eta').textContent = item.status === 'delivered' ? 'Concluída' : item.status === 'loading' ? 'Após coleta' : Math.ceil(item.duration * (1-item.progress)) + ' min';
  byId('speed').textContent = item.speed + ' km/h';
}
function renderTable() {
  const filter = byId('statusFilter').value;
  const body = byId('rows');
  body.replaceChildren();
  for (const item of shipments.filter(s => filter === 'all' || s.status === filter)) {
    const row = document.createElement('tr');
    const cell = value => { const td = document.createElement('td'); td.textContent = value; row.append(td); return td; };
    cell(item.id);
    cell(item.origin + ' → ' + item.destination);
    cell('').append(statusBadge(item.status));
    cell(Math.floor(item.progress*100) + '%');
    const button = document.createElement('button');
    button.className = 'track-button';
    button.textContent = 'Rastrear';
    button.addEventListener('click', () => { zoom = 1; selectShipment(item.id); });
    cell('').append(button);
    body.append(row);
  }
}
function renderAlerts() {
  const delayed = shipments.filter(item => item.status === 'delayed' && !acknowledged.has(item.id));
  byId('alertCount').textContent = delayed.length;
  const list = byId('alertsList');
  list.replaceChildren();
  if (!delayed.length) {
    const p = document.createElement('p');
    p.textContent = 'Nenhum alerta pendente.';
    list.append(p);
  }
  for (const item of delayed) {
    const card = document.createElement('article');
    card.className = 'alert-item';
    const title = document.createElement('strong');
    title.textContent = 'Atraso na carga ' + item.id;
    const p = document.createElement('p');
    p.textContent = item.origin + ' → ' + item.destination;
    const button = document.createElement('button');
    button.className = 'track-button';
    button.textContent = 'Marcar como lido';
    button.onclick = () => { acknowledged.add(item.id); renderAlerts(); showToast('Alerta marcado como lido.'); };
    card.append(title,p,button);
    list.append(card);
  }
}
function render() {
  const counts = core.countByStatus(shipments);
  byId('total').textContent = shipments.length;
  byId('transit').textContent = counts.transit;
  byId('delayed').textContent = counts.delayed;
  byId('delivered').textContent = counts.delivered;
  renderMap();
  renderDetail();
  renderTable();
  renderAlerts();
}
document.querySelectorAll('.nav').forEach(button => button.addEventListener('click', () => changeView(button.dataset.view)));
document.querySelector('.brand').addEventListener('click', event => { event.preventDefault(); changeView('dashboard'); });
byId('statusFilter').addEventListener('change', renderTable);
byId('zoomIn').onclick = () => { zoom = Math.min(2.5,zoom+.5); renderMap(); };
byId('zoomOut').onclick = () => { zoom = Math.max(1,zoom-.5); renderMap(); };
byId('resetMap').onclick = () => { zoom = 1; renderMap(); };
byId('pause').onclick = () => {
  paused = !paused;
  lastTick = Date.now();
  byId('pause').textContent = paused ? '▶ Retomar simulação' : 'Ⅱ Pausar simulação';
  byId('liveText').textContent = paused ? 'Simulação pausada' : 'Simulação ativa';
  document.querySelector('.live').classList.toggle('paused',paused);
};
setInterval(() => {
  const now = Date.now();
  const seconds = Math.min(5,(now-lastTick)/1000);
  lastTick = now;
  if (paused) return;
  const finished = core.advance(shipments,seconds);
  if (finished.length) showToast('Entrega concluída: ' + finished.join(', '));
  render();
},2000);
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  byId('install').hidden = false;
});
byId('install').onclick = async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  byId('install').hidden = true;
};
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
const initial = location.hash.slice(1);
changeView(['dashboard','shipments','alerts'].includes(initial) ? initial : 'dashboard');
render();
