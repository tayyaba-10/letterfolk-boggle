import { firebaseConfig } from './firebase-config.js';

const FALLBACK_WORDS = `
able about above absent accept across act action active actor add after again age ago agree air all allow alone along also always am among an and angel anger angle animal answer any apart apple area arm around art as ask at away baby back bad bag bake ball band bank bar base basic basket bath be beach bear beat beautiful bed bee been before begin behind believe bell below best better between big bird birth bit black blank block blue board boat body book born both bottle bottom box boy brain branch brave bread break bright bring broad brother brown build burn bus business busy but butter buy by cake call calm came can cannot cap car care carry case cat catch cause cell chair chance change cheap check cheer chess chest chick child children choice choose city class clean clear climb clock close cloud coach coast coat coin cold collect color come comfort common company cool copper copy corner correct cost cotton could count country course court cousin cover cow create cross crowd cry cup cut dark data date daughter day dead deal dear decide deep degree depend desk detail die different dinner direction dish distance do dog done door down draw dream dress drink drive drop dry during each early earth east easy eat edge education effect egg eight either electric else end enemy energy engine enough enter equal escape evening event ever every exact example eye face fact fair fall family fan far farm fast father favorite fear feed feel feet few field fight figure fill film find fine finger finish fire first fish fit five floor flower fly focus follow food foot for force forest forget form forward found four frame free fresh friend from front fruit full fun future game garden gate gather gentle get giant gift girl give glad glass go goal gold good grass great green grew ground group grow guess guide hair half hand happen happy hard has hat have he head hear heart heat heavy hello help her here high history hit hold hole home hope horse hot hour house how human hunt ice idea if imagine important in inside into invite island it job join joy jump just keep key kid kind king kitchen knee know lake land large last late laugh law lead leaf learn leave left leg less lesson let letter level life light like line lion list little live local long look lose lot love luck machine made magic main make man many map mark market matter may me mean measure meet member men mention message middle might milk mind minute miss mix model money monkey month moon more morning most mountain move much music must my name near necessary need never new next nice night no noise north not note nothing notice now number ocean of off offer office often oil old on once one only open or orange order other our out outside over own page pair paper parent part party pass past path pattern pay peace pen people perfect person pet phone photograph pick picture piece pig pink place plan plant play please point pool poor popular possible power practice present press pretty price print prize problem process product promise protect proud prove provide public pull push put queen quick quiet quite race radio rain raise ran rapid rate rather reach read ready real really reason receive red remember rest return rich right ring rise river road rock room rose round row rule run sad safe said sail same sand save saw say school science sea season seat second see seed seem self sell send sense sentence separate series serious serve set seven several shape share she shoe shop short show side sign silver simple since sing single sister sit situation six size sleep slowly small smile smoke so soft some someone something sometimes song soon sort sound south space speak special spell spend spin spoon spot spring staff stage stand star start state stay steel step stick still stop store story straight street strong student study stuff style subject such sudden sugar summer sun sure surprise sweet swim system table take talk tall taste teach team tell ten test than thank that the their them then there these they thing think third this those thought three through throw tie time tiny tired to today together told too took top total touch town trade train travel treat tree trip trouble true try turn two under understand union until up us use usual vacation value van very view visit voice vote wait walk wall want war warm wash watch water way we wear weather week weight well west what when where which while white who whole why wide wife win window wish with woman wonder word work world worry worth write wrong yard year yellow yes yet you young your zebra zoo about along already almost alone another answer anyone anyway appear around arrive artist asleep attack autumn balance balloon banana become before begin believe below blanket blossom border bottle bounce brave bridge bright brother bubble bucket candle capable careful carry castle center century chance channel chapter charm choose circle climate clever climb clock coast collect color common compass complete concert corner country courage cousin create creature crystal curious current cushion danger dance decide decorate deliver depend desert detail develop diamond differ dinner discover discuss distance divide dolphin door dragon drawer dream early earth east echo edge effort eight elder electric elephant else empty end enemy engine enjoy enough enter entire escape evening every exact example excite exercise exist explain explore extra family famous feather feeling festival field figure fill final finger finish fish flame flavor focus follow forest forget forgive frame freedom fresh Friday friend gentle get giggle ginger glass glow golden govern graceful grape grass green guitar habit happy harbor harvest health heart heavy hidden high highway history hollow holiday honesty honor horizon human idea imagine improve include indeed industry innocent inside instead interest invent island ivory jacket journey joyful judge jungle keeper kettle kitchen kitten label ladder language lantern layer lemon library listen little lizard lonely lucky luggage magic magnet manner marble market melody memory message midnight minute miracle mirror monkey mountain movie musician mystery nature nearby neighbor nervous never noodle notice number nutmeg ocean offer office often orange orbit order ordinary original outside oxygen page palace paper parent parking partner patience peace pebble people pepper perfect perhaps person piano picnic picture pillow planet planet please pocket poetry pollen popular possible practice present pretty problem promise puzzle quality question quiet rabbit rainbow random rapid rather reader ready reason recipe record recycle regular remember remind repair repeat reply result rhythm ribbon river rocket rotate round royal rubber ruler runner safety sailor salad sample satisfy Saturday scatter school science season secret section select sentence series settle shadow share shelter shining signal silent silver simple sister sketch skill sleep slice smooth soccer social soft solar solution something sparkle speaker special speed spell spice spiral spirit splendid spoon spring square squirrel stable stadium station steady stomach stone story strawberry strength stretch student subject success summer Sunday sunny support surprise sweater sweet swim symbol table talent teacher team tender tennis texture thank theater thick thirst thoughtful thousand ticket tidy tiger timber tiny toast together tomorrow topic total tourist toward travel treasure treat triangle trouble tunnel twenty type umbrella uncle understand uniform unique unit unusual useful vacation valley valuable vanilla vanish victory village violin visual voice volcano volunteer wander warm warning water watermelon whisper window winter wisdom wonderful wonder wooden world worry writer yellow yesterday youthful zigzag
`.trim().toLowerCase().split(/\s+/);

const DICE = [
  'aaeegn', 'abbjoo', 'achops', 'affkps', 'aoottw', 'cimotu', 'deilrx', 'delrvy',
  'distty', 'eeghnw', 'eeinsu', 'ehrtvw', 'eiosst', 'elrtty', 'himnqu', 'hlnnrz'
];
const MAX_COINS = 15;
const ROUND_SECONDS = 120;
const XP_PER_LEVEL = 120;
const COIN_ECONOMY_VERSION = 2;
const LETTER_POINTS = { 3: 1, 4: 1, 5: 2, 6: 3, 7: 5 };
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

let profile = loadProfile();
let mode = 'solo';
let board = [];
let possibleWords = [];
let foundWords = new Set();
let roundActive = false;
let selecting = false;
let path = [];
let remainingSeconds = ROUND_SECONDS;
let timerId = null;
let blazeUntil = 0;
let roundDuration = ROUND_SECONDS;
let roundPaused = false;
let pausedAt = 0;
let usedBoosters = new Set();
let selectedFreeBooster = 'spin';
let freeBoosterName = null;
let freeBoosterAvailable = false;
let roomEntryCharged = false;
let toastId = null;
let traceFeedbackId = null;
let audioContext = null;
let musicTimerId = null;
let musicStep = 0;
let firebase = null;
let auth = null;
let db = null;
let roomUnsubscribe = null;
let wordsUnsubscribe = null;
let currentRoom = null;
let roomStartHandled = false;
let roomWords = [];
let gameStartAt = 0;

