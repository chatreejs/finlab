/** Where the app saved its data when it was called Home Loan Tracker */
export const LEGACY_STORE_KEY = 'persist:hlt-store';
export const STORE_KEY = 'persist:finlab-store';

/**
 * Moves data saved as Home Loan Tracker (`loan`) to FinLab's store
 * (`loanTracker`), once, unless FinLab already has data of its own.
 */
export const migrateLegacyStorage = (storage: Storage): void => {
  const legacy = storage.getItem(LEGACY_STORE_KEY);
  if (!legacy || storage.getItem(STORE_KEY)) return;
  try {
    // redux-persist keeps each slice as its own JSON string
    const { loan, _persist } = JSON.parse(legacy) as Record<string, string>;
    if (loan) {
      storage.setItem(
        STORE_KEY,
        JSON.stringify({ loanTracker: loan, _persist }),
      );
    }
    storage.removeItem(LEGACY_STORE_KEY);
  } catch {
    // Leave unreadable data alone. FinLab starts from the sample
  }
};
