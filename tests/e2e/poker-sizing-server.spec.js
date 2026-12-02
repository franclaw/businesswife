const { test, expect } = require('@playwright/test');
const { start, tmpDir } = require('../support/server');

test('sizing persists across restart and rejects wrong-scale, unseated and observer actions', async () => {
  const dir = tmpDir();
  let s = await start(dir);
  try {
    const { id } = (await s.call('/planning-poker/api/rooms', {})).data;
    const api = '/planning-poker/api/rooms/' + id;
    const host = (await s.call(api + '/join', { name: 'Host', icon: '💼' })).data;
    const observer = (await s.call(api + '/join', { name: 'Observer', role: 'observer' })).data;
    const auth = { 'X-Seat-Secret': host.secret };
    expect((await s.call(api + '/sizing', { sizingMode: 'tshirt' })).status).toBe(401);
    expect((await s.call(api + '/sizing', { sizingMode: 'tshirt' }, { 'X-Seat-Secret': observer.secret })).status).toBe(403);
    expect((await s.call(api + '/sizing', { sizingMode: 'bad' }, auth)).status).toBe(400);
    expect((await s.call(api + '/vote', { value: 'XL' }, auth)).status).toBe(400);
    expect((await s.call(api + '/sizing', { sizingMode: 'tshirt' }, auth)).status).toBe(200);
    for (const value of ['XL', 'L', 'M', 'S', 'XS', '?', '☕']) {
      expect((await s.call(api + '/vote', { value }, auth)).status).toBe(200);
    }
    for (const value of ['5', '∞', 'XXL', 'xl']) {
      expect((await s.call(api + '/vote', { value }, auth)).status).toBe(400);
    }
    await s.stop();
    s = await start(dir);
    expect((await s.call(api + '/state')).data).toMatchObject({ sizingMode: 'tshirt', phase: 'voting' });
    expect((await s.call(api + '/reveal', {}, auth)).data.summary).toMatchObject({ mostPicked: null, special: ['☕'], count: 1 });
    await s.call(api + '/sizing', { sizingMode: 'points' }, auth);
    const state = (await s.call(api + '/state')).data;
    expect(state).toMatchObject({ sizingMode: 'points', round: 2, phase: 'voting' });
    expect(state.history[0]).toMatchObject({ sizingMode: 'tshirt', summary: { special: ['☕'] } });
    expect(state.players.every(p => !p.hasVoted)).toBe(true);
    expect((await s.call(api + '/vote', { value: '8' }, auth)).status).toBe(200);
  } finally { await s.stop(); }
});