let WORDS = [...FALLBACK_WORDS];
let trie = makeTrie(WORDS);
let dictionaryReady = false;
let tileBonuses = Array(16).fill(null);

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem('letterfolk-profile') || '{}');
    const savedCoins = Number.isInteger(saved.coins) ? Math.min(MAX_COINS, Math.max(0, saved.coins)) : MAX_COINS;
    const refundedCoins = saved.entryPending === true ? Math.min(MAX_COINS, savedCoins + 1) : savedCoins;
    return {
      coins: saved.coinEconomyVersion === COIN_ECONOMY_VERSION ? refundedCoins : Math.max(1, refundedCoins),
      coinEconomyVersion: COIN_ECONOMY_VERSION,
      entryPending: false,
      xp: Number.isFinite(saved.xp) ? Math.max(0, saved.xp) : 0,
      soundEnabled: typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : true,
      roundsPlayed: Number.isInteger(saved.roundsPlayed) ? Math.max(0, saved.roundsPlayed) : 0,
      averageScore: Number.isFinite(saved.averageScore) ? Math.max(0, saved.averageScore) : 0,
      wins: Number.isInteger(saved.wins) ? saved.wins : 0,
      losses: Number.isInteger(saved.losses) ? saved.losses : 0,
      name: typeof saved.name === 'string' ? saved.name : '',
      lastPlayed: saved.lastPlayed || '',
      streak: Number.isInteger(saved.streak) ? saved.streak : 0,
      lastResult: saved.lastResult || ''
    };
  } catch (error) {
    console.error('Could not read the saved player profile.', error);
    return { coins: MAX_COINS, coinEconomyVersion: COIN_ECONOMY_VERSION, entryPending: false, xp: 0, soundEnabled: true, roundsPlayed: 0, averageScore: 0, wins: 0, losses: 0, name: '', lastPlayed: '', streak: 0, lastResult: '' };
  }
}

function saveProfile() {
  try {
    localStorage.setItem('letterfolk-profile', JSON.stringify(profile));
  } catch (error) {
    console.error('Could not save the player profile.', error);
    showToast('Your progress could not be saved on this device.');
  }
  renderProfile();
}

function level() {
  return Math.floor(profile.xp / XP_PER_LEVEL) + 1;
}

function levelName(value) {
  if (value >= 10) return 'Word wizard';
  if (value >= 7) return 'Letter legend';
  if (value >= 4) return 'Word explorer';
  if (value >= 2) return 'Curious solver';
  return 'Curious beginner';
}

function renderProfile() {
  const xpInLevel = profile.xp % XP_PER_LEVEL;
  const xpProgress = (xpInLevel / XP_PER_LEVEL) * 100;
  $('#coin-count').textContent = String(profile.coins);
  $('#level-badge').textContent = String(level()).padStart(2, '0');
  $('#level-title').textContent = levelName(level());
  $('#level-progress').textContent = `Level ${level()} · ${xpInLevel}/${XP_PER_LEVEL} XP`;
  $('#level-xp-fill').style.width = `${xpProgress}%`;
  $('.level-summary .xp-track').setAttribute('aria-valuenow', String(xpInLevel));
  $('#game-level-label').textContent = `LEVEL ${String(level()).padStart(2, '0')}`;
  $('#profile-initials').textContent = (profile.name.trim()[0] || 'P').toUpperCase();
  $('#streak-count').textContent = String(profile.streak);
  $('.streak-number small').textContent = profile.streak === 1 ? 'day' : 'days';
  $('#sound-label').textContent = profile.soundEnabled ? 'Sound on' : 'Sound off';
  $('#sound-toggle').setAttribute('aria-pressed', String(profile.soundEnabled));
  $('#sound-toggle').setAttribute('aria-label', profile.soundEnabled ? 'Turn music and sounds off' : 'Turn music and sounds on');
}

function getAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  if (!audioContext) audioContext = new AudioContextConstructor();
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch((error) => console.error('Could not resume game audio.', error));
  }
  return audioContext;
}

function playTone(frequency, duration = 0.16, volume = 0.035, type = 'sine', delay = 0) {
  if (!profile.soundEnabled) return;
  const context = getAudioContext();
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playTileSound(step) {
  const notes = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
  playTone(notes[step % notes.length], 0.075, 0.026, 'triangle');
}

function playCorrectSound() {
  [523.25, 659.25, 783.99].forEach((frequency, index) => playTone(frequency, 0.22, 0.05, 'sine', index * 0.075));
}

function playWrongSound() {
  playTone(220, 0.18, 0.045, 'triangle');
  playTone(164.81, 0.2, 0.04, 'triangle', 0.11);
}

function startBackgroundMusic() {
  if (!profile.soundEnabled || !roundActive || musicTimerId || !getAudioContext()) return;
  const melody = [392, 493.88, 587.33, 493.88, 440, 523.25, 659.25, 523.25];
  const bass = [196, 220, 174.61, 196];
  musicStep = 0;
  musicTimerId = setInterval(() => {
    if (!profile.soundEnabled || !roundActive || roundPaused) return;
    playTone(melody[musicStep % melody.length], 0.42, 0.014, 'sine');
    if (musicStep % 4 === 0) playTone(bass[(musicStep / 4) % bass.length], 0.62, 0.012, 'triangle');
    musicStep += 1;
  }, 560);
}

function stopBackgroundMusic() {
  clearInterval(musicTimerId);
  musicTimerId = null;
}

function toggleSound() {
  profile.soundEnabled = !profile.soundEnabled;
  saveProfile();
  if (profile.soundEnabled) startBackgroundMusic();
  else stopBackgroundMusic();
}

function makeTrie(words) {
  const root = { children: Object.create(null), word: false };
  for (const word of new Set(words)) {
    if (word.length < 3 || !/^[a-z]+$/.test(word)) continue;
    let node = root;
    for (const char of word) node = node.children[char] ||= { children: Object.create(null), word: false };
    node.word = true;
  }
  return root;
}

async function loadExpandedDictionary() {
  const status = $('#dictionary-status');
  const controls = [$('#start-button'), $('#create-room-button'), $('#join-room-button')];
  controls.forEach((button) => { button.disabled = true; });
  try {
    const response = await fetch('./words.txt');
    if (!response.ok) throw new Error(`Dictionary request failed with HTTP ${response.status}.`);
    const words = [...new Set((await response.text()).split(/\r?\n/).map((word) => word.trim())
      .filter((word) => word.length >= 3 && word.length <= 17 && /^[a-z]+$/.test(word)))];
    if (words.length < 50000) throw new Error(`Only ${words.length} usable dictionary entries were loaded.`);
    WORDS = words;
    trie = makeTrie(WORDS);
    dictionaryReady = true;
    status.textContent = `${WORDS.length.toLocaleString()} offline words loaded`;
  } catch (error) {
    console.error('Could not load the expanded dictionary.', error);
    dictionaryReady = true;
    status.classList.add('error');
    status.textContent = `Expanded word list unavailable; using the smaller ${new Set(WORDS).size}-word backup.`;
    showToast('The expanded dictionary could not load. Check the app files and refresh.');
  } finally {
    controls.forEach((button) => { button.disabled = false; });
  }
}

function scoreWord(word) {
  return scoreWordPath(word, findBestPath(word));
}

function scoreWordPath(word, usedPath) {
  const basePoints = LETTER_POINTS[word.length] || (word.length >= 8 ? 11 : 0);
  if (!usedPath) return basePoints;
  const multiplier = usedPath.some((index) => tileBonuses[index] === 'triple')
    ? 3
    : usedPath.some((index) => tileBonuses[index] === 'double') ? 2 : 1;
  const bonusPoints = usedPath.some((index) => tileBonuses[index] === 'star') ? 3 : 0;
  return basePoints * multiplier + bonusPoints;
}

function makeTileBonuses() {
  const bonuses = Array(16).fill(null);
  const positions = Array.from({ length: 16 }, (_, index) => index).sort(() => Math.random() - 0.5);
  positions.slice(0, 2).forEach((index) => { bonuses[index] = 'double'; });
  bonuses[positions[2]] = 'triple';
  bonuses[positions[3]] = 'star';
  return bonuses;
}

function randomBoard() {
  let bestBoard = [];
  let bestWords = [];
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const shuffled = [...DICE].sort(() => Math.random() - 0.5);
    const next = shuffled.map((die) => {
      const face = die[Math.floor(Math.random() * die.length)];
      return face === 'q' ? 'qu' : face;
    });
    const solutions = findWords(next);
    if (solutions.length > bestWords.length) {
      bestBoard = next;
      bestWords = solutions;
    }
    if (solutions.length >= 8) return { board: next, words: solutions, bonuses: makeTileBonuses() };
  }
  return { board: bestBoard, words: bestWords, bonuses: makeTileBonuses() };
}

