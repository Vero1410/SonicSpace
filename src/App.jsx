import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AudioLines,
  ChevronDown,
  CircleHelp,
  Cloud,
  Download,
  Grid3X3,
  Headphones,
  Info,
  Layers3,
  Maximize2,
  Menu,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Volume2,
  Waves,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import "./App.css";

const initialSources = [
  {
    id: 1,
    name: "Ambient Atmosphere",
    type: "Audio Source",
    icon: Cloud,
    x: 50,
    y: 50,
    z: 0,
    volume: 72,
    distance: 50,
    color: "cyan",
  },
  {
    id: 2,
    name: "Forest Ambience",
    type: "Audio Source",
    icon: Waves,
    x: 25,
    y: 28,
    z: 10,
    volume: 58,
    distance: 35,
    color: "purple",
  },
  {
    id: 3,
    name: "Soft Piano",
    type: "Audio Source",
    icon: Headphones,
    x: 75,
    y: 68,
    z: -5,
    volume: 64,
    distance: 42,
    color: "lavender",
  },
];

const fallbackFrequencyBars = [
  30, 45, 25, 62, 40, 76, 55, 34, 68, 48, 82, 52, 35, 70, 44, 58, 30,
  65, 48, 74, 38, 60, 42, 78, 50, 32, 68, 46, 57, 35, 72, 43, 63, 28,
  56, 39, 75, 47, 64, 34, 70, 45, 58, 31, 67, 49, 78, 42, 61, 36, 73,
  52, 66, 40, 57, 32, 69, 44, 76, 48, 60, 35, 71, 46, 63,
];

function DownloadIcon({ size = 15 }) {
  return <Download size={size} strokeWidth={1.8} />;
}

