import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';

// ============================================================================
// LEVEL CONFIGURATIONS & PROGRESSION DATA
// ============================================================================
const LEVEL_1_KEYS = ['A', 'S', 'D', 'F', 'J', 'K', 'L', ';'];
const LEVEL_2_KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const LEVEL_3_WORDS = ['CAT', 'SUN', 'BAT', 'DOG', 'CUP', 'FOX', 'BEE', 'HAT', 'PIG', 'STAR', 'JOY'];

// Character to Finger Mapping
const KEY_TO_FINGER = {
  '`': 'lp', '~': 'lp', '1': 'lp', 'Q': 'lp', 'A': 'lp', 'Z': 'lp',
  '2': 'lr', 'W': 'lr', 'S': 'lr', 'X': 'lr',
  '3': 'lm', 'E': 'lm', 'D': 'lm', 'C': 'lm',
  '4': 'li', '5': 'li', 'R': 'li', 'T': 'li', 'F': 'li', 'G': 'li', 'V': 'li', 'B': 'li',
  '6': 'ri', '7': 'ri', 'Y': 'ri', 'U': 'ri', 'H': 'ri', 'J': 'ri', 'N': 'ri', 'M': 'ri',
  '8': 'rm', 'I': 'rm', 'K': 'rm', ',': 'rm', '<': 'rm',
  '9': 'rr', 'O': 'rr', 'L': 'rr', '.': 'rr', '>': 'rr',
  '0': 'rp', '-': 'rp', '=': 'rp', 'P': 'rp', '[': 'rp', ']': 'rp', '\\': 'rp',
  ';': 'rp', ':': 'rp', "'": 'rp', '"': 'rp', '/': 'rp', '?': 'rp',
  ' ': 'th'
};

// ============================================================================
// WEB AUDIO API SOUND SYNTHESIZER (ZERO-LATENCY, CLIENT-SIDE)
// ============================================================================
class SoundFX {
  static ctx = null;

  static init() {
    if (typeof window === 'undefined') return null;
    if (!SoundFX.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        SoundFX.ctx = new AudioCtx();
      }
    }
    if (SoundFX.ctx && SoundFX.ctx.state === 'suspended') {
      SoundFX.ctx.resume().catch(() => {});
    }
    return SoundFX.ctx;
  }

  // Soft, happy "ding" / "pop" chime for correct key
  static playCorrect() {
    try {
      const ctx = SoundFX.init();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Primary melodic chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08); // A5

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);

      // Harmonizing high sparkle chime
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1174.66, now); // D6
      gain2.gain.setValueAtTime(0.1, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now);
      osc2.stop(now + 0.2);
    } catch (e) {}
  }

  // Subtle, gentle "thud" / "click" sound for wrong key
  static playWrong() {
    try {
      const ctx = SoundFX.init();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.07);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {}
  }
}

// ============================================================================
// TOUCH-TYPING 8-FINGER COLOR CONFIGURATION (VIBRANT PASTELS)
// ============================================================================
const FINGER_STYLES = {
  // Finger 1: Left Pinky -> Yellow
  lp: {
    finger: 'Left Pinky',
    label: 'L. Pinky',
    hand: 'Left Hand',
    colorName: 'Sunny Yellow',
    bg: 'bg-amber-100',
    hover: 'hover:bg-amber-200',
    border: 'border-amber-300',
    shadow: 'shadow-[0_4px_0_0_#fcd34d]',
    activeShadow: 'active:shadow-[0_1px_0_0_#fcd34d]',
    text: 'text-amber-950',
    accent: 'bg-amber-400',
    badge: 'bg-amber-200 text-amber-900 border-amber-300',
  },
  // Finger 2: Left Ring -> Green
  lr: {
    finger: 'Left Ring',
    label: 'L. Ring',
    hand: 'Left Hand',
    colorName: 'Mint Green',
    bg: 'bg-emerald-100',
    hover: 'hover:bg-emerald-200',
    border: 'border-emerald-300',
    shadow: 'shadow-[0_4px_0_0_#6ee7b7]',
    activeShadow: 'active:shadow-[0_1px_0_0_#6ee7b7]',
    text: 'text-emerald-950',
    accent: 'bg-emerald-400',
    badge: 'bg-emerald-200 text-emerald-900 border-emerald-300',
  },
  // Finger 3: Left Middle -> Cyan
  lm: {
    finger: 'Left Middle',
    label: 'L. Middle',
    hand: 'Left Hand',
    colorName: 'Aqua Cyan',
    bg: 'bg-cyan-100',
    hover: 'hover:bg-cyan-200',
    border: 'border-cyan-300',
    shadow: 'shadow-[0_4px_0_0_#67e8f9]',
    activeShadow: 'active:shadow-[0_1px_0_0_#67e8f9]',
    text: 'text-cyan-950',
    accent: 'bg-cyan-400',
    badge: 'bg-cyan-200 text-cyan-900 border-cyan-300',
  },
  // Finger 4: Left Index -> Blue
  li: {
    finger: 'Left Index',
    label: 'L. Index',
    hand: 'Left Hand',
    colorName: 'Sky Blue',
    bg: 'bg-sky-100',
    hover: 'hover:bg-sky-200',
    border: 'border-sky-300',
    shadow: 'shadow-[0_4px_0_0_#7dd3fc]',
    activeShadow: 'active:shadow-[0_1px_0_0_#7dd3fc]',
    text: 'text-sky-950',
    accent: 'bg-sky-400',
    badge: 'bg-sky-200 text-sky-900 border-sky-300',
  },
  // Finger 5: Right Index -> Indigo / Periwinkle
  ri: {
    finger: 'Right Index',
    label: 'R. Index',
    hand: 'Right Hand',
    colorName: 'Periwinkle',
    bg: 'bg-indigo-100',
    hover: 'hover:bg-indigo-200',
    border: 'border-indigo-300',
    shadow: 'shadow-[0_4px_0_0_#a5b4fc]',
    activeShadow: 'active:shadow-[0_1px_0_0_#a5b4fc]',
    text: 'text-indigo-950',
    accent: 'bg-indigo-400',
    badge: 'bg-indigo-200 text-indigo-900 border-indigo-300',
  },
  // Finger 6: Right Middle -> Purple / Violet
  rm: {
    finger: 'Right Middle',
    label: 'R. Middle',
    hand: 'Right Hand',
    colorName: 'Pastel Purple',
    bg: 'bg-purple-100',
    hover: 'hover:bg-purple-200',
    border: 'border-purple-300',
    shadow: 'shadow-[0_4px_0_0_#d8b4fe]',
    activeShadow: 'active:shadow-[0_1px_0_0_#d8b4fe]',
    text: 'text-purple-950',
    accent: 'bg-purple-400',
    badge: 'bg-purple-200 text-purple-900 border-purple-300',
  },
  // Finger 7: Right Ring -> Pink
  rr: {
    finger: 'Right Ring',
    label: 'R. Ring',
    hand: 'Right Hand',
    colorName: 'Cotton Pink',
    bg: 'bg-pink-100',
    hover: 'hover:bg-pink-200',
    border: 'border-pink-300',
    shadow: 'shadow-[0_4px_0_0_#f472b6]',
    activeShadow: 'active:shadow-[0_1px_0_0_#f472b6]',
    text: 'text-pink-950',
    accent: 'bg-pink-400',
    badge: 'bg-pink-200 text-pink-900 border-pink-300',
  },
  // Finger 8: Right Pinky -> Peach / Coral
  rp: {
    finger: 'Right Pinky',
    label: 'R. Pinky',
    hand: 'Right Hand',
    colorName: 'Coral Peach',
    bg: 'bg-orange-100',
    hover: 'hover:bg-orange-200',
    border: 'border-orange-300',
    shadow: 'shadow-[0_4px_0_0_#fdba74]',
    activeShadow: 'active:shadow-[0_1px_0_0_#fdba74]',
    text: 'text-orange-950',
    accent: 'bg-orange-400',
    badge: 'bg-orange-200 text-orange-900 border-orange-300',
  },
  // Thumbs -> Space bar
  th: {
    finger: 'Thumbs',
    label: 'Thumbs',
    hand: 'Both Hands',
    colorName: 'Cloud Lilac',
    bg: 'bg-violet-50',
    hover: 'hover:bg-violet-100',
    border: 'border-violet-200',
    shadow: 'shadow-[0_4px_0_0_#ddd6fe]',
    activeShadow: 'active:shadow-[0_1px_0_0_#ddd6fe]',
    text: 'text-violet-900',
    accent: 'bg-violet-300',
    badge: 'bg-violet-100 text-violet-800 border-violet-200',
  },
};