function findWords(letters) {
  const found = new Set();
  const visited = new Uint8Array(16);
  function walk(index, node, text) {
    const tile = letters[index];
    let current = node;
    for (const char of tile) {
      current = current.children[char];
      if (!current) return;
    }
    text += tile;
    if (current.word) found.add(text);
    visited[index] = 1;
    const row = Math.floor(index / 4);
    const col = index % 4;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r > 3 || c < 0 || c > 3) continue;
        const neighbor = r * 4 + c;
        if (!visited[neighbor]) walk(neighbor, current, text);
      }
    }
    visited[index] = 0;
  }
  for (let i = 0; i < 16; i += 1) walk(i, trie, '');
  return [...found].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

function findPath(target, letters = board) {
  const lower = target.toLowerCase();
  const visited = new Uint8Array(16);
  function walk(index, offset, result) {
    const tile = letters[index];
    if (!lower.startsWith(tile, offset)) return null;
    const nextOffset = offset + tile.length;
    if (nextOffset === lower.length) return [...result, index];
    visited[index] = 1;
    const row = Math.floor(index / 4);
    const col = index % 4;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r > 3 || c < 0 || c > 3) continue;
        const neighbor = r * 4 + c;
        if (!visited[neighbor]) {
          const found = walk(neighbor, nextOffset, [...result, index]);
          if (found) {
            visited[index] = 0;
            return found;
          }
        }
      }
    }
    visited[index] = 0;
    return null;
  }
  for (let i = 0; i < 16; i += 1) {
    const found = walk(i, 0, []);
    if (found) return found;
  }
  return null;
}

function findBestPath(target) {
  const lower = target.toLowerCase();
  const visited = new Uint8Array(16);
  const path = [];
  let bestPath = null;
  let bestScore = -1;
  function walk(index, offset) {
    const tile = board[index];
    if (!lower.startsWith(tile, offset)) return;
    const nextOffset = offset + tile.length;
    path.push(index);
    if (nextOffset === lower.length) {
      const score = scoreWordPath(lower, path);
      if (score > bestScore) {
        bestScore = score;
        bestPath = [...path];
      }
      path.pop();
      return;
    }
    visited[index] = 1;
    const row = Math.floor(index / 4);
    const col = index % 4;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r > 3 || c < 0 || c > 3) continue;
        const neighbor = r * 4 + c;
        if (!visited[neighbor]) walk(neighbor, nextOffset);
      }
    }
    visited[index] = 0;
    path.pop();
  }
  for (let index = 0; index < 16; index += 1) walk(index, 0);
  return bestPath;
}

function renderBoard() {
  const grid = $('#board');
  grid.innerHTML = '';
  $('#trace-path').classList.remove('active');
  $('#trace-line').setAttribute('points', '');
  board.forEach((letter, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.setAttribute('role', 'gridcell');
    tile.setAttribute('aria-label', `${letter === 'qu' ? 'Qu' : letter.toUpperCase()}, tile ${index + 1}`);
    tile.dataset.index = String(index);
    tile.textContent = letter === 'qu' ? 'Qu' : letter.toUpperCase();
    const bonus = tileBonuses[index];
    if (bonus) {
      tile.classList.add(`tile-${bonus}`);
      const badge = document.createElement('span');
      badge.className = 'tile-bonus';
      badge.textContent = bonus === 'star' ? '+3' : bonus === 'double' ? '2×' : '3×';
      tile.append(badge);
      tile.setAttribute('aria-label', `${letter === 'qu' ? 'Qu' : letter.toUpperCase()}, ${badge.textContent} bonus tile, tile ${index + 1}`);
    }
    grid.append(tile);
  });
  grid.querySelectorAll('.tile').forEach((tile) => tile.addEventListener('pointerdown', beginSelection));
}

function renderFoundWords() {
  const list = $('#found-words');
  list.replaceChildren();
  $('#word-count').textContent = `(${foundWords.size})`;
  if (!foundWords.size) {
    const empty = document.createElement('span');
    empty.className = 'empty-words';
    empty.innerHTML = 'Your lovely words<br>will show up here.';
    list.append(empty);
    return;
  }
  [...foundWords].sort((a, b) => b.length - a.length || a.localeCompare(b)).forEach((word) => {
    const chip = document.createElement('span');
    chip.className = 'word-chip';
    chip.textContent = word;
    list.append(chip);
  });
  list.scrollTop = list.scrollHeight;
}

function beginSelection(event) {
  if (!roundActive || roundPaused || event.button > 0) return;
  event.preventDefault();
  clearTimeout(traceFeedbackId);
  $('#trace-preview').classList.remove('success', 'error');
  selecting = true;
  path = [];
  addTileToPath(Number(event.currentTarget.dataset.index));
}

function addTileToPath(index) {
  if (path.includes(index) || !selecting) return;
  if (path.length) {
    const previous = path[path.length - 1];
    const rowGap = Math.abs(Math.floor(previous / 4) - Math.floor(index / 4));
    const colGap = Math.abs((previous % 4) - (index % 4));
    if (rowGap > 1 || colGap > 1 || (!rowGap && !colGap)) return;
  }
  path.push(index);
  playTileSound(path.length - 1);
  updateSelection();
}

