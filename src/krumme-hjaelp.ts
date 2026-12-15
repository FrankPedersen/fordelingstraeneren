import { screen, within } from '@testing-library/react';

/** Brødkrummen i topbjælken (afløser sidehovedets tekstlink "← <forælder>"): navigationen med logoet, forælderen og siden. */
export const krumme = () => within(screen.getByRole('navigation', { name: /Brødkrumme|Breadcrumb/ }));

/** Forælderen i brødkrummen: et link med forælderens navn. */
export const krummeLink = (navn: string) => krumme().getByRole('link', { name: navn });
