import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaults, estimate } from '../apps/bn1/planner/model.mjs';

test('pilot costs are part of delivery and never added twice', () => {
  const plan = estimate(defaults);
  assert.equal(plan.initial, 519466);
  assert.equal(plan.direct, 1854766);
  assert.equal(plan.support, 594000);
  assert.equal(plan.year, 2698766);
  assert.equal(plan.three, 4086766);
  assert.equal(estimate({...defaults,pilot:10}).year, plan.year);
  assert.throws(() => estimate({...defaults,pilot:16}), RangeError);
});

test('all-new and upgraded Mac mini scenarios match published prices', () => {
  const full = estimate({...defaults,keep:0});
  assert.equal(full.year,3036266);
  assert.equal(full.three,4424266);
  assert.equal(estimate({...defaults,keep:0,mini:832.50}).year,3351266);
  assert.equal(estimate(defaults,true).year,3190519);
  assert.equal(estimate({...defaults,restore:25}).three,4236766);
});

test('monitor prices and quantities affect the pilot and full suite independently', () => {
  assert.equal(estimate(defaults).monitors,108000);
  assert.equal(estimate({...defaults,screen:79.99}).year,2750746);
  assert.equal(estimate({...defaults,monitors:12,screen:62.99}).monitors,75588);
  assert.equal(estimate({...defaults,monitors:0}).initial,508666);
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
    assert.equal(plan.initial,519466 + 2 * extra);
    assert.equal(plan.year,2698766 + 20 * extra);
    assert.equal(plan.three,4086766 + 20 * extra);
  }
});

test('keyboard sets are purchased once for each workstation including retained Macs', () => {
  for (const keys of [0,40,78.99,148.33]) {
    const plan = estimate({...defaults,keys});
    const unit = Math.round(keys*100);
    assert.equal(plan.keyboardSets,20*unit);
    assert.equal(plan.initial,519466+2*(unit-4000));
    assert.equal(plan.year,2698766+20*(unit-4000));
    assert.equal(plan.three,4086766+20*(unit-4000));
  }
});