function updateSelection() {
  $$('.tile').forEach((tile) => {
    const step = path.indexOf(Number(tile.dataset.index));
    tile.classList.toggle('selected', step >= 0);
    if (step >= 0) tile.dataset.step = String(step + 1);
    else delete tile.dataset.step;
  });
  const word = path.map((index) => board[index]).join('');
  $('#current-word').textContent = word ? word.toUpperCase() : '—';
  $('#trace-status').textContent = word ? `${word.length} LETTER${word.length === 1 ? '' : 'S'} · KEEP GOING` : 'DRAG TO SPELL';
  const letters = $('#trace-letters');
  letters.replaceChildren();
  if (path.length) {
    path.forEach((index) => {
      const letter = document.createElement('span');
      letter.className = 'trace-letter';
      letter.textContent = board[index].toUpperCase();
      letters.append(letter);
    });
  } else {
    const empty = document.createElement('span');
    empty.className = 'trace-empty';
    empty.textContent = 'Your letters will appear here';
    letters.append(empty);
  }
  drawSelectionPath();
}

function drawSelectionPath() {
  const boardElement = $('#board');
  const bounds = boardElement.getBoundingClientRect();
  $('#trace-path').setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
  const points = path.map((index) => {
    const tile = $(`.tile[data-index="${index}"]`);
    const tileBounds = tile.getBoundingClientRect();
    const x = tileBounds.left - bounds.left + tileBounds.width / 2;
    const y = tileBounds.top - bounds.top + tileBounds.height / 2;
    return `${x},${y}`;
  });
  $('#trace-line').setAttribute('points', points.join(' '));
  $('#trace-path').classList.toggle('active', points.length > 1);
}

function showTraceFeedback(word, message, result, usedPath = []) {
  clearTimeout(traceFeedbackId);
  const preview = $('#trace-preview');
  preview.classList.toggle('success', result === 'success');
  preview.classList.toggle('error', result === 'error');
  $('#trace-status').textContent = message;
  $('#current-word').textContent = word ? word.toUpperCase() : '—';
  const letters = $('#trace-letters');
  letters.replaceChildren();
  const tiles = usedPath.length ? usedPath.map((index) => board[index].toUpperCase()) : [...word.toUpperCase()];
  tiles.forEach((character) => {
    const letter = document.createElement('span');
    letter.className = 'trace-letter';
    letter.textContent = character;
    letters.append(letter);
  });
  if (!word) {
    const empty = document.createElement('span');
    empty.className = 'trace-empty';
    empty.textContent = 'Your letters will appear here';
    letters.append(empty);
  }
  traceFeedbackId = setTimeout(() => {
    preview.classList.remove('success', 'error');
    $('#trace-status').textContent = 'DRAG TO SPELL';
    $('#current-word').textContent = '—';
    letters.replaceChildren();
    const empty = document.createElement('span');
    empty.className = 'trace-empty';
    empty.textContent = 'Your letters will appear here';
    letters.append(empty);
  }, 1600);
}

function endSelection() {
  if (!selecting) return;
  selecting = false;
  const usedPath = [...path];
  const word = usedPath.map((index) => board[index]).join('');
  path = [];
  $$('.tile').forEach((tile) => {
    tile.classList.remove('selected');
    delete tile.dataset.step;
  });
  $('#trace-path').classList.remove('active');
  $('#trace-line').setAttribute('points', '');
  if (word) submitWord(word, usedPath);
}

document.addEventListener('pointermove', (event) => {
  if (!selecting) return;
  const tile = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('.tile');
  if (tile) addTileToPath(Number(tile.dataset.index));
});
document.addEventListener('pointerup', endSelection);
document.addEventListener('pointercancel', endSelection);
window.addEventListener('resize', () => {
  if (selecting) drawSelectionPath();
});

function submitWord(word, usedPath) {
  if (!roundActive || roundPaused) return;
  if (word.length < 3) {
    playWrongSound();
    showTraceFeedback(word, 'NEED 3+ LETTERS', 'error', usedPath);
    showToast('Words need at least 3 letters.');
    flashPathTiles(usedPath, 'feedback-wrong');
    return;
  }
  if (!possibleWords.includes(word)) {
    playWrongSound();
    showTraceFeedback(word, 'NOT ON THIS BOARD', 'error', usedPath);
    flashPathTiles(usedPath, 'feedback-wrong');
    showToast('That word isn’t on this board — keep searching!');
    return;
  }
  if (foundWords.has(word)) {
    playWrongSound();
    showTraceFeedback(word, 'ALREADY FOUND', 'error', usedPath);
    flashPathTiles(usedPath, 'feedback-wrong');
    showToast('You already found that one!');
    return;
  }
  foundWords.add(word);
  const multiplier = Date.now() < blazeUntil ? 2 : 1;
  const points = scoreWordPath(word, usedPath) * multiplier;
  $('#player-score').textContent = String(Number($('#player-score').textContent) + points);
  renderFoundWords();
  playCorrectSound();
  showTraceFeedback(word, `NICE! +${points} POINT${points === 1 ? '' : 'S'}`, 'success', usedPath);
  flashPathTiles(usedPath, 'feedback-correct');
  if (mode === 'friends' && currentRoom) recordRoomWord(word, usedPath);
}

function flashPathTiles(usedPath, className) {
  usedPath.forEach((index) => $(`.tile[data-index="${index}"]`)?.classList.add(className));
  setTimeout(() => usedPath.forEach((index) => $(`.tile[data-index="${index}"]`)?.classList.remove(className)), 520);
}

