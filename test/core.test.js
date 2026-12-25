const test = require('node:test');
const assert = require('node:assert/strict');
const { createShipments, positionAt, advance, countByStatus } = require('../core');

test('calcula posição ao longo de uma rota', () => {
  const points = [[0,0],[10,0],[10,10]];
  assert.deepEqual(positionAt(points,0),[0,0]);
  assert.deepEqual(positionAt(points,.75),[10,5]);
  assert.deepEqual(positionAt(points,1),[10,10]);
});
test('avança cargas e conclui entregas sem alterar cargas em coleta', () => {
  const shipments = createShipments();
  shipments[0].progress = .999;
  const finished = advance(shipments,2);
  assert.ok(finished.includes(shipments[0].id));
  assert.equal(shipments[0].status,'delivered');
  assert.equal(shipments[4].progress,0);
  assert.equal(countByStatus(shipments).delivered,2);
});
test('cada simulação recebe uma cópia independente', () => {
  const first = createShipments(), second = createShipments();
  first[0].points[0][0] = -1;
  assert.notEqual(first[0].points[0][0],second[0].points[0][0]);
});
