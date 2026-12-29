// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Vifte } from './Vifte';

afterEach(cleanup);

describe('Vifte: tryk med finger', () => {
  it('berøringens punkt afgør kortet, og browserens flyttede klik springes over', () => {
    const vaelg = vi.fn();
    render(<Vifte kort={['C4', 'C2']} aktiv lov={['C4', 'C2']} valgt={null} onVaelg={vaelg} />);
    const fire = screen.getByRole('button', { name: '♣4' });
    const to = screen.getByRole('button', { name: '♣2' });
    document.elementFromPoint = () => fire;
    const finger = (type: string, el: Element) => fireEvent(el, Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType: 'touch' }));
    // Browseren sender hændelserne til nabokortet, men fingeren står på ♣4.
    finger('pointerdown', to);
    finger('pointerup', to);
    fireEvent.click(to);
    expect(vaelg.mock.calls.map((c) => c[0])).toEqual(['C4']);
    // Mus og tastatur bruger klikket som før.
    fireEvent.click(to);
    expect(vaelg.mock.calls.map((c) => c[0])).toEqual(['C4', 'C2']);
  });
});
