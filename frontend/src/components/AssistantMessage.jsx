import React from 'react';

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|\x60[^\x60]+\x60|\*[^*\n]+\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('\x60') && part.endsWith('\x60')) return <code key={i} className="rounded bg-slate-100 px-1">{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export default function AssistantMessage({ content = '' }) {
  return <div className="space-y-1.5 leading-relaxed">
    {content.split('\n').map((line, i) => {
      const text = line.trim();
      if (!text) return <div key={i} className="h-1"/>;
      const bullet = text.match(/^[-•*]\s+(.+)$/);
      const numbered = text.match(/^(\d+\.)\s+(.+)$/);
      const heading = text.match(/^#{1,6}\s+(.+)$/);
      if (bullet || numbered) return <div key={i} className="flex items-start gap-2">
        <span className="shrink-0 font-semibold text-teal-700">{numbered ? numbered[1] : '•'}</span>
        <span>{inline(numbered ? numbered[2] : bullet[1])}</span>
      </div>;
      if (heading) return <p key={i} className="font-bold">{inline(heading[1])}</p>;
      return <p key={i}>{inline(text)}</p>;
    })}
  </div>;
}
