import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// Bevidst uden StrictMode: gem-logikken i useStore bruger refs og debounce.
createRoot(document.getElementById('root')).render(<App />);
