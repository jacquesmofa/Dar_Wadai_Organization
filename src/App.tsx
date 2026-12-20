import { BASE } from './lib/base';
import { BrowserRouter } from 'react-router-dom';
import Root from './Root';

export default function App() {
  return <BrowserRouter basename={BASE || undefined}><Root /></BrowserRouter>;
}
