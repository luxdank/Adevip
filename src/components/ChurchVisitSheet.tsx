import { Calendar, ExternalLink, MapPin } from 'lucide-react';
import { ADEVIP_LINKS, SERVICE_SCHEDULES, type ChannelId } from '../data/adevipContent';

interface ChurchVisitSheetProps {
  onTrackChannel: (channel: ChannelId) => void;
}

export function ChurchVisitSheet({ onTrackChannel }: ChurchVisitSheetProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[#575550] leading-relaxed">
        Venha nos visitar presencialmente no Vale do Ipê. Você e sua família serão muito bem-vindos.
      </p>

      <div className="space-y-2.5">
        {SERVICE_SCHEDULES.map((service) => (
          <div
            key={`${service.day}-${service.time}`}
            className="bg-white border border-[#E5E2DC] rounded-xl p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B4D3E]">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {service.day}
              </span>
              <span className="font-mono-tabular font-semibold text-[#181816]">{service.time}</span>
            </div>
            <h3 className="font-display text-base font-semibold text-[#181816]">{service.name}</h3>
            <p className="text-xs text-[#575550] leading-relaxed">{service.description}</p>
          </div>
        ))}
      </div>

      <div className="p-3.5 bg-white border border-[#E5E2DC] rounded-xl text-xs text-[#575550]">
        Endereço: <strong className="text-[#181816]">{ADEVIP_LINKS.address}</strong>
      </div>

      <a
        href={ADEVIP_LINKS.mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onTrackChannel('conhecer_igreja')}
        className="w-full min-h-[48px] px-5 py-3 bg-[#1B4D3E] hover:bg-[#153E32] text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2"
      >
        <MapPin className="w-4 h-4" aria-hidden="true" />
        <span>Abrir rota no Google Maps</span>
        <ExternalLink className="w-4 h-4 opacity-80" aria-hidden="true" />
      </a>
    </div>
  );
}
