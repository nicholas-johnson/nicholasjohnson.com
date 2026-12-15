import {groups, defaults, estimate, protection} from './model.mjs';

const get = id => document.getElementById(id);
const form = get('controls');
// Spec stops are indexed so close prices have distinct, keyboard-accessible positions.
const stops = {
  mini: [[675,'M6 · 16 GB / 256 GB'],[832.50,'M6 · 16 GB / 512 GB']],
  laptop: [[499,'Neo · 8 GB / 256 GB'],[665.83,'Neo · 8 GB / 512 GB']],
  keys: [
    [0,'Reuse existing'], [40,'ZAGG wired USB-C'],
    [78.99,'Logitech MK850 Bluetooth'], [148.33,'Apple Magic Keyboard + Mouse'],
  ],
  screen: [
    [0,'Reuse'], [54,'AOC 23.8″ FHD'], [62.99,'AOC 24B3HA2 · 24″'], [79.99,'AOC 27B3HA2 · 27″ FHD'],
    [140.83,'LG 27″ 4K IPS'], [207.50,'Samsung 34″ ultrawide'],
    [234.99,'AOC 27″ QHD USB-C'], [318.99,'LG 32″ 4K Ergo'],
  ],
};
// Reuse supplier URLs from the comparison tables below the controls.
const product = code => get('product-'+code)?.href;
const apple = 'https://www.apple.com/uk/shop/buy-mac/';
const currys = 'https://business.currys.co.uk/catalogue/computing/';
const products = {
  mini: {
    675: [['Apple',apple+'mac-mini/m6-chip-12-core-cpu-12-core-gpu-16gb-memory-256gb-storage']],
    832.50: [['Currys',currys+'desktops/imac-mac-mini/apple-mac-mini-2026-m6-512-gb-ssd-ram-16-gb-silver/N448882W']],
  },
  laptop: {
    499: [['Apple',apple+'macbook-neo']],
    665.83: [['Apple',apple+'macbook-neo']],
  },
  keys: {
    40: [['ZAGG',product('zagg')]],
    78.99: [['Currys',product('P312331P')]],
    148.33: [['Keyboard',product('mxcl3b')],['Mouse',product('mxk53z')]],
  },
  screen: {
    54: [['Similar AOC',currys+'pc-monitors/aoc-23-8-ips-monitor/P308358P']],
    62.99: [['Currys',currys+'pc-monitors/aoc-23-8-ips-monitor/P308358P']],
    79.99: [['Currys',product('P308359P')]],
    140.83: [['Currys',product('N779625W')]],
    207.50: [['Currys',product('N680171W')]],
    234.99: [['Currys',product('P302995P')]],
    318.99: [['Currys',product('P312217P')]],
  },
};
function shopLink(label,url,item) {
  return `<a class="shop" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${label} · ${item} (opens in a new window)">${label} ↗</a>`;
}
const hints = {
  logic: shopLink('Mac App Store','https://apps.apple.com/gb/app/logic-pro/id634148309?mt=12','Logic Pro'),
  desktop: shopLink('Mac App Store','https://apps.apple.com/gb/app/apple-remote-desktop/id409907375?mt=12','Apple Remote Desktop'),
  keys:'One set per student workstation. Enter a custom price or <a href="#keyboards">compare keyboard and mouse sets</a>.',
  keep:'Retained Macs still get accessories, software and a cover allowance.',
  monitors:'Defaults to one per classroom place. Reduce this if BN1 can reuse monitors.',
  screen:'Stops run by price, excluding VAT. Select a model or enter a custom price. <a href="#displays">Compare resolutions and suppliers</a>.',
  mini:'£675 is the supplier benchmark.',
  mdm:'£0 assumes Mosyle Manager Free passes the pilot.',
  filter:'Set to zero only if equivalent provision is already covered.',
  restore:'Native reset included. Try £25 per Mac as a placeholder for paid restoration.',
  network:'Allow £220 for two DNS servers with accessories, or £420 including a firewall.',
};
get('fields').innerHTML = groups.map(([title,rows]) =>
  `<fieldset><legend>${title}</legend>` + rows.map(([id,name,value,min,max,type]) => {
    const unit = type === 'count' ? '' : ' (£)';
    const spec = stops[id];
    const range = spec
      ? `min="0" max="${spec.length-1}" step="1" value="${spec.findIndex(([n])=>n===value)}"`
      : `min="${min}" max="${max}" step="${unit?'0.01':1}" value="${value}"`;
    const choices = spec ? `<div class="stops">${spec.map(([n,label])=>
      `<div class="choice"><button type="button" data-field="${id}" data-price="${n}">${label}<b>£${n.toFixed(Number.isInteger(n)?0:2)}</b></button>
        <div class="shops">${(products[id]?.[n] ?? []).map(([store,url])=>url ? shopLink(store,url,label) : '').join('')}</div>
      </div>`
    ).join('')}</div>` : '';
    return `<div class="control">
      <label for="${id}">${name}${unit}</label>
      <input type="number" id="${id}" required min="${min}" max="${max}" step="${unit?'0.01':1}" value="${value}">
      <input type="range" aria-label="${name} slider" id="${id}-slider" ${range}>
      ${choices}
      ${hints[id] ? '<small>'+hints[id]+'</small>' : ''}
    </div>`;
  }).join('') + '</fieldset>').join('');

