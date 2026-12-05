export async function initializeAds(): Promise<boolean> { return false; }
export function observeAdAppState() { return () => {}; }
export function setGameActive(_active: boolean) {}
export function completeLevelWithAd(_level: number, done: () => void) { done(); }
export async function showAdPrivacyOptions(): Promise<boolean> { return false; }
export async function openAdInspector(): Promise<void> { throw new Error('Ad Inspector is available on native test devices only.'); }