function setMode(nextMode) {
  mode = nextMode;
  $$('.mode-option').forEach((button) => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $('#solo-options').classList.toggle('hidden', mode !== 'solo');
  $('#friends-options').classList.toggle('hidden', mode !== 'friends');
  $('#start-button').classList.toggle('hidden', mode === 'friends');
  if (mode === 'solo') $('#start-button').innerHTML = '<span>Start a round</span><span aria-hidden="true">↗</span>';
  $('#friend-list-card').classList.toggle('hidden', mode !== 'friends');
  if (mode === 'solo') disconnectRoom();
}

function showScreen(name) {
  $('#home-screen').classList.toggle('hidden', name !== 'home');
  $('#game-screen').classList.toggle('hidden', name !== 'game');
  $('#results-screen').classList.toggle('hidden', name !== 'results');
  if (name === 'game') startBackgroundMusic();
  else stopBackgroundMusic();
}

function startSoloRound() {
  if (!dictionaryReady) {
    showToast('The dictionary is still loading. Try again in a moment.');
    return;
  }
  if (profile.coins < 1) {
    showToast('You need 1 coin to enter a round. Finish a round to earn more.');
    return;
  }
  openPowerupPicker();
}

function openPowerupPicker() {
  selectedFreeBooster = 'spin';
  $$('.powerup-choice').forEach((button) => {
    const selected = button.dataset.powerup === selectedFreeBooster;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  $('#powerup-balance').textContent = `Your coins: ${profile.coins} ✦ · round entry: 1 ✦`;
  $('#confirm-round-start').disabled = profile.coins < 1;
  $('#powerup-dialog-note').textContent = mode === 'friends'
    ? 'Each player spends 1 coin to enter. The room shares the host’s free power-up; extra boosts cost 1 coin each.'
    : 'This round costs 1 coin. Choose one free boost; extra power-ups cost 1 coin each.';
  $('#powerup-dialog').showModal();
}

function confirmRoundStart() {
  if (mode === 'friends') {
    if (currentRoom?.status !== 'waiting') {
      showToast('Create or join a waiting room before starting.');
      return;
    }
    $('#powerup-dialog').close();
    startRoomRound(selectedFreeBooster);
    return;
  }
  if (!spendCoin('enter a round')) return;
  profile.entryPending = true;
  saveProfile();
  $('#powerup-dialog').close();
  disconnectRoom();
  freeBoosterName = selectedFreeBooster;
  freeBoosterAvailable = true;
  const generated = randomBoard();
  board = generated.board;
  possibleWords = generated.words;
  tileBonuses = generated.bonuses;
  beginRound({ shared: false });
}

function beginRound({ shared, startAt, duration, roomBoard, roomBonuses } = {}) {
  if (roomBoard) board = roomBoard;
  if (roomBonuses) tileBonuses = roomBonuses;
  if (!possibleWords.length || roomBoard) possibleWords = findWords(board);
  foundWords = new Set();
  roomWords = [];
  usedBoosters = new Set();
  if (shared) freeBoosterName = currentRoom?.freeBooster || null;
  freeBoosterAvailable = Boolean(freeBoosterName);
  blazeUntil = 0;
  roundPaused = false;
  pausedAt = 0;
  $('#pause-overlay').classList.add('hidden');
  remainingSeconds = duration || ROUND_SECONDS;
  roundDuration = duration || ROUND_SECONDS;
  gameStartAt = startAt || Date.now();
  roundActive = true;
  roomStartHandled = true;
  $('#player-score').textContent = '0';
  $('#opponent-score').textContent = '0';
  $('#opponent-label').textContent = shared ? 'FRIENDS' : 'BRAIN';
  $('#game-mode-label').textContent = shared ? 'FRIENDS ROUND' : 'SOLO ROUND';
  $('#room-banner').classList.toggle('hidden', !shared);
  $('#room-banner').textContent = shared && currentRoom ? `Room ${currentRoom.code} · share this code with your friends` : '';
  $('#pause-button').disabled = shared;
  $('#pause-button').setAttribute('aria-label', shared ? 'Pause unavailable during shared rounds' : 'Pause round');
  $('#pause-button').title = shared ? 'Shared rounds use one timer for everyone.' : 'Pause this round';
  $('#friend-list-card').classList.toggle('hidden', !shared);
  $('#hint-card').classList.add('hidden');
  $('#found-words').replaceChildren();
  $('#trace-preview').classList.remove('success', 'error');
  $('#trace-status').textContent = 'DRAG TO SPELL';
  $('#trace-letters').replaceChildren();
  const emptyTrace = document.createElement('span');
  emptyTrace.className = 'trace-empty';
  emptyTrace.textContent = 'Your letters will appear here';
  $('#trace-letters').append(emptyTrace);
  $('#current-word').textContent = '—';
  renderBoard();
  renderFoundWords();
  updateTimerDisplay();
  $$('.booster').forEach((button) => { button.disabled = false; button.classList.remove('used'); });
  updateBoosterTags();
  showScreen('game');
  clearInterval(timerId);
  timerId = setInterval(tick, 250);
}

function tick() {
  if (!roundActive || roundPaused) return;
  if (mode === 'friends' && currentRoom?.startAt) {
    remainingSeconds = Math.max(0, currentRoom.duration - Math.floor((Date.now() - currentRoom.startAt) / 1000));
  } else {
    remainingSeconds = Math.max(0, Math.ceil((gameStartAt + roundDuration * 1000 - Date.now()) / 1000));
  }
  updateTimerDisplay();
  if (remainingSeconds <= 0) finishRound();
  if (blazeUntil && Date.now() >= blazeUntil) {
    blazeUntil = 0;
    showToast('Blaze faded — nice run!');
  }
}

function updateTimerDisplay() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  $('#timer-text').textContent = `${minutes}:${String(seconds).padStart(2, '0')}`;
  const total = mode === 'friends' && currentRoom?.duration ? currentRoom.duration : roundDuration;
  const fraction = Math.max(0, Math.min(1, remainingSeconds / total));
  $('#timer-progress').style.strokeDashoffset = String(138.23 * (1 - fraction));
  $('.timer-wrap').classList.toggle('urgent', remainingSeconds <= 15);
}

function pauseRound() {
  if (!roundActive || roundPaused) return;
  if (mode === 'friends') {
    showToast('Shared rounds cannot be paused.');
    return;
  }
  selecting = false;
  path = [];
  $$('.tile').forEach((tile) => {
    tile.classList.remove('selected');
    delete tile.dataset.step;
  });
  $('#trace-path').classList.remove('active');
  $('#trace-line').setAttribute('points', '');
  roundPaused = true;
  pausedAt = Date.now();
  clearInterval(timerId);
  timerId = null;
  $('#pause-overlay').classList.remove('hidden');
  $('#resume-button').focus();
  stopBackgroundMusic();
}

function resumeRound() {
  if (!roundActive || !roundPaused) return;
  gameStartAt += Date.now() - pausedAt;
  pausedAt = 0;
  roundPaused = false;
  $('#pause-overlay').classList.add('hidden');
  updateTimerDisplay();
  timerId = setInterval(tick, 250);
  startBackgroundMusic();
}

function finishRound() {
  if (!roundActive) return;
  roundActive = false;
  roundPaused = false;
  $('#pause-overlay').classList.add('hidden');
  clearInterval(timerId);
  timerId = null;
  if (mode === 'friends' && currentRoom) {
    if (currentRoom.hostUid === auth?.currentUser?.uid) {
      updateDocSafe('finished');
    }
    showFriendResults();
    return;
  }
  const playerScore = Number($('#player-score').textContent);
  const ai = chooseAiWords(playerScore);
  const aiScore = ai.reduce((total, word) => total + scoreWord(word), 0);
  $('#opponent-score').textContent = String(aiScore);
  const coinsEarned = awardRoundCoins(playerScore);
  const won = playerScore >= aiScore;
  const xpEarned = Math.max(10, playerScore + (won ? 20 : 0));
  const leveledUp = awardExperience(xpEarned);
  recordPlayerScore(playerScore);
  if (won) profile.wins += 1;
  else profile.losses += 1;
  updateStreak();
  profile.lastResult = won ? 'win' : 'loss';
  profile.entryPending = false;
  saveProfile();
  showResults({ playerScore, aiScore, aiWords: ai, coinsEarned, xpEarned, leveledUp, won });
}

function chooseAiWords(playerScore) {
  const candidates = possibleWords.filter((word) => !foundWords.has(word));
  const baseline = profile.roundsPlayed
    ? profile.averageScore * 0.75 + playerScore * 0.25
    : Math.max(20, playerScore);
  const expertise = 1 + Math.min(0.8, (level() - 1) * 0.06);
  const resultAdjustment = profile.lastResult === 'win' ? 1.12 : profile.lastResult === 'loss' ? 0.92 : 1;
  const targetScore = Math.max(8, baseline * expertise * resultAdjustment);
  const randomized = [...candidates].sort(() => Math.random() - 0.5);
  const chosen = [];
  let score = 0;
  for (const word of randomized) {
    const points = scoreWord(word);
    if (chosen.length === 0 || score + points <= targetScore) {
      chosen.push(word);
      score += points;
    }
    if (score >= targetScore) break;
  }
  return chosen;
}

function recordPlayerScore(score) {
  const completed = profile.roundsPlayed;
  profile.averageScore = completed
    ? (profile.averageScore * completed + score) / (completed + 1)
    : score;
  profile.roundsPlayed = completed + 1;
}

function awardRoundCoins(score) {
  const reward = Math.max(1, Math.min(MAX_COINS, Math.floor(score / 4)));
  const earned = Math.min(reward, MAX_COINS - profile.coins);
  profile.coins += earned;
  return earned;
}

function awardExperience(amount) {
  const previousLevel = level();
  profile.xp += amount;
  return level() > previousLevel;
}

function updateStreak() {
  const today = new Date().toISOString().slice(0, 10);
  if (profile.lastPlayed !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    profile.streak = profile.lastPlayed === yesterday ? profile.streak + 1 : 1;
    profile.lastPlayed = today;
  }
}

function showResults({ playerScore, aiScore, aiWords, coinsEarned, xpEarned, leveledUp, won }) {
  $('#result-title').textContent = won ? 'Lovely word work.' : 'The board had more to say.';
  $('#result-subtitle').textContent = won
    ? 'You out-worded your brainy rival. Your next one is already a little sharper.'
    : 'Your brainy rival found a few more this time. You’ll get them next round.';
  $('#final-score').textContent = String(playerScore);
  $('#result-word-count').textContent = `${foundWords.size} ${foundWords.size === 1 ? 'word' : 'words'} found`;
  $('#result-coins').textContent = `+${coinsEarned} ✦`;
  renderResultExperience(xpEarned, leveledUp);
  $('#result-opponent').textContent = `Brain: ${aiScore} points · ${aiWords.length} words`;
  const list = $('#all-words-list');
  list.replaceChildren();
  $('#possible-word-count').textContent = `${possibleWords.length} ${possibleWords.length === 1 ? 'word' : 'words'}`;
  possibleWords.forEach((word) => {
    const item = document.createElement('span');
    item.className = `possible-word${foundWords.has(word) ? ' found' : ''}`;
    const label = document.createElement('span');
    label.textContent = word;
    const points = document.createElement('small');
    points.textContent = `+${scoreWord(word)}`;
    item.append(label, points);
    list.append(item);
  });
  showScreen('results');
}

function showFriendResults() {
  const playerScore = Number($('#player-score').textContent);
  const coinsEarned = awardRoundCoins(playerScore);
  const xpEarned = Math.max(10, playerScore);
  const leveledUp = awardExperience(xpEarned);
  recordPlayerScore(playerScore);
  updateStreak();
  profile.entryPending = false;
  saveProfile();
  $('#result-title').textContent = 'What a lovely round.';
  $('#result-subtitle').textContent = 'Here’s what everyone found on the board.';
  $('#final-score').textContent = String(playerScore);
  $('#result-word-count').textContent = `${foundWords.size} ${foundWords.size === 1 ? 'word' : 'words'} found`;
  $('#result-coins').textContent = `+${coinsEarned} ✦`;
  renderResultExperience(xpEarned, leveledUp);
  $('#result-opponent').textContent = roomWords.length
    ? roomWords.map((entry) => `${entry.name}: ${entry.score} pts`).join(' · ')
    : 'Friend scores will appear when everyone finishes.';
  renderAllWords();
  showScreen('results');
}

function renderResultExperience(xpEarned, leveledUp) {
  const xpInLevel = profile.xp % XP_PER_LEVEL;
  const xpProgress = (xpInLevel / XP_PER_LEVEL) * 100;
  $('#result-xp-gain').textContent = `+${xpEarned} XP`;
  $('#result-level-progress').textContent = `Level ${level()} · ${xpInLevel}/${XP_PER_LEVEL} XP`;
  $('#result-xp-fill').style.width = `${xpProgress}%`;
  $('.result-xp-track').setAttribute('aria-valuenow', String(xpInLevel));
  $('#result-level-up').classList.toggle('hidden', !leveledUp);
}

function renderAllWords() {
  const list = $('#all-words-list');
  list.replaceChildren();
  $('#possible-word-count').textContent = `${possibleWords.length} ${possibleWords.length === 1 ? 'word' : 'words'}`;
  possibleWords.forEach((word) => {
    const item = document.createElement('span');
    item.className = `possible-word${foundWords.has(word) ? ' found' : ''}`;
    item.textContent = `${word} +${scoreWord(word)}`;
    list.append(item);
  });
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastId);
  toastId = setTimeout(() => toast.classList.remove('visible'), 2300);
}

function spendCoin(reason = 'use this power-up') {
  if (profile.coins < 1) {
    showToast(`You need 1 coin to ${reason}. Finish a round to earn more.`);
    return false;
  }
  profile.coins -= 1;
  saveProfile();
  return true;
}

function updateBoosterTags() {
  $$('.booster').forEach((button) => {
    const name = button.dataset.booster;
    const tag = button.querySelector('.booster-tag');
    const used = usedBoosters.has(name);
    const free = name === freeBoosterName && freeBoosterAvailable;
    tag.textContent = used ? 'USED' : free ? 'FREE' : '1 ✦';
    tag.classList.toggle('free', free && !used);
    tag.classList.toggle('used-tag', used);
    button.disabled = !roundActive || used;
    button.classList.toggle('used', used);
  });
}

function activateBooster(name) {
  if (!roundActive || roundPaused) return;
  if (usedBoosters.has(name)) {
    showToast('You’ve already used this power-up this round.');
    return;
  }
  const activeDuration = mode === 'friends' && currentRoom ? currentRoom.duration : roundDuration;
  if (name === 'freezer' && activeDuration >= 180) {
    showToast('You already have the full 3 minutes.');
    return;
  }
  const isFree = name === freeBoosterName && freeBoosterAvailable;
  if (!isFree && !spendCoin('use an extra power-up')) return;
  if (isFree) freeBoosterAvailable = false;
  usedBoosters.add(name);
  updateBoosterTags();
  playTone(740, 0.18, 0.04, 'triangle');
  if (name === 'spin') {
    board = board.map((_, index) => board[(3 - (index % 4)) * 4 + Math.floor(index / 4)]);
    tileBonuses = tileBonuses.map((_, index) => tileBonuses[(3 - (index % 4)) * 4 + Math.floor(index / 4)]);
    possibleWords = findWords(board);
    renderBoard();
    showToast('A fresh perspective! The grid has spun.');
    if (mode === 'friends' && currentRoom) updateRoom({ board, bonuses: tileBonuses });
  } else if (name === 'freezer') {
    if (mode === 'friends' && currentRoom) {
      updateRoom({ duration: Math.min(180, currentRoom.duration + 60) });
    } else {
      roundDuration = Math.min(180, roundDuration + 60);
      remainingSeconds = Math.max(0, Math.ceil((gameStartAt + roundDuration * 1000 - Date.now()) / 1000));
    }
    updateTimerDisplay();
    showToast('Time slowed down — one more minute!');
  } else if (name === 'inspiration' || name === 'spiral') {
    showWordHints(name === 'inspiration' ? 8000 : 5000, name === 'inspiration');
  } else if (name === 'blaze') {
    blazeUntil = Date.now() + 15000;
    showToast('Blaze is on! Words score double for 15 seconds.');
  }
}

function showWordHints(duration, paths) {
  const words = possibleWords.slice(0, 3);
  const card = $('#hint-card');
  card.replaceChildren();
  const title = document.createElement('strong');
  title.textContent = paths ? 'A little inspiration…' : 'A peek at the possibilities…';
  const wordList = document.createElement('span');
  wordList.className = 'hint-words';
  wordList.textContent = words.length ? words.join('  ·  ').toUpperCase() : 'No words found';
  card.append(title, wordList);
  card.classList.remove('hidden');
  if (paths && words.length) {
    let index = 0;
    const paint = () => {
      $$('.tile').forEach((tile) => tile.classList.remove('selected'));
      const selectedPath = findBestPath(words[index]);
      if (selectedPath) selectedPath.forEach((tileIndex) => $('.tile[data-index="' + tileIndex + '"]')?.classList.add('selected'));
      index = (index + 1) % words.length;
    };
    paint();
    const interval = setInterval(paint, 1800);
    setTimeout(() => clearInterval(interval), duration);
  }
  setTimeout(() => {
    card.classList.add('hidden');
    $$('.tile').forEach((tile) => tile.classList.remove('selected'));
  }, duration);
  showToast(paths ? 'Three word paths, coming right up.' : 'Three possible words — quick, take a peek!');
}

function showHome() {
  if (roundActive && mode === 'friends' && currentRoom) {
    showToast('The shared round is still going. Finish it before leaving.');
    return;
  }
  if (roundActive && mode === 'solo' && profile.entryPending) {
    profile.coins = Math.min(MAX_COINS, profile.coins + 1);
    profile.entryPending = false;
    saveProfile();
  }
  roundActive = false;
  roundPaused = false;
  $('#pause-overlay').classList.add('hidden');
  clearInterval(timerId);
  setMode('solo');
  showScreen('home');
}

function firebaseReady() {
  return firebaseConfig.apiKey && !firebaseConfig.apiKey.includes('PASTE_')
    && firebaseConfig.projectId && !firebaseConfig.projectId.includes('PASTE_')
    && firebaseConfig.appId && !firebaseConfig.appId.includes('PASTE_');
}

async function connectFirebase() {
  if (!firebaseReady()) throw new Error('Online rooms need your Firebase web settings first. See README for the free setup.');
  if (firebase) return;
  const appSdk = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
  const authSdk = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
  const firestoreSdk = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
  firebase = { ...appSdk, ...authSdk, ...firestoreSdk };
  const app = firebase.initializeApp(firebaseConfig);
  auth = firebase.getAuth(app);
  db = firebase.getFirestore(app);
  await firebase.signInAnonymously(auth);
}

function cleanName(value) {
  const name = value.trim().replace(/[<>]/g, '').slice(0, 16);
  return name || 'Word friend';
}

function randomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}

