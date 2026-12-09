import { ArrowRight, AudioLines, Image as ImageIcon, Search, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import type { ChannelId, ContentCatalogItem } from '../data/adevipContent';

interface SemanticResult extends ContentCatalogItem {
  score: number;
}

interface SemanticHopeFinderProps {
  onSelectResult: (
    channel: ChannelId,
    section: ContentCatalogItem['targetSection'],
    externalUrl?: string
  ) => void;
  onTrackSearch: () => void;
}

export function SemanticHopeFinder({ onSelectResult, onTrackSearch }: SemanticHopeFinderProps) {
  const [query, setQuery] = useState('');
  const [mediaFile, setMediaFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SemanticResult[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function runSearch(searchQuery: string, attachedMedia = mediaFile) {
    if (!searchQuery.trim() && !attachedMedia) {
      setError('Escreva sua dúvida ou envie uma imagem/áudio.');
      return;
    }

    setLoading(true);
    setError(null);
    onTrackSearch();

    try {
      const response = await fetch('/api/semantic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery.trim(),
          mediaBase64: attachedMedia?.base64,
          mediaMimeType: attachedMedia?.mimeType,
          topK: 3,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Não foi possível buscar agora.');
      }

      setResults(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao conectar à busca.');
      setResults(null);
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 6 * 1024 * 1024) {
      setError('O arquivo deve ter no máximo 6 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setMediaFile({
        name: file.name,
        mimeType: file.type || 'image/png',
        base64,
      });
      setError(null);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="w-full space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(query);
        }}
        className="flex items-center gap-2 bg-white border border-[#E5E2DC] rounded-2xl p-1.5 shadow-2xs"
      >
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[#78746B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busque uma mensagem, versículo ou ajuda..."
            className="w-full min-h-[44px] pl-9 pr-2 bg-transparent text-sm text-[#181816] placeholder:text-[#8A857C] focus:outline-none"
            aria-label="Buscar mensagem ou ajuda"
          />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,audio/mpeg,audio/mp3,audio/wav,audio/ogg"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Anexar imagem ou áudio"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Buscar por imagem ou áudio"
          aria-label="Anexar imagem ou áudio"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#575550] hover:bg-[#F4F1EA] transition-colors shrink-0"
        >
          {mediaFile ? (
            <AudioLines className="w-4 h-4 text-[#1B4D3E]" />
          ) : (
            <ImageIcon className="w-4 h-4" />
          )}
        </button>

        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] px-4 bg-[#181816] hover:bg-[#2E2D29] disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? 'Buscando...' : 'Buscar'}
        </button>
      </form>

      {mediaFile && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white border border-[#E5E2DC] rounded-xl text-xs text-[#3D3B36]">
          <span className="truncate">Anexo: {mediaFile.name}</span>
          <button
            type="button"
            onClick={() => setMediaFile(null)}
            aria-label="Remover anexo"
            className="min-h-[28px] min-w-[28px] flex items-center justify-center text-[#575550] hover:text-[#181816]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B]"
        >
          {error}
        </div>
      )}

      {results && (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4 space-y-3" aria-live="polite">
          <div className="flex items-center justify-between text-xs text-[#6B675E]">
            <span>Recomendações para você</span>
            <button
              type="button"
              onClick={() => setResults(null)}
              className="text-[#575550] hover:text-[#181816] underline underline-offset-2"
            >
              Limpar
            </button>
          </div>

          {results.length === 0 ? (
            <p className="text-xs text-[#575550]">
              Nenhum resultado encontrado. Tente descrever sua busca com outras palavras.
            </p>
          ) : (
            <div className="divide-y divide-[#EFECE4]">
              {results.map((item) => {
                const matchPercent = Math.max(0, Math.min(100, Math.round(item.score * 100)));
                return (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B675E]">
                      <span>{item.reference}</span>
                      <span className="font-mono-tabular text-[#1B4D3E] font-medium">
                        {matchPercent}% afinidade
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#181816] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#575550] leading-relaxed">{item.summary}</p>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectResult(item.targetChannel, item.targetSection, item.externalUrl)
                      }
                      className="min-h-[36px] px-3 py-1.5 bg-[#F4F1EA] hover:bg-[#1B4D3E] hover:text-white text-[#181816] text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
