import { Dashboard } from './dashboard';
it('omits unavailable sources and ignores stale replies', async () => {
  const d = new Dashboard();
  expect(d.sections()).toEqual([]);
  const task = d.read('sales', async () => ({ label: 'sales', value: '100' }));
  d.clear();
  await task;
  expect(d.sections()).toEqual([]);
  await d.read('sales', async () => {
    throw new Error();
  });
  expect(d.sections()[0].state).toBe('failed');
});
