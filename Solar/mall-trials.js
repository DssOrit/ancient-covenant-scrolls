/* The Survival Shelter - Solar Game Night add-on.
   Adapter that runs the shared survival engine (mall-engine.js) in the
   Game Night overlay, in moral mode. Touches nothing else on the page. */
(function () {
  'use strict';
  window.MallTrials = {
    open: function () {
      if (!window.MallEngine) return;
      var ov = document.getElementById('feast-games-overlay');
      if (ov) ov.style.display = 'flex';
      var game = window.MallEngine.create({
        mode: 'moral',
        title: 'The Survival Shelter',
        root: document.getElementById('feast-games-content'),
        setLabel: function (t) { var l = document.getElementById('feast-games-label'); if (l) l.textContent = t; },
        onClose: function () { if (ov) ov.style.display = 'none'; }
      });
      game.open();
    }
  };
})();
