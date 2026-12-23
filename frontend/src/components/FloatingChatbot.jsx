import React, { useState } from 'react';
import { Bot, X } from 'lucide-react';
import AssistantPage from '../pages/AssistantPage';

export default function FloatingChatbot({ selectedRegion, regions = [], onSelectRegion, backendOnline }) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  return <>
    {!open && <button type="button" onClick={() => { setStarted(true); setOpen(true); }}
      className="fixed bottom-16 right-3 z-40 flex items-center gap-2 rounded-lg border border-[#363640] bg-[#1f1f24] px-3 py-1.5 text-zinc-100 shadow-xl hover:bg-[#2c2c34] cursor-pointer transition mb-[env(safe-area-inset-bottom)]"
      aria-label="Open Agronomist Assistant">
      <span className="relative rounded-full bg-[#2e2e36] p-1.5 text-emerald-400"><Bot size={15}/>
        <i className={`absolute right-0 top-0 h-2 w-2 rounded-full ${backendOnline ? 'bg-emerald-400' : 'bg-amber-400'}`}/></span>
      <span className="text-left hidden min-[380px]:inline"><strong className="block text-xs font-semibold">AI Assistant</strong></span>
    </button>}
    {started && <section aria-label="Agronomist Assistant" hidden={!open}
      className="fixed inset-x-2 bottom-2 sm:inset-x-auto sm:bottom-4 sm:right-4 z-50 w-auto sm:w-[min(540px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#35353f] bg-[#1f1f24] text-zinc-100 shadow-2xl"
      style={{ display: open ? 'flex' : 'none', flexDirection: 'column', height: 'min(740px, 84dvh)' }}>
      <div className="flex items-center justify-between border-b border-[#2e2e36] bg-[#18181c] px-4 py-2.5 text-sm font-semibold text-white">
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-400">
            <Bot size={14} />
          </span>
          <span>Agronomist Assistant</span>
        </span>
        <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)} className="rounded-lg p-1 text-zinc-400 hover:bg-[#2c2c34] hover:text-white cursor-pointer transition"><X size={18}/></button>
      </div>
      <div className="min-h-0 flex-1 bg-[#1f1f24] p-2">
        <AssistantPage compact regions={regions} selectedRegion={selectedRegion} onSelectRegion={onSelectRegion}/>
      </div>
    </section>}
  </>;
}
