import { useEffect, useState, type ComponentType, type ReactNode } from 'react';

/**
 * Et spors skærm hentes først, når den bruges. I stedet for React.lazy og Suspense, der holder pladsholderen i ca.
 * 300 ms, efter at koden er hentet: skærmen vises, så snart den er der, og er den hentet før, straks. Topbjælken i
 * `venter` byttes derfor ikke ud, efter at brugeren er begyndt at bruge den (../SPEC-navigation-og-layout.md, del 2c).
 */
export function dovent<P extends object>(hent: () => Promise<{ default: ComponentType<P> }>) {
  let hentet: ComponentType<P> | undefined;
  return function Dovent({ venter, ...props }: P & { venter: ReactNode }) {
    const [Skaerm, setSkaerm] = useState(() => hentet);
    const [fejl, setFejl] = useState<unknown>(null);
    useEffect(() => {
      if (Skaerm) return;
      let her = true;
      hent().then(
        (modul) => {
          hentet = modul.default;
          if (her) setSkaerm(() => modul.default);
        },
        (grund: unknown) => her && setFejl(() => grund),
      );
      return () => {
        her = false;
      };
    }, [Skaerm]);
    // Kan koden ikke hentes, fejler appen som med React.lazy.
    if (fejl) throw fejl;
    return Skaerm ? <Skaerm {...(props as P)} /> : venter;
  };
}
