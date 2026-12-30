import { eksporterAlt, type SporData } from '../app/dineData';
import { tx } from '../i18n';

/**
 * Knappen under beskeden om, at data ikke kunne gemmes: filen får de data, skærmen har i hånden, sammen med de andre
 * træneres. Siden Dine data kender kun det, der er gemt.
 */
export function NoedEksport({ aktuel }: { aktuel: SporData }) {
  return (
    <button type="button" className="btn small-btn" onClick={() => eksporterAlt(aktuel)}>
      {tx('Eksportér en kopi', 'Export a copy')}
    </button>
  );
}