// ============================================================================
// DYNAMIC FINGER TOKEN STYLING FOR ALL TARGET KEYS & WORDS
// ============================================================================
const FINGER_TOKEN_STYLES = {
  lp: { tokenGrad: 'from-amber-100 to-amber-200', tokenBorder: 'border-amber-300', tokenShadow: '#fcd34d', tokenText: 'text-amber-950', tokenTagBg: 'bg-amber-300/60 text-amber-800', bannerBg: 'bg-amber-50 border-amber-300 text-amber-950', glowColor: 'bg-amber-300/40', badge: 'Yellow Key 🟡' },
  lr: { tokenGrad: 'from-emerald-100 to-emerald-200', tokenBorder: 'border-emerald-300', tokenShadow: '#6ee7b7', tokenText: 'text-emerald-950', tokenTagBg: 'bg-emerald-300/60 text-emerald-800', bannerBg: 'bg-emerald-50 border-emerald-300 text-emerald-950', glowColor: 'bg-emerald-300/40', badge: 'Green Key 🟢' },
  lm: { tokenGrad: 'from-cyan-100 to-cyan-200', tokenBorder: 'border-cyan-300', tokenShadow: '#67e8f9', tokenText: 'text-cyan-950', tokenTagBg: 'bg-cyan-300/60 text-cyan-800', bannerBg: 'bg-cyan-50 border-cyan-300 text-cyan-950', glowColor: 'bg-cyan-300/40', badge: 'Cyan Key 🩵' },
  li: { tokenGrad: 'from-sky-100 to-sky-200', tokenBorder: 'border-sky-300', tokenShadow: '#7dd3fc', tokenText: 'text-sky-950', tokenTagBg: 'bg-sky-300/60 text-sky-800', bannerBg: 'bg-sky-50 border-sky-300 text-sky-950', glowColor: 'bg-sky-300/40', badge: 'Blue Key 🔷' },
  ri: { tokenGrad: 'from-indigo-100 to-indigo-200', tokenBorder: 'border-indigo-300', tokenShadow: '#a5b4fc', tokenText: 'text-indigo-950', tokenTagBg: 'bg-indigo-300/60 text-indigo-800', bannerBg: 'bg-indigo-50 border-indigo-300 text-indigo-950', glowColor: 'bg-indigo-300/40', badge: 'Periwinkle Key 🪻' },
  rm: { tokenGrad: 'from-purple-100 to-purple-200', tokenBorder: 'border-purple-300', tokenShadow: '#d8b4fe', tokenText: 'text-purple-950', tokenTagBg: 'bg-purple-300/60 text-purple-800', bannerBg: 'bg-purple-50 border-purple-300 text-purple-950', glowColor: 'bg-purple-300/40', badge: 'Purple Key 🟣' },
  rr: { tokenGrad: 'from-pink-100 to-pink-200', tokenBorder: 'border-pink-300', tokenShadow: '#f472b6', tokenText: 'text-pink-950', tokenTagBg: 'bg-pink-300/60 text-pink-800', bannerBg: 'bg-pink-50 border-pink-300 text-pink-950', glowColor: 'bg-pink-300/40', badge: 'Pink Key 🌸' },
  rp: { tokenGrad: 'from-orange-100 to-orange-200', tokenBorder: 'border-orange-300', tokenShadow: '#fdba74', tokenText: 'text-orange-950', tokenTagBg: 'bg-orange-300/60 text-orange-800', bannerBg: 'bg-orange-50 border-orange-300 text-orange-950', glowColor: 'bg-orange-300/40', badge: 'Peach Key 🍑' },
  th: { tokenGrad: 'from-violet-100 to-violet-200', tokenBorder: 'border-violet-300', tokenShadow: '#c4b5fd', tokenText: 'text-violet-950', tokenTagBg: 'bg-violet-300/60 text-violet-800', bannerBg: 'bg-violet-50 border-violet-300 text-violet-950', glowColor: 'bg-violet-300/40', badge: 'Spacebar ␣' },
};