const coverHints = {
  none:'No extra premium or repair reserve. Check existing cover.',
  warranty:'£45 per new device ex VAT. Hardware faults only, subject to a supplier quote.',
  staff:'£139 per new MacBook Neo for three years.',
  full:'£99 per new Mac mini and £139 per new MacBook Neo for three years.',
  hybrid:'Staff laptop cover, one spare Mac mini at the selected price and a £500 repair reserve.',
  custom:'Enter the extra annual premium for the whole fleet, including insurance taxes.',
};
const coverPanel = document.createElement('fieldset');
coverPanel.id = 'cover';
coverPanel.innerHTML = `<legend>Warranty and insurance</legend>
<p class="note">Choose one option. Prices show the amount budgeted in year one. Retained Macs are excluded from new-device plans.</p>
${Object.entries(protection(defaults)).map(([id,plan]) => `
<label class="cover-option">
  <input type="radio" name="protection" value="${id}" ${id==='none'?'checked':''}>
  <span><b>${plan.name}</b><small>${coverHints[id]}</small></span>
  <b id="cost-${id}"></b>
</label>`).join('')}
<div class="control" id="quote-entry" hidden>
  <label for="premium">Annual premium (£)</label>
  <input type="number" id="premium" value="0" step="0.01" min="0" required disabled>
</div>
<p class="note">AppleCare+ covers accidental damage subject to an excess. Theft and loss are excluded. Confirm institutional eligibility and terms. The spare and repair reserve are budgeted at rollout, not charged as insurance.</p>
<p class="cover-links">${shopLink('AppleCare+ prices','https://www.apple.com/legal/sales-support/applecare/applecareplus/2610/261028_applecareplusmac_uk_pa.pdf','UK rates')}
${shopLink('AcademiaCare','https://academia.co.uk/academiacare/','warranty')}
${shopLink('Compucover','https://www.compucover.co.uk/compucover-insurance/','education insurance')}
${shopLink('Hiscox','https://www.hiscox.co.uk/business-insurance/portable-equipment','portable equipment')}</p>`;
get('fields').children[1].after(coverPanel);

