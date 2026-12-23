import { createContext, useContext } from 'react';
import { tx } from '../i18n';

/** Henter den nye version, der venter; null, når der ingen er. App giver værdien. */
export const Opdatering = createContext<(() => void) | null>(null);

/** Beskeden om en ny version, under topbjælken på alle sider med rammen. */
export function OpdateringsBesked() {
  const opdater = useContext(Opdatering);
  if (!opdater) return null;
  return (
    <div className="ramme-opdatering">
      <div className="banner" role="status">
        <span>{tx('En ny version er klar.', 'A new version is ready.')}</span>
        <button type="button" className="btn small-btn" onClick={opdater}>
          {tx('Opdatér', 'Update')}
        </button>
      </div>
    </div>
  );
}
