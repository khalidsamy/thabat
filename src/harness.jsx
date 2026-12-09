import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './i18n';
import i18n from './i18n';
import CatchUpModal from './components/CatchUpModal';
const q = new URLSearchParams(location.search);
i18n.changeLanguage(q.get('lng') || 'ar');
createRoot(document.getElementById('root')).render(<CatchUpModal isOpen onCatchUp={()=>{}} onReschedule={()=>{}} onIgnore={()=>{}} />);
