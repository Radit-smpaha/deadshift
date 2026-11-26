/* =========================================================================
   DEADSHIFT — audio.js
   Opt-in Web Audio sound for the site and browser teaser.
   ========================================================================= */

(function () {
  "use strict";

  var Ctx = window.AudioContext || window.webkitAudioContext;
  var BASE = "assets/audio/";
  var FILES = {
    ui_hover: "ui_hover.wav",
    ui_click: "ui_click.wav",
    shot_rifle: "shot_rifle.wav",
    shot_pistol: "shot_pistol.wav",
    dry_fire: "dry_fire.wav",
    reload: "reload.wav",
    hit_flesh: "hit_flesh.wav",
    zombie_death: "zombie_death.wav",
    zombie_growl1: "zombie_growl1.wav",
    zombie_growl2: "zombie_growl2.wav",
    zombie_attack: "zombie_attack.wav",
    horde_roar: "horde_roar.wav",
    radio_call: "radio_call.wav",
    thunder: "thunder.wav",
    shell_drop: "shell_drop.wav",
    game_over: "game_over.wav",
    victory: "victory.wav",
    wave_start: "wave_start.wav",
    player_hurt: "player_hurt.wav",
    boss_roar: "boss_roar.wav",
    heartbeat: "heartbeat.wav",
    explosion: "explosion.wav",
    pickup: "pickup.wav",
    pickup_weapon: "pickup_weapon.wav",
    footstep1: "footstep1.wav",
    footstep2: "footstep2.wav",
    footstep3: "footstep3.wav",
    footstep4: "footstep4.wav"
  };
  var AMB = "part2_drone.wav";

  var ctx = null;
  var master = null;
  var sfxBus = null;
  var ambBus = null;
  var buffers = {};
  var pending = {};
  var enabled = false;
  var starting = false;
  var ambSource = null;
  var ambWanted = false;
  var lastHover = 0;
  var thunderTimer = 0;
  var toggle = document.getElementById("sound-toggle");
  var label = toggle ? toggle.querySelector(".sound__label") : null;

  function paint() {
    if (!toggle) return;
    toggle.setAttribute("aria-pressed", enabled ? "true" : "false");
    toggle.setAttribute("aria-label", enabled ? "Mute audio" : "Enable audio");
    if (label) label.textContent = enabled ? "AUDIO ON" : "AUDIO OFF";
  }

  function makeCtx() {
    if (!Ctx) return false;
    if (!ctx) {
      ctx = new Ctx();
      master = ctx.createGain();
      sfxBus = ctx.createGain();
      ambBus = ctx.createGain();
      master.gain.value = 0.75;
      sfxBus.gain.value = 0.9;
      ambBus.gain.value = 0.14;
      sfxBus.connect(master);
      ambBus.connect(master);
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  function load(name) {
    if (buffers[name]) return Promise.resolve(buffers[name]);
    if (pending[name]) return pending[name];
    var file = name === "amb" ? AMB : FILES[name];
    if (!file) return Promise.resolve(null);
    pending[name] = fetch(BASE + file)
      .then(function (res) {
        if (!res.ok) throw new Error("audio " + res.status);
        return res.arrayBuffer();
      })
      .then(function (data) {
        return new Promise(function (resolve) {
          /* Safari still uses the callback form. */
          try {
            var p = ctx.decodeAudioData(data, resolve, function () { resolve(null); });
            if (p && p.then) p.then(resolve, function () { resolve(null); });
          } catch (err) {
            resolve(null);
          }
        });
      })
      .then(function (buffer) {
        if (buffer) buffers[name] = buffer;
        delete pending[name];
        return buffer || null;
      })
      .catch(function () {
        delete pending[name];
        return null;
      });
    return pending[name];
  }

  function play(name, options) {
    if (!enabled || !makeCtx()) return;
    options = options || {};
    var volume = options.volume == null ? 0.6 : options.volume;
    var rate = options.rate == null ? 1 : options.rate;
    var pan = options.pan || 0;
    load(name).then(function (buffer) {
      if (!buffer || !enabled) return;
      var source = ctx.createBufferSource();
      source.buffer = buffer;
      if (rate !== 1) source.playbackRate.value = rate;
      var gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain);
      if (ctx.createStereoPanner) {
        var panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        gain.connect(panner);
        panner.connect(sfxBus);
      } else {
        gain.connect(sfxBus);
      }
      source.start();
    });
  }

  function startAmbience() {
    if (!enabled || !makeCtx()) return;
    ambWanted = true;
    if (ambSource) return;
    load("amb").then(function (buffer) {
      if (!buffer || !ambWanted || !enabled) return;
      ambSource = ctx.createBufferSource();
      ambSource.buffer = buffer;
      ambSource.loop = true;
      ambSource.connect(ambBus);
      ambSource.start();
      ambBus.gain.cancelScheduledValues(ctx.currentTime);
      ambBus.gain.setValueAtTime(0.0001, ctx.currentTime);
      ambBus.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 2.6);
    });
  }

  function stopAmbience() {
    ambWanted = false;
    if (ambSource) {
      try { ambSource.stop(); } catch (err) { /* already stopped */ }
      ambSource = null;
    }
  }

  function enable() {
    if (starting) return;
    starting = true;
    if (!makeCtx()) {
      starting = false;
      return;
    }
    enabled = true;
    paint();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.75, ctx.currentTime + 0.6);
    startAmbience();
    play("ui_click", { volume: 0.5 });
    ["shot_rifle", "reload", "hit_flesh", "zombie_death", "zombie_growl1",
      "zombie_growl2", "shell_drop", "footstep1", "ui_hover", "horde_roar",
      "radio_call", "wave_start", "boss_roar", "player_hurt", "game_over",
      "victory"].forEach(function (name) { load(name); });
    starting = false;
  }

  function disable() {
    if (!ctx || !enabled) {
      paint();
      return;
    }
    enabled = false;
    ambWanted = false;
    paint();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    setTimeout(function () {
      if (!enabled && ctx) {
        stopAmbience();
        if (ctx.state === "running") ctx.suspend();
      }
    }, 420);
  }

  function toggleSound() {
    if (enabled) disable();
    else enable();
  }

  function duck(level, seconds) {
    if (!ctx || !ambBus) return;
    var now = ctx.currentTime;
    ambBus.gain.cancelScheduledValues(now);
    ambBus.gain.setValueAtTime(Math.max(0.0001, ambBus.gain.value), now);
    ambBus.gain.linearRampToValueAtTime(Math.max(0.0001, level), now + 0.25);
    if (seconds) {
      ambBus.gain.setValueAtTime(Math.max(0.0001, level), now + seconds);
      ambBus.gain.linearRampToValueAtTime(0.16, now + seconds + 1.2);
    }
  }

  function scheduleThunder() {
    clearTimeout(thunderTimer);
    if (!enabled) return;
    thunderTimer = setTimeout(function () {
      if (enabled && document.visibilityState === "visible") {
        play("thunder", { volume: 0.16, rate: 0.82 + Math.random() * 0.2, pan: -0.4 });
      }
      scheduleThunder();
    }, 26000 + Math.random() * 30000);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      toggleSound();
      scheduleThunder();
    });
  }

  document.addEventListener("pointerover", function (event) {
    if (!enabled) return;
    var target = event.target.closest ? event.target.closest(".nav a, .feed__tab, .btn, .archive__item, .chapter__link") : null;
    if (!target) return;
    var now = performance.now();
    if (now - lastHover < 90) return;
    lastHover = now;
    play("ui_hover", { volume: 0.18, rate: 1 + Math.random() * 0.05 });
  });

  document.addEventListener("pointerdown", function (event) {
    if (!enabled) return;
    if (!event.target.closest) return;
    if (event.target.closest("a, button, .feed__stage, .sim__viewport")) {
      play("ui_click", { volume: 0.14, rate: 1.04 });
    }
  });

  window.addEventListener("keydown", function (event) {
    if (enabled && event.key === "m" && !event.target.closest("input, textarea")) {
      toggleSound();
    }
  });

  window.DSAudio = {
    enable: enable,
    disable: disable,
    toggle: toggleSound,
    sfx: play,
    ambience: startAmbience,
    duck: duck,
    isEnabled: function () { return enabled; },
    unlock: function () { if (enabled) makeCtx(); }
  };

  paint();
})();
