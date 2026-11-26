/* =========================================================================
   DEADSHIFT — demo.js
   A compact, playable browser teaser built on the game's real sprite sheets.
   ========================================================================= */

(function () {
  "use strict";

  var canvas = document.getElementById("sim-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d", { alpha: false });
  var viewport = document.getElementById("sim-viewport");
  var startPanel = document.getElementById("sim-start");
  var startBtn = document.getElementById("sim-start-btn");
  var overPanel = document.getElementById("sim-over");
  var retryBtn = document.getElementById("sim-retry");
  var resetBtn = document.getElementById("sim-reset");
  var overKicker = overPanel ? overPanel.querySelector(".sim__over-kicker") : null;
  var overTitle = overPanel ? overPanel.querySelector("h3") : null;
  var overText = overPanel ? overPanel.querySelector("p:not(.sim__over-kicker)") : null;
  var overWave = document.getElementById("sim-over-wave");
  var overKills = document.getElementById("sim-over-kills");
  var overDownload = document.getElementById("sim-over-download");
  var waveEl = document.getElementById("sim-wave");
  var killsEl = document.getElementById("sim-kills");
  var hpEl = document.getElementById("sim-hp");
  var hpFill = document.getElementById("sim-hp-fill");
  var hpBlock = document.querySelector(".sim__hud-block--hp");
  var ammoEl = document.getElementById("sim-ammo");
  var reloadEl = document.getElementById("sim-reload");
  var ammoBlock = document.querySelector(".sim__hud-block--ammo");
  var objectiveEl = document.getElementById("sim-objective");
  var banner = document.getElementById("sim-banner");
  var mouseHint = document.getElementById("sim-mouse-hint");

  var W = 1280;
  var H = 720;
  var TAU = Math.PI * 2;
  var VIEWS = 8;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var mode = "idle";
  var ready = false;
  var worldTime = 0;
  var wave = 0;
  var kills = 0;
  var hudCache = { wave: null, kills: null, hp: null, ammo: null, reload: null, objective: null };
  var waveState = "combat";
  var waveCfg = null;
  var breakTimer = 0;
  var spawnTimer = 0;
  var growlTimer = 6;
  var heartTimer = 0;
  var emberTimer = 0;
  var hintTimer = 0;
  var mouseHintUsed = false;
  var bossDown = false;

  var MAG_SIZE = 30;
  var ammo = MAG_SIZE;
  var reloading = false;
  var reloadTimer = 0;
  var fireCooldown = 0;
  var shake = 0;
  var muzzle = 0;
  var muzzleX = 0;
  var muzzleY = 0;
  var hitFlash = 0;
  var invuln = 0;

  var keys = {};
  var mouse = { x: W * 0.62, y: H * 0.42, down: false, inside: false };
  var touchMove = null;
  var touchAim = null;
  var player = newPlayer();
  var enemies = [];
  var particles = [];
  var casings = [];
  var tracers = [];
  var decals = [];

  var images = {};
  var lightCanvas = document.createElement("canvas");
  lightCanvas.width = W;
  lightCanvas.height = H;
  var lightCtx = lightCanvas.getContext("2d");

  var ASSET_BASE = "assets/sprites/";
  var ASSETS = {
    street: "assets/img/street.webp",
    playerIdle: ASSET_BASE + "player_idle.png",
    playerWalk: ASSET_BASE + "player_walk.png",
    playerAttack: ASSET_BASE + "player_attack.png",
    playerDeath: ASSET_BASE + "player_death.png",
    walkerIdle: ASSET_BASE + "zombies/walker_idle.png",
    walkerWalk: ASSET_BASE + "zombies/walker_walk.png",
    walkerAttack: ASSET_BASE + "zombies/walker_attack.png",
    walkerDeath: ASSET_BASE + "zombies/walker_death.png",
    runnerWalk: ASSET_BASE + "zombies/runner_walk.png",
    runnerAttack: ASSET_BASE + "zombies/runner_attack.png",
    runnerDeath: ASSET_BASE + "zombies/runner_death.png",
    crawlerWalk: ASSET_BASE + "zombies/crawler_walk.png",
    crawlerAttack: ASSET_BASE + "zombies/crawler_attack.png",
    crawlerDeath: ASSET_BASE + "zombies/crawler_death.png",
    bruteWalk: ASSET_BASE + "zombies/brute_walk.png",
    bruteAttack: ASSET_BASE + "zombies/brute_attack.png",
    bruteDeath: ASSET_BASE + "zombies/brute_death.png",
    bossIdle: ASSET_BASE + "zombies/boss_idle.png",
    bossWalk: ASSET_BASE + "zombies/boss_walk.png",
    bossAttack: ASSET_BASE + "zombies/boss_attack.png",
    bossDeath: ASSET_BASE + "zombies/boss_death.png",
    rifle: ASSET_BASE + "weapons/rifle.png",
    flashlight: ASSET_BASE + "fx/flashlight.png",
    light: ASSET_BASE + "fx/light.png",
    glow: ASSET_BASE + "fx/glow.png",
    muzzleFlash: ASSET_BASE + "fx/muzzle_flash.png",
    tracer: ASSET_BASE + "fx/tracer.png",
    shell: ASSET_BASE + "fx/shell.png",
    fire: ASSET_BASE + "fx/fire.png",
    blood0: ASSET_BASE + "fx/blood0.png",
    blood1: ASSET_BASE + "fx/blood1.png",
    blood2: ASSET_BASE + "fx/blood2.png",
    blood3: ASSET_BASE + "fx/blood3.png",
    carWhite: ASSET_BASE + "props/car_white.png",
    carBlue: ASSET_BASE + "props/car_blue.png",
    sandbag: ASSET_BASE + "props/sandbag.png",
    barrelRed: ASSET_BASE + "props/barrel_red.png",
    barrelRust: ASSET_BASE + "props/barrel_rust.png",
    crate: ASSET_BASE + "props/crate.png",
    cone: ASSET_BASE + "props/cone.png",
    streetlight: ASSET_BASE + "props/streetlight.png",
    tree1: ASSET_BASE + "props/tree1.png",
    tree2: ASSET_BASE + "props/tree2.png"
  };

  var loadTotal = Object.keys(ASSETS).length;
  var loadDone = 0;

  Object.keys(ASSETS).forEach(function (key) {
    var img = new Image();
    img.onload = assetDone;
    img.onerror = assetDone;
    img.src = ASSETS[key];
    images[key] = img;
  });

  function assetDone() {
    loadDone++;
    if (loadDone >= loadTotal) {
      ready = true;
      if (startBtn) {
        startBtn.disabled = false;
        startBtn.textContent = "ENGAGE";
      }
      ensureLoop();
      if (mode === "idle") renderFrame(performance.now());
    }
  }

  window.setTimeout(function () {
    if (!ready) {
      ready = true;
      if (startBtn) {
        startBtn.disabled = false;
        startBtn.textContent = "ENGAGE";
      }
    }
  }, 8000);

  if (startBtn) {
    startBtn.disabled = true;
    startBtn.textContent = "LOADING FIELD";
  }

  /* ------------------------------------------------------------------ props */
  var props = [
    { key: "streetlight", x: 70, y: 330, scale: 2.4 },
    { key: "streetlight", x: 1212, y: 590, scale: 2.2 },
    { key: "carWhite", x: 116, y: 600, scale: 1.75, rot: -0.04 },
    { key: "carBlue", x: 1170, y: 200, scale: 1.8, rot: 0.06 },
    { key: "tree1", x: 1236, y: 128, scale: 1.6 },
    { key: "tree2", x: 36, y: 170, scale: 1.5 },
    { key: "barrelRed", x: 82, y: 222, scale: 1.7, fire: true },
    { key: "barrelRust", x: 1135, y: 648, scale: 1.8 },
    { key: "barrelRed", x: 1170, y: 664, scale: 1.6, fire: true },
    { key: "crate", x: 1222, y: 560, scale: 2.1 },
    { key: "crate", x: 1192, y: 578, scale: 1.8, rot: 0.14 },
    { key: "crate", x: 88, y: 442, scale: 1.9 },
    { key: "cone", x: 768, y: 652, scale: 2.1 },
    { key: "cone", x: 804, y: 674, scale: 2.0 },
    { key: "cone", x: 448, y: 96, scale: 2.0 },
    { key: "sandbag", x: 520, y: 104, scale: 2.1 },
    { key: "sandbag", x: 564, y: 104, scale: 2.1 },
    { key: "sandbag", x: 608, y: 104, scale: 2.1 },
    { key: "sandbag", x: 652, y: 104, scale: 2.1 },
    { key: "sandbag", x: 696, y: 104, scale: 2.1 },
    { key: "sandbag", x: 740, y: 104, scale: 2.1 }
  ].sort(function (a, b) { return a.y - b.y; });

  var fires = props.filter(function (p) { return p.fire; }).map(function (p) {
    return { x: p.x, y: p.y - 32, seed: Math.random() * TAU };
  });

  /* ----------------------------------------------------------------- waves */
  var WAVES = [
    { name: "WAVE 01 // THE OUTSKIRTS", queue: { walker: 6 }, maxAlive: 6, interval: 1.0 },
    { name: "WAVE 02 // THE BLOCK", queue: { walker: 8, runner: 2 }, maxAlive: 10, interval: 0.8 },
    { name: "WAVE 03 // THE FENCE", queue: { walker: 9, runner: 3, crawler: 1 }, maxAlive: 12, interval: 0.7 },
    { name: "WAVE 04 // THE YARD", queue: { walker: 10, runner: 3, crawler: 1, brute: 1 }, maxAlive: 14, interval: 0.62 },
    { name: "WAVE 05 // THE WARDEN", queue: { walker: 10, runner: 3, crawler: 2 }, maxAlive: 15, interval: 0.68, boss: true }
  ];

  var ENEMY_TYPES = {
    walker: { hp: 48, speedMin: 34, speedMax: 50, scale: 1.5, r: 14, dmg: 6, rate: 1.25, prefix: "walker" },
    runner: { hp: 30, speedMin: 88, speedMax: 108, scale: 1.32, r: 13, dmg: 5, rate: 0.95, prefix: "runner" },
    crawler: { hp: 24, speedMin: 58, speedMax: 76, scale: 1.16, r: 12, dmg: 4, rate: 0.85, prefix: "crawler" },
    brute: { hp: 220, speedMin: 26, speedMax: 34, scale: 2.15, r: 24, dmg: 12, rate: 1.6, prefix: "brute" },
    boss: { hp: 760, speedMin: 38, speedMax: 44, scale: 3.2, r: 44, dmg: 18, rate: 1.5, prefix: "boss" }
  };

  /* ---------------------------------------------------------------- helpers */
  function newPlayer() {
    return {
      x: W / 2,
      y: 438,
      aim: -Math.PI / 2,
      hp: 100,
      maxHp: 100,
      speed: 236,
      moving: false,
      walkT: 0,
      attackT: 0,
      stepT: 0,
      deathT: 0
    };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function pad3(value) {
    return String(value).padStart(3, "0");
  }

  function dirIndex(angle) {
    return ((Math.round(angle / (Math.PI / 4)) % VIEWS) + VIEWS) % VIEWS;
  }

  function framesOf(img) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return 1;
    return Math.max(1, Math.floor(img.naturalWidth / img.naturalHeight / VIEWS));
  }

  function sound(name, volume, rate, pan) {
    if (!window.DSAudio) return;
    window.DSAudio.sfx(name, {
      volume: volume == null ? 0.35 : volume,
      rate: rate == null ? 1 : rate,
      pan: pan || 0
    });
  }

  function showBanner(text, alert, duration) {
    if (!banner) return;
    banner.textContent = text;
    banner.classList.add("is-on");
    banner.classList.toggle("is-alert", Boolean(alert));
    window.clearTimeout(banner._timer);
    banner._timer = window.setTimeout(function () {
      banner.classList.remove("is-on");
    }, duration || 2400);
  }

  function showHintTemporarily() {
    if (!finePointer || !mouseHint) return;
    mouseHint.classList.add("is-on");
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(function () {
      mouseHint.classList.remove("is-on");
    }, 3800);
  }

  function syncHud() {
    var waveText = pad2(Math.max(1, wave));
    if (waveEl && hudCache.wave !== waveText) {
      hudCache.wave = waveText;
      waveEl.textContent = waveText;
    }
    var killsText = pad3(kills);
    if (killsEl && hudCache.kills !== killsText) {
      hudCache.kills = killsText;
      killsEl.textContent = killsText;
    }
    var hpValue = Math.max(0, Math.ceil(player.hp));
    if (hudCache.hp !== hpValue) {
      hudCache.hp = hpValue;
      if (hpEl) hpEl.textContent = String(hpValue);
      if (hpFill) hpFill.style.transform = "scaleX(" + clamp(player.hp / player.maxHp, 0, 1) + ")";
      if (hpBlock) hpBlock.classList.toggle("is-low", player.hp <= 30);
    }
    var ammoText = reloading ? "--" : pad2(ammo);
    if (ammoEl && hudCache.ammo !== ammoText) {
      hudCache.ammo = ammoText;
      ammoEl.textContent = ammoText;
    }
    var reloadText = reloading ? "RELOADING" : "/ ∞";
    if (reloadEl && hudCache.reload !== reloadText) {
      hudCache.reload = reloadText;
      reloadEl.textContent = reloadText;
      if (ammoBlock) ammoBlock.classList.toggle("is-reloading", reloading);
    }
    if (objectiveEl) {
      var objective = "SURVIVE THE STREET";
      if (mode === "won") objective = "SECTOR SECURED // EXTRACTED";
      else if (mode === "over") objective = "SIGNAL LOST // TRY AGAIN";
      else if (mode === "playing") {
        if (waveState === "break") objective = "REGROUP // AMMO RESTOCKED";
        else if (wave === WAVES.length) objective = "KILL THE WARDEN";
        else if (wave > 1) objective = "HOLD THE LINE // WAVE " + pad2(wave);
      }
      if (hudCache.objective !== objective) {
        hudCache.objective = objective;
        objectiveEl.textContent = objective;
      }
    }
  }

  /* -------------------------------------------------------------- functions */
  function shuffle(items) {
    for (var i = items.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    return items;
  }

  function aliveEnemies() {
    var count = 0;
    for (var i = 0; i < enemies.length; i++) {
      if (!enemies[i].dying) count++;
    }
    return count;
  }

  function spawnEnemy(type, at) {
    var cfg = ENEMY_TYPES[type];
    if (!cfg) return null;
    var x, y;
    if (at) {
      x = at.x;
      y = at.y;
    } else {
      var side = Math.floor(Math.random() * 4);
      if (side === 0) { x = rand(60, W - 60); y = -30; }
      else if (side === 1) { x = W + 30; y = rand(100, H - 100); }
      else if (side === 2) { x = rand(60, W - 60); y = H + 30; }
      else { x = -30; y = rand(100, H - 100); }
    }
    var hp = cfg.hp;
    var enemy = {
      type: type,
      x: x,
      y: y,
      hp: hp,
      maxHp: hp,
      speed: rand(cfg.speedMin, cfg.speedMax),
      scale: cfg.scale,
      r: cfg.r,
      dmg: cfg.dmg,
      rate: cfg.rate,
      prefix: cfg.prefix,
      attackCd: rand(0.3, 0.9),
      attackT: 0,
      hitT: 0,
      dying: false,
      deathT: 0,
      deathView: 2,
      walkT: rand(0, 10),
      seed: rand(0, TAU),
      growlT: rand(4, 10)
    };
    enemies.push(enemy);
    return enemy;
  }

  function resetRun() {
    wave = 0;
    kills = 0;
    queue = [];
    waveState = "combat";
    breakTimer = 0;
    spawnTimer = 0;
    bossDown = false;
    enemies = [];
    particles = [];
    casings = [];
    tracers = [];
    decals = [];
    ammo = MAG_SIZE;
    reloading = false;
    reloadTimer = 0;
    fireCooldown = 0;
    shake = 0;
    muzzle = 0;
    hitFlash = 0;
    invuln = 0;
    growlTimer = 6;
    heartTimer = 0;
    mouse.down = false;
    player = newPlayer();
    waveCfg = null;
    if (overDownload) overDownload.hidden = true;
    if (overPanel) overPanel.hidden = true;
    syncHud();
  }

  var queue = [];

  function resetGame() {
    mode = "idle";
    resetRun();
    if (startPanel) {
      startPanel.classList.remove("is-hidden");
      startPanel.setAttribute("aria-hidden", "false");
    }
    if (viewport) viewport.classList.remove("is-live");
    if (banner) banner.classList.remove("is-on");
    if (mouseHint) mouseHint.classList.remove("is-on");
    if (canvas) canvas.blur();
    syncHud();
  }

  function startGame() {
    if (!ready) return;
    resetRun();
    mode = "playing";
    if (startPanel) {
      startPanel.classList.add("is-hidden");
      startPanel.setAttribute("aria-hidden", "true");
    }
    if (overPanel) overPanel.hidden = true;
    if (viewport) viewport.classList.add("is-live");
    canvas.focus({ preventScroll: true });
    if (window.DSAudio) {
      window.DSAudio.unlock();
      window.DSAudio.duck(0.055, 5);
    }
    mouse.down = false;
    mouseHintUsed = false;
    beginWave(0);
    ensureLoop();
  }

  function beginWave(index) {
    wave = index + 1;
    waveCfg = WAVES[index];
    waveState = "combat";
    queue = [];
    Object.keys(waveCfg.queue).forEach(function (type) {
      for (var i = 0; i < waveCfg.queue[type]; i++) queue.push(type);
    });
    shuffle(queue);
    spawnTimer = waveCfg.boss ? 1.4 : 1.15;
    ammo = MAG_SIZE;
    reloading = false;
    reloadTimer = 0;
    if (waveCfg.boss) {
      bossDown = false;
      spawnEnemy("boss", { x: W / 2, y: -70 });
      showBanner("THE WARDEN // CONTACT", true, 3600);
      sound("boss_roar", 0.62);
      sound("horde_roar", 0.34);
      shake = Math.max(shake, 0.9);
    } else {
      showBanner(waveCfg.name, false, 2500);
      sound("wave_start", 0.32);
    }
    syncHud();
  }

  function completeWave() {
    if (mode !== "playing" || waveState !== "combat") return;
    if (wave >= WAVES.length) {
      endRun(true);
      return;
    }
    waveState = "break";
    breakTimer = 3.6;
    player.hp = Math.min(player.maxHp, player.hp + 30);
    ammo = MAG_SIZE;
    reloading = false;
    showBanner("WAVE CLEARED // REGROUP", false, 2600);
    sound("wave_start", 0.27, 0.88);
    syncHud();
  }

  function endRun(won) {
    if (mode !== "playing") return;
    mode = won ? "won" : "over";
    mouse.down = false;
    keys = {};
    if (viewport) viewport.classList.remove("is-live");
    if (overPanel) overPanel.hidden = false;
    if (overKicker) overKicker.textContent = won ? "EXTRACTION INBOUND" : "SIGNAL LOST";
    if (overTitle) overTitle.textContent = won ? "THE STREET HOLDS." : "THE STREET TOOK YOU.";
    if (overText) {
      overText.textContent = won
        ? "The Warden is down and the yard is still yours. The full game has ten nights, eighty-eight of them, and one last helicopter."
        : "They were faster than they looked. Reload earlier. Keep the light on the fence.";
    }
    if (retryBtn) retryBtn.textContent = won ? "RUN IT AGAIN" : "RE-ENTER THE STREET";
    if (overWave) overWave.textContent = pad2(Math.max(1, wave));
    if (overKills) overKills.textContent = pad3(kills);
    if (overDownload) overDownload.hidden = false;
    if (overPanel) overPanel.hidden = false;
    if (won) {
      sound("victory", 0.5);
      sound("radio_call", 0.32, 1.03);
    } else {
      sound("game_over", 0.55);
      sound("horde_roar", 0.22);
    }
    syncHud();
    window.setTimeout(function () {
      if (retryBtn) retryBtn.focus({ preventScroll: true });
    }, 220);
  }

  /* ---------------------------------------------------------------- combat */
  function fireWeapon() {
    if (mode !== "playing" || reloading) return;
    if (ammo <= 0) {
      startReload();
      return;
    }
    ammo--;
    fireCooldown = 0.098;
    muzzle = 0.065;
    player.attackT = 0.18;
    shake = Math.min(1.3, shake + 0.07);
    var angle = player.aim + rand(-0.02, 0.02);
    var ox = player.x + Math.cos(player.aim) * 26;
    var oy = player.y - 17 + Math.sin(player.aim) * 26;
    muzzleX = ox;
    muzzleY = oy;
    var range = 1080;
    var dirX = Math.cos(angle);
    var dirY = Math.sin(angle);
    var bestT = range;
    var hit = null;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dying) continue;
      var ex = e.x - ox;
      var ey = (e.y - 14) - oy;
      var along = ex * dirX + ey * dirY;
      if (along < 12 || along > bestT) continue;
      var perp = Math.abs(ex * dirY - ey * dirX);
      if (perp < e.r + 9) {
        bestT = along;
        hit = e;
      }
    }
    var endX = ox + dirX * bestT;
    var endY = oy + dirY * bestT;
    tracers.push({ x1: ox, y1: oy, x2: endX, y2: endY, life: 0.09, max: 0.09 });
    addSpark(ox, oy, 3, angle);
    addCasing();
    if (hit) {
      damageEnemy(hit, 21, angle, endX, endY);
    } else if (Math.random() < 0.5) {
      particles.push({
        kind: "spark", x: endX, y: endY, vx: -dirX * rand(20, 50), vy: rand(-30, 10),
        life: 0.16, max: 0.16, size: 1.6, glow: true
      });
    }
    sound("shot_rifle", 0.32, rand(0.94, 1.06), (player.x / W - 0.5) * 0.4);
    if (ammo === 0) {
      window.setTimeout(function () {
        if (mode === "playing" && ammo === 0 && !reloading) startReload();
      }, 280);
    }
    syncHud();
  }

  function startReload() {
    if (reloading || ammo >= MAG_SIZE) return;
    reloading = true;
    reloadTimer = 1.35;
    sound("reload", 0.4);
    syncHud();
  }

  function damageEnemy(enemy, amount, angle, hx, hy) {
    enemy.hp -= amount;
    enemy.hitT = 0.12;
    enemy.x += Math.cos(angle) * 3;
    enemy.y += Math.sin(angle) * 3;
    bloodBurst(hx, hy, 7, 90);
    sound("hit_flesh", 0.23, rand(0.92, 1.08), (enemy.x / W - 0.5) * 0.6);
    if (enemy.hp <= 0) killEnemy(enemy);
  }

  function killEnemy(enemy) {
    if (enemy.dying) return;
    enemy.dying = true;
    enemy.deathT = 0;
    enemy.deathView = dirIndex(Math.atan2(player.y - enemy.y, player.x - enemy.x));
    enemy.attackT = 0;
    kills++;
    bloodBurst(enemy.x, enemy.y - 16 * enemy.scale, 16, 160);
    addDecal(enemy.x, enemy.y);
    sound("zombie_death", enemy.type === "boss" ? 0.6 : 0.33, rand(0.9, 1.07), (enemy.x / W - 0.5) * 0.6);
    if (enemy.type === "boss") {
      bossDown = true;
      shake = 1.4;
      showBanner("THE WARDEN IS DOWN", false, 3600);
      sound("boss_roar", 0.5, 0.8);
    }
    syncHud();
  }

  function hurtPlayer(amount, source) {
    if (mode !== "playing" || invuln > 0) return;
    invuln = 0.62;
    player.hp -= amount;
    hitFlash = 0.7;
    shake = Math.max(shake, 0.85);
    bloodBurst(player.x, player.y - 16, 8, 110);
    var pan = source ? clamp((source.x / W - 0.5) * 1.3, -1, 1) : 0;
    sound("player_hurt", 0.48, rand(0.94, 1.05), pan);
    sound("hit_flesh", 0.2, rand(0.9, 1.01), pan);
    if (player.hp <= 0) {
      player.hp = 0;
      player.deathT = 0;
      endRun(false);
    }
    syncHud();
  }

  /* ------------------------------------------------------------------- fx */
  function addCasing() {
    if (casings.length > 45) casings.shift();
    var side = Math.cos(player.aim) < 0 ? -1 : 1;
    casings.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(player.aim + Math.PI / 2 * side) * rand(45, 100) - Math.cos(player.aim) * 25,
      vy: -rand(90, 150),
      rot: rand(0, TAU),
      spin: rand(-12, 12),
      life: 1.1,
      max: 1.1
    });
  }

  function addSpark(x, y, count, angle) {
    for (var i = 0; i < count; i++) {
      var a = angle + rand(-0.45, 0.45);
      particles.push({
        kind: "spark", x: x, y: y,
        vx: Math.cos(a) * rand(80, 260),
        vy: Math.sin(a) * rand(80, 260),
        life: rand(0.08, 0.22), max: 0.22, size: rand(1, 2.2), glow: true
      });
    }
  }

  function bloodBurst(x, y, count, power) {
    for (var i = 0; i < count; i++) {
      var a = rand(0, TAU);
      var speed = rand(20, power);
      particles.push({
        kind: "blood",
        x: x + rand(-4, 4),
        y: y + rand(-8, 8),
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - rand(0, 45),
        life: rand(0.3, 0.85),
        max: 0.85,
        size: rand(1.5, 4.2),
        gravity: 260,
        glow: false
      });
    }
  }

  function addDecal(x, y) {
    decals.push({
      key: "blood" + Math.floor(Math.random() * 4),
      x: x + rand(-6, 6),
      y: y + rand(-4, 8),
      w: rand(30, 58),
      rot: rand(0, TAU),
      alpha: rand(0.25, 0.45)
    });
    if (decals.length > 26) decals.shift();
  }

  function updateFx(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.vx *= 0.98;
      if (p.kind === "smoke") p.size += 12 * dt;
    }
    for (var c = casings.length - 1; c >= 0; c--) {
      var casing = casings[c];
      casing.life -= dt;
      if (casing.life <= 0) {
        casings.splice(c, 1);
        continue;
      }
      casing.x += casing.vx * dt;
      casing.y += casing.vy * dt;
      casing.vy += 380 * dt;
      casing.rot += casing.spin * dt;
      if (casing.y > player.y + 8) {
        casing.vy *= -0.4;
        casing.vx *= 0.6;
      }
    }
    for (var t = tracers.length - 1; t >= 0; t--) {
      tracers[t].life -= dt;
      if (tracers[t].life <= 0) tracers.splice(t, 1);
    }
    muzzle = Math.max(0, muzzle - dt);
    hitFlash = Math.max(0, hitFlash - dt * 2.6);
    invuln = Math.max(0, invuln - dt);
    shake = Math.max(0, shake - dt * 2.8);
    emberTimer -= dt;
    if (emberTimer <= 0) {
      emberTimer = reduceMotion ? 1 : rand(0.08, 0.24);
      if (fires.length && particles.length < 300) {
        var fire = fires[Math.floor(Math.random() * fires.length)];
        particles.push({
          kind: "ember",
          x: fire.x + rand(-8, 8),
          y: fire.y + rand(-4, 4),
          vx: rand(-14, 14),
          vy: rand(-42, -16),
          life: rand(0.7, 1.7),
          max: 1.7,
          size: rand(1, 2.2),
          gravity: -8,
          glow: true
        });
      }
    }
    if (mode === "playing") {
      growlTimer -= dt;
      if (growlTimer <= 0) {
        growlTimer = rand(5.5, 10.5);
        var living = enemies.filter(function (e) { return !e.dying; });
        if (living.length) {
          var source = living[Math.floor(Math.random() * living.length)];
          if (source.type !== "boss") {
            sound(Math.random() < 0.5 ? "zombie_growl1" : "zombie_growl2", 0.11, rand(0.9, 1.08), clamp((source.x / W - 0.5) * 1.2, -1, 1));
          }
        }
      }
      if (player.hp <= 34) {
        heartTimer -= dt;
        if (heartTimer <= 0) {
          heartTimer = 0.95;
          sound("heartbeat", 0.3);
        }
      }
    }
  }

  /* ------------------------------------------------------------ player/move */
  function updatePlayer(dt) {
    var mx = 0;
    var my = 0;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (keys.KeyW || keys.ArrowUp) my -= 1;
    if (keys.KeyS || keys.ArrowDown) my += 1;
    if (touchMove) {
      mx += touchMove.dx;
      my += touchMove.dy;
    }
    var len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
      len = 1;
    }
    player.moving = len > 0.12;
    if (player.moving) {
      player.x += mx * player.speed * dt;
      player.y += my * player.speed * dt;
      player.walkT += dt * 9;
      player.stepT -= dt;
      if (player.stepT <= 0) {
        player.stepT = 0.31;
        sound("footstep" + (1 + Math.floor(Math.random() * 4)), 0.12, rand(0.94, 1.06), (player.x / W - 0.5) * 0.3);
      }
    } else {
      player.walkT += dt * 3.5;
      player.stepT = 0;
    }
    player.x = clamp(player.x, 42, W - 42);
    player.y = clamp(player.y, 112, H - 48);

    if (touchAim) {
      player.aim = touchAim.angle;
    } else if (mouse.inside) {
      player.aim = Math.atan2((mouse.y - 6) - (player.y - 17), mouse.x - player.x);
    }
    player.attackT = Math.max(0, player.attackT - dt);
    if (player.attackT > 0) {
      player.walkT += dt * 5;
    }
  }

  function updateShooting(dt) {
    fireCooldown = Math.max(0, fireCooldown - dt);
    if (mouse.down && fireCooldown <= 0) fireWeapon();
    if (reloading) {
      reloadTimer -= dt;
      if (reloadTimer <= 0) {
        reloading = false;
        ammo = MAG_SIZE;
        sound("reload", 0.26, 1.05);
        syncHud();
      }
    }
  }

  /* -------------------------------------------------------------- enemies */
  function updateEnemies(dt) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      e.hitT = Math.max(0, e.hitT - dt);
      if (e.dying) {
        e.deathT += dt;
        continue;
      }
      var dx = player.x - e.x;
      var dy = (player.y - 4) - (e.y - 4);
      var dist = Math.hypot(dx, dy) || 1;
      var attackRange = e.r + 28;
      e.attackCd -= dt;
      e.attackT = Math.max(0, e.attackT - dt);
      if (dist > attackRange) {
        var speed = e.speed * (e.type === "runner" ? 1 : 1);
        e.x += (dx / dist) * speed * dt;
        e.y += (dy / dist) * speed * dt;
        e.walkT += dt * (e.type === "runner" ? 12 : 8);
        if (e.attackT <= 0) e.attackT = 0;
      } else if (e.attackCd <= 0) {
        e.attackCd = e.rate;
        e.attackT = 0.38;
        hurtPlayer(e.dmg, e);
        if (mode !== "playing") break;
      }
      if (e.attackT <= 0) e.walkT += dt * 1.5;
      e.x = clamp(e.x, -60, W + 60);
      e.y = clamp(e.y, -60, H + 60);
    }

    /* Soft separation keeps the horde from collapsing into one sprite. */
    for (var a = 0; a < enemies.length; a++) {
      if (enemies[a].dying) continue;
      for (var b = a + 1; b < enemies.length; b++) {
        if (enemies[b].dying) continue;
        var dx2 = enemies[b].x - enemies[a].x;
        var dy2 = enemies[b].y - enemies[a].y;
        var minDist = enemies[a].r + enemies[b].r;
        var d2 = dx2 * dx2 + dy2 * dy2;
        if (d2 > 0.01 && d2 < minDist * minDist) {
          var d = Math.sqrt(d2);
          var push = (minDist - d) * 0.5;
          var nx = dx2 / d;
          var ny = dy2 / d;
          enemies[a].x -= nx * push;
          enemies[a].y -= ny * push;
          enemies[b].x += nx * push;
          enemies[b].y += ny * push;
        }
      }
    }
    enemies = enemies.filter(function (e) {
      return !(e.dying && e.deathT > 1.25);
    });
  }

  function updateWave(dt) {
    if (waveState === "break") {
      breakTimer -= dt;
      if (breakTimer <= 0) beginWave(wave);
      return;
    }
    if (!waveCfg) return;
    var alive = aliveEnemies();
    if (queue.length > 0 && alive < waveCfg.maxAlive) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnEnemy(queue.pop());
        spawnTimer = waveCfg.interval * rand(0.64, 1.25);
      }
    }
    if (queue.length === 0 && alive === 0) completeWave();
  }

  function update(dt) {
    worldTime += dt;
    updateFx(dt);
    if (mode !== "playing") {
      if (mode === "over" || mode === "won") player.attackT = Math.max(0, player.attackT - dt);
      return;
    }
    updatePlayer(dt);
    updateShooting(dt);
    updateWave(dt);
    updateEnemies(dt);
    if (mode === "playing" && invuln <= 0 && player.hp <= 0) endRun(false);
    syncHud();
  }

  /* --------------------------------------------------------------- overlays */
  if (startBtn) startBtn.addEventListener("click", startGame);
  if (retryBtn) retryBtn.addEventListener("click", startGame);
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      resetGame();
    });
  }

  /* ----------------------------------------------------------------- input */
  var MOVE_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

  window.addEventListener("keydown", function (event) {
    if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (MOVE_KEYS.indexOf(event.code) !== -1) {
      keys[event.code] = true;
      if (mode === "playing") event.preventDefault();
    }
    if (event.code === "KeyR" && mode === "playing") {
      event.preventDefault();
      startReload();
    }
  });
  window.addEventListener("keyup", function (event) {
    if (MOVE_KEYS.indexOf(event.code) !== -1) keys[event.code] = false;
  });
  window.addEventListener("blur", function () {
    keys = {};
    mouse.down = false;
  });

  function canvasPoint(event) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / rect.width * W, 0, W),
      y: clamp((event.clientY - rect.top) / rect.height * H, 0, H)
    };
  }

  canvas.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    var point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
    if (mouseHint) {
      var rect = viewport.getBoundingClientRect();
      mouseHint.style.left = (event.clientX - rect.left + 16) + "px";
      mouseHint.style.top = (event.clientY - rect.top + 14) + "px";
    }
  });
  canvas.addEventListener("pointerdown", function (event) {
    if (event.pointerType === "touch" || mode !== "playing") return;
    var point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
    mouse.down = true;
    mouseHintUsed = true;
    if (mouseHint) mouseHint.classList.remove("is-on");
    canvas.focus({ preventScroll: true });
    event.preventDefault();
  });
  window.addEventListener("pointerup", function () {
    mouse.down = false;
  });
  canvas.addEventListener("pointerleave", function () {
    mouse.inside = false;
    if (mouseHint) mouseHint.classList.remove("is-on");
  });

  function handleTouchStart(event) {
    if (mode !== "playing") return;
    event.preventDefault();
    for (var i = 0; i < event.changedTouches.length; i++) {
      var touch = event.changedTouches[i];
      var point = canvasPoint(touch);
      if (point.x < W * 0.48 && !touchMove) {
        touchMove = { id: touch.identifier, startX: point.x, startY: point.y, dx: 0, dy: 0 };
      } else if (!touchAim) {
        touchAim = { id: touch.identifier, startX: point.x, startY: point.y, angle: player.aim, x: point.x, y: point.y };
        mouse.down = true;
      }
    }
  }

  function handleTouchMove(event) {
    if (mode !== "playing") return;
    event.preventDefault();
    for (var i = 0; i < event.changedTouches.length; i++) {
      var touch = event.changedTouches[i];
      var point = canvasPoint(touch);
      if (touchMove && touch.identifier === touchMove.id) {
        var mx = (point.x - touchMove.startX) / 52;
        var my = (point.y - touchMove.startY) / 52;
        var len = Math.hypot(mx, my);
        if (len > 1) {
          mx /= len;
          my /= len;
        }
        touchMove.dx = mx;
        touchMove.dy = my;
      }
      if (touchAim && touch.identifier === touchAim.id) {
        var ax = point.x - touchAim.startX;
        var ay = point.y - touchAim.startY;
        touchAim.x = point.x;
        touchAim.y = point.y;
        if (Math.hypot(ax, ay) > 12) touchAim.angle = Math.atan2(ay, ax);
        else touchAim.angle = Math.atan2(point.y - (player.y - 17), point.x - player.x);
      }
    }
  }

  function handleTouchEnd(event) {
    for (var i = 0; i < event.changedTouches.length; i++) {
      var touch = event.changedTouches[i];
      if (touchMove && touch.identifier === touchMove.id) touchMove = null;
      if (touchAim && touch.identifier === touchAim.id) {
        touchAim = null;
        mouse.down = false;
      }
    }
  }

  canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
  canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
  canvas.addEventListener("touchend", handleTouchEnd);
  canvas.addEventListener("touchcancel", handleTouchEnd);

  /* ---------------------------------------------------------------- render */
  var running = false;
  var rafId = 0;
  var lastTs = 0;
  var simVisible = true;

  function isReady(img) {
    return Boolean(img && img.complete && img.naturalWidth);
  }

  function drawBackground() {
    ctx.fillStyle = "#04060a";
    ctx.fillRect(0, 0, W, H);
    if (isReady(images.street)) {
      ctx.globalAlpha = 0.84;
      ctx.drawImage(images.street, 0, 0, W, H);
      ctx.globalAlpha = 1;
    } else {
      var bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.65);
      bg.addColorStop(0, "#151b22");
      bg.addColorStop(1, "#05070b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = "rgba(9, 15, 24, 0.28)";
    ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(W * 0.5, H * 0.46, 30, W * 0.5, H * 0.46, W * 0.62);
    glow.addColorStop(0, "rgba(28, 38, 46, 0.18)");
    glow.addColorStop(1, "rgba(3, 5, 9, 0.5)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  function drawDecals() {
    for (var i = 0; i < decals.length; i++) {
      var decal = decals[i];
      var img = images[decal.key];
      if (!isReady(img)) continue;
      ctx.save();
      ctx.translate(decal.x, decal.y);
      ctx.rotate(decal.rot);
      ctx.globalAlpha = decal.alpha;
      ctx.drawImage(img, -decal.w / 2, -decal.w * 0.32, decal.w, decal.w);
      ctx.restore();
    }
  }

  function drawShadow(x, y, width) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = "#010204";
    ctx.beginPath();
    ctx.ellipse(x, y - 2, width, width * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawProp(prop) {
    var img = images[prop.key];
    if (!isReady(img)) return;
    drawShadow(prop.x, prop.y, img.naturalWidth * prop.scale * 0.34);
    ctx.save();
    ctx.translate(prop.x, prop.y);
    if (prop.rot) ctx.rotate(prop.rot);
    ctx.drawImage(
      img,
      -img.naturalWidth * prop.scale * 0.5,
      -img.naturalHeight * prop.scale,
      img.naturalWidth * prop.scale,
      img.naturalHeight * prop.scale
    );
    ctx.restore();
  }

  function drawSheet(img, view, frame, x, y, scale, alpha) {
    if (!isReady(img)) return;
    var fw = img.naturalHeight;
    var count = framesOf(img);
    var frameIndex = ((frame % count) + count) % count;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.drawImage(
      img,
      (view * count + frameIndex) * fw,
      0,
      fw,
      fw,
      x - fw * scale * 0.5,
      y - fw * scale,
      fw * scale,
      fw * scale
    );
    ctx.restore();
  }

  function drawGun() {
    var img = images.rifle;
    if (!isReady(img)) return;
    var scale = 1.55;
    var recoil = muzzle > 0 ? 2.6 : 0;
    var gx = player.x + Math.cos(player.aim) * (13 - recoil);
    var gy = player.y - 18 + Math.sin(player.aim) * (13 - recoil);
    var flip = Math.cos(player.aim) < 0;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(player.aim + (flip ? Math.PI : 0));
    if (flip) ctx.scale(1, -1);
    ctx.drawImage(
      img,
      -img.naturalWidth * scale * 0.5,
      -img.naturalHeight * scale * 0.5,
      img.naturalWidth * scale,
      img.naturalHeight * scale
    );
    ctx.restore();
  }

  function drawPlayer() {
    var dead = player.hp <= 0 && mode !== "playing";
    var view = dirIndex(player.aim);
    var img = images.playerIdle;
    var frames = 1;
    var frame = 0;
    if (dead) {
      img = images.playerDeath;
      frames = framesOf(img);
      frame = Math.min(frames - 1, 1);
    } else if (player.attackT > 0 && isReady(images.playerAttack)) {
      img = images.playerAttack;
      frames = framesOf(img);
      frame = Math.min(frames - 1, Math.floor((1 - player.attackT / 0.18) * frames));
    } else if (player.moving) {
      img = images.playerWalk;
      frames = framesOf(img);
      frame = Math.floor(player.walkT) % frames;
    } else {
      frames = framesOf(img);
      frame = Math.floor(worldTime * 4) % frames;
    }
    drawShadow(player.x, player.y, 20);
    var gunBehind = Math.sin(player.aim) < -0.3;
    if (!dead && gunBehind) drawGun();
    drawSheet(img, view, frame, player.x, player.y, 1.55, 1);
    if (!dead && !gunBehind) drawGun();
  }

  function drawEnemy(enemy) {
    var prefix = enemy.prefix;
    var img;
    var view;
    var frame = 0;
    var alpha = 1;
    if (enemy.dying) {
      img = images[prefix + "Death"];
      if (!isReady(img)) img = images.walkerDeath;
      view = enemy.deathView;
      var count = framesOf(img);
      frame = Math.min(count - 1, Math.floor(enemy.deathT * 9));
      alpha = 1 - Math.max(0, (enemy.deathT - 0.62) / 0.65);
    } else if (enemy.attackT > 0 && isReady(images[prefix + "Attack"])) {
      img = images[prefix + "Attack"];
      view = dirIndex(Math.atan2(player.y - enemy.y, player.x - enemy.x));
      var atkCount = framesOf(img);
      frame = Math.min(atkCount - 1, Math.floor((0.38 - enemy.attackT) * 14));
    } else {
      img = images[prefix + "Walk"];
      if (!isReady(img)) img = images.walkerWalk;
      view = dirIndex(Math.atan2(player.y - enemy.y, player.x - enemy.x));
      var walkCount = framesOf(img);
      frame = Math.floor(enemy.walkT) % walkCount;
    }
    if (alpha <= 0) return;
    drawShadow(enemy.x, enemy.y, enemy.r * 1.1);
    drawSheet(img, view, frame, enemy.x, enemy.y, enemy.scale, clamp(alpha, 0, 1));
    if (enemy.hitT > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      drawSheet(img, view, frame, enemy.x, enemy.y, enemy.scale, clamp(enemy.hitT * 5, 0, 0.55));
      ctx.restore();
    }
    if (enemy.type === "boss" && !enemy.dying) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.16 + Math.sin(worldTime * 4) * 0.04;
      if (isReady(images.glow)) {
        ctx.drawImage(images.glow, enemy.x - 70, enemy.y - 90, 140, 140);
      }
      ctx.restore();
    }
  }

  function drawParticles(glowOnly) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (Boolean(p.glow) !== Boolean(glowOnly)) continue;
      var alpha = clamp(p.life / p.max, 0, 1);
      if (p.kind === "blood") {
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = p.life > p.max * 0.6 ? "#b83238" : "#6e151b";
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        continue;
      }
      if (p.kind === "smoke") {
        ctx.globalAlpha = alpha * 0.16;
        ctx.fillStyle = "#8a887b";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
        continue;
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.kind === "ember" ? "#f0a03e" : "#ffd79a";
      var size = p.kind === "ember" ? p.size : Math.max(1, p.size * 0.7);
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawCasings() {
    for (var i = 0; i < casings.length; i++) {
      var c = casings[i];
      var img = images.shell;
      if (!isReady(img)) continue;
      ctx.save();
      ctx.globalAlpha = clamp(c.life / c.max, 0, 1);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.drawImage(img, -4, -3, 8, 6);
      ctx.restore();
    }
  }

  function drawTracers() {
    if (!tracers.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < tracers.length; i++) {
      var t = tracers[i];
      var alpha = t.life / t.max;
      ctx.strokeStyle = "rgba(255, 216, 148, " + alpha * 0.9 + ")";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.lineTo(t.x2, t.y2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 238, 190, " + alpha + ")";
      ctx.fillRect(t.x2 - 1.5, t.y2 - 1.5, 3, 3);
    }
    ctx.restore();
  }

  function drawLighting() {
    lightCtx.globalCompositeOperation = "source-over";
    lightCtx.clearRect(0, 0, W, H);
    lightCtx.fillStyle = "rgba(3, 5, 9, 0.84)";
    lightCtx.fillRect(0, 0, W, H);
    lightCtx.globalCompositeOperation = "destination-out";

    if (isReady(images.light)) {
      lightCtx.drawImage(images.light, player.x - 250, player.y - 280, 500, 500);
    } else {
      var g = lightCtx.createRadialGradient(player.x, player.y - 20, 10, player.x, player.y - 20, 220);
      g.addColorStop(0, "rgba(0,0,0,0.9)");
      g.addColorStop(0.6, "rgba(0,0,0,0.5)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(player.x, player.y - 20, 220, 0, TAU);
      lightCtx.fill();
    }

    if (isReady(images.flashlight)) {
      lightCtx.save();
      lightCtx.translate(player.x, player.y - 18);
      lightCtx.rotate(player.aim);
      lightCtx.globalAlpha = 0.98;
      lightCtx.drawImage(images.flashlight, 0, -252, 1004, 504);
      lightCtx.restore();
    } else {
      lightCtx.save();
      lightCtx.translate(player.x, player.y - 18);
      lightCtx.rotate(player.aim);
      var beam = lightCtx.createRadialGradient(0, 0, 24, 0, 0, 620);
      beam.addColorStop(0, "rgba(0,0,0,0.95)");
      beam.addColorStop(0.65, "rgba(0,0,0,0.65)");
      beam.addColorStop(1, "rgba(0,0,0,0)");
      lightCtx.fillStyle = beam;
      lightCtx.beginPath();
      lightCtx.moveTo(0, 0);
      lightCtx.arc(0, 0, 620, -0.37, 0.37);
      lightCtx.closePath();
      lightCtx.fill();
      lightCtx.restore();
    }

    if (muzzle > 0 && isReady(images.light)) {
      lightCtx.globalAlpha = clamp(muzzle / 0.065, 0, 1);
      lightCtx.drawImage(images.light, muzzleX - 150, muzzleY - 150, 300, 300);
    }
    lightCtx.globalAlpha = 1;
    lightCtx.globalCompositeOperation = "source-over";
    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawGlows() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < fires.length; i++) {
      var f = fires[i];
      var flicker = 0.76 + Math.sin(worldTime * 8 + f.seed) * 0.16 + Math.sin(worldTime * 17 + f.seed) * 0.06;
      if (isReady(images.glow)) {
        ctx.globalAlpha = 0.28 * flicker;
        ctx.drawImage(images.glow, f.x - 82, f.y - 88, 164, 164);
      }
      if (isReady(images.fire)) {
        var fh = 34 + Math.sin(worldTime * 10 + f.seed) * 4;
        ctx.globalAlpha = 0.9;
        ctx.drawImage(images.fire, f.x - fh / 2, f.y + 12 - fh, fh, fh);
      }
    }
    if (muzzle > 0 && isReady(images.glow)) {
      ctx.globalAlpha = clamp(muzzle / 0.065, 0, 1) * 0.6;
      ctx.drawImage(images.glow, muzzleX - 55, muzzleY - 55, 110, 110);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawMuzzleFlash() {
    if (muzzle <= 0 || !isReady(images.muzzleFlash)) return;
    var scale = 1.9;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = clamp(muzzle / 0.065, 0, 1);
    ctx.translate(muzzleX, muzzleY);
    ctx.rotate(player.aim);
    ctx.drawImage(images.muzzleFlash, 0, -16 * scale, 32 * scale, 32 * scale);
    ctx.restore();
  }

  function drawBossBar() {
    if (mode !== "playing") return;
    var boss = null;
    for (var i = 0; i < enemies.length; i++) {
      if (enemies[i].type === "boss" && !enemies[i].dying) {
        boss = enemies[i];
        break;
      }
    }
    if (!boss) return;
    var width = 430;
    var x = W / 2 - width / 2;
    var y = 52;
    var ratio = clamp(boss.hp / boss.maxHp, 0, 1);
    ctx.save();
    ctx.fillStyle = "rgba(4, 5, 8, 0.78)";
    ctx.fillRect(x - 1, y - 17, width + 2, 34);
    ctx.fillStyle = "rgba(216, 207, 174, 0.12)";
    ctx.fillRect(x, y, width, 6);
    ctx.fillStyle = "#b52a30";
    ctx.fillRect(x, y, width * ratio, 6);
    ctx.fillStyle = "#e2a343";
    ctx.font = "9px Silkscreen, monospace";
    ctx.textAlign = "center";
    ctx.fillText("THE WARDEN", W / 2, y - 5);
    ctx.fillStyle = "rgba(216, 207, 174, 0.55)";
    ctx.font = "12px VT323, monospace";
    ctx.fillText(Math.ceil(boss.hp) + " / " + boss.maxHp, W / 2, y + 23);
    ctx.restore();
  }

  function drawSticks() {
    if (mode !== "playing") return;
    ctx.save();
    ctx.lineWidth = 1;
    if (touchMove) {
      var knobX = touchMove.startX + touchMove.dx * 40;
      var knobY = touchMove.startY + touchMove.dy * 40;
      ctx.strokeStyle = "rgba(216, 207, 174, 0.34)";
      ctx.beginPath();
      ctx.arc(touchMove.startX, touchMove.startY, 44, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "rgba(216, 207, 174, 0.16)";
      ctx.beginPath();
      ctx.arc(knobX, knobY, 18, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(216, 207, 174, 0.6)";
      ctx.stroke();
    }
    if (touchAim) {
      var ax = touchAim.x == null ? touchAim.startX : touchAim.x;
      var ay = touchAim.y == null ? touchAim.startY : touchAim.y;
      var dx = ax - touchAim.startX;
      var dy = ay - touchAim.startY;
      var len = Math.hypot(dx, dy) || 1;
      var limit = Math.min(44, len);
      var kx = touchAim.startX + (dx / len) * limit;
      var ky = touchAim.startY + (dy / len) * limit;
      ctx.strokeStyle = "rgba(192, 48, 52, 0.5)";
      ctx.beginPath();
      ctx.arc(touchAim.startX, touchAim.startY, 44, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "rgba(192, 48, 52, 0.2)";
      ctx.beginPath();
      ctx.arc(kx, ky, 18, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(226, 87, 63, 0.8)";
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCrosshair() {
    if (!finePointer || !mouse.inside || mode !== "playing") return;
    ctx.save();
    ctx.translate(mouse.x, mouse.y);
    ctx.strokeStyle = "rgba(216, 207, 174, 0.68)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-9, 0); ctx.lineTo(-4, 0);
    ctx.moveTo(4, 0); ctx.lineTo(9, 0);
    ctx.moveTo(0, -9); ctx.lineTo(0, -4);
    ctx.moveTo(0, 4); ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.fillStyle = "rgba(226, 87, 63, 0.95)";
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function drawDamageOverlay() {
    if (mode === "playing" && player.hp <= 30) {
      var pulse = 0.1 + Math.sin(worldTime * 4.2) * 0.045;
      var grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
      grad.addColorStop(0, "rgba(120, 12, 16, 0)");
      grad.addColorStop(1, "rgba(120, 12, 16, " + pulse + ")");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
    if (hitFlash > 0) {
      ctx.fillStyle = "rgba(140, 16, 20, " + hitFlash * 0.16 + ")";
      ctx.fillRect(0, 0, W, H);
    }
  }

  function renderFrame() {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#04060a";
    ctx.fillRect(0, 0, W, H);

    var offsetX = 0;
    var offsetY = 0;
    if (!reduceMotion && shake > 0.02) {
      offsetX = rand(-1, 1) * shake * 9;
      offsetY = rand(-1, 1) * shake * 7;
    }
    ctx.save();
    ctx.translate(offsetX, offsetY);

    drawBackground();
    drawDecals();

    var list = [];
    for (var i = 0; i < props.length; i++) list.push({ y: props[i].y, type: "prop", ref: props[i] });
    for (var e = 0; e < enemies.length; e++) list.push({ y: enemies[e].y, type: "enemy", ref: enemies[e] });
    list.push({ y: player.y, type: "player", ref: player });
    list.sort(function (a, b) { return a.y - b.y; });
    for (var l = 0; l < list.length; l++) {
      if (list[l].type === "prop") drawProp(list[l].ref);
      else if (list[l].type === "enemy") drawEnemy(list[l].ref);
      else drawPlayer();
    }

    drawParticles(false);
    drawCasings();
    drawLighting();
    drawGlows();
    drawParticles(true);
    drawTracers();
    drawMuzzleFlash();
    drawBossBar();
    drawSticks();
    drawCrosshair();
    drawDamageOverlay();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ loop */
  function loop(ts) {
    if (!running) return;
    var dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 0.016;
    lastTs = ts;
    update(dt);
    renderFrame();
    rafId = window.requestAnimationFrame(loop);
  }

  function ensureLoop() {
    if (running || !simVisible || document.hidden) return;
    running = true;
    lastTs = 0;
    rafId = window.requestAnimationFrame(loop);
  }

  function stopLoop() {
    running = false;
    window.cancelAnimationFrame(rafId);
  }

  if (viewport && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      simVisible = entries[0].isIntersecting;
      if (!simVisible) stopLoop();
      else ensureLoop();
    }, { threshold: 0.02 }).observe(viewport);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopLoop();
      mouse.down = false;
    } else {
      ensureLoop();
    }
  });

  window.addEventListener("resize", function () {
    if (!running) renderFrame();
  });

  resetGame();
  if (ready) ensureLoop();
})();

