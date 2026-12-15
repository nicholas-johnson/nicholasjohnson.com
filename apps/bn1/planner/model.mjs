// Monetary results are integer pence. Prices entered in the form are pounds ex VAT.
export const groups = [
  ['Pilot and rollout', [
    ['ceiling','Initial spending limit',6000,0,30000],
    ['seats','Final student workstations',20,1,50,'count'],
    ['keep','Existing classroom Macs retained',5,0,19,'count'],
    ['pilot','New Macs in the pilot',2,1,15,'count'],
    ['staff','New staff laptops',4,0,20,'count'],
  ]],
  ['Equipment and software', [
    ['mini','Mac mini',675,0,1800],
    ['laptop','Staff MacBook',499,0,2500],
    ['monitors','New monitors',20,0,50,'count'],
    ['screen','Monitor price per unit',54,0,400],
    ['keys','Keyboard and mouse set',40,0,250],
    ['logic','Logic Pro per seat',120,0,400],
    ['other','Other one-off software or equipment',0,0,5000],
  ]],
  ['Management and security', [
    ['desktop','Apple Remote Desktop, once',66.66,0,250],
    ['mdm','Annual device management licences',0,0,3000],
    ['filter','Annual filtering and monitoring',1000,0,5000],
    ['restore','Annual restoration per student Mac',0,0,100],
    ['network','Optional network equipment',0,0,1500],
  ]],
  ['Professional fees', [
    ['setup','Initial consultancy and setup',2500,0,7000],
    ['rollout','Additional rollout work',0,0,7000],
    ['monthly','Monthly consultancy',495,0,2000],
  ]],
];

export const defaults = Object.fromEntries(groups.flatMap(([,rows]) =>
  rows.map(([id,,value]) => [id,value])));

// Premiums include applicable insurance taxes. Do not add VAT to premiums or cash reserves.
export function protection(values, vat = false) {
  const {seats,keep,pilot,staff} = values;
  const newMacs = seats - keep;
  const laptops = staff * 13900;
  const spare = Math.round(values.mini * 100);
  const withVat = pence => vat ? Math.round(pence * 1.2) : pence;
  const warranty = withVat(4500);
  const annual = Math.round((values.premium ?? 0) * 100);
  return {
    none: {name:'No additional insurance', cost:0},
    warranty: {name:'Extended warranty', cost:(newMacs+staff)*warranty, initial:pilot*warranty},
    staff: {name:'AppleCare+ for staff laptops', cost:laptops},
    full: {name:'AppleCare+ for all new Macs', cost:laptops+newMacs*9900, initial:pilot*9900},
    hybrid: {name:'Staff AppleCare+ and spare Mac', cost:laptops+withVat(spare)+50000},
    custom: {name:'Existing insurer or custom quote', cost:annual, annual},
  };
}

export function estimate(values, vat = false) {
  const {seats,keep,pilot,staff} = values;
  const purchased = seats - keep;
  if (purchased < pilot || pilot < 1) throw new RangeError('Pilot exceeds new Mac count');
  const price = key => Math.round(values[key] * 100);
  const taxed = amount => vat ? Math.round(amount * 1.2) : amount;
  const peripherals = price('keys');
  const cover = protection(values,vat)[values.cover ?? 'none'];
  const monitors = values.monitors * price('screen');
  const pilotDisplays = Math.min(pilot,values.monitors) * price('screen');
  const annual = price('mdm') + price('filter') + seats * price('restore');
  const admin = price('desktop') + price('network');
  const initial = taxed(pilot * (price('mini') + peripherals) + pilotDisplays + admin + annual + price('setup')) + (cover.initial ?? cover.annual ?? 0);
  const equipment = monitors + purchased * price('mini') + seats * peripherals +
    staff * price('laptop') + price('other') + admin;
  const direct = taxed(equipment + annual) + seats * price('logic') + cover.cost;
  const setup = taxed(price('setup') + price('rollout'));
  const support = taxed(12 * price('monthly'));
  const year = direct + setup + support;
  const recurring = taxed(annual) + support + (cover.annual ?? 0);
  return {purchased,cover,keyboardSets:taxed(seats * price('keys')),monitors:taxed(monitors),initial,headroom:price('ceiling')-initial,direct,setup,support,
    year,recurring,three:year + 2 * recurring};
}