async function createRoom() {
  if (!dictionaryReady) {
    showToast('The dictionary is still loading. Try again in a moment.');
    return;
  }
  const status = $('#online-status');
  try {
    status.classList.remove('error');
    status.textContent = 'Connecting to the room service…';
    profile.name = cleanName($('#player-name').value || profile.name);
    $('#player-name').value = profile.name;
    saveProfile();
    await connectFirebase();
    const generated = randomBoard();
    const code = randomCode();
    const uid = auth.currentUser.uid;
    const ref = firebase.doc(db, 'rooms', code);
    await firebase.setDoc(ref, {
      code,
      hostUid: uid,
      memberUids: [uid],
      players: { [uid]: { name: profile.name, score: 0 } },
      board: generated.board,
      bonuses: generated.bonuses,
      status: 'waiting',
      duration: ROUND_SECONDS,
      startAt: null,
      createdAt: Date.now()
    });
    listenRoom(code);
    status.textContent = `Room ${code} is ready. Share the code with your friends.`;
    $('#start-button').classList.remove('hidden');
    $('#start-button').innerHTML = '<span>Start the room</span><span aria-hidden="true">↗</span>';
    $('#copy-invite-button').classList.remove('hidden');
    $('#room-code-input').value = code;
    $('#room-code-input').select();
    showToast(`Room ${code} created!`);
  } catch (error) {
    reportOnlineError(error);
  }
}

