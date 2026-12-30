import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './app/App';
import { tael } from './tael';
import './tokens.css';
import './ui/styles.css';
import './ui/bevaegelse.css';
// Tokens som --wide-width og --board-column bruges af alle skærme fra 1000 px (SPEC-bred-layout.md).
import './farvebehandling/ui/tokens.css';

const root = createRoot(document.getElementById('root')!);
let updateSW: (reloadPage?: boolean) => Promise<void> = async () => {};

function render(updateReady: boolean) {
  root.render(
    <StrictMode>
      <App updateReady={updateReady} onUpdate={() => void updateSW(true)} />
    </StrictMode>,
  );
}

render(false);
tael(true);
// Ny version: vis en knap i stedet for at genindlæse midt i en session.
updateSW = registerSW({ onNeedRefresh: () => render(true) });