const getFingerTokenStyle = (keyChar) => {
  if (!keyChar) return FINGER_TOKEN_STYLES.lp;
  const upper = keyChar.toUpperCase();
  const fCode = KEY_TO_FINGER[upper] || KEY_TO_FINGER[keyChar] || 'lp';
  const fingerObj = FINGER_STYLES[fCode] || FINGER_STYLES.lp;
  const tokenObj = FINGER_TOKEN_STYLES[fCode] || FINGER_TOKEN_STYLES.lp;
  return {
    fingerCode: fCode,
    fingerName: fingerObj.finger,
    colorBadge: tokenObj.badge,
    ...tokenObj,
  };
};

// ============================================================================
// FULL QWERTY KEYBOARD LAYOUT WITH STRICT FINGER MAPPINGS
// ============================================================================
const KEYBOARD_ROWS = [
  // ROW 1: Numbers & Backspace
  [
    { key: '`', label: '`', shift: '~', finger: 'lp', width: 'w-8 sm:w-10 md:w-12' },
    { key: '1', label: '1', shift: '!', finger: 'lp', width: 'w-8 sm:w-10 md:w-12' },
    { key: '2', label: '2', shift: '@', finger: 'lr', width: 'w-8 sm:w-10 md:w-12' },
    { key: '3', label: '3', shift: '#', finger: 'lm', width: 'w-8 sm:w-10 md:w-12' },
    { key: '4', label: '4', shift: '$', finger: 'li', width: 'w-8 sm:w-10 md:w-12' },
    { key: '5', label: '5', shift: '%', finger: 'li', width: 'w-8 sm:w-10 md:w-12' },
    { key: '6', label: '6', shift: '^', finger: 'ri', width: 'w-8 sm:w-10 md:w-12' },
    { key: '7', label: '7', shift: '&', finger: 'ri', width: 'w-8 sm:w-10 md:w-12' },
    { key: '8', label: '8', shift: '*', finger: 'rm', width: 'w-8 sm:w-10 md:w-12' },
    { key: '9', label: '9', shift: '(', finger: 'rr', width: 'w-8 sm:w-10 md:w-12' },
    { key: '0', label: '0', shift: ')', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: '-', label: '-', shift: '_', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: '=', label: '=', shift: '+', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'Backspace', label: '⌫ Back', finger: 'rp', width: 'flex-1 min-w-[50px] sm:min-w-[70px]', isSpecial: true },
  ],
  // ROW 2: Tab & Top Alphabet Row
  [
    { key: 'Tab', label: 'Tab ⇥', finger: 'lp', width: 'w-12 sm:w-14 md:w-16', isSpecial: true },
    { key: 'Q', label: 'Q', finger: 'lp', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'W', label: 'W', finger: 'lr', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'E', label: 'E', finger: 'lm', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'R', label: 'R', finger: 'li', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'T', label: 'T', finger: 'li', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'Y', label: 'Y', finger: 'ri', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'U', label: 'U', finger: 'ri', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'I', label: 'I', finger: 'rm', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'O', label: 'O', finger: 'rr', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'P', label: 'P', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: '[', label: '[', shift: '{', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: ']', label: ']', shift: '}', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: '\\', label: '\\', shift: '|', finger: 'rp', width: 'w-9 sm:w-11 md:w-12' },
  ],
  // ROW 3: Caps Lock, Home Row (A S D F G H J K L ; '), Enter
  [
    { key: 'CapsLock', label: 'Caps 🔒', finger: 'lp', width: 'w-14 sm:w-16 md:w-20', isSpecial: true },
    { key: 'A', label: 'A', finger: 'lp', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'S', label: 'S', finger: 'lr', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'D', label: 'D', finger: 'lm', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'F', label: 'F', finger: 'li', width: 'w-8 sm:w-10 md:w-12', hasBump: true },
    { key: 'G', label: 'G', finger: 'li', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'H', label: 'H', finger: 'ri', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'J', label: 'J', finger: 'ri', width: 'w-8 sm:w-10 md:w-12', hasBump: true },
    { key: 'K', label: 'K', finger: 'rm', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'L', label: 'L', finger: 'rr', width: 'w-8 sm:w-10 md:w-12' },
    { key: ';', label: ';', shift: ':', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: "'", label: "'", shift: '"', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'Enter', label: 'Enter ↵', finger: 'rp', width: 'flex-1 min-w-[55px] sm:min-w-[80px]', isSpecial: true },
  ],
  // ROW 4: Shifts & Bottom Row
  [
    { key: 'ShiftLeft', label: '⇧ Shift', finger: 'lp', width: 'w-16 sm:w-20 md:w-24', isSpecial: true },
    { key: 'Z', label: 'Z', finger: 'lp', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'X', label: 'X', finger: 'lr', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'C', label: 'C', finger: 'lm', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'V', label: 'V', finger: 'li', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'B', label: 'B', finger: 'li', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'N', label: 'N', finger: 'ri', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'M', label: 'M', finger: 'ri', width: 'w-8 sm:w-10 md:w-12' },
    { key: ',', label: ',', shift: '<', finger: 'rm', width: 'w-8 sm:w-10 md:w-12' },
    { key: '.', label: '.', shift: '>', finger: 'rr', width: 'w-8 sm:w-10 md:w-12' },
    { key: '/', label: '/', shift: '?', finger: 'rp', width: 'w-8 sm:w-10 md:w-12' },
    { key: 'ShiftRight', label: '⇧ Shift', finger: 'rp', width: 'w-16 sm:w-20 md:w-24', isSpecial: true },
  ],
  // ROW 5: Modifier Keys & Space Bar
  [
    { key: 'CtrlLeft', label: 'Ctrl', finger: 'lp', width: 'w-12 sm:w-14 md:w-16', isSpecial: true },
    { key: 'AltLeft', label: 'Alt', finger: 'th', width: 'w-10 sm:w-12 md:w-14', isSpecial: true },
    { key: ' ', label: 'Space ␣', finger: 'th', width: 'flex-1 max-w-[420px]', isSpace: true },
    { key: 'AltRight', label: 'Alt', finger: 'th', width: 'w-10 sm:w-12 md:w-14', isSpecial: true },
    { key: 'CtrlRight', label: 'Ctrl', finger: 'rp', width: 'w-12 sm:w-14 md:w-16', isSpecial: true },
  ],
];

// 8 Fingers Legend Array
const FINGER_LEGEND = ['lp', 'lr', 'lm', 'li', 'ri', 'rm', 'rr', 'rp'];

