import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react'
import YouTube, { type YouTubeEvent, type YouTubePlayer } from 'react-youtube'
import { Link2, Play, Pause, RotateCcw, Trash2, Music2, Clock3, X } from 'lucide-react'

type Marker = { time: number | null; title: string }

const MARKER_COUNT = 6

function extractVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim())
    const host = url.hostname.replace(/^www\./, '').toLowerCase()

    if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] ?? null
    if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
      const fromQuery = url.searchParams.get('v')
      if (fromQuery) return fromQuery
      const parts = url.pathname.split('/').filter(Boolean)
      const markerIndex = parts.findIndex((part) => ['embed', 'shorts', 'live'].includes(part))
      if (markerIndex >= 0) return parts[markerIndex + 1] ?? null
    }
    return null
  } catch {
    return null
  }
}

function formatTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safeSeconds / 60)
  const remaining = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
}

export default function App() {
  const [url, setUrl] = useState('')
  const [videoId, setVideoId] = useState<string | null>(null)
  const [urlError, setUrlError] = useState('')
  const [player, setPlayer] = useState<YouTubePlayer | null>(null)
  const [markers, setMarkers] = useState<Marker[]>(Array.from({ length: MARKER_COUNT }, () => ({ time: null, title: '' })))
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const savedCount = useMemo(() => markers.filter((marker) => marker.time !== null).length, [markers])

  useEffect(() => {
    if (!player) return
    const timer = window.setInterval(() => {
      setCurrentTime(player.getCurrentTime())
      const total = player.getDuration()
      if (total) setDuration(total)
    }, 250)
    return () => window.clearInterval(timer)
  }, [player])

  function loadVideo(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    const id = extractVideoId(url)
    if (!id) {
      setUrlError('Cole um link válido de vídeo do YouTube.')
      return
    }
    setUrlError('')
    setMarkers(Array.from({ length: MARKER_COUNT }, () => ({ time: null, title: '' })))
    setCurrentTime(0)
    setDuration(0)
    setPlayer(null)
    setVideoId(id)
  }

  function handleMarker(index: number) {
    if (!player) return
    const marker = markers[index]
    if (marker.time !== null) {
      player.seekTo(marker.time, true)
      player.playVideo()
      return
    }

    const time = player.getCurrentTime()
    setMarkers((previous) => previous.map((item, itemIndex) => itemIndex === index ? { ...item, time } : item))
  }

  function pauseAtMarker(event: MouseEvent<HTMLButtonElement>, marker: Marker) {
    event.stopPropagation()
    if (!player || marker.time === null) return
    player.seekTo(marker.time, true)
    player.pauseVideo()
  }

  function clearVideo() {
    if (player) player.stopVideo()
    setPlayer(null)
    setVideoId(null)
    setUrl('')
    setUrlError('')
    setMarkers(Array(MARKER_COUNT).fill(null))
    setCurrentTime(0)
    setDuration(0)
  }

  function clearMarker(event: MouseEvent<HTMLButtonElement>, index: number) {
    event.stopPropagation()
    setMarkers((previous) => previous.map((item, itemIndex) => itemIndex === index ? { time: null, title: '' } : item))
  }

  const playerOptions = {
    width: '100%',
    height: '100%',
    playerVars: {
      autoplay: 0,
      controls: 1,
      rel: 0,
      modestbranding: 1,
    },
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Danceplayer início">
          <span className="brand-icon"><Music2 size={20} /></span>
          <span>DANCE<span>PLAYER</span></span>
        </a>
        <div className="topbar-note"><span className="status-dot" /> FERRAMENTA DE ENSAIO</div>
      </header>

      <section className="intro">
        <p className="eyebrow">SEU RITMO, NO SEU TEMPO</p>
        <h1>Repita. Pratique. <span>Domine.</span></h1>
        <p className="intro-copy">Marque os momentos importantes da música e volte a eles sempre que precisar.</p>
      </section>

      <section className="workspace">
        <form className="url-form" onSubmit={loadVideo}>
          <div className="url-input-wrap">
            <Link2 size={19} />
            <input
              value={url}
              onChange={(event) => { setUrl(event.target.value); setUrlError('') }}
              placeholder="Cole aqui o link do YouTube..."
              aria-label="Link do vídeo do YouTube"
            />
          </div>
          <button className="load-button" type="submit"><Play size={16} fill="currentColor" /> Carregar vídeo</button>
        </form>
        {urlError && <p className="error-message">{urlError}</p>}

        <div className="player-panel">
          <div className="panel-heading">
            <div><span className="live-indicator" /> PLAYER</div>
            <div className="panel-heading-actions">
              <span className="panel-hint">YOUTUBE</span>
              {videoId && (
                <button className="clear-video-button" type="button" onClick={clearVideo}>
                  <X size={14} /> Limpar vídeo
                </button>
              )}
            </div>
          </div>
          <div className="video-frame">
            {videoId ? (
              <YouTube
                videoId={videoId}
                opts={playerOptions}
                className="youtube-host"
                iframeClassName="youtube-iframe"
                onReady={(event: YouTubeEvent) => { setPlayer(event.target); setDuration(event.target.getDuration()) }}
                onStateChange={(event: YouTubeEvent) => {
                  setCurrentTime(event.target.getCurrentTime())
                  if (event.target.getDuration()) setDuration(event.target.getDuration())
                }}
                onError={() => setUrlError('Não foi possível carregar este vídeo. Ele pode não permitir reprodução incorporada.')}
              />
            ) : (
              <div className="empty-player">
                <div className="play-orb"><Play size={27} fill="currentColor" /></div>
                <strong>Seu vídeo aparece aqui</strong>
                <span>Cole um link do YouTube acima para começar</span>
              </div>
            )}
          </div>
          <div className="player-footer">
            <div className="time-readout"><Clock3 size={15} /><strong>{formatTime(currentTime)}</strong><span>/ {formatTime(duration)}</span></div>
            <span className="saved-readout">{savedCount} DE 6 MARCADORES SALVOS</span>
          </div>
        </div>

        <section className="markers-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">PONTOS DE REFERÊNCIA</p>
              <h2>Seus marcadores</h2>
            </div>
            <p className="section-instruction">1º clique salva · 2º clique retorna</p>
          </div>

          <div className="markers-grid">
            {markers.map((marker, index) => (
              <div
                className={`marker-card ${marker.time !== null ? 'is-saved' : ''} ${!player ? 'is-disabled' : ''}`}
                key={index}
                role="group"
                aria-label={`Marcador ${index + 1}`}
              >
                <button
                  className="marker-jump"
                  type="button"
                  onClick={() => handleMarker(index)}
                  disabled={!player}
                  aria-label={marker.time !== null ? `Voltar ao marcador ${index + 1}, ${formatTime(marker.time)}` : `Salvar marcador ${index + 1}`}
                >
                  <span className="marker-number">P{index + 1}</span>
                  <span className="marker-time">{marker.time !== null ? formatTime(marker.time) : '—:—'}</span>
                </button>
                <input
                  className="marker-title-input"
                  type="text"
                  value={marker.title}
                  onChange={(event) => setMarkers((previous) => previous.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item))}
                  onClick={(event) => event.stopPropagation()}
                  onKeyDown={(event) => event.stopPropagation()}
                  placeholder="Nome do trecho (ex.: Início do refrão)"
                  aria-label={`Título do marcador ${index + 1}`}
                  maxLength={60}
                />
                {marker.time !== null ? (
                  <span className="marker-actions">
                    <button className="marker-action pause-marker" type="button" title={`Pausar no marcador ${index + 1}`} aria-label={`Pausar no marcador ${index + 1}`} onClick={(event) => pauseAtMarker(event, marker)}>
                      <Pause size={15} fill="currentColor" />
                    </button>
                    <button className="marker-action clear-marker" type="button" title={`Apagar marcador ${index + 1}`} aria-label={`Apagar marcador ${index + 1}`} onClick={(event) => clearMarker(event, index)}>
                      <Trash2 size={15} />
                    </button>
                  </span>
                ) : (
                  <button className="marker-save-button" type="button" onClick={() => handleMarker(index)} disabled={!player} aria-label={`Marcar tempo no ponto ${index + 1}`}>
                    <Play size={13} fill="currentColor" /> Marcar
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="marker-footnote"><RotateCcw size={14} /> Os marcadores ficam disponíveis enquanto esta página estiver aberta.</div>
        </section>
      </section>

      <footer className="footer"><span>DANCEPLAYER</span><span>FEITO PARA PRATICAR MELHOR.</span></footer>
    </main>
  )
}
