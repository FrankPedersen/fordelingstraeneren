import type { MouseEvent } from 'react';
import { tx } from '../i18n';
import { gaaTil, navnAf } from './adresse';

interface TilbagelinkProps {
  /** Forælderens adresse ('' er appens forside). */
  til: string;
  /** Forælderens navn; standard er navnet på adressen (Trænere, Modspil …). */
  navn?: string;
  /** I stedet for at gå til adressen (fx sporets skærm uden appen omkring sig). */
  onClick?(): void;
}

/**
 * Sidehovedets tekstlink "← <forælder>" over overskriften (SPEC-navigation-og-layout.md, del 1). Det afløser de runde ←
 * og fører altid til forælderen uden en ny post i historikken (`gaaTil`). Et klik med en ændringstast åbner adressen som
 * et almindeligt link.
 */
export function Tilbagelink({ til, navn = navnAf(til), onClick }: TilbagelinkProps) {
  const klik = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (onClick) onClick();
    else gaaTil(til);
  };
  return (
    <p className="tilbage">
      <a href={til ? `#${til}` : './'} aria-label={tx(`Tilbage til ${navn}`, `Back to ${navn}`)} onClick={klik}>
        <span aria-hidden="true">← </span>
        {navn}
      </a>
    </p>
  );
}
