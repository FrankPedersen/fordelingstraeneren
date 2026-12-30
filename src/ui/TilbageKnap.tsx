import { tx } from '../i18n';
import { tilbage } from './adresse';

/**
 * "← Tilbage" øverst på indstillingssiderne og Dine data: til den skærm, man kom fra. Brødkrummen i topbjælken viser på
 * telefon kun sidens navn, så uden knappen er der ingen synlig vej tilbage dér.
 */
export function TilbageKnap() {
  return (
    <button type="button" className="btn small-btn tilbage-knap" onClick={tilbage}>
      {tx('← Tilbage', '← Back')}
    </button>
  );
}