async function joinRoom() {
  if (!dictionaryReady) {
    showToast('The dictionary is still loading. Try again in a moment.');
    return;
  }
  const status = $('#online-status');
  const code = $('#room-code-input').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    status.classList.add('error');
    status.textContent = 'Enter a 6-character room code.';
    return;
  }
  try {
    status.classList.remove('error');
    status.textContent = 'Looking for your friends…';
    profile.name = cleanName($('#player-name').value || profile.name);
    $('#player-name').value = profile.name;
    saveProfile();
    await connectFirebase();
    const uid = auth.currentUser.uid;
    const ref = firebase.doc(db, 'rooms', code);
    await firebase.runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(ref);
      if (!snapshot.exists()) throw new Error('No room found with that code.');
      const room = snapshot.data();
      if (room.status !== 'waiting') throw new Error('That room has already started.');
      if (room.memberUids.length >= 8 && !room.memberUids.includes(uid)) throw new Error('That room is full (8 players max).');
      transaction.update(ref, {
        memberUids: [...new Set([...room.memberUids, uid])],
        players: { ...room.players, [uid]: { name: profile.name, score: 0 } }
      });
    });
    listenRoom(code);
    status.textContent = `You’re in room ${code}. Waiting for the host to start.`;
    $('#copy-invite-button').classList.remove('hidden');
    showToast(`Joined room ${code}.`);
  } catch (error) {
    reportOnlineError(error);
  }
}

function listenRoom(code) {
  disconnectRoom();
  roomEntryCharged = false;
  currentRoom = { code };
  const ref = firebase.doc(db, 'rooms', code);
  roomUnsubscribe = firebase.onSnapshot(ref, (snapshot) => {
    if (!snapshot.exists()) {
      $('#online-status').textContent = 'This room is no longer available.';
      return;
    }
    currentRoom = { ...snapshot.data(), code };
    renderFriendList();
    if (currentRoom.status === 'playing' && !roomStartHandled) {
      if (!roomEntryCharged) {
        if (!spendCoin('enter the shared round')) {
          roomStartHandled = true;
          return;
        }
        profile.entryPending = true;
        saveProfile();
        roomEntryCharged = true;
      }
      board = currentRoom.board;
      tileBonuses = currentRoom.bonuses || Array(16).fill(null);
      possibleWords = findWords(board);
      beginRound({ shared: true, startAt: currentRoom.startAt, duration: currentRoom.duration, roomBoard: currentRoom.board, roomBonuses: tileBonuses });
      listenRoomWords(code);
    } else if (currentRoom.status === 'playing' && roundActive) {
      const nextBonuses = currentRoom.bonuses || Array(16).fill(null);
      if (JSON.stringify(board) !== JSON.stringify(currentRoom.board) || JSON.stringify(tileBonuses) !== JSON.stringify(nextBonuses)) {
        board = currentRoom.board;
        tileBonuses = nextBonuses;
        possibleWords = findWords(board);
        renderBoard();
      }
      if (currentRoom.duration > remainingSeconds) {
        remainingSeconds = currentRoom.duration - Math.floor((Date.now() - currentRoom.startAt) / 1000);
      }
      $('#room-banner').textContent = `Room ${code} · ${Object.keys(currentRoom.players || {}).length} playing`;
    } else if (currentRoom.status === 'finished' && roundActive) {
      roundActive = false;
      clearInterval(timerId);
      showFriendResults();
    }
  }, reportOnlineError);
}

