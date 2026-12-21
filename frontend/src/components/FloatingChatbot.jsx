import React, { useState } from 'react';
import { Bot, X } from 'lucide-react';
import AssistantPage from '../pages/AssistantPage';

export default function FloatingChatbot({ selectedRegion, regions = [], onSelectRegion, backendOnline }) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  return <>
    {!open && <button type="button" onClick={() => { setStarted(true); setOpen(true); }}
      className="fixed bottom-6 right-0 z-50 flex items-center gap-2 rounded-l-full border border-r-0 border-teal-200 bg-white px-4 py-2.5 text-teal-900 shadow-lg hover:bg-teal-50"
      aria-label="Open Agronomist Assistant">
      <span className="relative rounded-full bg-teal-100 p-2"><Bot size={17}/>
        <i className={`absolute right-0 top-0 h-2 w-2 rounded-full ${backendOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}/></span>
      <span className="text-left"><strong className="block text-sm">Agronomist Assistant</strong>
        <small>{selectedRegion?.district || 'Regional'} context</small></span>
    </button>}
    {started && <section aria-label="Agronomist Assistant" hidden={!open}
      className="fixed bottom-4 right-4 z-50 w-[min(540px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-2xl"
      style={{ display: open ? 'flex' : 'none', flexDirection: 'column', height: 'min(740px, 88vh)' }}>
      <div className="flex items-center justify-between border-b border-teal-100 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-900">
        <span>Agronomist Assistant</span>
        <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-teal-100"><X size={18}/></button>
      </div>
      <div className="min-h-0 flex-1 p-2">
        <AssistantPage compact regions={regions} selectedRegion={selectedRegion} onSelectRegion={onSelectRegion}/>
      </div>
    </section>}
  </>;
}
