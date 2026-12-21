import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function droughtColor(value) {
  if (value >= 0.75) return '#a82d35';
  if (value >= 0.5) return '#df6930';
  if (value >= 0.25) return '#d6a12b';
  return '#26866f';
}

export default function VillageDroughtMap({ points, selected, onBounds, onSelect }) {
  const element = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  useEffect(() => {
    const instance = L.map(element.current).setView([22.5, 79.5], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18, attribution: '&copy; OpenStreetMap contributors'
    }).addTo(instance);
    const renderer = L.canvas({ padding: 0.5 });
    layer.current = L.layerGroup().addTo(instance);
    map.current = { instance, renderer };
    let timer;
    const publish = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const b = instance.getBounds();
        onBounds({
          west: Math.max(-180, b.getWest()), east: Math.min(180, b.getEast()),
          south: Math.max(-90, b.getSouth()), north: Math.min(90, b.getNorth())
        });
      }, 250);
    };
    instance.on('moveend', publish);
    publish();
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => instance.invalidateSize()) : null;
    observer?.observe(element.current);
    return () => {
      clearTimeout(timer);
      observer?.disconnect();
      instance.remove();
      map.current = null;
    };
  }, [onBounds]);

  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    points.forEach(point => {
      const label = document.createElement('span');
      label.textContent = `${point.name}, ${point.state} · ${point.prediction.toFixed(3)}`;
      L.circleMarker([point.latitude, point.longitude], {
        renderer: map.current.renderer, radius: selected?.id === point.id ? 8 : 4,
        color: selected?.id === point.id ? '#173e41' : '#fff',
        weight: selected?.id === point.id ? 2 : 0.7,
        fillColor: droughtColor(point.prediction), fillOpacity: 0.9
      }).bindTooltip(label).on('click', () => onSelect(point)).addTo(layer.current);
    });
  }, [points, selected, onSelect]);

  return <div ref={element} className="h-[420px] w-full overflow-hidden rounded-xl border border-slate-200 sm:h-[540px]" aria-label="Village drought prediction map" />;
}