function App() {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);

  const [sources, setSources] = useState(initialSources);
  const [selectedSourceId, setSelectedSourceId] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [isDragging, setIsDragging] = useState(false);
  const [propertyMessage, setPropertyMessage] = useState("");
  const [audioInputKey, setAudioInputKey] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(initialSources[0].name);
  const [frequencyBars, setFrequencyBars] = useState(fallbackFrequencyBars);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const animationFrameRef = useRef(null);

  const selectedSource =
    sources.find((source) => source.id === selectedSourceId) || sources[0];

  const formatTime = (time) => {
    if (!Number.isFinite(time)) {
      return "00:00";
    }

    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    audio.pause();
    audio.currentTime = 0;
    setCurrentTime(0);
    setDuration(0);
    setFrequencyBars(fallbackFrequencyBars);
    setIsPlaying(false);
    setIsEditingName(false);
    setNameDraft(selectedSource?.name || "");

    if (selectedSource?.fileUrl) {
      audio.src = selectedSource.fileUrl;
      audio.load();
      audio.volume = selectedSource.volume / 100;
      audio.muted = isMuted;
    } else {
      audio.removeAttribute("src");
      audio.load();
    }
  }, [selectedSourceId]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = (selectedSource?.volume || 0) / 100;
      audioRef.current.muted = isMuted;
    }
  }, [selectedSource?.volume, isMuted]);

  const setupAudioAnalyser = () => {
    const audio = audioRef.current;

    if (!audio) {
      return null;
    }

    if (!audioContextRef.current) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioContextRef.current = new AudioContext();
    }

    const audioContext = audioContextRef.current;

    if (!analyserRef.current) {
      analyserRef.current = audioContext.createAnalyser();
      analyserRef.current.fftSize = 128;
      analyserRef.current.smoothingTimeConstant = 0.78;
      sourceNodeRef.current = audioContext.createMediaElementSource(audio);
      sourceNodeRef.current.connect(analyserRef.current);
      analyserRef.current.connect(audioContext.destination);
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    return analyserRef.current;
  };

  useEffect(() => {
    if (!isPlaying) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      return undefined;
    }

    const analyser = analyserRef.current;

    if (!analyser) {
      return undefined;
    }

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const animateFrequencyBars = () => {
      analyser.getByteFrequencyData(dataArray);

      const nextBars = Array.from(dataArray).map((value) =>
        Math.max(8, Math.min(100, Math.round((value / 255) * 100))),
      );

      setFrequencyBars(nextBars);
      animationFrameRef.current = requestAnimationFrame(animateFrequencyBars);
    };

    animateFrequencyBars();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const handlePlayPause = async () => {
    const audio = audioRef.current;

    if (!selectedSource?.fileUrl) {
      setPropertyMessage("Upload an audio file to play this source.");
      return;
    }

    if (!audio) {
      return;
    }

    try {
      setupAudioAnalyser();

      if (audio.paused) {
        await audio.play();
        setIsPlaying(true);
        setPropertyMessage("");
      } else {
        audio.pause();
        setIsPlaying(false);
      }
    } catch {
      setPropertyMessage("The audio could not be played. Please try another file.");
      setIsPlaying(false);
    }
  };

  const handleRestart = () => {
    const audio = audioRef.current;

    if (!selectedSource?.fileUrl) {
      setPropertyMessage("Upload an audio file to restart this source.");
      return;
    }

    if (!audio) {
      return;
    }

    audio.currentTime = 0;
    setCurrentTime(0);
    setPropertyMessage("");
  };

  const handleToggleMute = () => {
    setIsMuted((currentMuted) => !currentMuted);
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime || 0);
    }
  };

  const handleAudioEnded = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }

    setIsPlaying(false);
    setCurrentTime(0);
  };

  const updateSourcePosition = (sourceId, clientX, clientY) => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();

    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;

    const x = Math.max(5, Math.min(95, rawX));
    const y = Math.max(8, Math.min(92, rawY));

    setSources((currentSources) =>
      currentSources.map((source) =>
        source.id === sourceId
          ? {
              ...source,
              x: Math.round(x),
              y: Math.round(y),
            }
          : source,
      ),
    );
  };

  const handlePointerDown = (event, sourceId) => {
    event.preventDefault();
    event.stopPropagation();

    setSelectedSourceId(sourceId);
    setIsDragging(true);

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event, sourceId) => {
    if (!isDragging) {
      return;
    }

    updateSourcePosition(sourceId, event.clientX, event.clientY);
  };

  const handlePointerUp = (event) => {
    setIsDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleCanvasClick = () => {
    setIsDragging(false);
  };

  const updateSelectedSource = (property, value) => {
    setSources((currentSources) =>
      currentSources.map((source) =>
        source.id === selectedSourceId
          ? {
              ...source,
              [property]: Number(value),
            }
          : source,
      ),
    );

    setPropertyMessage("");
  };

  const handleZoomIn = () => {
    setZoom((currentZoom) => Math.min(150, currentZoom + 10));
  };

  const handleZoomOut = () => {
    setZoom((currentZoom) => Math.max(50, currentZoom - 10));
  };

  const resetView = () => {
    setZoom(100);
  };

  const handleUploadAudio = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const nextId =
      sources.length > 0
        ? Math.max(...sources.map((source) => source.id)) + 1
        : 1;

    const newSource = {
      id: nextId,
      name: file.name.replace(/\.[^/.]+$/, ""),
      type: "Uploaded Audio",
      icon: AudioLines,
      x: 50,
      y: 50,
      z: 0,
      volume: 70,
      distance: 50,
      color: "cyan",
      file,
      fileUrl: URL.createObjectURL(file),
    };

    setSources((currentSources) => [...currentSources, newSource]);
    setSelectedSourceId(nextId);
    setPropertyMessage(`Uploaded “${file.name}” successfully.`);
    setAudioInputKey((currentKey) => currentKey + 1);
  };

  const handleCreateSource = () => {
    const nextId =
      sources.length > 0
        ? Math.max(...sources.map((source) => source.id)) + 1
        : 1;

    const newSource = {
      id: nextId,
      name: `New Source ${nextId}`,
      type: "Audio Source",
      icon: Sparkles,
      x: 50,
      y: 50,
      z: 0,
      volume: 70,
      distance: 50,
      color: "cyan",
    };

    setSources((currentSources) => [
      ...currentSources,
      newSource,
    ]);

    setSelectedSourceId(nextId);
    setPropertyMessage("New audio source created.");
  };

  const handleResetSource = () => {
    const originalSource = initialSources.find(
      (source) => source.id === selectedSourceId,
    );

    if (originalSource) {
      setSources((currentSources) =>
        currentSources.map((source) =>
          source.id === selectedSourceId
            ? { ...originalSource }
            : source,
        ),
      );

      setPropertyMessage("Source settings reset successfully.");
      return;
    }

    setSources((currentSources) =>
      currentSources.map((source) =>
        source.id === selectedSourceId
          ? {
              ...source,
              x: 50,
              y: 50,
              z: 0,
              volume: 70,
              distance: 50,
            }
          : source,
      ),
    );

    setPropertyMessage("New source settings reset successfully.");
  };

  const handleApplySource = () => {
    setPropertyMessage("Source settings applied successfully.");
  };

  const handleStartRename = () => {
    setNameDraft(selectedSource?.name || "");
    setIsEditingName(true);
    setPropertyMessage("");
  };

  const handleCancelRename = () => {
    setNameDraft(selectedSource?.name || "");
    setIsEditingName(false);
  };

  const handleRenameSource = () => {
    const trimmedName = nameDraft.trim();

    if (!trimmedName) {
      setPropertyMessage("Source name cannot be empty.");
      return;
    }

    setSources((currentSources) =>
      currentSources.map((source) =>
        source.id === selectedSourceId
          ? { ...source, name: trimmedName }
          : source,
      ),
    );

    setIsEditingName(false);
    setPropertyMessage("Source name updated successfully.");
  };

  const handleDeleteSource = () => {
    if (sources.length === 1) {
      setPropertyMessage("At least one audio source must remain.");
      return;
    }

    const remainingSources = sources.filter(
      (source) => source.id !== selectedSourceId,
    );

    setSources(remainingSources);
    setSelectedSourceId(remainingSources[0].id);
    setPropertyMessage("Source deleted successfully.");
  };

  return (
    <div className="app-shell">
      <audio
        ref={audioRef}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleAudioEnded}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">
            <Waves size={21} strokeWidth={1.7} />
          </div>

          <div>
            <h1 className="brand-name">SonicSpace</h1>
            <p className="brand-subtitle">Spatial Studio</p>
          </div>
        </div>

        <button className="workspace-selector">
          <div className="workspace-selector-left">
            <div className="workspace-icon">
              <Layers3 size={15} />
            </div>

            <div className="workspace-copy">
              <p className="workspace-label">Workspace</p>
              <p className="workspace-name">Spatial Audio Lab</p>
            </div>
          </div>

          <ChevronDown className="workspace-chevron" size={15} />
        </button>

        <section className="sidebar-section">
          <div className="sidebar-section-header">
            <h2 className="sidebar-section-title">Audio Sources</h2>

            <button
              className="sidebar-section-action"
              onClick={handleCreateSource}
              title="Create new source"
            >
              <Plus size={15} />
            </button>
          </div>

          <div className="source-list">
            {sources.map((source) => {
              const SourceIcon = source.icon;
              const isActive = source.id === selectedSourceId;

              return (
                <button
                  key={source.id}
                  className={`source-item ${isActive ? "active" : ""}`}
                  onClick={() => setSelectedSourceId(source.id)}
                >
                  <div className="source-item-left">
                    <div className="source-icon">
                      <SourceIcon size={15} />
                    </div>

                    <div className="source-copy">
                      <p className="source-name">{source.name}</p>
                      <p className="source-type">{source.type}</p>
                    </div>
                  </div>

                  <span className="source-more">
                    <MoreHorizontal size={15} />
                  </span>
                </button>
              );
            })}
          </div>

          <label className="upload-button" htmlFor="audio-upload-input">
            <Upload size={14} />
            Upload audio
          </label>
          <input
            key={audioInputKey}
            id="audio-upload-input"
            type="file"
            accept="audio/*"
            onChange={handleUploadAudio}
            style={{ display: "none" }}
          />
        </section>

        <div className="storage-card">
          <div className="storage-header">
            <p className="storage-title">Storage used</p>
            <p className="storage-value">1.7 GB / 5 GB</p>
          </div>

          <div className="storage-progress">
            <div className="storage-progress-bar" />
          </div>

          <p className="storage-caption">34% of your workspace storage</p>
        </div>

        <nav className="sidebar-links">
          <a className="sidebar-link active" href="#workspace">
            <Activity size={15} />
            Workspace
          </a>

          <a className="sidebar-link" href="#library">
            <AudioLines size={15} />
            Audio Library
          </a>

          <a className="sidebar-link" href="#settings">
            <Settings2 size={15} />
            Settings
          </a>
        </nav>

        <div className="profile-card">
          <div className="profile-avatar">VS</div>

          <div className="profile-copy">
            <p className="profile-name">Veronika S</p>
            <p className="profile-role">Studio member</p>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>SonicSpace</span>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Spatial Audio Lab</span>
          </div>

          <div className="topbar-actions">
            <button className="icon-button" title="Help">
              <CircleHelp size={16} />
            </button>

            <button className="icon-button" title="Settings">
              <Settings2 size={16} />
            </button>
          </div>
        </header>

        <section className="workspace-header">
          <div className="workspace-heading">
            <p className="eyebrow">Spatial workspace</p>

            <h2 className="workspace-title">
              Shape sound.
              <br />
              Explore space.
            </h2>

            <p className="workspace-description">
              Position audio sources in a three-dimensional environment and
              shape an immersive listening experience.
            </p>
          </div>

          <div className="workspace-header-actions">
            <button className="secondary-button">
              <DownloadIcon size={14} />
              Export scene
            </button>

            <button
              className="primary-button"
              onClick={handleCreateSource}
            >
              <Sparkles size={14} />
              New source
            </button>
          </div>
        </section>

        <section className="workspace-grid">
          <div className="workspace-left-column">

          <div className="panel spatial-panel">
            <div className="panel-header">
              <div className="panel-heading">
                <h3 className="panel-title">Spatial canvas</h3>
                <p className="panel-description">
                  Arrange sources around your listener
                </p>
              </div>

              <div className="panel-actions">
                <button className="icon-button">
                  <Maximize2 size={14} />
                </button>
              </div>
            </div>

            <div className="canvas-toolbar">
              <div className="toolbar-group">
                <button className="toolbar-button active">
                  <Grid3X3 size={13} />
                  Grid
                </button>

                <button className="toolbar-button">
                  <SlidersHorizontal size={13} />
                  Snap
                </button>
              </div>

              <div className="toolbar-group">
                <button
                  className="toolbar-button"
                  onClick={handleZoomOut}
                  title="Zoom out"
                >
                  <ZoomOut size={13} />
                </button>

                <span className="zoom-value">{zoom}%</span>

                <button
                  className="toolbar-button"
                  onClick={handleZoomIn}
                  title="Zoom in"
                >
                  <ZoomIn size={13} />
                </button>

                <button
                  className="toolbar-button"
                  onClick={resetView}
                  title="Reset view"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>

            <div
              ref={canvasRef}
              className="spatial-canvas"
              onClick={handleCanvasClick}
            >
              <span className="canvas-label top">Front</span>
              <span className="canvas-label bottom">Back</span>
              <span className="canvas-label left">Left</span>
              <span className="canvas-label right">Right</span>

              <div className="canvas-axis-horizontal" />
              <div className="canvas-axis-vertical" />

              <div className="listener-point">
                <Headphones size={19} strokeWidth={1.6} />
              </div>

              <span className="listener-label">Listener</span>

              {sources.map((source) => {
                const SourceIcon = source.icon;
                const isSelected = source.id === selectedSourceId;

                return (
                  <div
                    key={source.id}
                    className={`sound-source ${
                      isSelected ? "selected" : ""
                    }`}
                    style={{
                      left: `${source.x}%`,
                      top: `${source.y}%`,
                      cursor:
                        isDragging && isSelected ? "grabbing" : "grab",
                      touchAction: "none",
                    }}
                    onPointerDown={(event) =>
                      handlePointerDown(event, source.id)
                    }
                    onPointerMove={(event) =>
                      handlePointerMove(event, source.id)
                    }
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedSourceId(source.id);
                    }}
                  >
                    <div className="sound-source-icon">
                      <SourceIcon size={14} />
                    </div>

                    <div className="sound-source-copy">
                      <p className="sound-source-name">{source.name}</p>
                      <p className="sound-source-position">
                        X {source.x} · Y {source.y}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="canvas-footer">
              <p className="canvas-footer-text">
                Drag a source to update its spatial position
              </p>

              <span className="canvas-footer-status">
                <span className="status-dot" />
                Live positioning
              </span>
            </div>
          </div>


        <section className="bottom-panel">
                    <div className="visualizer-section">
                      <div className="visualizer-header">
                        <div className="visualizer-heading">
                          <div className="visualizer-icon">
                            <AudioLines size={15} />
                          </div>
          
                          <div>
                            <h3 className="visualizer-title">
                              Real-time frequency response
                            </h3>
          
                            <p className="visualizer-subtitle">
                              Live audio analysis across the stereo field
                            </p>
                          </div>
                        </div>
          
                        <div className="visualizer-meta">
                          <div className="visualizer-meta-item">
                            <span className="status-dot" />
                            <strong>Live</strong>
                          </div>
          
                          <div className="visualizer-meta-item">
                            Sample rate <strong>48 kHz</strong>
                          </div>
          
                          <div className="visualizer-meta-item">
                            Buffer <strong>256</strong>
                          </div>
                        </div>
                      </div>
          
                      <div className={`frequency-visualizer ${isPlaying ? "is-playing" : ""}`}>
                        {frequencyBars.map((height, index) => (
                          <span
                            key={index}
                            className="frequency-bar"
                            style={{
                              "--bar-height": `${height}%`,
                            }}
                          />
                        ))}
                      </div>
          
                      <div className="frequency-labels">
                        <span>20 Hz</span>
                        <span>100 Hz</span>
                        <span>1 kHz</span>
                        <span>5 kHz</span>
                        <span>10 kHz</span>
                        <span>20 kHz</span>
                      </div>
                    </div>
          
                    <div className="transport-bar">
                      <div className="transport-left">
                        <div className="transport-controls">
                          <button
                            className="transport-button"
                            onClick={handleRestart}
                            title="Restart audio"
                          >
                            <RotateCcw size={14} />
                          </button>
          
                          <button
                            className="transport-button play"
                            onClick={handlePlayPause}
                            title={isPlaying ? "Pause audio" : "Play audio"}
                          >
                            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                          </button>
          
                          <button
                            className={`transport-button ${isMuted ? "muted" : ""}`}
                            onClick={handleToggleMute}
                            title={isMuted ? "Unmute audio" : "Mute audio"}
                          >
                            <Volume2 size={14} />
                          </button>
                        </div>
          
                        <div className="transport-divider" />
          
                        <div className="transport-progress-wrapper">
                          <input
                            className="transport-progress-slider"
                            type="range"
                            min="0"
                            max={duration || 0}
                            step="0.1"
                            value={Math.min(currentTime, duration || 0)}
                            onChange={(event) => {
                              const nextTime = Number(event.target.value);
                              if (audioRef.current && selectedSource?.fileUrl) {
                                audioRef.current.currentTime = nextTime;
                                setCurrentTime(nextTime);
                              }
                            }}
                            disabled={!selectedSource?.fileUrl || !duration}
                            aria-label="Audio progress"
                          />
                          <span className="transport-time">
                            {formatTime(currentTime)} / {formatTime(duration)}
                          </span>
                        </div>
                      </div>
          
                      <div className="transport-right">
                        <span className="transport-label">Output</span>
                        <span className="transport-value">Headphones</span>
          
                        <button className="icon-button">
                          <Menu size={15} />
                        </button>
                      </div>
                    </div>
                  </section>
          </div>

          <div className="panel properties-panel">
            <div className="panel-header">
              <div className="panel-heading">
                <h3 className="panel-title">Source properties</h3>
                <p className="panel-description">
                  Adjust the selected audio source
                </p>
              </div>

              <div className="panel-actions">
                <button className="icon-button">
                  <MoreHorizontal size={15} />
                </button>
              </div>
            </div>

            <div className="property-status">
              <div className="property-status-left">
                <Zap className="property-status-icon" size={14} />

                <p className="property-status-label">Selected source</p>
              </div>

              <p className="property-status-value">
                {selectedSource.name}
              </p>
            </div>

            <div className="source-name-editor">
              <div className="property-group-header">
                <p className="property-label">Source name</p>
                {!isEditingName && (
                  <button
                    className="rename-inline-button"
                    onClick={handleStartRename}
                    type="button"
                  >
                    <Pencil size={12} />
                    Rename
                  </button>
                )}
              </div>

              {isEditingName ? (
                <div className="rename-editor-row">
                  <input
                    className="source-name-input"
                    value={nameDraft}
                    onChange={(event) => setNameDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        handleRenameSource();
                      }

                      if (event.key === "Escape") {
                        handleCancelRename();
                      }
                    }}
                    autoFocus
                    maxLength={60}
                  />

                  <button
                    className="rename-save-button"
                    onClick={handleRenameSource}
                    type="button"
                  >
                    Save
                  </button>

                  <button
                    className="rename-cancel-button"
                    onClick={handleCancelRename}
                    type="button"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="source-name-preview">
                  <span>{selectedSource.name}</span>
                  <span className="source-name-preview-type">
                    {selectedSource.type}
                  </span>
                </div>
              )}
            </div>

            <div className="property-group">
              <div className="property-group-header">
                <p className="property-label">Position</p>
                <p className="property-value">3D coordinates</p>
              </div>

              <div className="property-input-row">
                <div className="property-input">
                  <span className="property-input-label">X</span>
                  <span className="property-input-value">
                    {selectedSource.x}
                  </span>
                </div>

                <div className="property-input">
                  <span className="property-input-label">Y</span>
                  <span className="property-input-value">
                    {selectedSource.y}
                  </span>
                </div>

                <div className="property-input">
                  <span className="property-input-label">Z</span>
                  <span className="property-input-value">
                    {selectedSource.z}
                  </span>
                </div>
              </div>
            </div>

            <div className="property-group">
              <div className="property-group-header">
                <p className="property-label">X Position</p>
                <p className="property-value">{selectedSource.x}%</p>
              </div>

              <input
                className="property-slider"
                type="range"
                min="5"
                max="95"
                value={selectedSource.x}
                onChange={(event) =>
                  updateSelectedSource("x", event.target.value)
                }
              />
            </div>

            <div className="property-group">
              <div className="property-group-header">
                <p className="property-label">Y Position</p>
                <p className="property-value">{selectedSource.y}%</p>
              </div>

              <input
                className="property-slider"
                type="range"
                min="8"
                max="92"
                value={selectedSource.y}
                onChange={(event) =>
                  updateSelectedSource("y", event.target.value)
                }
              />
            </div>

            <div className="property-group">
              <div className="property-group-header">
                <p className="property-label">Z Position</p>
                <p className="property-value">{selectedSource.z} m</p>
              </div>

              <input
                className="property-slider"
                type="range"
                min="-50"
                max="50"
                value={selectedSource.z}
                onChange={(event) =>
                  updateSelectedSource("z", event.target.value)
                }
              />
            </div>

            <div className="property-group">
              <div className="property-group-header">
                <p className="property-label">Volume</p>
                <p className="property-value">
                  {selectedSource.volume}%
                </p>
              </div>

              <input
                className="property-slider"
                type="range"
                min="0"
                max="100"
                value={selectedSource.volume}
                onChange={(event) =>
                  updateSelectedSource("volume", event.target.value)
                }
              />
            </div>

            <div className="property-group">
              <div className="property-group-header">
                <p className="property-label">Distance</p>
                <p className="property-value">
                  {selectedSource.distance} m
                </p>
              </div>

              <input
                className="property-slider"
                type="range"
                min="0"
                max="100"
                value={selectedSource.distance}
                onChange={(event) =>
                  updateSelectedSource("distance", event.target.value)
                }
              />
            </div>

            <div className="property-group">
              <div className="property-group-header">
                <p className="property-label">Falloff model</p>
              </div>

              <select className="property-select" defaultValue="smooth">
                <option value="smooth">Smooth distance falloff</option>
                <option value="linear">Linear falloff</option>
                <option value="inverse">Inverse distance</option>
              </select>
            </div>

            <div className="property-note">
              <Info className="property-note-icon" size={15} />

              <p className="property-note-text">
                Drag the source directly in the canvas or use the controls
                above to fine-tune its spatial position.
              </p>
            </div>

            <div className="property-footer">
              <button
                className="secondary-button"
                onClick={handleResetSource}
              >
                <X size={13} />
                Reset
              </button>

              <button
                className="primary-button"
                onClick={handleApplySource}
              >
                <DownloadIcon size={13} />
                Apply
              </button>
            </div>

            <button
              className="delete-source-button"
              onClick={handleDeleteSource}
            >
              <X size={13} />
              Delete selected source
            </button>

            {propertyMessage && (
              <div className="property-feedback">
                {propertyMessage}
              </div>
            )}
          </div>

        </section>
      </main>
    </div>
  );
}

export default App;