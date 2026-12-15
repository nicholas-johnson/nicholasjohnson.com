import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaults, estimate } from '../apps/bn1/planner/model.mjs';

test('pilot costs are part of delivery and never added twice', () => {
  const plan = estimate(defaults);
  assert.equal(plan.initial, 510466);
  assert.equal(plan.direct, 2084266);
  assert.equal(plan.support, 594000);
  assert.equal(plan.year, 2928266);
  assert.equal(plan.three, 4316266);
  assert.equal(estimate({...defaults,pilot:10}).year, plan.year);
  assert.throws(() => estimate({...defaults,pilot:21}), RangeError);
});

test('all-new and upgraded Mac mini scenarios match published prices', () => {
  const full = estimate(defaults);
  assert.equal(full.purchased,20);
  assert.equal(full.year,2928266);
  assert.equal(full.three,4316266);
  assert.equal(estimate({...defaults,mini:832.50}).year,3243266);
  assert.equal(estimate(defaults,true).year,3465919);
  assert.equal(estimate({...defaults,restore:25}).three,4466266);
});

test('monitor prices and quantities affect the pilot and full suite independently', () => {
  assert.equal(estimate(defaults).monitors,108000);
  assert.equal(estimate({...defaults,screen:79.99}).year,2980246);
  assert.equal(estimate({...defaults,monitors:12,screen:62.99}).monitors,75588);
  assert.equal(estimate({...defaults,monitors:0}).initial,499666);
});

test('both entry points load the same planner', () => {
  const markup = ['fees','planner'].map(page =>
    readFileSync(new URL('../apps/bn1/'+page+'/index.html',import.meta.url),'utf8')
      .match(/<section class="budget-layout"[\s\S]*?<\/script>/)[0]);
  assert.equal(markup[0],markup[1]);
});

test('larger display presets change pilot and year-one costs at the selected quantity', () => {
  for (const screen of [140.83,207.50,234.99,318.99]) {
    const plan = estimate({...defaults,screen});
    const extra = Math.round(screen * 100) - 5400;
    assert.equal(plan.initial,510466 + 2 * extra);
    assert.equal(plan.year,2928266 + 20 * extra);
    assert.equal(plan.three,4316266 + 20 * extra);
  }
});

test('keyboard sets are purchased once for each workstation in the new suite', () => {
  for (const keys of [0,40,78.99,148.33]) {
    const plan = estimate({...defaults,keys});
    const unit = Math.round(keys*100);
    assert.equal(plan.keyboardSets,20*unit);
    assert.equal(plan.initial,510466+2*(unit-4000));
    assert.equal(plan.year,2928266+20*(unit-4000));
    assert.equal(plan.three,4316266+20*(unit-4000));
  }
});

test('optional three-year cover applies only once and only to new devices', () => {
  const base = estimate(defaults);
  assert.equal(base.cover.cost,0);
  assert.equal(estimate({...defaults,cover:'staff'}).cover.cost,55600);
  assert.equal(estimate({...defaults,cover:'hybrid'}).cover.cost,173100);
  assert.equal(estimate({...defaults,cover:'hybrid',mini:832.50}).cover.cost,188850);
  assert.equal(estimate({...defaults,cover:'warranty'}).year,3036266);
  assert.equal(estimate({...defaults,cover:'full'}).cover.cost,253600);
  const full = estimate({...defaults,cover:'full'});
  assert.equal(full.initial-base.initial,19800);
  assert.equal(full.three-base.three,253600);
  assert.equal(estimate({...defaults,cover:'full'},true).cover.cost,253600);
  const custom = estimate({...defaults,cover:'custom',premium:450});
  assert.equal(custom.year-base.year,45000);
  assert.equal(custom.three-base.three,135000);
});

test('comparison separates quoted payments, renewal estimates and the alternative service contract', () => {
  const page = readFileSync(new URL('../apps/bn1/comparison/index.html',import.meta.url),'utf8');
  const quote = 3040200;
  const payments = 36 * 86893;
  const renewal = 710000;
  const filtering = 100000;
  const extras = 2 * renewal + 3 * filtering;
  const separateContract = quote - 954600 + 3 * (881000 + filtering);
  const {three,year} = estimate(defaults);
  const quotes = page.split('id="quotes"')[1].split('id="renewals"')[0];
  assert.ok(quotes.includes('£31,281.12'));
  assert.ok(!quotes.includes('£50,286'));
  assert.ok(page.includes('Apple one-year limited warranty included'));
  for (const amount of [quote,payments,renewal+filtering,quote+extras,payments+extras,
    quote+extras-three,separateContract,three,year,year-filtering]) {
    assert.ok(page.includes('£'+(amount/100).toLocaleString('en-GB')));
  }
});
