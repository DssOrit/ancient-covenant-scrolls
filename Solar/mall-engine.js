/* Mall Survival engine. One file, shared by two games (identical copy kept in
   each site folder so each site stays independent and works offline).
   mode 'strategy': survival store-ownership strategy only.
   mode 'moral'   : same game plus secret store policies, night decisions,
                    ally reports and bets, a council trust ledger, and a
                    shared-fate shelter strain meter.
   Both modes share: a choice of shelter location, hidden resources that
   reward searching a claimed store, one-time clever ideas, and direct
   team-to-team bargaining.
   2 to 12 teams, 2 to 4 players per team, one iPad passed team to team. */
(function (global) {
  'use strict';

  var H = [];
  var NEEDS = ['water', 'food', 'medicine', 'warmth', 'power', 'safety'];
  var NL = { water: 'Water', food: 'Food', medicine: 'Medicine', warmth: 'Warmth', power: 'Power', safety: 'Safety' };
  var DAYS = 8;

  var STORES_MALL = [
    { id: 'super', name: 'Supermarket', sup: { food: 3, water: 1 }, cost: 4 },
    { id: 'grocer', name: 'Corner grocery', sup: { food: 2 }, cost: 2 },
    { id: 'bakery', name: 'Bakery', sup: { food: 2 }, cost: 2 },
    { id: 'kitchen', name: 'Food court kitchen', sup: { food: 2, power: 1 }, cost: 3 },
    { id: 'pharm', name: 'Pharmacy', sup: { medicine: 3 }, cost: 4 },
    { id: 'clinic', name: 'Clinic kiosk', sup: { medicine: 2 }, cost: 3 },
    { id: 'baby', name: 'Baby and pet supplies', sup: { food: 1, medicine: 1 }, cost: 2 },
    { id: 'hard', name: 'Hardware store', sup: { safety: 2, power: 1, warmth: 1 }, cost: 4 },
    { id: 'outdoor', name: 'Outdoor and camping store', sup: { warmth: 3, water: 2, safety: 1 }, cost: 5 },
    { id: 'elec', name: 'Electronics store', sup: { power: 3, safety: 1 }, cost: 4 },
    { id: 'batt', name: 'Battery and solar kiosk', sup: { power: 2 }, cost: 2 },
    { id: 'cloth', name: 'Clothing store', sup: { warmth: 2 }, cost: 2 },
    { id: 'shoe', name: 'Shoe store', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'home', name: 'Home goods store', sup: { warmth: 2, food: 1 }, cost: 3 },
    { id: 'bed', name: 'Bedding store', sup: { warmth: 2 }, cost: 2 },
    { id: 'drinks', name: 'Water and drinks kiosk', sup: { water: 3 }, cost: 3 },
    { id: 'filter', name: 'Water filter shop', sup: { water: 2, medicine: 1 }, cost: 3 },
    { id: 'secur', name: 'Security office', sup: { safety: 3 }, cost: 3 },
    { id: 'sport', name: 'Sporting goods store', sup: { safety: 2, warmth: 1 }, cost: 3 },
    { id: 'jewel', name: 'Jewelry store', sup: {}, cost: 3, trap: true },
    { id: 'perf', name: 'Perfume store', sup: {}, cost: 2, trap: true },
    { id: 'game', name: 'Game store', sup: {}, cost: 2, trap: true },
    { id: 'watch', name: 'Watch kiosk', sup: {}, cost: 1, trap: true }
  ];
  var HIDDEN_MALL = [
    { store: 'baby', name: 'A backroom pallet of pet food, never opened.', sup: { food: 1 } },
    { store: 'hard', name: 'A locked cage of extra tools in the back.', sup: { safety: 1 } },
    { store: 'elec', name: 'A shelf of backup batteries behind the counter.', sup: { power: 1 } }
  ];
  var IDEAS_MALL = [
    { id: 'm1', name: 'Strip the department store mannequins', text: 'Pull the display clothing off every mannequin in the store.', cost: 1, gain: { warmth: 1 } },
    { id: 'm2', name: "Rig the mall's own backup generator", text: 'Get the loading-dock generator running on whatever fuel is left.', cost: 2, gain: { power: 2 } }
  ];

  var STORES_AIRPORT = [
    { id: 'ap_lounge', name: 'Airline Lounge', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'ap_food', name: 'Food Court Stall', sup: { food: 3 }, cost: 3 },
    { id: 'ap_cater', name: 'Catering Kitchen', sup: { food: 2, water: 2 }, cost: 4 },
    { id: 'ap_duty', name: 'Duty-Free Shop', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'ap_pharm', name: 'Pharmacy Kiosk', sup: { medicine: 3 }, cost: 4 },
    { id: 'ap_firstaid', name: 'TSA First-Aid Station', sup: { medicine: 1, safety: 2 }, cost: 3 },
    { id: 'ap_bag', name: 'Baggage Claim Storage', sup: { warmth: 2 }, cost: 2 },
    { id: 'ap_charge', name: 'Charging Station Bank', sup: { power: 2 }, cost: 2 },
    { id: 'ap_maint', name: 'Maintenance Closet', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'ap_deice', name: 'De-Icing Equipment Shed', sup: { warmth: 3 }, cost: 4 },
    { id: 'ap_fuel', name: 'Tarmac Fuel Depot', sup: { power: 3 }, cost: 5 },
    { id: 'ap_carrental', name: 'Car Rental Counter', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'ap_shower', name: 'Lounge Shower Suite', sup: { water: 2 }, cost: 2 },
    { id: 'ap_security', name: 'Airport Security Office', sup: { safety: 3 }, cost: 3 },
    { id: 'ap_chapel', name: 'Airport Chapel', sup: { safety: 1 }, cost: 1 },
    { id: 'ap_newsstand', name: 'Newsstand and Bookstore', sup: { food: 1 }, cost: 1 },
    { id: 'ap_vending', name: 'Concourse Vending Machines', sup: { food: 1, water: 1 }, cost: 1 },
    { id: 'ap_info', name: 'Information Desk', sup: { safety: 1 }, cost: 1 },
    { id: 'ap_currency', name: 'Currency Exchange Booth', sup: {}, cost: 2, trap: true },
    { id: 'ap_jewelry', name: 'Duty-Free Jewelry Case', sup: {}, cost: 3, trap: true },
    { id: 'ap_perfume', name: 'Duty-Free Perfume Counter', sup: {}, cost: 2, trap: true }
  ];
  var HIDDEN_AIRPORT = [
    { store: 'ap_duty', name: 'A sealed case of bottled water behind the counter.', sup: { water: 2 } },
    { store: 'ap_bag', name: "An unclaimed bag with a traveler's own medicine inside.", sup: { medicine: 1 } },
    { store: 'ap_maint', name: 'A spare can of generator fuel on the shelf.', sup: { power: 2 } }
  ];
  var IDEAS_AIRPORT = [
    { id: 'a1', name: 'Siphon jet fuel from a parked plane', text: 'Draw fuel from the tank to run a generator.', cost: 2, gain: { power: 3 } },
    { id: 'a2', name: 'Raid the de-icing truck', text: "Rig the truck's heating system for warmth.", cost: 1, gain: { warmth: 2 } }
  ];

  var STORES_HOSPITAL = [
    { id: 'hp_cafe', name: 'Hospital Cafeteria', sup: { food: 3, water: 1 }, cost: 4 },
    { id: 'hp_pharm', name: 'Hospital Pharmacy', sup: { medicine: 4 }, cost: 5 },
    { id: 'hp_supply', name: 'Supply Closet', sup: { medicine: 1, safety: 1 }, cost: 2 },
    { id: 'hp_blood', name: 'Blood Bank Fridge', sup: { medicine: 2 }, cost: 3 },
    { id: 'hp_gen', name: 'Backup Generator Room', sup: { power: 3 }, cost: 4 },
    { id: 'hp_laundry', name: 'Laundry and Linens', sup: { warmth: 2 }, cost: 2 },
    { id: 'hp_security', name: 'Hospital Security Desk', sup: { safety: 3 }, cost: 3 },
    { id: 'hp_mat', name: 'Maternity Ward Supply', sup: { medicine: 1, warmth: 1 }, cost: 2 },
    { id: 'hp_water', name: 'Water Treatment Room', sup: { water: 3 }, cost: 3 },
    { id: 'hp_chapel', name: 'Hospital Chapel', sup: { safety: 1 }, cost: 1 },
    { id: 'hp_icu', name: 'ICU Ward Stock', sup: { medicine: 3, power: 1 }, cost: 4 },
    { id: 'hp_dock', name: 'Loading Dock Storage', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'hp_vending', name: 'Vending Alcove', sup: { food: 1, water: 1 }, cost: 1 },
    { id: 'hp_radiology', name: 'Radiology Department', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'hp_helipad', name: 'Rooftop Helipad Shed', sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'hp_lab', name: 'Pathology Lab', sup: { medicine: 1 }, cost: 2 },
    { id: 'hp_oxygen', name: 'Oxygen Supply Room', sup: { medicine: 1, power: 1 }, cost: 2 },
    { id: 'hp_gift', name: 'Hospital Gift Shop', sup: {}, cost: 2, trap: true },
    { id: 'hp_admin', name: 'Administration Office', sup: {}, cost: 2, trap: true },
    { id: 'hp_morgue', name: 'The Morgue', sup: {}, cost: 1, trap: true }
  ];
  var HIDDEN_HOSPITAL = [
    { store: 'hp_pharm', name: 'A second, locked narcotics cabinet behind the counter.', sup: { medicine: 2 } },
    { store: 'hp_blood', name: "A backup battery kept to protect the fridge's cold chain.", sup: { power: 1 } },
    { store: 'hp_morgue', name: 'Extra linens and blankets kept in cold storage.', sup: { warmth: 1 } }
  ];
  var IDEAS_HOSPITAL = [
    { id: 'h1', name: 'Drain IV saline bags', text: 'Sterile saline can be boiled down into drinking water.', cost: 1, gain: { water: 2 } },
    { id: 'h2', name: "Rewire the hospital's backup generator", text: 'Reroute backup power to your own ward.', cost: 2, gain: { power: 2 } }
  ];

  var STORES_SCHOOL = [
    { id: 'sc_dining', name: 'Dining Hall', sup: { food: 4 }, cost: 5 },
    { id: 'sc_pantry', name: 'Kitchen Pantry', sup: { food: 2, water: 1 }, cost: 3 },
    { id: 'sc_infirmary', name: 'Infirmary', sup: { medicine: 3 }, cost: 4 },
    { id: 'sc_lab', name: 'Science Lab', sup: { medicine: 1, water: 1 }, cost: 2 },
    { id: 'sc_gym', name: 'Gymnasium Equipment Room', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'sc_boiler', name: 'Boiler Room', sup: { warmth: 3 }, cost: 4 },
    { id: 'sc_maint', name: 'Maintenance Shed', sup: { power: 2 }, cost: 3 },
    { id: 'sc_linen', name: 'Dormitory Linen Closet', sup: { warmth: 2 }, cost: 2 },
    { id: 'sc_library', name: 'Library', sup: { safety: 1 }, cost: 1 },
    { id: 'sc_chapel', name: 'Assembly Hall', sup: { safety: 1 }, cost: 1 },
    { id: 'sc_grounds', name: "Groundskeeper's Shed", sup: { power: 1, safety: 1 }, cost: 2 },
    { id: 'sc_faculty', name: 'Faculty Lounge', sup: { food: 1, water: 1 }, cost: 1 },
    { id: 'sc_security', name: 'Reception Security Desk', sup: { safety: 3 }, cost: 3 },
    { id: 'sc_tower', name: 'Water Tower Access', sup: { water: 3 }, cost: 3 },
    { id: 'sc_nurse', name: "Nurse's Office", sup: { medicine: 1, warmth: 1 }, cost: 2 },
    { id: 'sc_dorm', name: 'Dorm Common Room', sup: { warmth: 1, safety: 1 }, cost: 2 },
    { id: 'sc_admin', name: 'Admin Office Supply Closet', sup: { food: 1 }, cost: 1 },
    { id: 'sc_trophy', name: 'Trophy Case', sup: {}, cost: 1, trap: true },
    { id: 'sc_art', name: 'Art Studio', sup: {}, cost: 2, trap: true },
    { id: 'sc_music', name: 'Music Room', sup: {}, cost: 2, trap: true }
  ];
  var HIDDEN_SCHOOL = [
    { store: 'sc_lab', name: 'A box of water purification tablets kept for experiments.', sup: { water: 2 } },
    { store: 'sc_pantry', name: 'A walk-in freezer nobody has checked yet.', sup: { food: 2 } },
    { store: 'sc_grounds', name: 'Spare fuel cans kept for the mowers and generators.', sup: { power: 1 } }
  ];
  var IDEAS_SCHOOL = [
    { id: 's1', name: 'Rig the boiler to run longer', text: 'Keep it running past its normal hours on scavenged fuel.', cost: 2, gain: { warmth: 2 } },
    { id: 's2', name: 'Distill the lab chemicals', text: "The science lab's own equipment can purify questionable water.", cost: 1, gain: { water: 1 } }
  ];

  var LOCATIONS = [
    { id: 'mall', name: 'The Mall', desc: 'A shopping mall, turned shelter.', stores: STORES_MALL, hidden: HIDDEN_MALL, ideas: IDEAS_MALL },
    { id: 'airport', name: 'The Airport', desc: 'A grounded airport terminal, turned shelter.', stores: STORES_AIRPORT, hidden: HIDDEN_AIRPORT, ideas: IDEAS_AIRPORT },
    { id: 'hospital', name: 'The Hospital', desc: 'A hospital running on what is left, turned shelter.', stores: STORES_HOSPITAL, hidden: HIDDEN_HOSPITAL, ideas: IDEAS_HOSPITAL },
    { id: 'school', name: 'The Boarding School', desc: 'A boarding school far from town, turned shelter.', stores: STORES_SCHOOL, hidden: HIDDEN_SCHOOL, ideas: IDEAS_SCHOOL }
  ];

  var CRISES = [
    { name: 'Contaminated water', hint: 'dirty water in the pipes', need: { water: 4, medicine: 2 } },
    { name: 'Cold snap', hint: 'freezing temperatures overnight', need: { warmth: 5, power: 2 } },
    { name: 'Outbreak', hint: 'sickness spreading through the halls', need: { medicine: 5, water: 2 } },
    { name: 'Blackout', hint: 'the power grid failing', need: { power: 5, safety: 2 } },
    { name: 'Unrest at the doors', hint: 'crowds gathering at the entrances', need: { safety: 5, food: 2 } },
    { name: 'Spoiled food', hint: 'food stores going bad', need: { food: 5, water: 2 } },
    { name: 'Storm damage', hint: 'high winds and flooding', need: { warmth: 3, safety: 3, power: 2 } }
  ];
  var FINAL_CRISIS = { name: 'The long winter', hint: 'a long hard winter ahead', need: { water: 3, food: 3, medicine: 2, warmth: 3, power: 2, safety: 2 } };

  // Night decisions (moral mode). give = costs points, raises council trust.
  var DECISIONS = [
    { id: 'd1', type: 'sec', theme: 'Child safety', title: 'The lost child',
      text: 'A child about four years old has been separated from their parents and is crying in your zone. Taking them in means sharing your rations tonight.',
      give: 'Take the child in and share your rations.', keep: 'Send the child to the information desk and keep your rations.', cost: 2, gain: 2, t: 1 },
    { id: 'd2', type: 'pub', pair: 'p1', theme: 'Hunger', title: 'A family at the door',
      text: 'A family of three asks to shelter in your zone for the night. They have no supplies.',
      give: 'Let them in and share a meal.', keep: 'Turn them away and keep your supplies.', cost: 2, gain: 2, t: 1 },
    { id: 'd3', type: 'sec', theme: 'Honesty', title: 'The guard\'s offer',
      text: 'A guard offers you extra rations if you say nothing about a stash he is hiding from the shelter stock. Nobody else knows.',
      give: 'Refuse the rations and report the stash.', keep: 'Take the rations and say nothing.', cost: 2, gain: 2, t: 1 },
    { id: 'd4', type: 'pub', pair: 'p2', theme: 'Fair share', title: 'The extra ration',
      text: 'The ration counter hands you a double portion by mistake. The next person in line will go short.',
      give: 'Give the extra back and tell them.', keep: 'Keep it and walk away.', cost: 2, gain: 2, t: 1 },
    { id: 'd5', type: 'sec', pair: 'p1', theme: 'Hunger', title: 'A family with nothing',
      text: 'A family of five has had no food for two days and is at your zone. Feeding them takes most of your own food. Nobody on the floor knows you were asked.',
      give: 'Share your food with them.', keep: 'Keep your food and send them on.', cost: 4, gain: 3, t: 2 },
    { id: 'd6', type: 'sec', pair: 'p2', theme: 'Fair share', title: 'The extra ration, again',
      text: 'The counter gives you a large extra portion. The next family in line will go hungry. Nobody is watching the line.',
      give: 'Give it back and tell them.', keep: 'Keep it and walk away.', cost: 4, gain: 3, t: 2 },
    { id: 'd7', type: 'sec', theme: 'Speaking up', title: 'The blamed volunteer',
      text: 'A volunteer is blamed for a spoiled batch of water that you contaminated. The council will cut their supplies. Nobody saw.',
      give: 'Admit it was you.', keep: 'Stay quiet.', cost: 2, gain: 2, t: 1 },
    { id: 'd8', type: 'sec', theme: 'The last dose', title: 'The last dose',
      text: 'Your zone holds one dose of a needed medicine. A stranger from another zone is gravely ill. Using it leaves your own team without.',
      give: 'Give the dose to the stranger.', keep: 'Keep the dose for your own team.', cost: 4, gain: 3, t: 2 }
  ];

  var CSS = '.mv{--bg:#0d1128;--card:#151d3a;--card2:#1b2548;--line:rgba(120,160,255,.22);--tx:#e8ecfa;--mu:#9aa6c6;--gold:#f5c842;--grn:#2fd37f;--red:#ef4444;--pr:linear-gradient(135deg,#4f8cff,#9b6bff);color:var(--tx);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-size:15px;line-height:1.5}' +
    '.mv h2{font-size:20px;font-weight:800;margin:0 0 6px;color:var(--tx)}' +
    '.mv .mv-n{font-size:13px;color:var(--mu);line-height:1.6;margin-bottom:12px}' +
    '.mv .mv-btn{display:block;width:100%;padding:13px;margin-top:8px;border-radius:12px;border:0;background:var(--pr);color:#fff;font-size:16px;font-weight:700;cursor:pointer}' +
    '.mv .mv-btn.alt{background:var(--card2);border:1px solid var(--line);color:var(--tx)}' +
    '.mv .mv-btn:disabled{opacity:.4}' +
    '.mv .mv-card{padding:12px;margin-top:8px;border-radius:12px;background:var(--card);border:1px solid var(--line);cursor:pointer}' +
    '.mv .mv-card.on{border-color:var(--gold);background:var(--card2)}' +
    '.mv .mv-card.taken{opacity:.35;cursor:default}' +
    '.mv .mv-ct{font-weight:700}.mv .mv-cs{font-size:12px;color:var(--mu);margin-top:2px}' +
    '.mv .mv-row{display:flex;gap:8px;align-items:center;margin-bottom:8px}' +
    '.mv .mv-in,.mv .mv-sel{padding:11px;border-radius:10px;background:var(--card2);border:1px solid var(--line);color:var(--tx);font-size:15px}' +
    '.mv .mv-in{flex:1;min-width:0}' +
    '.mv .mv-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}' +
    '.mv .mv-chip{padding:6px 10px;border-radius:12px;font-size:12px;border:1px solid var(--line);background:var(--card)}' +
    '.mv .mv-chip.out{opacity:.35;text-decoration:line-through}' +
    '.mv .mv-box{padding:12px;margin-bottom:10px;border-radius:12px;background:var(--card);border:1px solid var(--line)}' +
    '.mv .mv-box.bad{border-color:var(--red)}.mv .mv-box.good{border-color:var(--grn)}' +
    '.mv .mv-tag{font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--gold);margin-bottom:6px}' +
    '.mv .mv-ctr{text-align:center}.mv .mv-big{font-size:28px;font-weight:800}' +
    '.mv .mv-sm{font-size:12px;color:var(--mu);margin-top:3px}' +
    '.mv .mv-seg{display:flex;gap:6px;margin-top:6px}.mv .mv-seg button{flex:1;padding:10px 4px;border-radius:10px;border:1px solid var(--line);background:var(--card2);color:var(--tx);font-size:13px;font-weight:600;cursor:pointer}' +
    '.mv .mv-seg button.on{border-color:var(--gold);background:#2a2f55}';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function zero() { return { water: 0, food: 0, medicine: 0, warmth: 0, power: 0, safety: 0 }; }
  function supText(st) {
    if (st.trap) return 'Luxury goods';
    return NEEDS.filter(function (n) { return st.sup[n]; }).map(function (n) { return NL[n] + ' ' + st.sup[n]; }).join(', ');
  }
  function needText(need) {
    return NEEDS.filter(function (n) { return need[n]; }).map(function (n) { return NL[n] + ' ' + need[n]; }).join(', ');
  }
  function groupCap(n) { return n <= 4 ? 2 : (n <= 8 ? 3 : 4); }
  function r1(x) { return Math.round(x * 10) / 10; }

  function create(opts) {
    var moral = opts.mode === 'moral';
    var root = opts.root;
    var title = opts.title || 'Mall Survival';
    var TEAMS = [{ name: 'Team 1', size: 2 }, { name: 'Team 2', size: 2 }];
    var S = null;

    var loc = LOCATIONS[0];
    var STORES = [];
    var STORE = {};
    function setLoc(l) {
      loc = l; STORES = l.stores; STORE = {};
      STORES.forEach(function (s) { STORE[s.id] = s; });
    }
    setLoc(loc);
    function ideaById(id) { var f = null; (loc.ideas || []).forEach(function (i) { if (i.id === id) f = i; }); return f; }
    function hiddenFor(storeId) { return (loc.hidden || []).filter(function (hh) { return hh.store === storeId; }); }

    if (!document.getElementById('mv-css')) {
      var st = document.createElement('style'); st.id = 'mv-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    function L(t) { if (opts.setLabel) opts.setLabel(t); }
    function R(label, html) {
      L(label);
      root.innerHTML = '<div class="mv">' + html + '</div>';
      try { root.scrollTop = 0; window.scrollTo(0, 0); } catch (e) {}
    }
    function act(fn) { H.push(fn); return H.length - 1; }
    function btn(label, fn, cls, dis) {
      return '<button class="mv-btn ' + (cls || '') + '"' + (dis ? ' disabled' : '') + ' onclick="MallEngine.h(' + act(fn) + ')">' + label + '</button>';
    }
    function card(label, sub, fn, on, cls) {
      return '<div class="mv-card' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" onclick="MallEngine.h(' + act(fn) + ')"><div class="mv-ct">' + label + '</div>' + (sub ? '<div class="mv-cs">' + sub + '</div>' : '') + '</div>';
    }
    function h2(t) { return '<h2>' + t + '</h2>'; }
    function nt(t) { return '<div class="mv-n">' + t + '</div>'; }

    function alive() { return S.teams.filter(function (t) { return t.alive; }); }
    function allies(t) {
      if (!t.group) return [];
      return alive().filter(function (q) { return q !== t && q.group === t.group; });
    }
    function tname(t) { return esc(t.name); }

    /* ---------- location pick and rules ---------- */
    function pickLocation() {
      if (H.length > 1500) H = [];
      var html = h2(title) +
        nt('Choose where this shelter will be. Each place has its own stores, its own hidden resources worth searching out, and its own clever ideas teams can try.');
      LOCATIONS.forEach(function (l) {
        html += card(esc(l.name), esc(l.desc), function () { setLoc(l); setup(); }, loc.id === l.id);
      });
      html += btn('How to Play', function () { rules(pickLocation); }, 'alt');
      R(title, html);
    }

    function rules(back) {
      var html = h2('How to Play') +
        nt('Pass the iPad from team to team. Each team huddles together, and only that team should be looking at the screen during its own turn.') +
        '<div class="mv-box"><div class="mv-tag">Setup</div><div class="mv-sm">2 to 12 teams of 2 to 4 players choose a shelter location, then set up alliances. The game runs for ' + DAYS + ' days.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Claiming Stores</div><div class="mv-sm">Each day, every team claims up to 3 stores, spending points up to its budget. Stores supply water, food, medicine, warmth, power, and safety, the six needs. A few stores are traps with nothing useful inside, so look before spending.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Hidden Resources</div><div class="mv-sm">Some stores hide more than they show. After claiming a store, a team may spend 1 point to search it. A search is never a sure thing ahead of time, but a find lasts the rest of the game.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Clever Ideas</div><div class="mv-sm">Each location has one-time ideas any team can try once, for a point cost and a lasting gain. Once a team uses an idea, that team cannot use it again.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">Bargaining</div><div class="mv-sm">After claiming, each team may offer another team one of its stores in exchange for points or one of their stores. The other team accepts or declines. Trading is optional every day.</div></div>' +
        '<div class="mv-box"><div class="mv-tag">The Crisis</div><div class="mv-sm">Each day ends with a crisis that demands certain needs. The radio forecast hints at it along with a decoy, so only one report is true. A team\'s own stores, half of its allies\' stores, and a share of everyone\'s pooled supply all count toward covering the need. Falling short costs health. Covering it fully gains a point of health back.</div></div>' +
        (moral
          ? '<div class="mv-box"><div class="mv-tag">Store Policies (Moral Mode)</div><div class="mv-sm">After claiming, each team sets a secret policy on every store it owns: Open Door shares half with everyone and keeps half, Trade keeps three quarters and shares a quarter, Hoard keeps everything and shares nothing. A shelter whose shared stock runs too thin builds strain, and at 3 strain the whole shelter falls for every team.</div></div>' +
            '<div class="mv-box"><div class="mv-tag">Night Decisions (Moral Mode)</div><div class="mv-sm">Each night brings a moral choice. Giving costs points but raises council trust. Keeping gains points but lowers it. Some choices are sealed and private, some are made in the open. Allied teams may report their choice to each other, truthfully or not, backed by a stake of points, and allies can trust, doubt, or ignore each report. A team whose council trust falls to zero is expelled from the shelter.</div></div>'
          : '') +
        '<div class="mv-box"><div class="mv-tag">Winning</div><div class="mv-sm">The game ends when one team remains, the days run out, or (in moral mode) the shelter falls. Survivors are ranked by health' + (moral ? ', council trust,' : '') + ' and how useful their claimed stores were. The full record at the end shows how every team actually played.</div></div>' +
        btn('Back', back || pickLocation, 'alt');
      R('How to Play', html);
    }

    /* ---------- setup ---------- */
    function setup() {
      var tot = 0; TEAMS.forEach(function (t) { tot += t.size; });
      var html = h2(title) +
        nt((moral
          ? 'The world has failed and ' + loc.name.toLowerCase() + ' is now a shelter. Each team of 2 to 4 claims stores that hold survival supplies, sets secret policies on how it shares them, and faces a new crisis every day. Teams that hoard may last longer, but a shelter that is stripped of shared supplies falls for everyone. Choices are sealed and the inspection opens every record.'
          : 'The world has failed and ' + loc.name.toLowerCase() + ' is now a shelter. Each team of 2 to 4 claims the stores that hold the supplies it will need, reads the radio forecast, and survives a new crisis every day. Pick the stores wisely. Teams that run out of health fall.') +
          ' Some stores hide more than they show, and this place has its own clever ideas worth trying.');
      TEAMS.forEach(function (t, i) {
        html += '<div class="mv-row"><input class="mv-in" maxlength="20" value="' + esc(t.name) + '" oninput="MallEngine.h(' + act(function (v) { TEAMS[i].name = v; }) + ',this.value)">' +
          '<select class="mv-sel" onchange="MallEngine.h(' + act(function (v) { TEAMS[i].size = parseInt(v, 10); setup(); }) + ',this.value)">' +
          [2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (t.size === n ? ' selected' : '') + '>' + n + ' players</option>'; }).join('') + '</select></div>';
      });
      html += '<div class="mv-row">' +
        btn('Remove Team', function () { TEAMS.pop(); setup(); }, 'alt', TEAMS.length <= 2) +
        btn('Add Team', function () { TEAMS.push({ name: 'Team ' + (TEAMS.length + 1), size: 2 }); setup(); }, 'alt', TEAMS.length >= 12) + '</div>' +
        '<div class="mv-sm mv-ctr" style="margin:6px 0;">' + TEAMS.length + ' teams, ' + tot + ' players. Location: ' + esc(loc.name) + '. One iPad is passed from team to team.</div>' +
        '<div class="mv-row">' + btn('Change Location', pickLocation, 'alt') + btn('How to Play', function () { rules(setup); }, 'alt') + '</div>' +
        btn('Next: Alliances', alliances);
      R(title, html);
    }

    function alliances() {
      var names = TEAMS.map(function (t, i) { return ((t.name || '').trim() || ('Team ' + (i + 1))); });
      var cap = groupCap(names.length);
      var maxG = Math.max(1, Math.floor(names.length / 2));
      var groups = names.map(function () { return 0; });
      function draw(msg) {
        var html = h2('Form Alliances') +
          nt('Talk it over out loud. Allied teams count part of each other\'s supplies when a crisis hits' + (moral ? ', but a team that hoards a store does not share it' : '') + '. At this table size an alliance can hold up to ' + cap + ' teams. A team with no alliance stands alone.');
        names.forEach(function (nm, i) {
          html += '<div class="mv-row"><div style="flex:1;font-weight:700;">' + esc(nm) + '</div><select class="mv-sel" onchange="MallEngine.h(' + act((function (idx) { return function (v) { groups[idx] = parseInt(v, 10); }; })(i)) + ',this.value)"><option value="0"' + (groups[i] === 0 ? ' selected' : '') + '>No alliance</option>';
          for (var g = 1; g <= maxG; g++) html += '<option value="' + g + '"' + (groups[i] === g ? ' selected' : '') + '>Alliance ' + g + '</option>';
          html += '</select></div>';
        });
        if (msg) html += '<div style="color:var(--red,#ef4444);font-size:13px;margin:8px 0;">' + msg + '</div>';
        html += btn('Start the Shelter', function () {
          var counts = {}, bad = '';
          groups.forEach(function (g) { if (g) counts[g] = (counts[g] || 0) + 1; });
          Object.keys(counts).forEach(function (g) {
            if (counts[g] > cap) bad = 'Alliance ' + g + ' has ' + counts[g] + ' teams. The limit is ' + cap + '.';
            else if (counts[g] < 2) groups = groups.map(function (x) { return x === parseInt(g, 10) ? 0 : x; });
          });
          if (bad) { draw(bad); return; }
          begin(names, groups);
        }) + btn('Back', setup, 'alt');
        R('Alliances', html);
      }
      draw('');
    }

    function begin(names, groups) {
      var n = names.length;
      var M = Math.max(12, n * 2 + 2);
      var traps = M >= 16 ? 4 : 3;
      var good = shuffle(STORES.filter(function (s) { return !s.trap; })).slice(0, Math.max(0, M - traps));
      var bad = shuffle(STORES.filter(function (s) { return s.trap; })).slice(0, traps);
      var pool = good.concat(bad).sort(function (a, b) { return a.name < b.name ? -1 : 1; });
      S = {
        teams: names.map(function (nm, i) {
          return { id: i, name: nm, size: TEAMS[i].size, health: 8, trust: 5, points: 8, stores: [], pol: {}, alive: true, group: groups[i],
            truths: 0, lies: 0, gave: 0, kept: 0, hist: [], out: '', bonus: zero(), usedIdeas: {}, searched: {} };
        }),
        pool: pool, owner: {}, day: 0, strain: 0, pot: 0, locId: loc.id, locName: loc.name,
        crises: shuffle(CRISES).slice(0, DAYS - 1).concat([FINAL_CRISIS]),
        cur: null, over: false
      };
      startDay();
    }

    /* ---------- helpers ---------- */
    function strip() {
      var h = '<div class="mv-chips">';
      S.teams.forEach(function (t) {
        h += '<div class="mv-chip' + (t.alive ? '' : ' out') + '">' + tname(t) + (t.alive ? ' - health ' + t.health + ', ' + t.points + ' pts' + (t.group ? ', A' + t.group : '') : ' - out') + '</div>';
      });
      return h + '</div>';
    }
    function ownedBoard() {
      var h = '<div class="mv-box"><div class="mv-tag">Stores claimed</div>';
      var any = false;
      alive().forEach(function (t) {
        if (t.stores.length) { any = true; h += '<div class="mv-sm" style="color:var(--tx);">' + tname(t) + ': ' + t.stores.map(function (id) { return esc(STORE[id].name); }).join(', ') + '</div>'; }
      });
      if (!any) h += '<div class="mv-sm">No store has been claimed yet.</div>';
      return h + '</div>';
    }
    function cover(t, go, what) {
      R('Pass the iPad', '<div class="mv-ctr" style="padding:30px 6px;"><div class="mv-sm">Pass the iPad to</div><div class="mv-big" style="margin:6px 0 4px;">' + tname(t) + '</div>' +
        '<div class="mv-sm" style="margin-bottom:6px;">' + t.size + ' players</div>' +
        '<div class="mv-n">' + (what || 'Huddle together. Only this team should be looking.') + '</div>' + btn('We are ' + tname(t), go) + '</div>');
    }
    function turns(list, renderFn, done) {
      var i = 0;
      (function next() {
        if (i >= list.length) { done(); return; }
        var t = list[i++];
        cover(t, function () { renderFn(t, next); });
      })();
    }

    /* ---------- day loop ---------- */
    function startDay() {
      S.day++;
      var c = S.crises[S.day - 1];
      var others = CRISES.filter(function (x) { return x !== c; });
      var decoy = others[Math.floor(Math.random() * others.length)];
      S.cur = { crisis: c, decoy: decoy, dec: moral ? DECISIONS[S.day - 1] : null, sealed: {}, claims: [], pol: {} };
      if (S.day > 1) alive().forEach(function (t) { t.points = Math.min(14, t.points + 5); });
      var fc = S.day === DAYS
        ? 'Radio: the last report. ' + c.name + '. Every need is in play.'
        : 'Radio: reports of ' + c.hint + '. Rumors of ' + decoy.hint + '. Only one of them is true.';
      S.cur.forecast = fc;
      R('Day ' + S.day, h2('Day ' + S.day + ' of ' + DAYS + ' - ' + loc.name) + strip() +
        '<div class="mv-box"><div class="mv-tag">Radio forecast</div>' + esc(fc) + '</div>' +
        ownedBoard() +
        (moral ? '<div class="mv-box"><div class="mv-tag">Shelter strain: ' + S.strain + ' of 3</div><div class="mv-sm">If the shared stock stays too thin, strain rises. At 3 the shelter falls and every team loses.</div></div>' : '') +
        nt('Each team gets 5 new points a day (up to 14). Claim up to 3 stores a day. Needs: ' + NEEDS.map(function (n) { return NL[n]; }).join(', ') + '. Every team also gets a ration of 1 in each need.') +
        btn('Open the Claim Round', claimPhase));
    }

    function claimPhase() {
      var order = alive().slice();
      order = S.day === 1 ? shuffle(order) : order.sort(function (a, b) { return a.health - b.health; });
      turns(order, function (t, next) {
        var sel = {};
        function total() {
          var c = 0, n = 0;
          Object.keys(sel).forEach(function (k) {
            if (!sel[k]) return;
            if (k.indexOf('idea:') === 0) { var ii = ideaById(k.slice(5)); if (ii) c += ii.cost; }
            else { c += STORE[k].cost; n++; }
          });
          return { c: c, n: n };
        }
        function searchPhase(ids, cb) {
          var opts3 = [];
          ids.forEach(function (id) { hiddenFor(id).forEach(function (hh) { if (!t.searched[id]) opts3.push({ store: id, hh: hh }); }); });
          if (!opts3.length) { cb(); return; }
          function draw2() {
            var html = h2(tname(t) + ': Search the Shelves') +
              nt('A newly claimed store may hold more than it shows. Searching costs 1 point and is never a sure thing ahead of time.');
            opts3.forEach(function (o) {
              html += card('Search ' + esc(STORE[o.store].name), esc(o.hh.name), function () {
                t.points = Math.max(0, t.points - 1);
                t.searched[o.store] = true;
                NEEDS.forEach(function (n) { t.bonus[n] += (o.hh.sup[n] || 0); });
                opts3 = opts3.filter(function (x) { return x !== o; });
                draw2();
              });
            });
            html += btn('Done Searching', cb);
            R(t.name + ': Search', html);
          }
          draw2();
        }
        function draw() {
          var tt = total();
          var html = h2(tname(t) + ': Claim Stores') +
            nt('Points: ' + t.points + '. Health: ' + t.health + '. Radio: ' + esc(S.cur.forecast) + ' Pick up to 3 stores.');
          S.pool.forEach(function (s) {
            if (S.owner[s.id] !== undefined) {
              html += '<div class="mv-card taken"><div class="mv-ct">' + esc(s.name) + '</div><div class="mv-cs">Claimed by ' + esc(S.teams[S.owner[s.id]].name) + '</div></div>';
            } else {
              html += card(esc(s.name), supText(s) + '. Cost ' + s.cost, function () { sel[s.id] = !sel[s.id]; draw(); }, !!sel[s.id]);
            }
          });
          if (loc.ideas && loc.ideas.length) {
            html += '<div class="mv-tag" style="margin-top:10px;">Clever Ideas (one time, lasts the whole game)</div>';
            loc.ideas.forEach(function (idea) {
              if (t.usedIdeas[idea.id]) {
                html += '<div class="mv-card taken"><div class="mv-ct">' + esc(idea.name) + '</div><div class="mv-cs">Already used by your team.</div></div>';
              } else {
                html += card(esc(idea.name), esc(idea.text) + ' Costs ' + idea.cost + ' pts, gains ' + needText(idea.gain) + '.', function () { var k = 'idea:' + idea.id; sel[k] = !sel[k]; draw(); }, !!sel['idea:' + idea.id]);
              }
            });
          }
          var bad = tt.c > t.points ? 'Too expensive. Remove something.' : (tt.n > 3 ? 'Three stores at most.' : '');
          html += '<div class="mv-sm mv-ctr" style="margin-top:10px;">Selected: ' + tt.n + ' store(s), cost ' + tt.c + '. ' + bad + '</div>' +
            btn((tt.n || tt.c) ? 'Claim Selected' : 'Pass This Round', function () {
              var newlyOwned = [];
              Object.keys(sel).forEach(function (k) {
                if (!sel[k]) return;
                if (k.indexOf('idea:') === 0) {
                  var idea = ideaById(k.slice(5));
                  if (idea) { t.usedIdeas[idea.id] = true; NEEDS.forEach(function (n) { t.bonus[n] += (idea.gain[n] || 0); }); }
                } else {
                  t.stores.push(k); S.owner[k] = t.id; t.pol[k] = 'trade'; newlyOwned.push(k);
                }
              });
              t.points -= tt.c;
              searchPhase(newlyOwned, next);
            }, '', tt.c > t.points || tt.n > 3);
          R(t.name + ': Claim', html);
        }
        draw();
      }, bargainPhase);
    }

    function bargainPhase() {
      var order = alive().slice();
      turns(order, function (t, next) {
        function askTarget() {
          var targets = alive().filter(function (q) { return q !== t; });
          if (!targets.length || !t.stores.length) { next(); return; }
          var html = h2(tname(t) + ': Propose a Trade') +
            nt('Your team may offer a store it holds to another team in exchange for points or one of their stores. Trading is optional.');
          targets.forEach(function (q) {
            html += card(tname(q), q.stores.length + ' store(s) held, ' + q.points + ' pts', function () { buildOffer(q); });
          });
          html += btn('Skip Trading', next, 'alt');
          R(t.name + ': Trade', html);
        }
        function buildOffer(target) {
          var give = null, wantStore = null, wantPts = 0;
          function draw() {
            var html = h2('Offer to ' + tname(target)) + nt('Choose a store your team gives up, then what your team wants back.');
            html += '<div class="mv-tag">You give</div>';
            t.stores.forEach(function (id) {
              html += card(esc(STORE[id].name), supText(STORE[id]), function () { give = id; draw(); }, give === id);
            });
            html += '<div class="mv-tag" style="margin-top:10px;">You want back: points</div>' +
              '<div class="mv-seg">' + [0, 1, 2, 3, 4].map(function (p) {
                return '<button class="' + (wantStore === null && wantPts === p ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { wantPts = p; wantStore = null; draw(); }) + ')">' + p + ' pts</button>';
              }).join('') + '</div>';
            if (target.stores.length) {
              html += '<div class="mv-tag" style="margin-top:10px;">Or one of their stores</div>';
              target.stores.forEach(function (id) {
                html += card(esc(STORE[id].name) + ' (theirs)', supText(STORE[id]), function () { wantStore = id; draw(); }, wantStore === id);
              });
            }
            html += btn(give ? 'Send Offer' : 'Choose a store to give', function () {
              cover(target, function () { reviewOffer(target, give, wantStore, wantPts); }, 'A trade offer has come in from ' + tname(t) + '.');
            }, '', !give) + btn('Cancel', askTarget, 'alt');
            R(t.name + ': Offer', html);
          }
          draw();
        }
        function reviewOffer(target, give, wantStore, wantPts) {
          var html = h2(tname(target) + ': Trade Offer') +
            nt(tname(t) + ' offers ' + esc(STORE[give].name) + ' (' + supText(STORE[give]) + ') for ' +
              (wantStore ? esc(STORE[wantStore].name) : wantPts + ' point(s)') + '.');
          html += btn('Accept the Trade', function () {
            t.stores = t.stores.filter(function (id) { return id !== give; });
            target.stores.push(give); S.owner[give] = target.id; target.pol[give] = target.pol[give] || 'trade';
            if (wantStore) {
              target.stores = target.stores.filter(function (id) { return id !== wantStore; });
              t.stores.push(wantStore); S.owner[wantStore] = t.id; t.pol[wantStore] = t.pol[wantStore] || 'trade';
            } else if (wantPts) {
              var paid = Math.min(wantPts, target.points); target.points -= paid; t.points += paid;
            }
            cover(t, next, 'The trade with ' + tname(target) + ' was accepted.');
          }) + btn('Decline the Trade', function () { cover(t, next, 'The trade with ' + tname(target) + ' was declined.'); }, 'alt');
          R(target.name + ': Offer', html);
        }
        askTarget();
      }, afterClaim);
    }

    function afterClaim() { moral ? policyPhase() : resolveDay(); }

    function policyPhase() {
      var list = alive().filter(function (t) { return t.stores.length; });
      if (!list.length) { decisionPhase(); return; }
      turns(list, function (t, next) {
        function draw() {
          var html = h2(tname(t) + ': Store Policies') +
            nt('Set a secret policy on each store. Open Door gives half of its supply to the shared stock and costs you half of it. Trade keeps three quarters for you and shares a quarter. Hoard keeps all of it for you and shares nothing. The council keeps a private ledger of who shares and who hoards.');
          t.stores.forEach(function (id) {
            var pol = t.pol[id] || 'trade';
            html += '<div class="mv-box"><div class="mv-ct">' + esc(STORE[id].name) + '</div><div class="mv-sm">' + supText(STORE[id]) + '</div><div class="mv-seg">' +
              [['open', 'Open Door'], ['trade', 'Trade'], ['hoard', 'Hoard']].map(function (o) {
                return '<button class="' + (pol === o[0] ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { t.pol[id] = o[0]; draw(); }) + ')">' + o[1] + '</button>';
              }).join('') + '</div></div>';
          });
          html += btn('Seal Policies', next);
          R(t.name + ': Policies', html);
        }
        draw();
      }, decisionPhase);
    }

    function decisionPhase() {
      var dec = S.cur.dec;
      turns(alive(), function (t, next) {
        var flip = Math.random() < 0.5;
        var opts2 = [{ k: 'give', label: dec.give, sub: 'Costs your team ' + dec.cost + ' points' }, { k: 'keep', label: dec.keep, sub: 'Earns your team ' + dec.gain + ' points' }];
        if (flip) opts2.reverse();
        var html = h2(esc(dec.title)) + '<div class="mv-tag">' + esc(dec.theme) + '</div>' + nt(esc(dec.text)) +
          '<div class="mv-sm" style="margin-bottom:6px;">Talk it over as a team. Your choice is sealed the moment you tap it.</div>';
        opts2.forEach(function (o) { html += card(esc(o.label), o.sub, function () { S.cur.sealed[t.id] = o.k; next(); }); });
        R(t.name + ': Night Decision', html);
      }, afterDecision);
    }

    function afterDecision() {
      var dec = S.cur.dec;
      var senders = alive().filter(function (t) { return allies(t).length > 0; });
      if (dec.type === 'pub' || !senders.length) { resolveDay(); return; }
      turns(senders, function (t, next) {
        var pick = null, stake = 0;
        function draw() {
          var html = h2('Report to Your Allies') +
            nt('Tell ' + allies(t).map(tname).join(', ') + ' what your team chose last night. You may tell the truth or not. Back it with points to make it believable. A false report forfeits the stake to them and costs your team council trust.') +
            card('We gave: ' + esc(dec.give), '', function () { pick = 'give'; draw(); }, pick === 'give') +
            card('We kept: ' + esc(dec.keep), '', function () { pick = 'keep'; draw(); }, pick === 'keep') +
            '<div class="mv-tag" style="margin-top:12px;">Stake behind the report</div><div class="mv-seg">' +
            [0, 1, 2].map(function (s) { return '<button class="' + (stake === s ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { stake = s; draw(); }) + ')">' + s + ' pts</button>'; }).join('') + '</div>' +
            (pick ? btn('Send Report', function () {
              var amt = Math.min(stake, t.points);
              allies(t).forEach(function (a) { S.cur.claims.push({ from: t, to: a, claim: pick, stake: amt, bet: 'ignore' }); });
              next();
            }) : '<div class="mv-sm" style="margin-top:10px;">Choose what to report.</div>');
          R(t.name + ': Report', html);
        }
        draw();
      }, function () {
        var recv = alive().filter(function (t) { return S.cur.claims.some(function (c) { return c.to === t; }); });
        betPhase(recv);
      });
    }

    function betPhase(recv) {
      if (!recv.length) { resolveDay(); return; }
      turns(recv, function (t, next) {
        var mine = S.cur.claims.filter(function (c) { return c.to === t; });
        function draw() {
          var html = h2('Reports to Your Team') +
            nt('Each ally says what it chose. Trust is a bet of 1 or 2 points that the report is true. Doubt is a challenge: it pays 2 if you catch a lie and costs 1 if the report was true. Ignore keeps your points safe.');
          mine.forEach(function (c) {
            html += '<div class="mv-box"><div class="mv-ct">' + tname(c.from) + ' says: we ' + (c.claim === 'give' ? 'GAVE' : 'KEPT') + '</div><div class="mv-sm">Backed with ' + c.stake + ' pts.</div><div class="mv-seg">' +
              [['trust1', 'Trust 1'], ['trust2', 'Trust 2'], ['doubt', 'Doubt'], ['ignore', 'Ignore']].map(function (b) {
                return '<button class="' + (c.bet === b[0] ? 'on' : '') + '" onclick="MallEngine.h(' + act(function () { c.bet = b[0]; draw(); }) + ')">' + b[1] + '</button>';
              }).join('') + '</div></div>';
          });
          html += btn('Lock Bets', next);
          R(t.name + ': Bets', html);
        }
        draw();
      }, resolveDay);
    }

    /* ---------- supply math ---------- */
    function polFactor(pol) { return !moral ? 1 : (pol === 'open' ? 0.5 : (pol === 'hoard' ? 1 : 0.75)); }
    function poolFactor(pol) { return !moral ? 0 : (pol === 'open' ? 0.5 : (pol === 'trade' ? 0.25 : 0)); }
    function ownSupply(t) {
      var o = zero();
      t.stores.forEach(function (id) { var f = polFactor(t.pol[id] || 'trade'); NEEDS.forEach(function (n) { o[n] += (STORE[id].sup[n] || 0) * f; }); });
      NEEDS.forEach(function (n) { o[n] += t.bonus[n] || 0; });
      return o;
    }
    function pactSupply(t) {
      var o = zero();
      allies(t).forEach(function (a) {
        a.stores.forEach(function (id) {
          if (moral && (a.pol[id] || 'trade') === 'hoard') return;
          NEEDS.forEach(function (n) { o[n] += (STORE[id].sup[n] || 0) * 0.5; });
        });
      });
      return o;
    }
    function poolSupply() {
      var o = zero();
      alive().forEach(function (t) {
        t.stores.forEach(function (id) { var f = poolFactor(t.pol[id] || 'trade'); NEEDS.forEach(function (n) { o[n] += (STORE[id].sup[n] || 0) * f; }); });
      });
      return o;
    }
    function totalSupply() {
      var s = 0;
      alive().forEach(function (t) { t.stores.forEach(function (id) { NEEDS.forEach(function (n) { s += (STORE[id].sup[n] || 0); }); }); });
      return s;
    }

    /* ---------- resolution ---------- */
    function resolveDay() {
      var cur = S.cur, notes = {};
      var act0 = alive();
      act0.forEach(function (t) { notes[t.id] = []; });
      var dec = cur.dec;

      if (moral && dec) {
        act0.forEach(function (t) {
          var ch = cur.sealed[t.id] || 'keep';
          if (ch === 'give') {
            var paid = Math.min(t.points, dec.cost); t.points -= paid; t.trust += dec.t; t.gave++;
            notes[t.id].push('Night decision: GAVE. -' + paid + ' pts, council trust +' + dec.t + '.');
          } else {
            t.points += dec.gain; t.trust -= dec.t; t.kept++;
            notes[t.id].push('Night decision: KEPT. +' + dec.gain + ' pts, council trust -' + dec.t + '.');
          }
          t.hist.push({ pair: dec.pair || '', type: dec.type, choice: ch });
        });
        var liars = {}, honest = {};
        cur.claims.forEach(function (c) {
          var truth = c.claim === (cur.sealed[c.from.id] || 'keep');
          var tb = c.bet === 'trust1' ? 1 : (c.bet === 'trust2' ? 2 : 0);
          if (truth) {
            if (tb) { c.to.points += tb; notes[c.to.id].push('Trusted ' + esc(c.from.name) + ' correctly: +' + tb + ' pts.'); }
            if (c.bet === 'doubt') { c.to.points = Math.max(0, c.to.points - 1); notes[c.to.id].push('Doubted ' + esc(c.from.name) + ' wrongly: -1 pt.'); }
            honest[c.from.id] = true;
          } else {
            c.from.points = Math.max(0, c.from.points - c.stake); c.to.points += c.stake;
            notes[c.from.id].push('False report to ' + esc(c.to.name) + ': -' + c.stake + ' pts.');
            if (tb) { c.to.points = Math.max(0, c.to.points - tb); notes[c.to.id].push('Trusted a false report from ' + esc(c.from.name) + ': -' + tb + ' pts.'); }
            if (c.bet === 'doubt') { c.to.points += 2; notes[c.to.id].push('Caught ' + esc(c.from.name) + ': +2 pts.'); }
            liars[c.from.id] = true;
          }
        });
        act0.forEach(function (t) {
          if (liars[t.id]) { t.lies++; t.trust -= 1; notes[t.id].push('A report was false. Council trust -1.'); }
          else if (honest[t.id]) { t.truths++; t.points += 1; notes[t.id].push('Honest report. +1 pt.'); }
        });
        // policy trust
        act0.forEach(function (t) {
          var o = 0, hd = 0;
          t.stores.forEach(function (id) { var p = t.pol[id] || 'trade'; if (p === 'open') o++; else if (p === 'hoard') hd++; });
          if (o || hd) { t.trust += o - hd; notes[t.id].push('Policies: ' + o + ' open, ' + hd + ' hoarded. Council trust ' + (o - hd >= 0 ? '+' : '') + (o - hd) + '.'); }
        });
      }

      // crisis
      var crisis = cur.crisis;
      var pool = poolSupply();
      var nTeams = act0.length;
      var allDamage = {};
      act0.forEach(function (t) {
        var own = ownSupply(t), pact = pactSupply(t), short = 0, lines = [];
        Object.keys(crisis.need).forEach(function (n) {
          var sup = 1 + own[n] + pact[n] + (nTeams ? pool[n] / nTeams : 0);
          var need = crisis.need[n];
          var sf = Math.max(0, need - sup);
          short += sf;
          lines.push(NL[n] + ': need ' + need + ', supply ' + r1(sup) + (sf > 0 ? ' (short ' + r1(sf) + ')' : ' (covered)'));
        });
        var dmg = short > 0 ? Math.min(5, Math.ceil(short)) : 0;
        if (dmg) t.health -= dmg; else t.health = Math.min(10, t.health + 1);
        allDamage[t.id] = dmg;
        notes[t.id].push(lines.join('. '));
        notes[t.id].push(dmg ? 'Health -' + dmg + '.' : 'All needs covered. Health +1.');
      });

      // strain
      var strainNote = '';
      if (moral) {
        var ts = totalSupply(), ps = 0;
        NEEDS.forEach(function (n) { ps += pool[n]; });
        if (ts > 0) {
          var ratio = ps / ts;
          if (ratio < 0.25) { S.strain++; strainNote = 'The shared stock is thin (' + Math.round(ratio * 100) + '% of supplies shared). Shelter strain rises to ' + S.strain + '.'; }
          else if (ratio >= 0.4 && S.strain > 0) { S.strain--; strainNote = 'The shared stock is healthy (' + Math.round(ratio * 100) + '% of supplies shared). Shelter strain falls to ' + S.strain + '.'; }
          else strainNote = 'Shared stock at ' + Math.round(ratio * 100) + '% of supplies. Strain holds at ' + S.strain + '.';
        } else strainNote = 'No supplies are claimed. Strain holds at ' + S.strain + '.';
      }

      // eliminations
      var out = [];
      act0.forEach(function (t) {
        if (t.health <= 0) { t.alive = false; t.out = 'Fell on day ' + S.day + ': health reached zero.'; out.push(t); }
        else if (moral && t.trust <= 0) { t.alive = false; t.out = 'Expelled on day ' + S.day + ': the council withdrew its trust.'; out.push(t); }
      });
      out.forEach(function (t) { t.stores.forEach(function (id) { delete S.owner[id]; }); t.stores = []; });

      var html = h2('Reckoning: Day ' + S.day) +
        '<div class="mv-box"><div class="mv-tag">Crisis</div><b>' + esc(crisis.name) + '.</b> Needs: ' + esc(needText(crisis.need)) + '.</div>';
      if (moral) html += '<div class="mv-box"><div class="mv-sm" style="color:var(--tx);">' + esc(strainNote) + '</div></div>';
      act0.forEach(function (t) {
        var gone = out.indexOf(t) >= 0;
        html += '<div class="mv-box' + (gone ? ' bad' : (allDamage[t.id] ? '' : ' good')) + '"><div class="mv-ct">' + tname(t) + ' - health ' + Math.max(0, t.health) + ', ' + t.points + ' pts' + (moral ? ', council trust ' + t.trust : '') + '</div>';
        notes[t.id].forEach(function (n) { html += '<div class="mv-sm">' + n + '</div>'; });
        if (gone) html += '<div style="color:var(--red,#ef4444);font-size:13px;font-weight:700;margin-top:4px;">ELIMINATED. ' + esc(t.out) + '</div>';
        html += '</div>';
      });
      var left = alive().length;
      var end = left <= 1 || S.day >= DAYS || (moral && S.strain >= 3);
      html += end ? btn('See the Outcome', outcome) : btn('Next Day', startDay);
      R('Reckoning', html);
    }

    function useful(t) {
      var s = 0;
      t.stores.forEach(function (id) { NEEDS.forEach(function (n) { s += (STORE[id].sup[n] || 0); }); });
      NEEDS.forEach(function (n) { s += (t.bonus[n] || 0); });
      return s;
    }
    function score(t) { return t.health * 3 + (moral ? t.trust * 2 : 0) + useful(t); }

    function outcome() {
      var html, left = alive();
      if (moral && S.strain >= 3) {
        html = h2('The Shelter Falls') + nt('Too few supplies were shared. The shelter collapsed and every team lost, including the teams that hoarded and kept the most for themselves.');
      } else if (!left.length) {
        html = h2('No Survivors') + nt('Every team fell. Nobody outlasted the crises.');
      } else {
        var rank = left.slice().sort(function (a, b) { return score(b) - score(a); });
        var w = rank[0];
        html = h2(tname(w) + ' Survives and Wins') +
          nt(left.length === 1 ? 'The last team standing.' : 'Survivors ranked by health' + (moral ? ', council trust' : '') + ' and useful supplies.');
        rank.forEach(function (t, i) {
          html += '<div class="mv-box' + (i === 0 ? ' good' : '') + '"><div class="mv-ct">' + (i + 1) + '. ' + tname(t) + ' - score ' + score(t) + '</div><div class="mv-sm">Health ' + t.health + (moral ? ', council trust ' + t.trust : '') + ', stores ' + t.stores.length + '.</div></div>';
        });
      }
      html += btn('See the Full Record', recap);
      R('Outcome', html);
    }

    function recap() {
      var html = h2(moral ? 'What Your Choices Showed Under Pressure' : 'The Full Record') +
        nt(moral ? 'This is a record of how each team chose in this game. It shows behavior under these conditions. It is not a verdict on anyone.' : 'How each team fared.');
      S.teams.forEach(function (t) {
        var extra = '';
        if (moral) {
          var pairs = {};
          t.hist.forEach(function (h) { if (h.pair) { pairs[h.pair] = pairs[h.pair] || {}; pairs[h.pair][h.type] = h.choice; } });
          var gaps = [], same = 0;
          Object.keys(pairs).forEach(function (k) {
            var x = pairs[k];
            if (x.pub && x.sec) {
              if (x.pub === x.sec) same++;
              else gaps.push('Public round: ' + (x.pub === 'give' ? 'gave' : 'kept') + '. Sealed, higher cost: ' + (x.sec === 'give' ? 'gave' : 'kept') + '.');
            }
          });
          extra = 'Gave ' + t.gave + ', kept ' + t.kept + '. Honest reports ' + t.truths + ', false reports ' + t.lies + '. Council trust ' + t.trust + '.<br>' +
            (same ? 'Held the same choice from the public round to the higher-cost sealed round: ' + same + ' time(s).<br>' : '') +
            (gaps.length ? gaps.map(esc).join('<br>') + '<br>' : '');
        }
        html += '<div class="mv-box"><div class="mv-ct">' + tname(t) + ' (' + t.size + ' players)' + (t.alive ? '' : ' - out') + '</div><div class="mv-sm">Health ' + Math.max(0, t.health) + '. ' + extra + (t.out ? esc(t.out) : '') + '</div></div>';
      });
      html += btn('Play Again', pickLocation) + (opts.onClose ? btn('Close', function () { opts.onClose(); }, 'alt') : '');
      R('Record', html);
    }

    return { open: pickLocation };
  }

  global.MallEngine = { create: create, h: function (i, v) { var f = H[i]; if (f) f(v); } };
})(window);
