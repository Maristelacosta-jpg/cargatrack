(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CargaCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const statuses = {
    transit: { label: 'Em trânsito', className: 'transit' },
    delayed: { label: 'Com atraso', className: 'delayed' },
    delivered: { label: 'Entregue', className: 'delivered' },
    loading: { label: 'Em coleta', className: 'loading' }
  };
  const seed = [
    { id: 'CG-1042', origin: 'Centro Logístico', destination: 'Terminal Leste', status: 'transit', progress: .57, speed: 62, duration: 85, points: [[120,330],[330,246],[490,146],[691,105],[900,65]] },
    { id: 'CG-1043', origin: 'Zona Norte', destination: 'Zona Sul', status: 'delayed', progress: .39, speed: 24, duration: 110, points: [[70,65],[153,117],[319,179],[494,270],[592,420]] },
    { id: 'CG-1044', origin: 'Distrito Industrial', destination: 'Centro Logístico', status: 'transit', progress: .72, speed: 48, duration: 65, points: [[310,91],[430,176],[532,303],[675,310],[875,370]] },
    { id: 'CG-1045', origin: 'Zona Sul', destination: 'Terminal Leste', status: 'delivered', progress: 1, speed: 0, duration: 70, points: [[140,390],[333,246],[490,146],[747,98],[900,65]] },
    { id: 'CG-1046', origin: 'Terminal Leste', destination: 'Centro', status: 'loading', progress: 0, speed: 0, duration: 55, points: [[900,65],[747,98],[687,193],[494,270]] },
    { id: 'CG-1047', origin: 'Centro Logístico', destination: 'Zona Norte', status: 'transit', progress: .22, speed: 54, duration: 95, points: [[875,370],[675,310],[532,303],[319,179],[153,117],[70,65]] }
  ];
  function createShipments() {
    return seed.map(item => ({ ...item, points: item.points.map(point => [...point]) }));
  }
  function positionAt(points, progress) {
    const p = Math.max(0, Math.min(1, progress));
    const lengths = points.slice(1).map((point, i) => Math.hypot(point[0]-points[i][0], point[1]-points[i][1]));
    const total = lengths.reduce((a,b) => a+b, 0);
    if (!total) return [...points[0]];
    let remaining = p * total;
    for (let i = 0; i < lengths.length; i++) {
      if (remaining <= lengths[i] && lengths[i] > 0) {
        const ratio = remaining / lengths[i];
        return [points[i][0]+(points[i+1][0]-points[i][0])*ratio, points[i][1]+(points[i+1][1]-points[i][1])*ratio];
      }
      remaining -= lengths[i];
    }
    return [...points[points.length-1]];
  }
  function advance(shipments, seconds) {
    const finished = [];
    for (const item of shipments) {
      if (item.status !== 'transit' && item.status !== 'delayed') continue;
      const duration = item.status === 'delayed' ? 540 : 300;
      item.progress = Math.min(1, item.progress + Math.max(0,seconds)/duration);
      if (item.progress === 1) {
        item.status = 'delivered';
        item.speed = 0;
        finished.push(item.id);
      }
    }
    return finished;
  }
  function countByStatus(shipments) {
    return Object.fromEntries(Object.keys(statuses).map(status => [status, shipments.filter(item => item.status === status).length]));
  }
  return { statuses, createShipments, positionAt, advance, countByStatus };
});