function listenRoomWords(code) {
  if (wordsUnsubscribe) wordsUnsubscribe();
  const wordsRef = firebase.collection(db, 'rooms', code, 'foundWords');
  wordsUnsubscribe = firebase.onSnapshot(wordsRef, (snapshot) => {
    roomWords = snapshot.docs.map((doc) => doc.data());
    const ownUid = auth.currentUser.uid;
    const own = roomWords.filter((entry) => entry.playerUid === ownUid);
    foundWords = new Set(own.map((entry) => entry.word));
    const ownScore = own.reduce((total, entry) => total + entry.points, 0);
    $('#player-score').textContent = String(ownScore);
    renderFoundWords();
    renderFriendList();
    $('#opponent-score').textContent = String(roomWords.filter((entry) => entry.playerUid !== ownUid).reduce((total, entry) => total + entry.points, 0));
  }, reportOnlineError);
}

function renderFriendList() {
  if (!currentRoom?.players) return;
  const list = $('#friend-list');
  list.replaceChildren();
  Object.entries(currentRoom.players).forEach(([uid, player]) => {
    const row = document.createElement('div');
    row.className = 'friend-row';
    const name = document.createElement('span');
    name.textContent = `${player.name}${uid === currentRoom.hostUid ? ' · host' : ''}`;
    const score = document.createElement('strong');
    const points = roomWords.filter((word) => word.playerUid === uid).reduce((sum, word) => sum + word.points, 0);
    score.textContent = `${points} pts`;
    row.append(name, score);
    list.append(row);
  });
}

async function recordRoomWord(word, usedPath) {
  if (!db || !currentRoom || !auth?.currentUser) return;
  const playerUid = auth.currentUser.uid;
  const points = scoreWordPath(word, usedPath) * (Date.now() < blazeUntil ? 2 : 1);
  const id = `${playerUid}_${word}`;
  try {
    await firebase.setDoc(firebase.doc(db, 'rooms', currentRoom.code, 'foundWords', id), {
      playerUid,
      name: profile.name,
      word,
      points,
      createdAt: Date.now()
    }, { merge: false });
  } catch (error) {
    reportOnlineError(error);
  }
}

async function updateRoom(fields) {
  if (!db || !currentRoom) return false;
  try {
    await firebase.updateDoc(firebase.doc(db, 'rooms', currentRoom.code), fields);
    return true;
  } catch (error) {
    reportOnlineError(error);
    return false;
  }
}

async function updateDocSafe(status) {
  if (!currentRoom) return;
  await updateRoom({ status });
}

async function startRoomRound(freePowerup = selectedFreeBooster) {
  if (!currentRoom || currentRoom.hostUid !== auth?.currentUser?.uid) {
    showToast('Only the room host can start the round.');
    return;
  }
  if (!spendCoin('enter this shared round')) return;
  roomEntryCharged = true;
  profile.entryPending = true;
  saveProfile();
  freeBoosterName = freePowerup;
  freeBoosterAvailable = true;
  const started = await updateRoom({
    status: 'playing',
    startAt: Date.now(),
    duration: ROUND_SECONDS,
    freeBooster: freePowerup
  });
  if (!started) {
    roomEntryCharged = false;
    profile.coins = Math.min(MAX_COINS, profile.coins + 1);
    profile.entryPending = false;
    saveProfile();
    freeBoosterName = null;
    freeBoosterAvailable = false;
  }
}

function disconnectRoom() {
  if (roomUnsubscribe) roomUnsubscribe();
  if (wordsUnsubscribe) wordsUnsubscribe();
  roomUnsubscribe = null;
  wordsUnsubscribe = null;
  currentRoom = null;
  roomStartHandled = false;
  roomWords = [];
}

function reportOnlineError(error) {
  console.error('Online room error:', error);
  const status = $('#online-status');
  status.classList.add('error');
  status.textContent = error.message || 'Could not connect to the room. Check your internet and Firebase setup.';
  showToast(error.message || 'Could not connect to the room.');
}

$$('.mode-option').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
$('#start-button').addEventListener('click', () => {
  if (mode === 'friends') {
    if (currentRoom?.status === 'waiting') openPowerupPicker();
    else showToast('Create or join a room first.');
  } else {
    startSoloRound();
  }
});
$$('.powerup-choice').forEach((button) => button.addEventListener('click', () => {
  selectedFreeBooster = button.dataset.powerup;
  $$('.powerup-choice').forEach((choice) => {
    const selected = choice === button;
    choice.classList.toggle('selected', selected);
    choice.setAttribute('aria-pressed', String(selected));
  });
}));
$('#confirm-round-start').addEventListener('click', confirmRoundStart);
$('#cancel-powerup').addEventListener('click', () => $('#powerup-dialog').close());
$('#close-powerup-dialog').addEventListener('click', () => $('#powerup-dialog').close());
$('#create-room-button').addEventListener('click', createRoom);
$('#join-room-button').addEventListener('click', joinRoom);
$$('.booster').forEach((button) => button.addEventListener('click', () => activateBooster(button.dataset.booster)));
$('#leave-game-button').addEventListener('click', showHome);
$('#end-round-button').addEventListener('click', finishRound);
$('#pause-button').addEventListener('click', pauseRound);
$('#resume-button').addEventListener('click', resumeRound);
$('#sound-toggle').addEventListener('click', toggleSound);
$('#play-again-button').addEventListener('click', () => {
  if (mode === 'friends' && currentRoom) {
    showToast('Head back home to create or join another room.');
    showScreen('home');
    roundActive = false;
  } else {
    startSoloRound();
  }
});
$('#home-button').addEventListener('click', () => {
  disconnectRoom();
  setMode('solo');
  showScreen('home');
});
$('#how-to-button').addEventListener('click', () => $('#how-to-dialog').showModal());
$('#close-how-to').addEventListener('click', () => $('#how-to-dialog').close());
$('#dialog-ok').addEventListener('click', () => $('#how-to-dialog').close());
$('#profile-button').addEventListener('click', () => showToast(`${profile.name || 'Player'} · ${levelName(level())} · ${profile.wins} wins`));
$('#player-name').addEventListener('change', (event) => {
  profile.name = cleanName(event.target.value);
  event.target.value = profile.name;
  saveProfile();
});
$('#room-code-input').addEventListener('input', (event) => {
  event.target.value = event.target.value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6);
});
$('#copy-invite-button').addEventListener('click', async () => {
  if (!currentRoom?.code) return;
  const invite = new URL(location.href);
  invite.searchParams.set('room', currentRoom.code);
  try {
    if (navigator.share) await navigator.share({ title: 'Join my Letterfolk word hunt', url: invite.toString() });
    else {
      await navigator.clipboard.writeText(invite.toString());
      showToast('Invite link copied — send it to your friends!');
    }
  } catch (error) {
    if (error.name !== 'AbortError') reportOnlineError(error);
  }
});

renderProfile();
$('#player-name').value = profile.name;
loadExpandedDictionary();
const queryRoom = new URLSearchParams(location.search).get('room');
if (queryRoom) {
  setMode('friends');
  $('#room-code-input').value = queryRoom.toUpperCase();
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => console.error('Could not register the offline app worker.', error));
  });
}
