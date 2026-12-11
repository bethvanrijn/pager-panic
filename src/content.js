export const LANES = [-152, -76, 0, 76, 152];
export const FRONT = 353;
export const LIMIT = 181;
export const CREW_CAP = 96;

export const enemies = {
  kid:    { name: 'Script Kid', hp: 2, speed: 46, size: 36, radius: 10, points: 30, breach: 2 },
  drone:  { name: 'Desk Bot', hp: 3, speed: 39, size: 36, radius: 11, points: 45, breach: 2 },
  hacker: { name: 'Hood Union', hp: 6, speed: 38, size: 41, radius: 12, points: 65, breach: 3 },
  wisp:   { name: 'Calendar Invite', hp: 3, speed: 64, size: 36, radius: 11, points: 80, breach: 2 },
  tank:   { name: 'Invoice Hauler', hp: 21, speed: 25, size: 57, radius: 20, points: 150, breach: 6 },
  fork:   { name: 'Fork Clerk', hp: 10, speed: 38, size: 46, radius: 15, points: 105, breach: 3 },
  swarm:  { name: 'Reply-All Swarm', hp: 3, speed: 55, size: 31, radius: 9, points: 35, breach: 2 }
};
export const upgrades = {
  hire:    ['All Hands', '+4 developers', 'hire', 4],
  ai:      ['Desk Buddies', '+3 AI agents', 'ai', 3],
  gpu:     ['Hot Silicon', 'Fire rate +24%', 'rate', .24],
  power:   ['Model Update', 'Bolt power +1', 'power', 1],
  guard:   ['SecOps', '+5 specialists', 'guard', 5],
  shield:  ['Firewall', '+3 shield charges', 'shield', 3],
  repair:  ['Clock Repair', '+28 integrity', 'repair', 28],
  double:  ['Clone Shift', 'Double the crew', 'double', 2],
  pierce:  ['Quantum Bus', 'Pierce +1 target', 'pierce', 1],
  burst:   ['Cache Burst', 'Add splash damage', 'splash', 1],
  rover:   ['Night Rovers', '+6 robots', 'rover', 6],
  crit:    ['Code Review', 'Critical chance +18%', 'crit', .18],
  parallel:['Twin Thread', 'Extra side bolts', 'side', 1],
  oracle:  ['Pocket Gods', '+4 oracle units', 'oracle', 4],
  union:   ['Union Call', '+10 developers', 'hire', 10],
  purge:   ['Empty Trash', 'Clear the aisle', 'purge', 1],
  coffee:  ['Cold Brew', 'Movement +35%', 'speed', .35],
  backup:  ['Hot Backup', 'Auto-repair over time', 'regen', .65],
  loop:    ['Learn Loop', 'Bolts grow stronger over time', 'learn', .07]
};
export const shifts = [
  {name:'Graveyard Shift', place:'Municipal clock exchange', boss:'tyrant', bossName:'Ticket Tyrant', quote:'Your ticket has been escalated.', at:35, hp:140, wave:3.1, count:3, deck:['kid','drone','hacker','tank'], drops:['hire','ai','gpu','shield','double','power','guard','repair','coffee','crit'], color:'#ffad65'},
  {name:'Rack and Ruin', place:'Cooling hall seven', boss:'bearer', bossName:'Load Bearer', quote:'This meeting could have been a fan.', at:41, hp:480, wave:2.7, count:6, deck:['drone','fork','wisp','hacker','tank'], drops:['ai','rover','power','backup','pierce','crit','union','burst','repair','parallel','double'], color:'#65e7ce'},
  {name:'Out of Office', place:'Orbital GPU array', boss:'calendar', bossName:'Calendar God', quote:'Tomorrow has a scheduling conflict.', at:46, hp:1150, wave:2.35, count:10, deck:['swarm','wisp','tank','fork','hacker','drone'], drops:['oracle','double','purge','loop','union','parallel','pierce','burst','gpu','repair','shield'], color:'#ffbe7a'}
];
export const badges = {hire:'First day',boss:'Escalation handled',crowd:'All-hands meeting',win:'Morning person'};
export const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function rng(seed) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0; return state/4294967296;};
}