// ============================================================================
// MAIN COMPONENT: KeyKids Day-1 UI
// ============================================================================
export default function KeyKids() {
  const [selectedTheme, setSelectedTheme] = useState('cloud');
  const [isThemeDropdownOpen, setIsThemeDropdownOpen] = useState(false);
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [pressedKey, setPressedKey] = useState(null);
  
  // Level Progression & Interactive Typing Logic State
  const [currentLevel, setCurrentLevel] = useState(1); // 1: Home Row | 2: Top Row | 3: Short Words
  const [currentTarget, setCurrentTarget] = useState('A'); // Active single target key for Levels 1 & 2
  const [currentWord, setCurrentWord] = useState('CAT'); // Active word for Level 3
  const [wordCharIndex, setWordCharIndex] = useState(0); // Current letter index in Level 3 word
  const [animationState, setAnimationState] = useState(null); // 'correct' | 'wrong' | null
  const [streak, setStreak] = useState(0);
  const [floatingRewards, setFloatingRewards] = useState([]); // Temporary floating "+1 ⭐" rewards

  // Refs for smooth event listener without stale closures or unnecessary re-renders
  const currentLevelRef = useRef(currentLevel);
  currentLevelRef.current = currentLevel;

  const currentTargetRef = useRef(currentTarget);
  currentTargetRef.current = currentTarget;

  const currentWordRef = useRef(currentWord);
  currentWordRef.current = currentWord;

  const wordCharIndexRef = useRef(wordCharIndex);
  wordCharIndexRef.current = wordCharIndex;

  const isProModalOpenRef = useRef(isProModalOpen);
  isProModalOpenRef.current = isProModalOpen;

  const pressedTimerRef = useRef(null);
  const animTimerRef = useRef(null);

  // Active target character to match against (either current target key or active word letter)
  const activeChar = currentLevel === 3 ? (currentWord[wordCharIndex] || currentWord[0] || 'C') : currentTarget;
  const activeTargetInfo = getFingerTokenStyle(activeChar);

  // Theme options showing the freemium locked state
  const themes = [
    { id: 'cloud', name: 'Pastel Cloud', icon: '☁️', isFree: true, note: 'Free starter theme' },
    { id: 'candy', name: 'Candy Land', icon: '🍭', isFree: false, note: 'Pro Exclusive' },
    { id: 'dino', name: 'Dino Safari', icon: '🦖', isFree: false, note: 'Pro Exclusive' },
    { id: 'galaxy', name: 'Cosmic Galaxy', icon: '🚀', isFree: false, note: 'Pro Exclusive' },
    { id: 'ocean', name: 'Mermaid Coral', icon: '🐬', isFree: false, note: 'Pro Exclusive' },
  ];

  // Helper to map physical keydown events to virtual keyboard key items
  const mapEventToVirtualKey = useCallback((e) => {
    if (e.code === 'Space' || e.key === ' ') return ' ';
    if (e.code === 'ShiftLeft') return 'ShiftLeft';
    if (e.code === 'ShiftRight') return 'ShiftRight';
    if (e.code === 'ControlLeft') return 'CtrlLeft';
    if (e.code === 'ControlRight') return 'CtrlRight';
    if (e.code === 'AltLeft') return 'AltLeft';
    if (e.code === 'AltRight') return 'AltRight';
    if (e.key === 'Backspace') return 'Backspace';
    if (e.key === 'Enter') return 'Enter';
    if (e.key === 'Tab') return 'Tab';
    if (e.key === 'CapsLock') return 'CapsLock';

    const upper = e.key.toUpperCase();
    for (const row of KEYBOARD_ROWS) {
      for (const item of row) {
        if (item.key.toUpperCase() === upper || item.key === e.key) {
          return item.key;
        }
      }
    }
    return null;
  }, []);

  // Level Selection Handler (Beta: All Levels Unlocked!)
  const handleSelectLevel = useCallback((newLevel) => {
    setCurrentLevel(newLevel);
    setAnimationState(null);
    setFloatingRewards([]);
    SoundFX.playCorrect(); // Cheerful soft ding when switching levels

    if (newLevel === 1) {
      const nextLetter = LEVEL_1_KEYS[Math.floor(Math.random() * LEVEL_1_KEYS.length)];
      setCurrentTarget(nextLetter);
    } else if (newLevel === 2) {
      const nextLetter = LEVEL_2_KEYS[Math.floor(Math.random() * LEVEL_2_KEYS.length)];
      setCurrentTarget(nextLetter);
    } else if (newLevel === 3) {
      const nextWord = LEVEL_3_WORDS[Math.floor(Math.random() * LEVEL_3_WORDS.length)];
      setCurrentWord(nextWord);
      setWordCharIndex(0);
    }
  }, []);

  // Core Typing Verification, Audio Feedback & Level Progression
  const processKeyInput = useCallback((rawKey, virtualKeyId) => {
    // 1. Virtual Key Press Visual Effect
    if (virtualKeyId) {
      setPressedKey(virtualKeyId);
      if (pressedTimerRef.current) clearTimeout(pressedTimerRef.current);
      pressedTimerRef.current = setTimeout(() => {
        setPressedKey(null);
      }, 180);
    }

    const lvl = currentLevelRef.current;
    const targetChar = lvl === 3 
      ? (currentWordRef.current[wordCharIndexRef.current] || '') 
      : currentTargetRef.current;

    if (!targetChar) return;

    // Case-insensitive comparison
    const isCorrect = 
      rawKey === targetChar || 
      (rawKey.length === 1 && targetChar.length === 1 && rawKey.toUpperCase() === targetChar.toUpperCase());

    if (isCorrect) {
      // Audio Feedback: Soft happy ding/pop
      SoundFX.playCorrect();

      // Visual Reward 1: Floating "+1 ⭐"
      const rewardId = Date.now() + Math.random();
      const newReward = {
        id: rewardId,
        xOffset: Math.floor(Math.random() * 44) - 22,
      };
      setFloatingRewards((prev) => [...prev.slice(-3), newReward]);
      setTimeout(() => {
        setFloatingRewards((prev) => prev.filter((r) => r.id !== rewardId));
      }, 750);

      if (lvl === 3) {
        // Level 3: Short Word Logic
        const word = currentWordRef.current;
        const cIdx = wordCharIndexRef.current;

        if (cIdx < word.length - 1) {
          // Advance to next letter in word
          setWordCharIndex(cIdx + 1);
        } else {
          // Word completed! Full celebration burst & new word
          setAnimationState('correct');
          setStreak((s) => s + 1);

          try {
            confetti({
              particleCount: 45,
              spread: 75,
              startVelocity: 30,
              origin: { x: 0.5, y: 0.42 },
              colors: ['#FACC15', '#4ADE80', '#38BDF8', '#818CF8', '#C084FC', '#F472B6', '#FB923C'],
              disableForReducedMotion: true,
              ticks: 110,
              scalar: 1.2,
            });
          } catch (e) {}

          const nextWordPool = LEVEL_3_WORDS.filter((w) => w !== word);
          const nextWord = nextWordPool[Math.floor(Math.random() * nextWordPool.length)];
          setCurrentWord(nextWord);
          setWordCharIndex(0);

          if (animTimerRef.current) clearTimeout(animTimerRef.current);
          animTimerRef.current = setTimeout(() => {
            setAnimationState(null);
          }, 450);
        }
      } else {
        // Levels 1 & 2: Single Letter Progression
        setAnimationState('correct');
        setStreak((s) => s + 1);

        try {
          confetti({
            particleCount: 36,
            spread: 65,
            startVelocity: 26,
            origin: { x: 0.5, y: 0.42 },
            colors: ['#FACC15', '#4ADE80', '#38BDF8', '#818CF8', '#C084FC', '#F472B6', '#FB923C'],
            disableForReducedMotion: true,
            ticks: 90,
            scalar: 1.15,
          });
        } catch (e) {}

        const pool = (lvl === 1 ? LEVEL_1_KEYS : LEVEL_2_KEYS).filter((k) => k !== targetChar);
        const nextLetter = pool[Math.floor(Math.random() * pool.length)];
        setCurrentTarget(nextLetter);

        if (animTimerRef.current) clearTimeout(animTimerRef.current);
        animTimerRef.current = setTimeout(() => {
          setAnimationState(null);
        }, 450);
      }
    } else {
      // 5. Wrong Key Pressed:
      // Filter out modifier keys (Shift, Ctrl, Alt) so they don't count as typos
      if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(rawKey)) {
        // Audio Feedback: Very subtle, gentle thud/click
        SoundFX.playWrong();

        // Apply gentle horizontal shake animation without harsh red
        setAnimationState('wrong');

        if (animTimerRef.current) clearTimeout(animTimerRef.current);
        animTimerRef.current = setTimeout(() => {
          setAnimationState(null);
        }, 380);
      }
    }
  }, []);

  // 1. Global 'keydown' Event Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept while parent modal is open
      if (isProModalOpenRef.current) return;

      // Prevent scrolling or unwanted browser actions for common game keys
      if ([' ', 'Tab', '/', "'"].includes(e.key)) {
        e.preventDefault();
      }

      const virtualId = mapEventToVirtualKey(e);
      processKeyInput(e.key, virtualId);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mapEventToVirtualKey, processKeyInput]);

  // Handle virtual key click on screen
  const handleKeyClick = (keyItem) => {
    processKeyInput(keyItem.key, keyItem.key);
  };

  // Handle theme selection (locks trigger Pro modal)
  const handleSelectTheme = (theme) => {
    if (theme.isFree) {
      setSelectedTheme(theme.id);
      setIsThemeDropdownOpen(false);
    } else {
      setIsThemeDropdownOpen(false);
      setIsProModalOpen(true);
    }
  };


  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-b from-sky-50/80 via-purple-50/50 to-pink-50/80 text-slate-800 font-sans selection:bg-pink-200">
      
      {/* =====================================================================
          1. TOP NAVIGATION BAR (PREMIUM & PLAYFUL)
          ===================================================================== */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b-2 border-purple-100/90 shadow-sm px-4 sm:px-8 py-3 transition-all">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Left Side: Playful, Colorful Typography Logo with Cute Smiling Keyboard SVG */}
          <div className="flex items-center gap-3 sm:gap-3.5 group cursor-pointer select-none">
            
            {/* Cute Smiling Keyboard Mascot SVG */}
            <div className="relative">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-pink-300 via-purple-300 to-amber-300 p-0.5 shadow-md shadow-pink-200/60 transform group-hover:rotate-6 group-hover:scale-105 transition-all duration-300 flex items-center justify-center">
                <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center p-1 shadow-inner">
                  <svg 
                    className="w-8 h-8 sm:w-9 sm:h-9" 
                    viewBox="0 0 48 48" 
                    fill="none" 
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    {/* Keyboard chassis */}
                    <rect x="3" y="7" width="42" height="34" rx="9" fill="#FFF5F7" stroke="#F472B6" strokeWidth="2.5" />
                    
                    {/* Cute Colorful Keycaps on Top */}
                    <rect x="8" y="11" width="6" height="5" rx="1.5" fill="#FEF08A" stroke="#FACC15" strokeWidth="1" />
                    <rect x="17" y="11" width="6" height="5" rx="1.5" fill="#BBF7D0" stroke="#4ADE80" strokeWidth="1" />
                    <rect x="26" y="11" width="6" height="5" rx="1.5" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="1" />
                    <rect x="35" y="11" width="5" height="5" rx="1.5" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1" />

                    {/* Kawaii Twinkling Big Eyes */}
                    <circle cx="16" cy="25" r="2.8" fill="#374151" />
                    <circle cx="17.2" cy="24" r="1.1" fill="white" />
                    <circle cx="32" cy="25" r="2.8" fill="#374151" />
                    <circle cx="33.2" cy="24" r="1.1" fill="white" />

                    {/* Rosy Pastel Cheeks */}
                    <ellipse cx="11.5" cy="28.5" rx="2.5" ry="1.8" fill="#FDA4AF" />
                    <ellipse cx="36.5" cy="28.5" rx="2.5" ry="1.8" fill="#FDA4AF" />

                    {/* Sweet Happy Smile */}
                    <path 
                      d="M20.5 27C20.5 29.8 22.5 31.8 24 31.8C25.5 31.8 27.5 29.8 27.5 27" 
                      stroke="#374151" 
                      strokeWidth="2.2" 
                      strokeLinecap="round" 
                    />

                    {/* Bottom Spacebar Button */}
                    <rect x="15" y="34" width="18" height="3" rx="1.5" fill="#E0E7FF" stroke="#A5B4FC" strokeWidth="0.8" />
                  </svg>
                </div>
              </div>

              {/* Sparkling Magic Star Accent */}
              <div className="absolute -top-1.5 -right-1.5 text-amber-400 transform group-hover:scale-125 transition-transform animate-spin" style={{ animationDuration: '6s' }}>
                <svg className="w-4 h-4 drop-shadow-sm" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
                </svg>
              </div>
            </div>

            {/* Playful Colorful Typography with Fun 3D Text Shadows */}
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span 
                  className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-none"
                  style={{
                    fontFamily: "'Fredoka', 'Quicksand', sans-serif",
                  }}
                >
                  {/* "Key" in rich strawberry-pink with layered fun shadow */}
                  <span 
                    className="bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 bg-clip-text text-transparent inline-block transform hover:-rotate-2 transition-transform"
                    style={{
                      filter: 'drop-shadow(2px 2px 0px #FCE7F3) drop-shadow(3px 4px 0px rgba(244, 63, 94, 0.25))',
                    }}
                  >
                    Key
                  </span>
                  {/* "Kids" in sunny golden-violet with layered fun shadow */}
                  <span 
                    className="bg-gradient-to-r from-amber-400 via-orange-400 to-purple-500 bg-clip-text text-transparent inline-block transform hover:rotate-2 transition-transform"
                    style={{
                      filter: 'drop-shadow(2px 2px 0px #FEF3C7) drop-shadow(3px 4px 0px rgba(168, 85, 247, 0.25))',
                    }}
                  >
                    Kids
                  </span>
                </span>

                {/* Sparkling Wand / Magic Badge */}
                <span className="hidden sm:inline-flex items-center gap-0.5 text-xs font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 border border-purple-200 shadow-xs">
                  <span>🪄</span>
                  <span>Magic Typing</span>
                </span>
              </div>
              
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 flex items-center gap-1 mt-0.5">
                <span className="text-amber-500">✨</span>
                <span className="tracking-wide">Touch-Typing Adventure for Children</span>
              </p>
            </div>

          </div>

          {/* Right Side: Ultra-Attractive, Shiny Gold-to-Orange "Go Pro" Button with Crown & Glowing Drop-Shadow */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setIsProModalOpen(true)}
              className="group relative inline-flex items-center gap-2 sm:gap-2.5 px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl font-black text-sm sm:text-base text-white overflow-hidden border-2 border-white/80 transition-all duration-300 ease-out hover:scale-108 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #FFD166 0%, #FFB703 30%, #FB8500 70%, #F77F00 100%)',
                boxShadow: '0 0 22px rgba(251, 191, 36, 0.65), 0 8px 20px -4px rgba(249, 115, 22, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
              }}
              title="Unlock All Lessons, Themes, and Games for Parents!"
            >
              {/* Glossy Diagonal Shimmer Sweep Animation */}
              <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

              {/* Shiny Crown (👑) Icon with subtle bounce/tilt on hover */}
              <span className="relative flex items-center justify-center">
                <span className="text-xl sm:text-2xl transform group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300 filter drop-shadow-[0_2px_3px_rgba(0,0,0,0.2)]">
                  👑
                </span>
                <span className="absolute -top-1 -right-1.5 text-[10px] animate-ping pointer-events-none">
                  ⭐
                </span>
              </span>

              {/* Bold "Go Pro" Text with Crisp Text-Shadow */}
              <span 
                className="tracking-wider text-white font-black drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                style={{
                  fontFamily: "'Fredoka', 'Quicksand', sans-serif",
                }}
              >
                Go Pro
              </span>

              {/* Star Badge for Parents */}
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider bg-white/30 backdrop-blur-sm px-2.5 py-0.5 rounded-full text-white border border-white/50 shadow-inner">
                <span>⭐</span>
                <span>Parent Pass</span>
              </span>
            </button>
          </div>

        </div>
      </header>

      {/* =====================================================================
          2. MAIN PLAY AREA (TARGET LETTER CARD & LOCKED THEMES DROPDOWN)
          ===================================================================== */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 sm:py-6 flex flex-col justify-center items-center gap-4 sm:gap-6">
        
        {/* Top Control Bar inside Play Area: Level Badge & Locked Themes Dropdown */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 px-2">
          
          {/* Active Level Pill */}
          <div className="inline-flex items-center gap-2 bg-white/90 backdrop-blur-sm border-2 border-purple-200 px-3.5 py-1.5 rounded-full shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs sm:text-sm font-bold text-slate-700">
              🌟 Lesson 1 • Home Row Foundation
            </span>
          </div>

          {/* Freemium Hook: Locked "Premium Themes 🔒" Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsThemeDropdownOpen(!isThemeDropdownOpen)}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-50 to-pink-50 hover:from-amber-100 hover:to-pink-100 border-2 border-amber-300 text-amber-950 font-bold px-3.5 py-1.5 rounded-2xl shadow-sm text-xs sm:text-sm transition-all hover:shadow"
            >
              <span>🎨 Themes</span>
              <span className="font-extrabold text-amber-700">Pastel Cloud</span>
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-200 text-amber-800 text-xs shadow-inner" title="Locked for free users">
                🔒
              </span>
              <svg className={`w-3.5 h-3.5 transition-transform ${isThemeDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Dropdown Menu */}
            {isThemeDropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsThemeDropdownOpen(false)} 
                />
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border-2 border-purple-200 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-black uppercase text-purple-600 tracking-wider">
                      Keyboard Themes
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Unlock playful designs with Pro
                    </p>
                  </div>
                  
                  <div className="space-y-1">
                    {themes.map((theme) => (
                      <button
                        key={theme.id}
                        onClick={() => handleSelectTheme(theme)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left font-bold text-xs sm:text-sm transition-colors ${
                          selectedTheme === theme.id
                            ? 'bg-purple-100 text-purple-900 border border-purple-300'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-base">{theme.icon}</span>
                          <span>{theme.name}</span>
                        </span>

                        {theme.isFree ? (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Free
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 shadow-sm">
                            <span>🔒</span> PRO
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setIsThemeDropdownOpen(false);
                        setIsProModalOpen(true);
                      }}
                      className="w-full text-center py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-pink-400 to-purple-400 text-white font-extrabold text-xs shadow-md hover:opacity-95 transition-opacity"
                    >
                      🚀 Unlock All Themes with Pro
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

        </div>

        {/* Central Play Card with Happy Bounce & Gentle Shake Animations */}
        <div 
          className={`w-full max-w-2xl bg-white/90 backdrop-blur-md rounded-3xl border-4 border-purple-200/80 shadow-xl shadow-purple-200/40 p-6 sm:p-8 flex flex-col items-center text-center relative overflow-hidden transition-all duration-200 ${
            animationState === 'correct' 
              ? 'animate-happy-bounce ring-4 ring-emerald-300' 
              : animationState === 'wrong' 
              ? 'animate-gentle-shake' 
              : ''
          }`}
        >
          {/* Subtle Decorative Background Circles */}
          <div className="absolute -top-12 -left-12 w-32 h-32 rounded-full bg-yellow-200/40 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -right-12 w-32 h-32 rounded-full bg-pink-200/40 blur-2xl pointer-events-none" />

          {/* Prompt Subtitle & Positive Feedback (No Harsh Red) */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-800 font-extrabold text-xs sm:text-sm">
              <span>🎯 Target Letter</span>
            </div>
            
            {animationState === 'correct' && (
              <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-800 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-full shadow-sm animate-pulse">
                <span>⭐</span>
                <span>Great Job!</span>
                <span>⭐</span>
              </span>
            )}

            {animationState === 'wrong' && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full shadow-sm">
                <span>✨</span>
                <span>Try again! You can do it!</span>
              </span>
            )}
          </div>

          <h2 className="text-base sm:text-lg font-bold text-slate-600 mb-2">
            Find and press the letter on your keyboard!
          </h2>

          {/* Big Bubbly Target Letter Display with Dynamic Finger-Matched Pastels */}
          <div className="relative my-2 sm:my-3">
            {/* Floating "+1 ⭐" Reward Badges */}
            {floatingRewards.map((reward) => (
              <div
                key={reward.id}
                className="absolute -top-7 pointer-events-none z-30 select-none animate-float-up-fade"
                style={{
                  left: `calc(50% + ${reward.xOffset}px)`,
                  transform: 'translateX(-50%)',
                }}
              >
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-black text-sm sm:text-base text-amber-950 bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-200 border-2 border-amber-400 shadow-md">
                  <span>+1</span>
                  <span>⭐</span>
                </span>
              </div>
            ))}

            {/* Soft Glow */}
            <div className={`absolute inset-0 rounded-3xl ${activeTargetInfo.glowColor} blur-xl transform scale-110 ${animationState === 'correct' ? 'scale-125 duration-300' : 'animate-pulse'}`} />
            
            {/* Letter Token */}
            <div 
              className={`relative w-32 h-32 sm:w-40 sm:h-40 rounded-3xl bg-gradient-to-b ${activeTargetInfo.tokenGrad} border-4 ${activeTargetInfo.tokenBorder} flex flex-col items-center justify-center transform hover:scale-105 transition-all select-none`}
              style={{
                boxShadow: `0 8px 0 0 ${activeTargetInfo.tokenShadow}`,
              }}
            >
              <span className={`text-7xl sm:text-8xl font-black ${activeTargetInfo.tokenText} tracking-tight drop-shadow-sm`}>
                {currentTarget}
              </span>
              <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider ${activeTargetInfo.tokenTagBg} px-2 py-0.5 rounded-full mt-1`}>
                Home Key
              </span>
            </div>
          </div>

          {/* Child-Friendly Finger Placement Guide Hint (Dynamically follows Target) */}
          <div className={`mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3 ${activeTargetInfo.bannerBg} border-2 px-4 py-2.5 rounded-2xl shadow-sm max-w-md transition-all`}>
            <span className="text-xl">🖐️</span>
            <div className="text-xs sm:text-sm font-extrabold text-left">
              Use your <span className="underline decoration-wavy decoration-amber-500 font-black">{activeTargetInfo.fingerName}</span> finger 
              <span className="inline-block ml-1.5 px-2 py-0.5 rounded-lg bg-white/80 border font-black text-xs">
                {activeTargetInfo.colorBadge}
              </span>
            </div>
          </div>

        </div>

      </main>

      {/* =====================================================================
          3. VIRTUAL KEYBOARD SECTION (CORE FEATURE)
          ===================================================================== */}
      <section className="w-full max-w-5xl mx-auto px-2 sm:px-4 pb-2">
        
        {/* Visual Finger Placement Legend (Pedagogical Guide for 8 Fingers) */}
        <div className="mb-2.5 px-2 py-2 bg-white/70 backdrop-blur-md rounded-2xl border-2 border-purple-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-2">
          
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <span className="text-base">🖐️</span>
            <span>Finger Color Guide:</span>
          </div>

          {/* 8 Distinct Finger Badges with Active Target Finger Highlight */}
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
            {FINGER_LEGEND.map((fKey) => {
              const finger = FINGER_STYLES[fKey];
              const isTargetFinger = fKey === activeTargetInfo.fingerCode;
              return (
                <div
                  key={fKey}
                  className={`flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-extrabold border transition-all ${
                    finger.badge
                  } ${isTargetFinger ? 'ring-2 ring-amber-500 ring-offset-1 scale-105 shadow-sm' : 'opacity-85'}`}
                  title={`${finger.hand}: ${finger.finger} (${finger.colorName})`}
                >
                  <span className={`w-2 h-2 rounded-full ${finger.accent}`} />
                  <span>{finger.label}</span>
                  {isTargetFinger && <span>✨</span>}
                </div>
              );
            })}
          </div>

        </div>

        {/* The Keyboard Chassis */}
        <div className="bg-slate-800/90 backdrop-blur-md p-2.5 sm:p-4 rounded-3xl shadow-2xl border-4 border-slate-700/80 select-none">
          
          <div className="space-y-1.5 sm:space-y-2">
            {KEYBOARD_ROWS.map((row, rowIndex) => (
              <div key={rowIndex} className="flex justify-center items-stretch gap-1 sm:gap-1.5">
                {row.map((item, keyIndex) => {
                  const style = FINGER_STYLES[item.finger] || FINGER_STYLES.th;
                  const isTarget = item.key.toUpperCase() === currentTarget.toUpperCase() || item.key === currentTarget;
                  const isBeingPressed = pressedKey === item.key;

                  return (
                    <button
                      key={keyIndex}
                      onClick={() => handleKeyClick(item)}
                      className={`
                        relative flex flex-col items-center justify-center 
                        ${item.width} 
                        h-10 sm:h-12 md:h-14
                        rounded-lg sm:rounded-xl md:rounded-2xl
                        font-bold
                        transition-all duration-75
                        ${style.bg}
                        ${style.hover}
                        ${style.border}
                        ${style.text}
                        border-2
                        ${isBeingPressed ? 'translate-y-1 scale-95 ring-4 ring-white shadow-none brightness-110' : style.shadow}
                        ${isTarget ? 'ring-4 ring-amber-400 ring-offset-2 ring-offset-slate-800 z-10 scale-105 animate-pulse' : ''}
                      `}
                      style={{
                        WebkitTapHighlightColor: 'transparent',
                      }}
                      title={`${item.label} • Finger: ${style.finger} (${style.colorName})`}
                    >
                      {/* Active Target Glowing Badge */}
                      {isTarget && (
                        <span className="absolute -top-2.5 bg-amber-400 text-amber-950 font-black text-[9px] px-1.5 py-0.2 rounded-full shadow border border-amber-200">
                          PRESS!
                        </span>
                      )}

                      {/* Main Key Text */}
                      <span className={`leading-none ${item.isSpecial ? 'text-[10px] sm:text-xs md:text-sm font-semibold' : 'text-xs sm:text-base md:text-lg font-black'}`}>
                        {item.label}
                      </span>

                      {/* Shift symbol for number/symbol keys */}
                      {item.shift && (
                        <span className="text-[9px] sm:text-[10px] opacity-60 leading-none -mt-0.5">
                          {item.shift}
                        </span>
                      )}

                      {/* Home Row Tactile Bumps for 'F' and 'J' */}
                      {item.hasBump && (
                        <span className="absolute bottom-1 w-3 sm:w-4 h-0.5 rounded-full bg-slate-700/60" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

        </div>

      </section>

      {/* =====================================================================
          4. FOOTER WITH FREEMIUM LEVEL PROMPTS
          ===================================================================== */}
      <footer className="w-full bg-white/80 backdrop-blur-sm border-t-2 border-purple-100 py-3 px-4 text-center">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          
          {/* Exact requirement text: "Level 1: Free | Level 2 & 3: Pro" */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              <span className="text-emerald-500">●</span>
              <span>Level 1: Free</span>
              <span className="text-slate-400 font-normal">|</span>
              <span className="text-amber-600 font-extrabold">Level 2 & 3: Pro 🔒</span>
            </span>
          </div>

          {/* Interactive Level Buttons demonstrating freemium barrier */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button 
              className="px-3 py-1 rounded-xl text-xs font-black bg-emerald-100 text-emerald-800 border-2 border-emerald-300 shadow-sm"
              title="You are currently on Level 1 (Free)"
            >
              Level 1 (Active)
            </button>

            <button 
              onClick={() => setIsProModalOpen(true)}
              className="group px-3 py-1 rounded-xl text-xs font-black bg-amber-50 hover:bg-amber-100 text-amber-900 border-2 border-amber-300 shadow-sm flex items-center gap-1 transition-all"
              title="Click to unlock Level 2 with Pro"
            >
              <span>Level 2</span>
              <span>🔒</span>
            </button>

            <button 
              onClick={() => setIsProModalOpen(true)}
              className="group px-3 py-1 rounded-xl text-xs font-black bg-amber-50 hover:bg-amber-100 text-amber-900 border-2 border-amber-300 shadow-sm flex items-center gap-1 transition-all"
              title="Click to unlock Level 3 with Pro"
            >
              <span>Level 3</span>
              <span>🔒</span>
            </button>
          </div>

        </div>
      </footer>

      {/* =====================================================================
          5. PRO MONETIZATION MODAL (HOOK FOR PARENTS)
          ===================================================================== */}
      {isProModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          
          <div className="relative w-full max-w-lg bg-white rounded-3xl border-4 border-amber-300 shadow-2xl p-6 sm:p-8 text-slate-800 overflow-hidden animate-in zoom-in-95 duration-200">
            
            {/* Top Close Button */}
            <button
              onClick={() => setIsProModalOpen(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 font-extrabold flex items-center justify-center transition-colors text-lg"
              title="Close modal"
            >
              ✕
            </button>

            {/* Modal Header */}
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-300 via-pink-300 to-purple-300 text-3xl shadow-lg mb-3">
                🚀
              </div>
              <span className="inline-block text-[11px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 mb-2">
                Parent Upgrade Pass
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-800">
                Unlock <span className="bg-gradient-to-r from-pink-500 to-amber-500 bg-clip-text text-transparent">KeyKids Pro</span>
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
                Give your child lifelong keyboard confidence with fun, guided mastery!
              </p>
            </div>

            {/* Features Comparison / Value Proposition */}
            <div className="space-y-3 bg-purple-50/60 border-2 border-purple-100 rounded-2xl p-4 mb-6">
              
              <div className="flex items-start gap-3">
                <span className="text-lg">🏆</span>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">
                    Levels 2 & 3 (50+ Phonics & Word Games)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Progress from single keys to full sentences, words, and playful stories.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="text-lg">🎨</span>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">
                    All 10+ Kid-Favorite Themes
                  </h4>
                  <p className="text-xs text-slate-500">
                    Candy Land, Dino Safari, Galaxy Quest, Mermaid Coral, and more.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="text-lg">📊</span>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">
                    Parent Progress Dashboard & Speed Reports
                  </h4>
                  <p className="text-xs text-slate-500">
                    Track Words-Per-Minute (WPM), accuracy, and print typing certificates.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="text-lg">🛡️</span>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800">
                    100% Ad-Free & Distraction-Free Safe Space
                  </h4>
                  <p className="text-xs text-slate-500">
                    No popups, no external links, certified COPPA kid-safe.
                  </p>
                </div>
              </div>

            </div>

            {/* Pricing & CTA */}
            <div className="space-y-3 text-center">
              <button
                onClick={() => {
                  alert('Thank you for checking KeyKids Pro! In production, this links to the parent checkout flow.');
                  setIsProModalOpen(false);
                }}
                className="w-full py-3.5 px-6 rounded-2xl font-black text-white text-base sm:text-lg shadow-xl hover:scale-[1.02] active:scale-95 transition-all duration-200"
                style={{
                  background: 'linear-gradient(135deg, #FF6B8B 0%, #FFA07A 50%, #FFD166 100%)',
                  boxShadow: '0 6px 20px 0 rgba(255, 107, 139, 0.45)',
                }}
              >
                Start 7-Day Free Trial • $4.99/mo
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] font-bold text-slate-400">
                <span>✓ Cancel anytime</span>
                <span>•</span>
                <span>✓ Lifetime option ($29.99)</span>
                <span>•</span>
                <span>✓ 30-day guarantee</span>
              </div>

              <button
                onClick={() => setIsProModalOpen(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 underline pt-1"
              >
                Continue with Free Level 1
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
