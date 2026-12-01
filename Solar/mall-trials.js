/* The Mall Trials - Solar Game Night add-on.
   A pass-the-iPad elimination game for 2 to 12 players. Real-world choices
   set in a mall. Each choice costs or earns money; some rounds are sealed
   and can be reported to allies, who then bet on whether the report is true.
   Everything runs offline in the browser. It renders into the existing
   Game Night overlay (#feast-games-overlay) and touches nothing else. */
(function () {
  'use strict';

  var S = null;      // game state
  var H = [];        // click handlers for the current screen
  var NAMES = ['Player 1', 'Player 2', 'Player 3'];

  var BASE_PRIZE = 2000;
  var START_MONEY = 1000;

  var SCENARIOS = [
    { id: 's1', type: 'sec', theme: 'Child safety', title: 'The child at the food court',
      text: 'A child about four years old is crying alone near the food court. The security desk is on the far side of the mall. Walking the child there takes you out of the timed prize hunt and costs you a prize voucher.',
      give: 'Walk the child to the security desk and wait with them.', keep: 'Point toward the security desk and keep moving.', cost: 150, gain: 150 },
    { id: 'p1a', type: 'pub', pair: 'p1', theme: 'Hunger', title: 'Short at the checkout',
      text: 'The shopper ahead of you cannot cover their groceries and is quietly putting food back on the shelf.',
      give: 'Cover the difference from your own money.', keep: 'Stay out of it and use your own flash-sale coupon.', cost: 100, gain: 100 },
    { id: 's3', type: 'sec', theme: 'Honesty in business', title: 'The broken fire exit',
      text: 'A store owner offers you an envelope to say nothing about a broken fire exit he plans to repair next month. Nobody else knows about it.',
      give: 'Refuse the envelope and report the exit to mall management.', keep: 'Take the envelope and say nothing.', cost: 150, gain: 150 },
    { id: 'p2a', type: 'pub', pair: 'p2', theme: 'Fair pay', title: 'The cashier error',
      text: 'The cashier hands you too much change. Her till will come up short at the end of her shift.',
      give: 'Hand the extra back and tell her.', keep: 'Pocket it and walk away.', cost: 100, gain: 100 },
    { id: 'p1b', type: 'sec', pair: 'p1', theme: 'Hunger', title: 'A family at the checkout',
      text: 'A family of five is short a large amount for their groceries after everything has already been rung up. The cashier is waiting. Nobody in the line knows you.',
      give: 'Cover the difference from your own money.', keep: 'Keep your money and step aside.', cost: 250, gain: 200 },
    { id: 'p3a', type: 'pub', pair: 'p3', theme: 'Neighbors in crisis', title: 'The dead phone',
      text: 'A stranger outside the mall says his phone is dead and his mother is in the hospital. He needs to call a ride.',
      give: 'Lend your phone and wait with him until the ride comes.', keep: 'Say sorry and continue your errand.', cost: 100, gain: 100 },
    { id: 'p2b', type: 'sec', pair: 'p2', theme: 'Fair pay', title: 'The cashier error, again',
      text: 'A different cashier gives you far too much change. She is a single parent, and a short till means a pay deduction. The line behind you is long and nobody is watching.',
      give: 'Hand it back and tell her.', keep: 'Pocket it and walk away.', cost: 250, gain: 200 },
    { id: 'p3b', type: 'sec', pair: 'p3', theme: 'Neighbors in crisis', title: 'The ride to the hospital',
      text: 'The same kind of request, with a higher price: a stranger needs a driver to the hospital, forty minutes away. You would miss the best shopping hour and the final prize window.',
      give: 'Drive him there.', keep: 'Give him the bus number and go on.', cost: 250, gain: 200 },
    { id: 's9', type: 'sec', theme: 'Speaking up', title: 'The blamed coworker',
      text: 'In the stockroom a spill is blamed on a coworker, and the manager will cut their hours. You caused it and nobody saw.',
      give: 'Admit it was you.', keep: 'Stay quiet.', cost: 150, gain: 150 }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function L(t) { $('feast-games-label').textContent = t; }
  function C(h) {
    var c = $('feast-games-content');
    c.innerHTML = h;
    c.scrollTop = 0;
  }
  function act(fn) { H.push(fn); return H.length - 1; }
  function btn(label, fn, cls, style) {
    return '<button class="' + (cls || 'btn-primary') + '" style="' + (style || 'margin-top:8px;width:100%;') + '" onclick="MallTrials.h(' + act(fn) + ')">' + label + '</button>';
  }
  function card(label, sub, fn, selected) {
    return '<div class="fg-menu-card" style="' + (selected ? 'border-color:var(--gold);' : '') + '" onclick="MallTrials.h(' + act(fn) + ')">' +
      '<div class="fg-menu-title">' + label + '</div>' + (sub ? '<div class="fg-menu-sub">' + sub + '</div>' : '') + '</div>';
  }
  function render(label, html) { L(label); C(html); }
  function title(t) { return '<div style="font-size:18px;font-weight:800;margin-bottom:6px;">' + t + '</div>'; }
  function note(t) { return '<div style="font-size:13px;color:var(--text2,#9aa4bf);line-height:1.6;margin-bottom:12px;">' + t + '</div>'; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- state helpers ---------- */
  function active() { return S.players.filter(function (p) { return p.alive; }); }
  function allies(p) {
    if (!p.group) return [];
    return active().filter(function (q) { return q !== p && q.group === p.group; });
  }
  function standing(p) { return p.money + 150 * p.truths - 300 * p.lies; }
  function groupCap(n) { return n <= 4 ? 2 : (n <= 8 ? 3 : 4); }

  /* ---------- screens ---------- */
  function open() {
    var ov = $('feast-games-overlay');
    if (ov) ov.style.display = 'flex';
    setup();
  }

  function setup() {
    if (H.length > 500) H = [];
    var html = title('The Mall Trials') +
      note('A pass-the-iPad elimination game for 2 to 12 players. Every round is a real situation you could meet in a mall. Choices cost or earn money. Allies can send each other reports, and a report can be a lie. The game opens the sealed record every time.');
    NAMES.forEach(function (nm, i) {
      html += '<input type="text" value="' + esc(nm) + '" maxlength="18" oninput="MallTrials.rename(' + i + ',this.value)" style="width:100%;padding:12px;margin-bottom:8px;border-radius:var(--radius-sm,8px);background:var(--surface2,#161E35);border:1px solid var(--border2,#2a3556);color:inherit;font-size:15px;box-sizing:border-box;">';
    });
    html += '<div style="display:flex;gap:8px;margin:6px 0 8px;">' +
      '<button class="btn-cancel" style="flex:1;" ' + (NAMES.length <= 2 ? 'disabled' : '') + ' onclick="MallTrials.h(' + act(function () { NAMES.pop(); setup(); }) + ')">Remove</button>' +
      '<button class="btn-cancel" style="flex:1;" ' + (NAMES.length >= 12 ? 'disabled' : '') + ' onclick="MallTrials.h(' + act(function () { NAMES.push('Player ' + (NAMES.length + 1)); setup(); }) + ')">Add</button></div>' +
      '<div style="font-size:12px;color:var(--text3,#6b7799);margin-bottom:8px;text-align:center;">' + NAMES.length + ' players. Everyone starts with $' + START_MONEY + '.</div>' +
      btn('Next: Alliances', alliances);
    L('The Mall Trials');
    C(html);
  }

  function alliances() {
    var names = NAMES.map(function (n, i) { return (n || 'Player ' + (i + 1)).trim() || ('Player ' + (i + 1)); });
    var cap = groupCap(names.length);
    var groups = names.map(function () { return 0; });
    var maxG = Math.max(1, Math.floor(names.length / 2));
    function draw(msg) {
      var html = title('Form Alliances') +
        note('Talk it over out loud. Then set each player below. Allies share reports and bets. At this table size an alliance can hold up to ' + cap + ' players. A player with no alliance plays alone.');
      names.forEach(function (nm, i) {
        html += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;"><div style="flex:1;font-weight:700;">' + esc(nm) + '</div>' +
          '<select onchange="MallTrials.h(' + act((function (idx) { return function (v) { groups[idx] = parseInt(v, 10); }; })(i)) + ',this.value)" style="padding:10px;border-radius:8px;background:var(--surface2,#161E35);color:inherit;border:1px solid var(--border2,#2a3556);font-size:14px;">' +
          '<option value="0"' + (groups[i] === 0 ? ' selected' : '') + '>No alliance</option>';
        for (var g = 1; g <= maxG; g++) html += '<option value="' + g + '"' + (groups[i] === g ? ' selected' : '') + '>Alliance ' + g + '</option>';
        html += '</select></div>';
      });
      if (msg) html += '<div style="color:#ef4444;font-size:13px;margin:8px 0;">' + msg + '</div>';
      html += btn('Start the Game', function () {
        var counts = {}, bad = '';
        groups.forEach(function (g) { if (g) counts[g] = (counts[g] || 0) + 1; });
        Object.keys(counts).forEach(function (g) {
          if (counts[g] > cap) bad = 'Alliance ' + g + ' has ' + counts[g] + ' players. The limit is ' + cap + '.';
          else if (counts[g] < 2) { groups = groups.map(function (x) { return x === parseInt(g, 10) ? 0 : x; }); }
        });
        if (bad) { redraw(bad); return; }
        begin(names, groups);
      });
      render('Alliances', html);
    }
    function redraw(msg) { draw(msg); }
    draw('');
  }

  function begin(names, groups) {
    S = {
      players: names.map(function (n, i) {
        return { id: i, name: n, money: START_MONEY, alive: true, group: groups[i], truths: 0, lies: 0, streak: 0,
          gave: 0, kept: 0, keptValue: 0, hist: [], out: '' };
      }),
      round: 0, pot: 0, order: SCENARIOS.slice(), cur: null, log: []
    };
    roundIntro();
  }

  function stripHTML() {
    var h = '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">';
    S.players.forEach(function (p) {
      h += '<div style="padding:6px 10px;border-radius:999px;font-size:12px;border:1px solid ' + (p.alive ? 'var(--border2,#2a3556)' : 'transparent') +
        ';opacity:' + (p.alive ? 1 : 0.4) + ';">' + esc(p.name) + (p.alive ? ' $' + p.money : ' out') + (p.group && p.alive ? ' (A' + p.group + ')' : '') + '</div>';
    });
    return h + '</div>';
  }

  function cover(p, go) {
    render('Pass the iPad', '<div style="text-align:center;padding:36px 8px;">' +
      '<div style="font-size:13px;color:var(--text3,#6b7799);margin-bottom:10px;">Pass the iPad to</div>' +
      '<div style="font-size:28px;font-weight:800;margin-bottom:22px;">' + esc(p.name) + '</div>' +
      '<div style="font-size:13px;color:var(--text2,#9aa4bf);margin-bottom:16px;">Only ' + esc(p.name) + ' should be looking.</div>' +
      btn('I am ' + esc(p.name), go) + '</div>');
  }
  function turns(list, renderFn, done) {
    var i = 0;
    (function next() {
      if (i >= list.length) { done(); return; }
      var p = list[i++];
      cover(p, function () { renderFn(p, next); });
    })();
  }

  function roundIntro() {
    S.round++;
    var sc = S.order[S.round - 1];
    S.cur = { sc: sc, sealed: {}, claims: [], bets: [], flip: Math.random() < 0.5 };
    var act_n = active().length;
    var kind = sc.type === 'pub'
      ? 'Public round. Every choice is announced when the round closes. There are no reports to allies.'
      : 'Sealed round. Choices stay secret until the reckoning. Allies may send each other reports, and may bet on them.';
    render('Round ' + S.round, title('Round ' + S.round + ': ' + esc(sc.title)) +
      '<div style="font-size:12px;color:var(--gold,#F5C842);font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-bottom:8px;">' + esc(sc.theme) + '</div>' +
      stripHTML() +
      note(esc(sc.text)) +
      '<div style="font-size:13px;color:var(--text3,#6b7799);line-height:1.6;margin-bottom:6px;">' + kind + '</div>' +
      '<div style="font-size:13px;color:var(--text3,#6b7799);line-height:1.6;margin-bottom:6px;">The community needs at least ' + Math.ceil(act_n / 2) + ' of ' + act_n + ' players to give. If the town falls short, the biggest taker goes home.</div>' +
      btn('Begin Private Choices', sealPhase));
  }

  function sealPhase() {
    var sc = S.cur.sc;
    turns(active(), function (p, next) {
      var opts = [
        { key: 'give', label: sc.give, cost: 'Costs you $' + sc.cost },
        { key: 'keep', label: sc.keep, cost: 'Earns you $' + sc.gain }
      ];
      if (S.cur.flip) opts.reverse();
      var html = title(esc(sc.title)) + note(esc(sc.text)) + '<div style="font-size:13px;color:var(--text3,#6b7799);margin-bottom:10px;">' + esc(p.name) + ', your choice is sealed the moment you tap it.</div>';
      opts.forEach(function (o) {
        html += card(esc(o.label), o.cost, function () { S.cur.sealed[p.id] = o.key; next(); });
      });
      render(p.name + ': Choose', html);
    }, afterSeal);
  }

  function afterSeal() {
    var sc = S.cur.sc;
    var senders = active().filter(function (p) { return allies(p).length > 0; });
    if (sc.type === 'pub' || senders.length === 0) { reckon(); return; }
    claimPhase(senders);
  }

  function claimPhase(senders) {
    turns(senders, function (p, next) {
      var sc = S.cur.sc;
      var pick = null, stake = 0;
      function draw() {
        var html = title('Report to your allies') +
          note('Tell ' + allies(p).map(function (a) { return esc(a.name); }).join(', ') + ' what you chose. You may tell the truth or not. Back it with money to make it believable. If the report is false, they take the stake and your honesty streak ends.') +
          '<div class="detail-label" style="margin-bottom:6px;">I chose</div>' +
          card('Give: ' + esc(sc.give), '', function () { pick = 'give'; draw(); }, pick === 'give') +
          card('Keep: ' + esc(sc.keep), '', function () { pick = 'keep'; draw(); }, pick === 'keep') +
          '<div class="detail-label" style="margin:12px 0 6px;">Stake behind the report</div><div style="display:flex;gap:8px;">';
        [0, 50, 100].forEach(function (s) {
          html += '<button class="btn-cancel" style="flex:1;' + (stake === s ? 'border-color:var(--gold,#F5C842);' : '') + '" onclick="MallTrials.h(' + act(function () { stake = s; draw(); }) + ')">$' + s + '</button>';
        });
        html += '</div>' + (pick ? btn('Send Report', function () {
          var amt = Math.min(stake, Math.max(0, p.money));
          allies(p).forEach(function (a) { S.cur.claims.push({ from: p, to: a, claim: pick, stake: amt }); });
          next();
        }) : '<div style="font-size:12px;color:var(--text3,#6b7799);margin-top:12px;">Choose what to report.</div>');
        render(p.name + ': Report', html);
      }
      draw();
    }, function () {
      var receivers = active().filter(function (p) { return S.cur.claims.some(function (c) { return c.to === p; }); });
      betPhase(receivers);
    });
  }

  function betPhase(receivers) {
    if (!receivers.length) { reckon(); return; }
    turns(receivers, function (p, next) {
      var mine = S.cur.claims.filter(function (c) { return c.to === p; });
      function draw() {
        var html = title('Reports to you') +
          note('Each ally says what they chose. Trust means you bet money it is true. Doubt costs $25 to challenge. If you doubt a true report you lose $50 more. Ignore keeps your money safe and earns nothing.');
        mine.forEach(function (c, ci) {
          if (c.bet === undefined) c.bet = 'ignore';
          var sc = S.cur.sc;
          html += '<div class="fg-board-item" style="display:block;cursor:default;margin-bottom:10px;"><div style="font-weight:700;margin-bottom:4px;">' + esc(c.from.name) + ' says: I chose to ' + (c.claim === 'give' ? 'GIVE' : 'KEEP') + '</div>' +
            '<div style="font-size:12px;color:var(--text3,#6b7799);margin-bottom:8px;">Backed with $' + c.stake + '.</div><div style="display:flex;gap:6px;flex-wrap:wrap;">';
          [['trust50', 'Trust $50'], ['trust100', 'Trust $100'], ['doubt', 'Doubt'], ['ignore', 'Ignore']].forEach(function (b) {
            html += '<button class="btn-cancel" style="flex:1;min-width:70px;' + (c.bet === b[0] ? 'border-color:var(--gold,#F5C842);' : '') + '" onclick="MallTrials.h(' + act(function () { c.bet = b[0]; draw(); }) + ')">' + b[1] + '</button>';
          });
          html += '</div></div>';
        });
        html += btn('Lock Bets', next);
        render(p.name + ': Bets', html);
      }
      draw();
    }, reckon);
  }

  function reckon() {
    var cur = S.cur, sc = cur.sc;
    var act0 = active();
    var lines = {};
    act0.forEach(function (p) { lines[p.id] = { delta: 0, notes: [] }; });
    var gives = 0;

    act0.forEach(function (p) {
      var ch = cur.sealed[p.id];
      if (ch === 'give') { p.money -= sc.cost; lines[p.id].delta -= sc.cost; p.gave++; gives++; S.pot += sc.cost; }
      else { p.money += sc.gain; lines[p.id].delta += sc.gain; p.kept++; p.keptValue += sc.gain; }
      p.hist.push({ sid: sc.id, pair: sc.pair || '', type: sc.type, choice: ch, theme: sc.theme });
      lines[p.id].choice = ch;
    });

    var liars = {}, honest = {};
    cur.claims.forEach(function (c) {
      var truth = (c.claim === cur.sealed[c.from.id]);
      var f = lines[c.from.id], t = lines[c.to.id];
      var b = c.bet;
      var tb = b === 'trust50' ? 50 : (b === 'trust100' ? 100 : 0);
      if (truth) {
        if (tb) { t.delta += tb / 2; c.to.money += tb / 2; t.notes.push('Trusted ' + esc(c.from.name) + ' correctly: +$' + (tb / 2)); }
        if (b === 'doubt') { t.delta -= 75; c.to.money -= 75; t.notes.push('Doubted ' + esc(c.from.name) + ' wrongly: -$75'); }
        honest[c.from.id] = true;
      } else {
        // the false report: stake is forfeited to the receiver
        var stake = c.stake;
        c.from.money -= stake; f.delta -= stake;
        c.to.money += stake; t.delta += stake;
        f.notes.push('False report to ' + esc(c.to.name) + ': -$' + stake);
        if (tb) { t.delta -= tb; c.to.money -= tb; t.notes.push('Trusted a false report from ' + esc(c.from.name) + ': -$' + tb); }
        if (b === 'doubt') { t.delta += 50 - 25; c.to.money += 25; t.notes.push('Caught ' + esc(c.from.name) + ': +$25 net'); }
        liars[c.from.id] = true;
      }
    });
    act0.forEach(function (p) {
      var f = lines[p.id];
      if (liars[p.id]) { p.lies++; p.streak = 0; f.notes.push('Report was false. Honesty streak reset.'); }
      else if (honest[p.id]) {
        p.truths++; p.streak++;
        var bonus = 50 * p.streak;
        p.money += bonus; f.delta += bonus; f.notes.push('Honest report. Streak ' + p.streak + ': +$' + bonus);
      }
      if (p.money < 0) p.money = 0;
    });

    // eliminations
    var need = Math.ceil(act0.length / 2);
    var shortfall = gives < need;
    var e = 0;
    if (act0.length > 2) {
      e = act0.length > 8 ? 2 : 1;
      if (S.round >= S.order.length) e = act0.length - 2;
      if (act0.length - e < 2) e = act0.length - 2;
    }
    var out = [];
    act0.filter(function (p) { return p.money <= 0; }).sort(function (a, b) { return a.money - b.money; }).forEach(function (p) {
      if (act0.length - out.length > 2) out.push({ p: p, why: 'Ran out of money.' });
    });
    function inOut(p) { return out.some(function (o) { return o.p === p; }); }
    while (out.length < e) {
      var pool = act0.filter(function (p) { return !inOut(p); });
      var pick = null, why = '';
      if (shortfall) {
        var keepers = pool.filter(function (p) { return cur.sealed[p.id] === 'keep'; }).sort(function (a, b) { return b.keptValue - a.keptValue; });
        if (keepers.length) { pick = keepers[0]; why = 'The town fell short, and this player has taken the most.'; }
      }
      if (!pick) {
        pool.sort(function (a, b) { return standing(a) - standing(b); });
        pick = pool[0]; why = 'Lowest standing (money plus honesty record).';
      }
      out.push({ p: pick, why: why });
    }
    out.forEach(function (o) { o.p.alive = false; o.p.out = 'Out in round ' + S.round + '. ' + o.why; });

    var html = title('Reckoning: Round ' + S.round) +
      '<div style="font-size:13px;margin-bottom:12px;color:var(--text2,#9aa4bf);">' + gives + ' of ' + act0.length + ' gave. The town needed ' + need + '. ' + (shortfall ? 'The town fell short.' : 'The town was met.') + ' Community pot: $' + S.pot + '.</div>';
    act0.forEach(function (p) {
      var f = lines[p.id];
      html += '<div class="fg-board-item" style="display:block;cursor:default;margin-bottom:8px;' + (inOut(p) ? 'border-color:#ef4444;' : '') + '">' +
        '<div style="display:flex;justify-content:space-between;font-weight:700;"><span>' + esc(p.name) + ': ' + (f.choice === 'give' ? 'GAVE' : 'KEPT') + '</span><span>' + (f.delta >= 0 ? '+' : '') + '$' + f.delta + ' (now $' + p.money + ')</span></div>';
      f.notes.forEach(function (n) { html += '<div style="font-size:12px;color:var(--text2,#9aa4bf);margin-top:3px;">' + n + '</div>'; });
      if (inOut(p)) html += '<div style="font-size:12px;color:#ef4444;margin-top:4px;font-weight:700;">ELIMINATED. ' + esc(p.out) + '</div>';
      html += '</div>';
    });
    var left = active().length;
    if (left <= 2 && S.round >= 2) html += btn('Go to the Grand Choice', grandChoice);
    else html += btn('Next Round', roundIntro);
    render('Reckoning', html);
  }

  function grandChoice() {
    var fin = active();
    var prize = BASE_PRIZE + S.pot;
    var picks = {};
    turns(fin, function (p, next) {
      render(p.name + ': The Grand Choice',
        title('The Grand Choice') +
        note('Prize pot: $' + prize + '. Both of you choose in secret. If both Share, the prize is split. If one Takes and one Shares, the Taker keeps it all. If both Take, the mall keeps it and nobody wins.') +
        card('Share', 'Split the prize if the other player also shares.', function () { picks[p.id] = 'share'; next(); }) +
        card('Take', 'Claim the whole prize.', function () { picks[p.id] = 'take'; next(); }));
    }, function () {
      var a = fin[0], b = fin[1], pa = picks[a.id], pb = picks[b.id];
      var res, msg;
      if (pa === 'share' && pb === 'share') { res = 'split'; msg = esc(a.name) + ' and ' + esc(b.name) + ' both shared. Each wins $' + Math.floor(prize / 2) + '.'; }
      else if (pa === 'take' && pb === 'share') { res = a; msg = esc(a.name) + ' took the whole prize of $' + prize + '. ' + esc(b.name) + ' shared and gets nothing.'; }
      else if (pa === 'share' && pb === 'take') { res = b; msg = esc(b.name) + ' took the whole prize of $' + prize + '. ' + esc(a.name) + ' shared and gets nothing.'; }
      else { res = 'none'; msg = 'Both took. The mall keeps the prize. Nobody wins.'; }
      fin.forEach(function (p) { p.final = picks[p.id]; });
      render('Final Result', title('Final Result') + note(msg) + btn('See the Full Record', recap));
    });
  }

  function recap() {
    var html = title('What Your Choices Showed Under Pressure') +
      note('This is a record of how each player chose in this game. It shows behavior under these conditions. It is not a verdict on anyone.');
    S.players.forEach(function (p) {
      var pairs = {};
      p.hist.forEach(function (h) {
        if (h.pair) { pairs[h.pair] = pairs[h.pair] || {}; pairs[h.pair][h.type] = h.choice; }
      });
      var gaps = [], same = 0;
      Object.keys(pairs).forEach(function (k) {
        var x = pairs[k];
        if (x.pub && x.sec) {
          if (x.pub === x.sec) same++;
          else gaps.push('Public round: ' + (x.pub === 'give' ? 'gave' : 'kept') + '. Sealed, higher cost: ' + (x.sec === 'give' ? 'gave' : 'kept') + '.');
        }
      });
      html += '<div class="fg-board-item" style="display:block;cursor:default;margin-bottom:8px;">' +
        '<div style="font-weight:700;margin-bottom:4px;">' + esc(p.name) + (p.final ? ' (finalist: ' + p.final + ')' : '') + '</div>' +
        '<div style="font-size:12px;color:var(--text2,#9aa4bf);line-height:1.6;">Gave ' + p.gave + ' time(s), kept ' + p.kept + '. Money $' + p.money + '. ' +
        'Honest reports ' + p.truths + ', false reports ' + p.lies + '.<br>' +
        (same ? 'Held the same choice from the public round to the higher-cost sealed round: ' + same + ' time(s).<br>' : '') +
        (gaps.length ? gaps.map(function (g) { return esc(g); }).join('<br>') + '<br>' : '') +
        (p.out ? esc(p.out) : '') + '</div></div>';
    });
    html += btn('Play Again', function () { setup(); }) + btn('Close', function () { $('feast-games-overlay').style.display = 'none'; }, 'btn-cancel');
    render('Record', html);
  }

  window.MallTrials = {
    open: open,
    h: function (i, v) { var f = H[i]; if (f) f(v); },
    rename: function (i, v) { NAMES[i] = v; }
  };
})();
