const STORAGE_KEY = 'intro-seen';

export function hasSeenIntro() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Storage can be blocked; the intro then plays again on the next load.
  }
}

/** Runs before first paint so returning visitors never see the intro's blank cover. */
export const INTRO_SEEN_SCRIPT = `try{if(localStorage.getItem('${STORAGE_KEY}')!==null)document.documentElement.dataset.introSeen=''}catch{}`;