const money = new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
const gbp = pence => money.format(pence/100);
const row = (label,amount) => `<div><span>${label}</span><b>${gbp(amount)}</b></div>`;
function limit(id,max) {
  const field = get(id);
  field.max = get(id+'-slider').max = max;
  if (field.valueAsNumber > max) field.value = max;
}
function render() {
  if (get('seats').validity.valid) {
    limit('keep',get('seats').valueAsNumber-1);
    if (get('keep').validity.valid) limit('pilot',get('seats').valueAsNumber-get('keep').valueAsNumber);
  }
  const inputs = Object.fromEntries(Object.keys(defaults).map(id => {
    const slider = get(id+'-slider');
    const spec = stops[id];
    const n = get(id).valueAsNumber;
    if (spec) {
      slider.value = spec.reduce((best,[amount],i) =>
        Math.abs(amount-n)<Math.abs(spec[best][0]-n) ? i : best, 0);
      const selected = spec.find(([price]) => price === n);
      slider.setAttribute('aria-valuetext', selected ? selected[1]+' · £'+n : 'Custom price £'+n);
      for (const button of form.querySelectorAll(`[data-field="${id}"]`)) {
        button.setAttribute('aria-pressed',String(Number(button.dataset.price)===n));
      }
    } else slider.value = get(id).value;
    return [id,get(id).valueAsNumber];
  }));
  inputs.cover = form.elements.protection.value;
  get('quote-entry').hidden = get('premium').disabled = inputs.cover !== 'custom';
  inputs.premium = get('premium').valueAsNumber;
  if (!form.checkValidity()) {
    for (const id of Object.keys(coverHints)) get('cost-'+id).textContent = '—';
    get('compact').textContent = 'Check the highlighted amounts';
    get('figures').textContent = 'Check the highlighted amounts and device counts.';
    return;
  }
  const vat = get('vat').checked;
  for (const [id,plan] of Object.entries(protection(inputs,vat))) {
    get('cost-'+id).textContent = gbp(plan.cost);
  }
  const result = estimate(inputs,vat);
  const setName=stops.keys.find(([price])=>price===inputs.keys)?.[1] ?? 'Custom keyboard and mouse';
  const difference=result.monitors-estimate({...inputs,screen:defaults.screen},vat).monitors;
  const displayName=stops.screen.find(([price])=>price===inputs.screen)?.[1] ?? 'Custom monitor';
  const delta=difference===0?'':` · ${gbp(Math.abs(difference))} ${difference>0?'more':'less'} than the base model`;
  const {initial,headroom,direct,setup,support,year,recurring,three,purchased} = result;
  get('figures').innerHTML = `
    <p>${inputs.pilot} pilot · ${purchased} new · ${inputs.keep} retained · ${inputs.staff} staff</p>
    <div class="highlight"><span>Initial commitment</span><strong>${gbp(initial)}</strong></div>
    <p class="balance">${headroom===0?'At the pilot limit':gbp(Math.abs(headroom))+(headroom>0?' under':' over')+' the pilot limit'}</p>
    ${row('BN1 direct spend',direct)}
    <p>${inputs.screen===0 || !inputs.monitors ? "No new monitors" : inputs.monitors+" × "+displayName} · ${gbp(result.monitors)}${delta}</p>
    <p>${inputs.keys===0?'Reusing keyboards and mice':inputs.seats+' × '+setName} · ${gbp(result.keyboardSets)}</p>
    <p>${result.cover.name} · ${gbp(result.cover.cost)}</p>
    ${row('Setup and rollout',setup)}
    ${row('12 months of support',support)}
    <div class="highlight"><span>Year one · ${vat?'inc':'ex'} VAT</span><strong>${gbp(year)}</strong></div>
    ${row('Each following year',recurring)}
    ${row('Three years',three)}`;
  get('compact').textContent = 'Year one '+(vat?'inc':'ex')+' VAT · '+gbp(year);
}
form.oninput = ({target}) => {
  const id=target.id.replace('-slider','');
  if (target.type==='range') get(id).value = stops[id]?.[target.value]?.[0] ?? target.value;
  if (id==='seats' && get(id).validity.valid) get('monitors').value=get(id).value;
  render();
};
get('vat').onchange = render;
form.onclick = event => {
  const button=event.target.closest('[data-field]');
  if (!button) return;
  get(button.dataset.field).value=button.dataset.price;
  render();
};
form.onreset = () => {
  get('vat').checked=false;
  setTimeout(render);
};
get('all').onclick = () => {
  form.elements.protection.value = 'none';
  get('premium').value = 0;
  for (const [key,value] of Object.entries(defaults)) get(key).value = value;
  get('keep').value = 0;
  render();
};
render();
