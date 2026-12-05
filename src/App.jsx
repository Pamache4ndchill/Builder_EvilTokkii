import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Globe, Tv, Bot, Plus, Sparkles, Award, Image as ImageIcon, Type, Trash2, Send, LayoutTemplate, Newspaper, FilePlus, ChevronLeft, Bold, Italic, Underline, List, ListOrdered, RemoveFormatting, Calendar, Users, Gift, Cake, Key, Crown, ShieldCheck, CheckCircle2, Save, Lock, AlertCircle, LogOut, Copy, ChevronDown, ChevronUp, Gamepad2, MessageSquare, Play, Square, Settings, Wifi, WifiOff, Pause, SkipForward, Trophy, HelpCircle, Disc, Layers, Volume2, VolumeX, Mic, UserCheck, UserX, ExternalLink, RefreshCw, X, Loader2, Upload, Skull, Eye, EyeOff, BarChart3 } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { deliverPackForRedemption, getLocalStatusMap, setLocalClaimStatus } from './services/tcgBridgeService';
import {
  parseTwitchIrcPacketForAnalytics,
  fetchStreamActivityMap,
  checkTwitchStreamLive,
  syncStreamAnalyticsBatch
} from './services/streamAnalyticsService';
import Ruleta, { RuletaSidebar, RuletaWheel } from './components/Ruleta';
import TwitchGiveaway, { TwitchGiveawaySidebar, TwitchGiveawayMain } from './components/TwitchGiveaway';
import TierlistsManager from './components/TierlistsManager';
import ScheduledMessagesManager from './components/ScheduledMessagesManager';
import SpotifySongRequestManager from './components/SpotifySongRequestManager';
import BirthdaysManager from './components/BirthdaysManager';
import BotCredentialsManager from './components/BotCredentialsManager';
import ChatCommandsManager from './components/ChatCommandsManager';
import RuletaSangrientaManager, { RuletaSangrientaOBSOverlay } from './components/RuletaSangrienta';
import UserPermissionsManager from './components/UserPermissionsManager';
import PendingAuthorizationsManager from './components/PendingAuthorizationsManager';
import StreamAnalyticsManager from './components/StreamAnalyticsManager';

import md5 from 'blueimp-md5';
import { DOWNLOADED_PERKS } from './data/DbdPerksDownloaded';
import { OVERWATCH_QUESTIONS } from './data/OverwatchQuestions';
import { GAMES_QUESTIONS } from './data/GamesQuestions';
import { MUSIC_HITS_QUESTIONS } from './data/MusicHitsQuestions';
import { FLAG_QUESTIONS } from './data/FlagQuestions';
import { SCRAMBLE_WORDS } from './data/ScrambleWords';
import { DBD_PERKS } from './data/DbdPerks';
import { DISNEY_QUESTIONS } from './data/DisneyQuestions';
import { COVERS_QUESTIONS } from './data/CoversQuestions';
import { POKEMON_QUESTIONS } from './data/PokemonQuestions';
import { BRAND_QUESTIONS } from './data/BrandQuestions';
import { HISTORY_QUESTIONS } from './data/HistoryQuestions';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://hddzijixsigsqsmabtej.supabase.co";
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_bJGAVsHsVrSu2KAhbEC7DA_DpYnxDAp";

export const SUPABASE_WEB_URL = import.meta.env.VITE_SUPABASE_WEB_URL || "https://przzwhwkiqjsjimfnmgy.supabase.co";
export const SUPABASE_WEB_ANON_KEY = import.meta.env.VITE_SUPABASE_WEB_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InByenp3aHdraXFqc2ppbWZubWd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4NDYyODMsImV4cCI6MjEwNjQyMjI4M30.Z3SYD3Yp9r3mfI7cHlnRK5Z8HbRkOttQmBsTz2H1OTQ";

export const CLOUDFLARE_R2_BASE_URL = import.meta.env.VITE_R2_BASE_URL || "https://pub-0bf9a87cec964ff49bfd058873c948c3.r2.dev";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const supabaseWeb = createClient(SUPABASE_WEB_URL, SUPABASE_WEB_ANON_KEY);

// Global Temporary Cache for mocking Cloudflare R2 Uploads visually before backend integration
window.__R2_MOCK_CACHE__ = window.__R2_MOCK_CACHE__ || {};

const getDisplayUrl = (url) => {
  if (!url) return '';
  return window.__R2_MOCK_CACHE__[url] || url;
};

export const resolveGameImage = (url) => {
  if (!url) return '';
  if (window.__R2_MOCK_CACHE__ && window.__R2_MOCK_CACHE__[url]) {
    return window.__R2_MOCK_CACHE__[url];
  }
  let trimmed = url.trim();
  if (trimmed.includes('pub-0bf9a87cec964ff49bfd058873c948c3.r2.dev/public/')) {
    trimmed = trimmed.replace('pub-0bf9a87cec964ff49bfd058873c948c3.r2.dev/public/', 'pub-0bf9a87cec964ff49bfd058873c948c3.r2.dev/');
  }
  if (
    trimmed.startsWith('http://') || 
    trimmed.startsWith('https://') || 
    trimmed.startsWith('data:') || 
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('Imagenes/')) {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
  return `${CLOUDFLARE_R2_BASE_URL}/${trimmed}`;
};

// Normalizador flexible y robusto de nombres de canjes (GoodTokkii Pack X1, X2, X3, X5)
export const normalizeRewardName = (name) => {
  if (!name) return '';
  const clean = String(name).trim().toLowerCase();
  const isPackRelated = clean.includes('pack') || clean.includes('sobre') || clean.includes('carta') || clean.includes('goodtokkii') || clean.includes('tokkii');
  if (isPackRelated) {
    if (clean.includes('x5') || clean.includes('x 5') || clean.includes('pack 5') || clean.includes('pack_5') || clean.includes('5 carta') || clean.includes('5 cartas') || clean.includes('cinco cartas')) {
      return 'GoodTokkii Pack X5';
    }
    if (clean.includes('x3') || clean.includes('x 3') || clean.includes('pack 3') || clean.includes('pack_3') || clean.includes('3 carta') || clean.includes('3 cartas') || clean.includes('tres cartas')) {
      return 'GoodTokkii Pack X3';
    }
    if (clean.includes('x2') || clean.includes('x 2') || clean.includes('pack 2') || clean.includes('pack_2') || clean.includes('2 carta') || clean.includes('2 cartas') || clean.includes('dos cartas')) {
      return 'GoodTokkii Pack X2';
    }
    if (clean.includes('x1') || clean.includes('x 1') || clean.includes('pack 1') || clean.includes('pack_1') || clean.includes('1 carta') || clean.includes('una carta') || (/goodtokkii\s*pack/i.test(clean))) {
      return 'GoodTokkii Pack X1';
    }
  }
  return String(name).trim();
};

// Deduplicar lista de canjes por ID real o twitch_event_id (permite ráfagas de 10+ canjes seguidos sin perder ninguno)
export const deduplicateRedemptions = (list) => {
  if (!Array.isArray(list)) return [];
  const result = [];
  const isTempId = (id) => typeof id === 'string' && (id.startsWith('es_') || id.startsWith('sync_') || id.startsWith('temp_'));

  for (const item of list) {
    const itemTime = new Date(item.created_at).getTime();
    const existingIdx = result.findIndex(r => {
      // 1. Mismo ID exacto de base de datos o temporal
      if (r.id && item.id && r.id === item.id) return true;
      // 2. Mismo twitch_event_id único de Twitch EventSub
      if (r.twitch_event_id && item.twitch_event_id && r.twitch_event_id === item.twitch_event_id) return true;
      // 3. Reemplazar ítem temporal optimista por su equivalente real recién llegado de Realtime
      if (isTempId(r.id) !== isTempId(item.id)) {
        const sameUser = (r.username || '').toLowerCase() === (item.username || '').toLowerCase();
        const sameReward = normalizeRewardName(r.reward_name).toLowerCase() === normalizeRewardName(item.reward_name).toLowerCase();
        const timeDiff = Math.abs(new Date(r.created_at).getTime() - itemTime);
        return sameUser && sameReward && timeDiff <= 2500;
      }
      return false;
    });

    if (existingIdx === -1) {
      result.push(item);
    } else {
      const existing = result[existingIdx];
      const existingIsTemp = isTempId(existing.id);
      const itemIsTemp = isTempId(item.id);
      // Preferir siempre la fila real de Supabase sobre la temporal, y 'entregado' sobre 'pendiente'
      if ((existingIsTemp && !itemIsTemp) || (item.status === 'entregado' && existing.status !== 'entregado')) {
        result[existingIdx] = {
          ...existing,
          ...item,
          status: (item.status === 'entregado' || existing.status === 'entregado') ? 'entregado' : (item.status || existing.status)
        };
      }
    }
  }
  return result;
};

function getDbdPerkImageUrl(apiPath) {
  if (!apiPath) return '';
  const parts = apiPath.split('/');
  const rawBaseName = parts[parts.length - 1].replace('.png', ''); // e.g. iconPerks_Terminus
  
  if (DOWNLOADED_PERKS.has(rawBaseName)) {
    return `Imagenes/Perks/${rawBaseName}.png`;
  }

  let baseName = rawBaseName;

  if (baseName.startsWith('iconPerks_')) {
    const perkPart = baseName.substring(10); // e.g. Terminus
    const formattedPerkPart = perkPart.charAt(0).toLowerCase() + perkPart.slice(1); // e.g. terminus
    baseName = 'IconPerks_' + formattedPerkPart + '.png'; // e.g. IconPerks_terminus.png
  } else {
    baseName = baseName.charAt(0).toUpperCase() + baseName.slice(1) + '.png';
  }
  
  const hash = md5(baseName);
  const f = hash.charAt(0);
  const s = hash.substring(0, 2);
  
  return `https://static.wikia.nocookie.net/deadbydaylight_gamepedia_en/images/${f}/${s}/${baseName}`;
}

function handlePerkImageError(e, apiPath) {
  e.target.onerror = null; // Prevent loop
  if (!apiPath) {
    e.target.src = 'https://raw.githubusercontent.com/WebTokkii/tokkii-web/main/public/Imagenes/default_perk.png';
    return;
  }
  try {
    const parts = apiPath.split('/');
    const rawBaseName = parts[parts.length - 1];
    let baseName = rawBaseName;
    if (baseName.startsWith('iconPerks_')) {
      const perkPart = baseName.substring(10);
      const formattedPerkPart = perkPart.charAt(0).toLowerCase() + perkPart.slice(1);
      baseName = 'IconPerks_' + formattedPerkPart + '.png';
    } else {
      baseName = baseName.charAt(0).toUpperCase() + baseName.slice(1) + '.png';
    }
    const hash = md5(baseName);
    const f = hash.charAt(0);
    const s = hash.substring(0, 2);
    e.target.src = `https://static.wikia.nocookie.net/deadbydaylight_gamepedia_en/images/${f}/${s}/${baseName}`;
  } catch (err) {
    e.target.src = 'https://raw.githubusercontent.com/WebTokkii/tokkii-web/main/public/Imagenes/default_perk.png';
  }
}

const RichTextEditor = ({ value, onChange }) => {
  const contentEditableRef = useRef(null);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    insertUnorderedList: false,
    insertOrderedList: false,
  });

  // Track cursor movement or formatting changes to highlight buttons
  const updateActiveFormats = () => {
    setActiveFormats({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
    });
  };

  const handleCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    updateActiveFormats();
    if (contentEditableRef.current) {
      onChange(contentEditableRef.current.innerHTML);
    }
  };

  const handleChange = () => {
    updateActiveFormats();
    if (contentEditableRef.current) {
      onChange(contentEditableRef.current.innerHTML);
    }
  };

  // Ensure initial value is set without resetting cursor position
  useEffect(() => {
    if (contentEditableRef.current && value !== contentEditableRef.current.innerHTML) {
      // Insert initial fetch value safely, or clear entirely if value resets.
      if (contentEditableRef.current.innerHTML === "" || value === "") {
        contentEditableRef.current.innerHTML = value || "";
      }
    }
  }, [value]);

  return (
    <div className="rte-container">
      <div className="rte-toolbar">
        <select 
          className="rte-select" 
          onChange={(e) => handleCommand('formatBlock', e.target.value)}
          defaultValue="P"
        >
          <option value="P">Párrafo Normal</option>
          <option value="H2">Subtítulo (H2)</option>
          <option value="H3">Título Pequeño (H3)</option>
        </select>
        
        <div className="rte-toolbar-divider"></div>
        
        <button 
          type="button" 
          className={`rte-btn ${activeFormats.bold ? 'active' : ''}`} 
          onClick={() => handleCommand('bold')}
          title="Negrita"
        >
          <Bold size={16} />
        </button>
        <button 
          type="button" 
          className={`rte-btn ${activeFormats.italic ? 'active' : ''}`} 
          onClick={() => handleCommand('italic')}
          title="Cursiva"
        >
          <Italic size={16} />
        </button>
        <button 
          type="button" 
          className={`rte-btn ${activeFormats.underline ? 'active' : ''}`} 
          onClick={() => handleCommand('underline')}
          title="Subrayado"
        >
          <Underline size={16} />
        </button>
        
        <div className="rte-toolbar-divider"></div>

        <button 
          type="button" 
          className={`rte-btn ${activeFormats.insertUnorderedList ? 'active' : ''}`} 
          onClick={() => handleCommand('insertUnorderedList')}
          title="Lista con puntos"
        >
          <List size={16} />
        </button>
        <button 
          type="button" 
          className={`rte-btn ${activeFormats.insertOrderedList ? 'active' : ''}`} 
          onClick={() => handleCommand('insertOrderedList')}
          title="Lista con números/guiones"
        >
          <ListOrdered size={16} />
        </button>
        
        <div className="rte-toolbar-divider"></div>
        
        <button 
          type="button" 
          className="rte-btn" 
          onClick={() => handleCommand('removeFormat')}
          title="Limpiar formato"
        >
          <RemoveFormatting size={16} />
        </button>
      </div>
      
      <div 
        ref={contentEditableRef}
        className="rte-content form-control"
        contentEditable
        onInput={handleChange}
        onKeyUp={updateActiveFormats}
        onMouseUp={updateActiveFormats}
        suppressContentEditableWarning={true}
        style={{ minHeight: '120px', borderTopLeftRadius: 0, borderTopRightRadius: 0, borderTop: 'none', background: 'transparent' }}
        data-placeholder="Escribe el contenido del párrafo aquí..."
      ></div>
    </div>
  );
};

const AutoResizeTextarea = ({ value, onChange, name, className, placeholder, rows }) => {
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      name={name}
      className={className}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      rows={rows || 2}
      style={{ overflow: 'hidden', resize: 'none' }}
    />
  );
};

const CloudflareImageGenerator = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [localPreview, setLocalPreview] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [showToast, setShowToast] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setLocalPreview(URL.createObjectURL(file));
      setGeneratedLink('');
    }
  };

  const handleUploadClick = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    
    try {
      // 1. Pedir presigned URL a la Edge Function
      const { data, error } = await supabase.functions.invoke('clever-api', {
        body: { fileName: selectedFile.name, fileType: selectedFile.type }
      });
      if (error || !data) throw new Error(error ? error.message : "Error contactando Edge Function");

      // 2. Subir físicamente a Cloudflare R2
      const uploadRes = await fetch(data.presignedUrl, {
        method: 'PUT',
        body: selectedFile,
        headers: { 'Content-Type': selectedFile.type }
      });

      if (!uploadRes.ok) throw new Error("AWS Server Error: " + uploadRes.status);

      // Usar la visibilidad paralela
      window.__R2_MOCK_CACHE__[data.finalPublicUrl] = localPreview;
      setGeneratedLink(data.finalPublicUrl);
    } catch (err) {
      console.error(err);
      alert("Ruta Profesional: No se pudo subir directo a R2: " + err.message);
    }
    
    setIsUploading(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedLink);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  const resetUploader = () => {
    setSelectedFile(null);
    setLocalPreview('');
    setGeneratedLink('');
  };

  return (
    <div style={{ position: 'fixed', top: '20px', right: '20px', zIndex: 1000, WebkitAnimation: 'slideDown 0.3s ease-out' }}>
      {!isOpen ? (
        <button 
          className="btn-submit" 
          style={{ padding: '10px 20px', borderRadius: '50px', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 5px 20px rgba(236, 72, 153, 0.4)', width: 'auto' }}
          onClick={() => setIsOpen(true)}
        >
          <ImageIcon size={18} /> Subidor Cloudflare R2
        </button>
      ) : (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--primary)', borderRadius: '12px', padding: '20px', width: '320px', boxShadow: '0 10px 40px rgba(0,0,0,0.8)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ color: 'var(--primary)', fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><ImageIcon size={18} /> Herramienta R2</h3>
            <button onClick={() => setIsOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold' }}>X</button>
          </div>
          
          <input type="file" accept="image/*" onChange={handleFileSelect} className="form-control" style={{ marginBottom: '10px', fontSize: '0.85rem', padding: '8px', width: '100%' }} />
          
          {localPreview && !generatedLink && (
            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
              <img src={localPreview} alt="Preview" style={{ maxHeight: '100px', borderRadius: '4px', border: '1px dashed var(--border-color)' }} />
            </div>
          )}

          <button 
            className="btn-submit" 
            style={{ width: '100%', padding: '10px', fontSize: '0.95rem', marginBottom: '15px', borderRadius: '8px' }}
            disabled={!selectedFile || isUploading}
            onClick={handleUploadClick}
          >
            {isUploading ? 'Procesando en Cloudflare...' : 'Subir a R2'}
          </button>

          {generatedLink && (
            <div style={{ background: 'var(--bg-input)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', position: 'relative' }}>
              <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center' }}>
                <img 
                  src={localPreview} 
                  alt="Uploaded" 
                  style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--border-color)' }} 
                />
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', wordBreak: 'break-all', margin: 0, flex: 1 }}>
                  {generatedLink}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  onClick={copyToClipboard}
                  style={{ background: 'var(--primary)', color: 'white', border: 'none', padding: '8px 10px', borderRadius: '4px', cursor: 'pointer', flex: 2, fontSize: '0.9rem', fontWeight: 'bold' }}
                >
                  Copiar enlace
                </button>
                <button 
                  onClick={resetUploader}
                  style={{ background: 'var(--bg-input)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '8px 10px', borderRadius: '4px', cursor: 'pointer', flex: 1, fontSize: '0.8rem' }}
                >
                  Subir otra
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      
      {showToast && (
        <div 
          className="animate-slide-up-fade"
          style={{
            position: 'fixed',
            bottom: '30px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--bg-card)',
            border: '1px solid var(--primary)',
            color: 'var(--text-main)',
            padding: '12px 24px',
            borderRadius: '50px',
            fontSize: '0.9rem',
            fontWeight: '600',
            boxShadow: '0 10px 30px rgba(236, 72, 153, 0.3)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 10px var(--primary)' }}></div>
          ¡Enlace copiado al portapapeles!
        </div>
      )}
    </div>
  );
};
const AdvancedImagePreview = ({ imageUrl }) => {
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  if (!imageUrl) return null;

  const displayUrl = getDisplayUrl(imageUrl);

  const imageStyle = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    transform: `scale(${zoom}) translate(${offsetX}px, ${offsetY}px)`,
    transition: 'none'
  };

  return (
    <div className="advanced-preview-grid">
      {/* Guía Visual con Overlays */}
      <div className="preview-card main-guide-container">
        <h4>
          Guía de Diseño y Zona Segura
          <div style={{ display: 'flex', gap: '15px', fontSize: '0.7rem' }}>
            <span style={{color: '#ff3e3e', display: 'flex', alignItems: 'center', gap: '4px', fontVariant: 'all-small-caps'}}><div style={{width:8, height:8, border:'1px dashed #ff3e3e'}}></div> Banner</span>
            <span style={{color: '#2eff7e', display: 'flex', alignItems: 'center', gap: '4px', fontVariant: 'all-small-caps'}}><div style={{width:8, height:8, border:'1px dashed #2eff7e'}}></div> Casilla</span>
          </div>
        </h4>
        <div className="guide-visualizer" style={{ background: '#0f172a' }}>
    <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}>
            <img src={displayUrl} alt="Guide Visualizer" style={imageStyle} onError={(e) => { e.target.style.display = 'none'; e.target.parentNode.style.height = '100px'; }} />
          </div>
          {/* Safe Zone Overlay */}
          <div className="guide-overlay-box guide-safe-rect" title="Zona Segura (450x400)"></div>
          {/* Banner Overlay */}
          <div className="guide-overlay-box guide-banner-rect" title="Recorte Banner (1200x400)"></div>
          {/* Casilla Overlay */}
          <div className="guide-overlay-box guide-casilla-rect" title="Recorte Casilla (450x350)"></div>
        </div>

        {/* Zoom & Pan Controls */}
        <div className="preview-controls">
          <div className="control-group">
            <label>Zoom: {zoom.toFixed(2)}x</label>
            <input type="range" min="0.5" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} />
          </div>
          <div className="control-group">
            <label>Desplazar X: {offsetX}px</label>
            <input type="range" min="-300" max="300" step="1" value={offsetX} onChange={(e) => setOffsetX(parseInt(e.target.value))} />
          </div>
          <div className="control-group">
            <label>Desplazar Y: {offsetY}px</label>
            <input type="range" min="-300" max="300" step="1" value={offsetY} onChange={(e) => setOffsetY(parseInt(e.target.value))} />
          </div>
          <button type="button" className="btn-reset" onClick={() => { setZoom(1); setOffsetX(0); setOffsetY(0); }}>Restablecer</button>
        </div>
        
        <div className="guide-tip-card">
          <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
            <li><strong>Subida:</strong> Mín. 1200px (Ancho) x 600-700px (Alto)</li>
            <li><strong>Banner (Cabecera):</strong> 1200 x 400 px (3:1)</li>
            <li><strong>Miniatura (Casilla):</strong> 450 x 350 px (9:7)</li>
            <li><strong>Zona Segura:</strong> Centra lo vital en 450x400 px</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

function App() {
  const isPointsWheelOverlay = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('overlay') === 'points_wheel';
  if (isPointsWheelOverlay) {
    return <PointsWheelOBSOverlay supabase={supabase} />;
  }

  const isTTSAudioOverlay = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('overlay') === 'tts_audio';
  if (isTTSAudioOverlay) {
    return <TTSAudioOBSOverlay supabase={supabase} />;
  }

  const isRuletaSangrientaOverlay = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('overlay') === 'ruleta_sangrienta';
  if (isRuletaSangrientaOverlay) {
    return <RuletaSangrientaOBSOverlay supabase={supabase} />;
  }
  const [isAuthenticated, setIsAuthenticated] = useState(localStorage.getItem('builder_session') === 'true');
  const [sessionEmail, setSessionEmail] = useState(localStorage.getItem('builder_email') || '');
  const [sessionUsername, setSessionUsername] = useState(localStorage.getItem('builder_username') || '');
    const [pendingUsersCount, setPendingUsersCount] = useState(0);

  // Monitor de solicitudes de usuarios pendientes
  useEffect(() => {
    if (!supabase) return;

    const fetchPendingCount = async () => {
      try {
        const { count, error } = await supabase
          .from('whitelist')
          .select('id', { count: 'exact', head: true })
          .eq('approved', false);

        if (!error && count !== null) {
          setPendingUsersCount(count);
        }
      } catch (err) {
        console.warn("Error fetching pending whitelist count:", err);
      }
    };

    fetchPendingCount();

    const channel = supabase
      .channel('whitelist_count_monitor')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'whitelist' }, () => {
        fetchPendingCount();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const [sessionPermissions, setSessionPermissions] = useState(() => {
    const cached = localStorage.getItem('builder_permissions');
    if (!cached) return '*';
    try {
      return JSON.parse(cached);
    } catch {
      return cached;
    }
  });
  const [needsUsername, setNeedsUsername] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginError, setLoginError] = useState('');
  const [expandedDates, setExpandedDates] = useState({});
  const [toast, setToast] = useState({ show: false, message: '', type: 'bottom' });
  const [confirmModal, setConfirmModal] = useState({ show: false, message: '', onConfirm: null });

  const triggerToast = (message, type = 'bottom') => {
    setToast({ show: true, message, type });
    const delay = type === 'center' ? 4000 : 2500;
    setTimeout(() => setToast({ show: false, message: '', type: 'bottom' }), delay);
  };

  const showConfirm = (message, action) => {
    setConfirmModal({ show: true, message, onConfirm: action });
  };

  const closeConfirm = () => {
    setConfirmModal({ show: false, message: '', onConfirm: null });
  };

  const isPamacheAdmin = (sessionEmail && sessionEmail.toLowerCase() === 'pamacheyt@gmail.com') ||
                         (sessionUsername && sessionUsername.toLowerCase() === 'pamache_') ||
                         sessionPermissions === '*' ||
                         (typeof sessionPermissions === 'object' && sessionPermissions?.email?.toLowerCase() === 'pamacheyt@gmail.com');

  const isBroadcasterOrPamache = isPamacheAdmin ||
    (sessionUsername && (sessionUsername.toLowerCase() === 'eviltokkii' || sessionUsername.toLowerCase() === 'pamache_')) ||
    (sessionEmail && (sessionEmail.toLowerCase().includes('eviltokkii') || sessionEmail.toLowerCase() === 'pamacheyt@gmail.com'));

  const hasAccess = (requiredPermission) => {
    if (requiredPermission === 'user_permissions') return isPamacheAdmin;
    if (sessionPermissions === '*') return true;
    if (typeof sessionPermissions === 'object' && sessionPermissions !== null) {
      if (sessionPermissions.approved === false) return false;
      if (sessionPermissions.permissions === '*') return true;

      switch (requiredPermission) {
        case 'news_only':
          return !!sessionPermissions.access_news;
        case 'events_and_giveaways':
          return !!(sessionPermissions.access_events || sessionPermissions.access_giveaways);
        case 'events_only':
          return !!sessionPermissions.access_events;
        case 'giveaways_only':
          return !!sessionPermissions.access_giveaways;
        case 'participations':
          return !!sessionPermissions.access_participations;
        case 'twitch':
          return !!sessionPermissions.access_twitch;
        case 'ruleta':
          return !!sessionPermissions.access_ruleta;
        case 'twitch_giveaway':
          return !!sessionPermissions.access_twitch_giveaway;
        case 'most_streamed':
          return !!sessionPermissions.access_most_streamed;
        case 'scheduled_messages':
          return !!sessionPermissions.access_scheduled_messages;
        case 'song_request':
          return isBroadcasterOrPamache || !!(sessionPermissions.access_song_request || sessionPermissions.access_song_request_queue);
        case 'song_request_config':
          return isBroadcasterOrPamache || !!sessionPermissions.access_song_request;
        case 'song_request_queue':
          return isBroadcasterOrPamache || !!(sessionPermissions.access_song_request || sessionPermissions.access_song_request_queue);
        case 'commands':
          return !!sessionPermissions.access_commands;
        case 'reports':
          return !!sessionPermissions.access_reports;
        case 'minigames':
          return !!sessionPermissions.access_minigames;
        case 'bot_credentials':
          return sessionPermissions.access_bot_credentials !== undefined ? !!sessionPermissions.access_bot_credentials : (sessionPermissions.access_twitch || sessionPermissions.access_scheduled_messages || true);
        case 'birthdays':
          return sessionPermissions.access_birthdays !== undefined ? !!sessionPermissions.access_birthdays : (sessionPermissions.access_twitch || sessionPermissions.access_scheduled_messages || true);
        case 'tts_voices':
          return sessionPermissions.access_tts_voices !== undefined ? !!sessionPermissions.access_tts_voices : (sessionPermissions.access_twitch || true);
        case 'points_wheel':
          return sessionPermissions.access_points_wheel !== undefined ? !!sessionPermissions.access_points_wheel : (sessionPermissions.access_twitch || sessionPermissions.access_ruleta || true);
        case 'ruleta_sangrienta':
          return sessionPermissions.access_ruleta_sangrienta !== undefined ? !!sessionPermissions.access_ruleta_sangrienta : true;
        case 'tierlists':
          return sessionPermissions.access_tierlists !== undefined ? !!sessionPermissions.access_tierlists : true;
        case 'stream_analytics':
          return isBroadcasterOrPamache || (
            sessionPermissions.access_stream_analytics !== undefined
              ? !!sessionPermissions.access_stream_analytics
              : !!(sessionPermissions.access_twitch || sessionPermissions.access_scheduled_messages)
          );
        case 'admin':
          return isBroadcasterOrPamache || !!(
            sessionPermissions.access_participations ||
            sessionPermissions.access_twitch ||
            sessionPermissions.access_most_streamed ||
            sessionPermissions.access_scheduled_messages ||
            sessionPermissions.access_song_request ||
            sessionPermissions.access_song_request_queue ||
            sessionPermissions.access_commands ||
            sessionPermissions.access_reports ||
            sessionPermissions.access_minigames ||
            sessionPermissions.access_tierlists
          );
        default:
          return false;
      }
    }
    return false;
  };

  const restrictedNavigate = (targetView, requiredPermission) => {
    if (hasAccess(requiredPermission)) {
      if (targetView === 'create_content_item_event') {
        resetItemForm('evento');
        setView('create_content_item');
      } else if (targetView === 'create_content_item_sorteo') {
        resetItemForm('sorteo');
        setView('create_content_item');
      } else if (targetView === 'create_content_item') {
        resetItemForm('evento');
        setView('create_content_item');
      } else {
        setView(targetView);
      }
    } else {
      triggerToast("⚠️ Acceso restringido para tu cuenta.");
    }
  };

  const [view, setView] = useState('home'); // 'home' or 'create'

  // Web Reports States
  const [userReports, setUserReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportFilter, setReportFilter] = useState('todos');
  const [reportSearch, setReportSearch] = useState('');
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [replyingText, setReplyingText] = useState('');
  const [sendingResponse, setSendingResponse] = useState(false);
  
  // Minigames Editor States
  const [activeMinigameTab, setActiveMinigameTab] = useState('overwatch');
  const [minigamesData, setMinigamesData] = useState({
    overwatch: [],
    dbd: [],
    flags: [],
    games: [],
    scramble: [],
    music: [],
    disney: [],
    covers: [],
    pokemon: [],
    brands: [],
    history: []
  });
  const [loadingMinigames, setLoadingMinigames] = useState(false);
  const [minigameSearch, setMinigameSearch] = useState('');
  const [minigamePage, setMinigamePage] = useState(1);
  const [editingMinigameItem, setEditingMinigameItem] = useState(null);
  const [isSavingMinigame, setIsSavingMinigame] = useState(false);

  const fetchMinigamesFromSupabase = async () => {
    setLoadingMinigames(true);
    try {
      const { data, error } = await supabase
        .from('minigames_content')
        .select('*');
      
      if (error) {
        console.warn("Table minigames_content might not exist yet or permission denied. Using seeds.", error.message);
      }
      
      const loadedData = {
        overwatch: [...OVERWATCH_QUESTIONS],
        dbd: DBD_PERKS.filter(perk => {
          const parts = perk.image.split('/');
          const imgName = parts[parts.length - 1].replace('.png', '');
          return DOWNLOADED_PERKS.has(imgName);
        }),
        flags: [...FLAG_QUESTIONS],
        games: [...GAMES_QUESTIONS],
        scramble: SCRAMBLE_WORDS.map(w => ({
          id: w.id,
          scrambleWord: w.word,
          scrambleHint: w.hint,
          options: [],
          answerIndex: 0
        })),
        music: [...MUSIC_HITS_QUESTIONS],
        disney: [...DISNEY_QUESTIONS],
        covers: [...COVERS_QUESTIONS],
        pokemon: [...POKEMON_QUESTIONS],
        brands: [...BRAND_QUESTIONS],
        history: [...HISTORY_QUESTIONS]
      };

      if (data && data.length > 0) {
        data.forEach(row => {
          if (loadedData[row.game_type]) {
            if (row.game_type === 'dbd') {
              loadedData.dbd = row.data.filter(perk => {
                const parts = perk.image.split('/');
                const imgName = parts[parts.length - 1].replace('.png', '');
                return DOWNLOADED_PERKS.has(imgName);
              });
            } else {
              loadedData[row.game_type] = row.data;
            }
          }
        });
      }
      
      setMinigamesData(loadedData);
    } catch (err) {
      console.error("Error loading minigames:", err);
    } finally {
      setLoadingMinigames(false);
    }
  };

  const saveMinigameToSupabase = async (gameType, updatedData) => {
    setIsSavingMinigame(true);
    try {
      const { error } = await supabase
        .from('minigames_content')
        .upsert({
          game_type: gameType,
          data: updatedData,
          updated_at: new Date().toISOString()
        });
      
      if (error) throw error;
      
      setMinigamesData(prev => ({
        ...prev,
        [gameType]: updatedData
      }));
      triggerToast("✅ ¡Cambios guardados en Supabase!");
      setEditingMinigameItem(null);
    } catch (err) {
      console.error("Error saving minigame:", err);
      alert("Error al guardar en Supabase. Asegúrate de haber creado la tabla minigames_content: " + err.message);
    } finally {
      setIsSavingMinigame(false);
    }
  };

  const deleteMinigameItem = (index) => {
    if (!window.confirm("¿Estás seguro de que deseas eliminar este elemento?")) return;
    const items = [...minigamesData[activeMinigameTab]];
    items.splice(index, 1);
    saveMinigameToSupabase(activeMinigameTab, items);
  };

  const resetMinigameToDefault = async (gameType) => {
    if (!window.confirm(`¿Estás seguro de que deseas restaurar los valores por defecto de este minijuego? Se perderán las ediciones manuales.`)) return;
    setIsSavingMinigame(true);
    try {
      const { error } = await supabase
        .from('minigames_content')
        .delete()
        .eq('game_type', gameType);
      
      if (error) throw error;
      
      const defaultData = 
        gameType === 'overwatch' ? [...OVERWATCH_QUESTIONS] :
        gameType === 'dbd' ? DBD_PERKS.filter(perk => {
          const parts = perk.image.split('/');
          const imgName = parts[parts.length - 1].replace('.png', '');
          return DOWNLOADED_PERKS.has(imgName);
        }) :
        gameType === 'flags' ? [...FLAG_QUESTIONS] :
        gameType === 'games' ? [...GAMES_QUESTIONS] :
        gameType === 'scramble' ? SCRAMBLE_WORDS.map(w => ({
          id: w.id,
          scrambleWord: w.word,
          scrambleHint: w.hint,
          options: [],
          answerIndex: 0
        })) :
        gameType === 'music' ? [...MUSIC_HITS_QUESTIONS] :
        gameType === 'disney' ? [...DISNEY_QUESTIONS] :
        gameType === 'pokemon' ? [...POKEMON_QUESTIONS] :
        [...COVERS_QUESTIONS];
      
      setMinigamesData(prev => ({
        ...prev,
        [gameType]: defaultData
      }));
      
      triggerToast("🔄 Restaurado a valores por defecto.");
    } catch (err) {
      console.error("Error resetting minigame:", err);
      alert("Error al restaurar: " + err.message);
    } finally {
      setIsSavingMinigame(false);
    }
  };
  
  // Song Request States
  const [songRequests, setSongRequests] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);
  const [manualQuery, setManualQuery] = useState('');
  const [playerVolume, setPlayerVolume] = useState(() => Number(localStorage.getItem('song_player_volume')) || 50);
  const [isPlayerEnabledInDashboard, setIsPlayerEnabledInDashboard] = useState(() => localStorage.getItem('dashboard_player_enabled') === 'true');
  const [songRequestCommand, setSongRequestCommand] = useState(() => {
    const saved = localStorage.getItem('song_request_command');
    return (!saved || saved === '!spotifybloqued') ? '!sr' : saved;
  });
  const [isSongRequestEnabled, setIsSongRequestEnabled] = useState(() => localStorage.getItem('song_request_enabled') === 'true');

  const songRequestCommandRef = useRef(songRequestCommand);
  const isSongRequestEnabledRef = useRef(isSongRequestEnabled);
  const twitchUserIdsCacheRef = useRef({});
  const twitchClientIdCacheRef = useRef(null);
  const twitchTokenInfoCacheRef = useRef({});
  const ttsUserCooldownRef = useRef({});

  useEffect(() => {
    songRequestCommandRef.current = songRequestCommand;
    localStorage.setItem('song_request_command', songRequestCommand);
  }, [songRequestCommand]);

  useEffect(() => {
    isSongRequestEnabledRef.current = isSongRequestEnabled;
    localStorage.setItem('song_request_enabled', isSongRequestEnabled ? 'true' : 'false');
  }, [isSongRequestEnabled]);

  useEffect(() => {
    const handleStorageChange = () => {
      const rawCmd = localStorage.getItem('song_request_command');
      const savedCmd = (!rawCmd || rawCmd === '!spotifybloqued') ? '!sr' : rawCmd;
      const savedEnabled = localStorage.getItem('song_request_enabled') === 'true';
      setSongRequestCommand(savedCmd);
      setIsSongRequestEnabled(savedEnabled);
      songRequestCommandRef.current = savedCmd;
      isSongRequestEnabledRef.current = savedEnabled;
    };
    const handleQueueCleared = () => {
      setSongRequests([]);
      setCurrentSong(null);
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('sr-state-changed', handleStorageChange);
    window.addEventListener('sr-cmd-changed', handleStorageChange);
    window.addEventListener('spotify_queue_cleared', handleQueueCleared);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('sr-state-changed', handleStorageChange);
      window.removeEventListener('sr-cmd-changed', handleStorageChange);
      window.removeEventListener('spotify_queue_cleared', handleQueueCleared);
    };
  }, []);

  const [allSongs, setAllSongs] = useState([]);
  const [chatCommands, setChatCommands] = useState([]);
  const [cmdFormName, setCmdFormName] = useState('');
  const [cmdFormType, setCmdFormType] = useState('versus');
  const [cmdFormDesc, setCmdFormDesc] = useState('');
  const [cmdFormResponses, setCmdFormResponses] = useState(['']);

  const fetchUserReports = async () => {
    setLoadingReports(true);
    try {
      const { data, error } = await supabase
        .from('user_reports')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (error) {
        console.warn("Table user_reports might not exist yet or permission denied:", error.message);
        return;
      }
      if (data) setUserReports(data);
    } catch (err) {
      console.error("Error fetching user reports:", err);
    } finally {
      setLoadingReports(false);
    }
  };

  const handleDeleteReport = async (id) => {
    if (!window.confirm("¿Estás seguro de que deseas eliminar este reporte?")) return;
    try {
      const { error } = await supabase
        .from('user_reports')
        .delete()
        .eq('id', id);
      
      if (error) {
        triggerToast("⚠️ Error al eliminar reporte: " + error.message);
      } else {
        triggerToast("✅ Reporte eliminado.");
        setUserReports(prev => prev.filter(r => r.id !== id));
        if (selectedReportId === id) setSelectedReportId(null);
      }
    } catch (err) {
      console.error("Error deleting report:", err);
    }
  };

  const handleSaveReportResponse = async (reportId) => {
    if (!replyingText.trim()) {
      triggerToast("⚠️ Por favor escribe una respuesta.");
      return;
    }
    setSendingResponse(true);
    try {
      const { error } = await supabase
        .from('user_reports')
        .update({ admin_response: replyingText.trim() })
        .eq('id', reportId);

      if (error) throw error;

      triggerToast("💌 Respuesta enviada con éxito al usuario.");
      setUserReports(prev => prev.map(r => r.id === reportId ? { ...r, admin_response: replyingText.trim() } : r));
    } catch (err) {
      console.error("Error sending report response:", err);
      triggerToast("⚠️ Error al guardar respuesta: " + err.message);
    } finally {
      setSendingResponse(false);
    }
  };

  const fetchChatCommands = async () => {
    try {
      const { data, error } = await supabase
        .from('chat_commands')
        .select('*')
        .order('command_name', { ascending: true });
        
      if (error) {
        console.warn("Table chat_commands might not exist yet:", error.message);
        return;
      }
      if (data) setChatCommands(data);
    } catch (err) {
      console.error("Error fetching chat commands:", err);
    }
  };

  // Make fetchSongs component-level so we can trigger it instantly after mutations
  const fetchSongs = async () => {
    try {
      // 1. Fetch ALL pending and playing songs
      const { data: activeAndPending, error: activeErr } = await supabase
        .from('song_requests')
        .select('*')
        .in('status', ['pending', 'playing'])
        .order('created_at', { ascending: true });
        
      if (activeErr) throw activeErr;

      // 2. Fetch the 10 most recent played/skipped songs for history
      const { data: history, error: historyErr } = await supabase
        .from('song_requests')
        .select('*')
        .in('status', ['played', 'skipped'])
        .order('created_at', { ascending: false })
        .limit(10);

      if (historyErr) throw historyErr;

      // Combine: history first (reversed so it flows chronologically), then active & pending
      const combinedHistory = history ? [...history].reverse() : [];
      const combined = [...combinedHistory, ...(activeAndPending || [])];

      setAllSongs(combined);
      setSongRequests((activeAndPending || []).filter(r => r.status === 'pending'));
      
      const active = (activeAndPending || []).find(r => r.status === 'playing');
      if (active) {
        setCurrentSong(active);
      } else {
        setCurrentSong(null);
      }
    } catch (err) {
      console.error("Error fetching song requests:", err);
    }
  };

  // Load YouTube Player API
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }
  }, []);

  // Fetch & Sync Song Requests from Supabase
  useEffect(() => {
    fetchSongs();
    fetchChatCommands();
    fetchMinigamesFromSupabase();

    // Subscribe to realtime database changes
    const channel = supabase
      .channel('song_requests_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'song_requests' }, () => {
        fetchSongs();
      })
      .subscribe();

    const twitchChannel = supabase
      .channel('twitch_redemptions_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'twitch_redemptions' }, (payload) => {
        if (payload?.eventType === 'INSERT' && payload?.new) {
          const localStatus = getLocalStatusMap();
          const item = {
            ...payload.new,
            status: payload.new.status || localStatus[payload.new.id] || 'pendiente'
          };
          setTwitchList(prev => deduplicateRedemptions([item, ...prev]));
        } else if (payload?.eventType === 'UPDATE' && payload?.new) {
          const updatedItem = payload.new;
          if (updatedItem.status) {
            setLocalClaimStatus(updatedItem.id, updatedItem.status);
          }
          setTwitchList(prev => prev.map(c => c.id === updatedItem.id ? { ...c, ...updatedItem } : c));
        } else if (payload?.eventType === 'DELETE' && payload?.old?.id) {
          setTwitchList(prev => prev.filter(c => c.id !== payload.old.id));
        } else {
          invalidateLibraryCache();
          fetchLibraryItems(true);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(twitchChannel);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('song_player_volume', playerVolume);
  }, [playerVolume]);

  useEffect(() => {
    localStorage.setItem('dashboard_player_enabled', isPlayerEnabledInDashboard ? 'true' : 'false');
  }, [isPlayerEnabledInDashboard]);

  // Helper para obtener token válido de Spotify con auto-refresh forzado
  const getValidSpotifyAccessToken = async (forceRefresh = false) => {
    let token = localStorage.getItem('spotify_access_token');
    const refreshToken = localStorage.getItem('spotify_refresh_token');
    const clientId = localStorage.getItem('spotify_custom_client_id') || '467b4e8480964c26913cb87d276ed20c';

    if (!token && !refreshToken) return null;

    if (!forceRefresh && token) {
      try {
        const check = await fetch('https://api.spotify.com/v1/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (check.ok) return token;
      } catch (e) {}
    }

    // Renovar con refresh_token
    if (refreshToken) {
      try {
        const body = new URLSearchParams({
          client_id: clientId,
          grant_type: 'refresh_token',
          refresh_token: refreshToken
        });

        const res = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });

        if (res.ok) {
          const data = await res.json();
          if (data.access_token) {
            localStorage.setItem('spotify_access_token', data.access_token);
            if (data.refresh_token) {
              localStorage.setItem('spotify_refresh_token', data.refresh_token);
            }
            return data.access_token;
          }
        }
      } catch (e) {
        console.error("Error refreshing Spotify token:", e);
      }
    }

    return token;
  };

  const handleSongRequest = async (query, requester) => {
    const isSREnabled = localStorage.getItem('song_request_enabled') !== 'false';
    if (!isSREnabled) {
      addBotLog(`[Song Request] Petición de @${requester} ignorada porque las peticiones están pausadas.`);
      return;
    }

    try {
      // Limpiar query eliminando palabras accidentales como "free " o "spotify "
      let queryClean = query.trim();
      if (queryClean.toLowerCase().startsWith('free ')) {
        queryClean = queryClean.slice(5).trim();
      }
      if (queryClean.toLowerCase().startsWith('spotify ')) {
        queryClean = queryClean.slice(8).trim();
      }

      addBotLog(`[Spotify Free SR] Buscando canción para @${requester}: "${queryClean}"`);
      
      let spotifyToken = await getValidSpotifyAccessToken();
      if (!spotifyToken) {
        addBotLog(`[Spotify SR] ⚠️ No hay cuenta de Spotify conectada en el Builder.`);
        enviarMensajeTwitch(`@${requester} ⚠️ Spotify no está conectado actualmente en el stream.`, true);
        return;
      }

      const targetMode = localStorage.getItem('spotify_target_mode') || (localStorage.getItem('spotify_sr_playlist_id') ? 'playlist' : 'queue');
      const playlistId = localStorage.getItem('spotify_sr_playlist_id');

      if (targetMode === 'playlist' && !playlistId) {
        addBotLog(`[Spotify SR] ⚠️ No hay Playlist de Spotify configurada en el Builder.`);
        enviarMensajeTwitch(`@${requester} ⚠️ El streamer aún no ha configurado la Playlist de Spotify en el Builder.`, true);
        return;
      }

      let track = null;
      let lastSearchError = null;

      // 1. Detectar si es enlace directo o URI de Spotify (soporta intl-es, intl-en, etc.)
      const trackIdMatch = queryClean.match(/spotify\.com\/(?:intl-[a-z]{2}\/)?track\/([a-zA-Z0-9]+)/) || 
                            queryClean.match(/spotify:track:([a-zA-Z0-9]+)/);

      if (trackIdMatch && trackIdMatch[1]) {
        const trackId = trackIdMatch[1];
        addBotLog(`[Spotify SR] Enlace directo detectado con ID: ${trackId}`);

        // Si tenemos el ID directo, podemos usarlo directamente como URI
        track = {
          id: trackId,
          uri: `spotify:track:${trackId}`,
          name: 'Canción solicitada por enlace',
          artists: [{ name: 'Spotify Track' }]
        };

        // Intentar obtener los metadatos reales para el nombre bonito en el chat
        try {
          let metaRes = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${trackId}`);
          if (metaRes.ok) {
            const meta = await metaRes.json();
            if (meta.title) {
              track.name = meta.title;
              track.artists = [{ name: meta.author_name || 'Spotify' }];
            }
          }
        } catch (e) {}

      } else {
        // 2. Buscar por texto en Spotify API y fallbacks
        const searchTerms = [queryClean];
        const words = queryClean.split(/\s+/);
        if (words.length > 2) {
          searchTerms.push(words.slice(0, 2).join(' '));
        }

        for (const term of searchTerms) {
          if (track) break;

          let searchUrl = `https://api.spotify.com/v1/search?q=${encodeURIComponent(term)}&type=track&limit=5`;
          let res = await fetch(searchUrl, {
            headers: { Authorization: `Bearer ${spotifyToken}` }
          });

          if (res.status === 401) {
            spotifyToken = await getValidSpotifyAccessToken(true);
            if (spotifyToken) {
              res = await fetch(searchUrl, {
                headers: { Authorization: `Bearer ${spotifyToken}` }
              });
            }
          }

          if (res.ok) {
            const data = await res.json();
            if (data.tracks?.items && data.tracks.items.length > 0) {
              track = data.tracks.items[0];
            }
          } else {
            const errBody = await res.json().catch(() => ({}));
            lastSearchError = errBody.error?.message || `HTTP ${res.status}`;
            addBotLog(`[Spotify Search Error] ${res.status}: ${lastSearchError}`);
          }
        }

        // Fallback de búsqueda pública si la API de search da 403
        if (!track && lastSearchError && lastSearchError.includes('403')) {
          try {
            addBotLog(`[Spotify SR] Intentando buscador alternativo para: "${queryClean}"`);
            const itunesRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(queryClean)}&entity=song&limit=1`);
            if (itunesRes.ok) {
              const itunesData = await itunesRes.json();
              if (itunesData.results && itunesData.results.length > 0) {
                const song = itunesData.results[0];
                addBotLog(`[Spotify SR Fallback] Encontrado tema: ${song.trackName} - ${song.artistName}`);
                // Reintentar en Spotify con el nombre exacto limpio
                const exactTerm = `${song.trackName} ${song.artistName}`;
                let retryRes = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(exactTerm)}&type=track&limit=1`, {
                  headers: { Authorization: `Bearer ${spotifyToken}` }
                });
                if (retryRes.ok) {
                  const retryData = await retryRes.json();
                  track = retryData.tracks?.items?.[0] || null;
                }
              }
            }
          } catch (e) {}
        }
      }

      if (!track) {
        if (lastSearchError && (lastSearchError.includes('401') || lastSearchError.includes('403'))) {
          addBotLog(`[Spotify SR] Error de autenticación en Spotify (${lastSearchError}).`);
          enviarMensajeTwitch(`@${requester} ⚠️ La sesión de Spotify necesita ser reconectada en el Builder (Error ${lastSearchError}).`, true);
        } else {
          addBotLog(`[Spotify SR] No se encontró pista para: "${queryClean}"`);
          enviarMensajeTwitch(`@${requester} ⚠️ No se encontró la canción "${queryClean}" en Spotify. Intenta con el nombre y artista.`, true);
        }
        return;
      }

      if (targetMode === 'queue') {
        addBotLog(`[Spotify SR] Modo Cola Directa: Añadiendo "${track.name}" (${track.uri}) a la cola activa de Spotify`);

        const executeAddToQueue = async (tkn) => {
          return await fetch(`https://api.spotify.com/v1/me/player/queue?uri=${encodeURIComponent(track.uri)}`, {
            method: 'POST',
            headers: { 
              Authorization: `Bearer ${tkn}`,
              'Content-Type': 'application/json'
            }
          });
        };

        let addRes = await executeAddToQueue(spotifyToken);

        if (addRes.status === 401) {
          spotifyToken = await getValidSpotifyAccessToken(true);
          if (spotifyToken) {
            addRes = await executeAddToQueue(spotifyToken);
          }
        }

        if (!addRes.ok) {
          const errJson = await addRes.json().catch(() => ({}));
          const rawMsg = errJson.error?.message || errJson.message || `Error HTTP ${addRes.status}`;
          addBotLog(`[Spotify SR Queue Error] Status ${addRes.status}: ${rawMsg}`);

          if (addRes.status === 404) {
            throw new Error('No hay reproducción activa en Spotify. Por favor asegúrate de tener Spotify abierto reproduciendo música en algún dispositivo.');
          } else {
            throw new Error(rawMsg);
          }
        }
      } else {
        // Limpiar playlist ID para asegurar que sea solo el ID alfanumérico limpio
        let cleanPlaylistId = (playlistId || '').trim();
        if (cleanPlaylistId.includes('playlist/')) {
          cleanPlaylistId = cleanPlaylistId.split('playlist/')[1];
        } else if (cleanPlaylistId.startsWith('spotify:playlist:')) {
          cleanPlaylistId = cleanPlaylistId.replace('spotify:playlist:', '');
        }
        cleanPlaylistId = cleanPlaylistId.split('?')[0].split('/')[0].split('#')[0].trim();

        addBotLog(`[Spotify SR] Modo Playlist: Añadiendo URI "${track.uri}" a Playlist ID: "${cleanPlaylistId}"`);

        // Añadir a la Playlist de Spotify (Endpoint moderno: /items, fallback: /tracks)
        const executeAddTrack = async (tkn) => {
          let r = await fetch(`https://api.spotify.com/v1/playlists/${cleanPlaylistId}/items`, {
            method: 'POST',
            headers: { 
              Authorization: `Bearer ${tkn}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ uris: [track.uri] })
          });

          // Si da 404 o 400 en /items, intentar con el endpoint clásico /tracks
          if (!r.ok && r.status !== 401 && r.status !== 403) {
            const fallback = await fetch(`https://api.spotify.com/v1/playlists/${cleanPlaylistId}/tracks`, {
              method: 'POST',
              headers: { 
                Authorization: `Bearer ${tkn}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ uris: [track.uri] })
            });
            if (fallback.ok || fallback.status === 401) {
              r = fallback;
            }
          }
          return r;
        };

        let addRes = await executeAddTrack(spotifyToken);

        if (addRes.status === 401) {
          spotifyToken = await getValidSpotifyAccessToken(true);
          if (spotifyToken) {
            addRes = await executeAddTrack(spotifyToken);
          }
        }

        if (!addRes.ok) {
          const errJson = await addRes.json().catch(() => ({}));
          const rawMsg = errJson.error?.message || errJson.message || (typeof errJson === 'string' ? errJson : JSON.stringify(errJson));
          addBotLog(`[Spotify SR Add Error] Status ${addRes.status}: ${rawMsg}`);
          
          if (addRes.status === 403) {
            const detail = rawMsg && rawMsg !== '{}' ? ` (${rawMsg})` : '';
            throw new Error(`Permisos insuficientes o la Playlist no es tuya${detail}. Sugerencia: En el Builder activa "Solo Cola de Reproducción" para enviar peticiones directamente sin requerir crear ni vincular playlists.`);
          } else if (addRes.status === 404) {
            throw new Error(`No se encontró la Playlist con ID "${cleanPlaylistId}". Asegúrate de haberla creado en tu cuenta de Spotify.`);
          } else {
            throw new Error(rawMsg || `Error HTTP ${addRes.status}`);
          }
        }
      }

      // Guardar en Supabase para el historial y emitir evento local
      const artistsStr = track.artists ? track.artists.map(a => a.name).join(', ') : '';
      const coverUrl = track.album?.images?.[0]?.url || '';
      const newQueueItem = {
        id: `sr_${Date.now()}_${track.id}`,
        title: `${track.name} - ${artistsStr}`,
        video_id: track.id,
        requested_by: requester,
        cover_url: coverUrl,
        status: 'completed',
        created_at: new Date().toISOString()
      };

      try {
        const localQ = JSON.parse(localStorage.getItem('spotify_sr_queue') || '[]');
        localQ.push(newQueueItem);
        localStorage.setItem('spotify_sr_queue', JSON.stringify(localQ.slice(-100)));
      } catch (e) {}

      window.dispatchEvent(new CustomEvent('sr-queue-updated', { detail: newQueueItem }));

      if (supabase) {
        await supabase.from('song_requests').insert([{
          title: `${track.name} - ${artistsStr}`,
          video_id: track.id,
          requested_by: requester,
          status: 'completed'
        }]);
      }

      const destLabel = targetMode === 'queue' ? 'la cola de Spotify' : 'la Playlist';
      addBotLog(`[Spotify SR] ✅ Agregada a ${destLabel}: "${track.name}" de ${artistsStr} por @${requester}`);
      
      const defaultTpl = targetMode === 'queue'
        ? '🎵 @{user} ¡Canción agregada a la cola de Spotify! "{song}" - {artist}'
        : '🎵 @{user} ¡Canción agregada a la Playlist del stream! "{song}" - {artist}';
      const template = localStorage.getItem('spotify_sr_response_template') || defaultTpl;
      const finalMsg = template
        .replace(/{user}/gi, requester)
        .replace(/{requester}/gi, requester)
        .replace(/{song}/gi, track.name)
        .replace(/{title}/gi, track.name)
        .replace(/{artist}/gi, artistsStr);
        
      enviarMensajeTwitch(finalMsg, true);

    } catch (err) {
      addBotLog(`[Spotify SR Error] ${err.message}`);
      enviarMensajeTwitch(`@${requester} ⚠️ Error con Spotify: ${err.message}`, true);
    }
  };

  const handleGetActiveSong = async () => {
    try {
      const { data, error } = await supabase
        .from('song_requests')
        .select('title, requested_by')
        .eq('status', 'playing')
        .order('played_at', { ascending: false })
        .limit(1)
        .maybeSingle();
        
      if (data) {
        enviarMensajeTwitch(`🎵 Reproduciendo ahora: "${data.title}" (pedida por @${data.requested_by})`, true);
      } else {
        enviarMensajeTwitch(`🎵 No hay ninguna canción reproduciéndose en este momento.`, true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const playNextSong = async () => {
    try {
      // Get first pending song
      const { data, error } = await supabase
        .from('song_requests')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(1);
        
      if (error) throw error;
      
      // Update currently playing song to 'played'
      if (currentSong) {
        await supabase
          .from('song_requests')
          .update({ status: 'played' })
          .eq('id', currentSong.id);
      }
      
      if (data && data.length > 0) {
        const next = data[0];
        await supabase
          .from('song_requests')
          .update({ status: 'playing', played_at: new Date().toISOString() })
          .eq('id', next.id);
          
        setCurrentSong(next);
      } else {
        setCurrentSong(null);
      }
    } catch (err) {
      console.error("Error playing next song:", err);
    }
  };

  const handleSkipSong = async () => {
    if (!currentSong) return;
    try {
      await supabase
        .from('song_requests')
        .update({ status: 'skipped' })
        .eq('id', currentSong.id);
        
      addBotLog(`Canción omitida: "${currentSong.title}"`);
      enviarMensajeTwitch(`⏭️ Canción omitida: "${currentSong.title}"`, true);
      playNextSong();
    } catch (err) {
      console.error("Error skipping song:", err);
    }
  };

  const handleMoveSong = async (songId, direction) => {
    const pending = allSongs.filter(s => s.status === 'pending');
    const idx = pending.findIndex(s => s.id === songId);
    if (idx === -1) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= pending.length) return;

    const current = pending[idx];
    const target = pending[targetIdx];

    try {
      const tempTime = current.created_at;
      
      const { error: err1 } = await supabase
        .from('song_requests')
        .update({ created_at: target.created_at })
        .eq('id', current.id);

      if (err1) throw err1;

      const { error: err2 } = await supabase
        .from('song_requests')
        .update({ created_at: tempTime })
        .eq('id', target.id);

      if (err2) throw err2;

      fetchSongs();
      triggerToast("↕️ Cola de reproducción reordenada");
    } catch (err) {
      console.error("Error reordering song:", err);
      triggerToast("❌ Error al mover la canción");
    }
  };

  const handleTogglePlayPause = async () => {
    if (!currentSong) return;
    const nextPlayState = currentSong.is_playing === false ? true : false;
    
    // Optimistic local state update
    setCurrentSong(prev => ({ ...prev, is_playing: nextPlayState }));

    try {
      await supabase
        .from('song_requests')
        .update({ is_playing: nextPlayState })
        .eq('id', currentSong.id);
        
      addBotLog(nextPlayState ? "Reproducción reanudada" : "Reproducción pausada");
    } catch (err) {
      console.error("Error updating play state:", err);
    }
  };

  const handlePlaySpecificSong = async (song) => {
    try {
      // 1. Mark the currently playing song (if any) as 'played'
      if (currentSong) {
        await supabase
          .from('song_requests')
          .update({ status: 'played' })
          .eq('id', currentSong.id);
      }
      
      // 2. Mark all other pending songs created before this one as played to maintain queue logic
      // This automatically puts skipped songs into history (crossed out)
      const { error: skipError } = await supabase
        .from('song_requests')
        .update({ status: 'played' })
        .eq('status', 'pending')
        .lt('created_at', song.created_at);

      if (skipError) throw skipError;

      // 3. Mark all played/skipped songs created AFTER this one as 'pending' so they can be re-played
      // This reactivates the rest of the queue from this song forward
      const { error: resetError } = await supabase
        .from('song_requests')
        .update({ status: 'pending' })
        .in('status', ['played', 'skipped'])
        .gt('created_at', song.created_at);

      if (resetError) throw resetError;
      
      // 4. Mark the selected song as 'playing'
      await supabase
        .from('song_requests')
        .update({ status: 'playing', played_at: new Date().toISOString(), is_playing: true })
        .eq('id', song.id);
        
      fetchSongs();
      triggerToast(`▶️ Reproduciendo: ${song.title}`);
    } catch (err) {
      console.error("Error playing specific song:", err);
    }
  };

  const handleReloadOBS = () => {
    supabase.channel('obs_reload_channel').send({
      type: 'broadcast',
      event: 'reload_widget',
      payload: { message: 'reload' }
    });
    triggerToast("🔄 Señal de recarga enviada a OBS.");
  };

  const handleDeleteSongFromQueue = async (id) => {
    try {
      await supabase
        .from('song_requests')
        .delete()
        .eq('id', id);
        
      triggerToast("🗑️ Canción eliminada de la cola.");
      // Refresh local queue state instantly
      fetchSongs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveChatCommand = async (commandName, templateType, description, responses) => {
    try {
      let cleanName = commandName.trim().toLowerCase();
      if (!cleanName.startsWith('!')) {
        cleanName = '!' + cleanName;
      }
      cleanName = cleanName.replace(/\s+/g, '');

      if (!cleanName || cleanName === '!') {
        triggerToast("⚠️ El nombre del comando no es válido.");
        return false;
      }

      const filteredResponses = responses.filter(r => r.trim());
      if (filteredResponses.length === 0) {
        triggerToast("⚠️ Debes añadir al menos una respuesta válida.");
        return false;
      }

      const payload = {
        command_name: cleanName,
        template_type: templateType,
        description: description || '',
        responses: filteredResponses.map(r => r.trim())
      };

      const existing = chatCommands.find(c => c.command_name === cleanName);
      
      let error;
      if (existing) {
        const { error: err } = await supabase
          .from('chat_commands')
          .update(payload)
          .eq('id', existing.id);
        error = err;
      } else {
        const { error: err } = await supabase
          .from('chat_commands')
          .insert([payload]);
        error = err;
      }

      if (error) throw error;

      triggerToast("💾 Comando guardado con éxito.");
      fetchChatCommands();
      return true;
    } catch (err) {
      console.error(err);
      triggerToast(`⚠️ Error al guardar comando: ${err.message}`);
      return false;
    }
  };

  const handleDeleteChatCommand = async (id) => {
    showConfirm("¿Estás seguro de que deseas eliminar este comando de chat?", async () => {
      try {
        const { error } = await supabase
          .from('chat_commands')
          .delete()
          .eq('id', id);

        if (error) throw error;
        
        triggerToast("🗑️ Comando eliminado.");
        fetchChatCommands();
      } catch (err) {
        console.error(err);
        triggerToast("⚠️ Error al eliminar el comando.");
      }
      closeConfirm();
    });
  };

  const handleClearQueue = () => {
    showConfirm("¿Deseas limpiar toda la cola de reproducción? Se borrarán todas las canciones de la base de datos.", async () => {
      try {
        const { error } = await supabase
          .from('song_requests')
          .delete()
          .neq('status', 'nonexistent_status_placeholder');

        if (error) throw error;

        setCurrentSong(null);
        setSongRequests([]);
        triggerToast("🧹 Cola de reproducción limpiada.");
      } catch (err) {
        console.error(err);
        triggerToast("⚠️ Error al limpiar la cola.");
      }
      closeConfirm();
    });
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    try {
      const spotifyToken = localStorage.getItem('spotify_access_token');
      if (!spotifyToken) {
        triggerToast("⚠️ Conecta tu cuenta de Spotify en la pestaña de Song Request primero");
        return;
      }
      let querySearch = manualQuery.trim();
      let track = null;
      if (querySearch.includes('spotify.com/track/')) {
        const trackId = querySearch.split('track/')[1]?.split('?')[0];
        const res = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
          headers: { Authorization: `Bearer ${spotifyToken}` }
        });
        if (res.ok) track = await res.json();
      } else {
        const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(querySearch)}&type=track&limit=1`, {
          headers: { Authorization: `Bearer ${spotifyToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          track = data.tracks?.items?.[0];
        }
      }

      if (!track) {
        triggerToast("⚠️ No se encontró esa canción en Spotify.");
        return;
      }

      await fetch(`https://api.spotify.com/v1/me/player/queue?uri=${encodeURIComponent(track.uri)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${spotifyToken}` }
      });

      const artistsStr = track.artists ? track.artists.map(a => a.name).join(', ') : '';
      await supabase.from('song_requests').insert([{ 
        title: `${track.name} - ${artistsStr}`, 
        video_id: track.id, 
        requested_by: sessionUsername || 'Streamer', 
        status: 'pending'
      }]);
        
      setManualQuery('');
      triggerToast(`🎵 "${track.name}" añadida a la cola de Spotify!`);
      fetchSongs();
    } catch (err) {
      triggerToast(`⚠️ Error: ${err.message}`);
    }
  };
  
  // Token del Broadcaster (eviltokkii) EXCLUSIVO para EventSub / Canjes, Bits y Subs (sin permisos de chat)
  const DEFAULT_TWITCH_TOKEN = '8gfaz3ijec9mi6gpqvocthhr30gmp2';
  // Token de la cuenta Bot (EmiliaMaria_exe) para leer y enviar mensajes en el chat IRC
  const DEFAULT_BOT_TOKEN = 'eqwqvqkwf6onasha2qzupnzxlardxd';
  const STREAMER_ONLY_TOKENS = [
    DEFAULT_TWITCH_TOKEN,
    'szvw0cs042vhhkl3payr6upao6rvsx',
    'x26zleknqyzh2vkbk1slzok3eq2fid',
    'mktgmpojizkoqyzcvaz90m287hjlui'
  ];

  const [botOauth, setBotOauth] = useState(() => {
    const saved = localStorage.getItem('twitch_bot_oauth') || '';
    const clean = saved.replace(/^oauth:/i, '').trim();
    // Si está vacío o tiene guardado accidentalmente un token del broadcaster (eviltokkii), usar el token de EmiliaMaria_exe
    if (!clean || STREAMER_ONLY_TOKENS.includes(clean)) {
      localStorage.setItem('twitch_bot_oauth', `oauth:${DEFAULT_BOT_TOKEN}`);
      return `oauth:${DEFAULT_BOT_TOKEN}`;
    }
    return saved;
  });
  const [botUsername, setBotUsername] = useState(() => {
    localStorage.setItem('twitch_bot_username', 'EmiliaMaria_exe');
    return 'EmiliaMaria_exe';
  });
  const [botChannel, setBotChannel] = useState(() => localStorage.getItem('twitch_bot_channel') || 'eviltokkii');
  const [isBotConnected, setIsBotConnected] = useState(false);
  const [botLogs, setBotLogs] = useState([]);
  const [scheduledMessages, setScheduledMessages] = useState(() => {
    const isLegacyDefaultText = (txt = '') => {
      const lower = String(txt).toLowerCase();
      return lower.includes('recuerda seguir el canal y activar las notificaciones') ||
             lower.includes('visita nuestra web oficial con minijuegos y sorteos diarios');
    };

    try {
      const cleanMigrationDone = localStorage.getItem('twitch_scheduled_clean_defaults_v2') === 'true';
      const applyCleanMigration = (list) => {
        if (cleanMigrationDone) return list;
        localStorage.setItem('twitch_scheduled_clean_defaults_v2', 'true');
        return list.map(m => (String(m.id) === '1' || String(m.id) === '2' || isLegacyDefaultText(m.text)) ? { ...m, active: false } : m);
      };

      const savedV3 = localStorage.getItem('twitch_scheduled_messages_v3');
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        if (Array.isArray(parsed)) return applyCleanMigration(parsed);
      }
      const savedV2 = localStorage.getItem('twitch_scheduled_messages_v2');
      if (savedV2) {
        const parsed = JSON.parse(savedV2);
        if (Array.isArray(parsed)) return applyCleanMigration(parsed);
      }
    } catch (e) {
      console.error("Error reading scheduled messages:", e);
    }
    localStorage.setItem('twitch_scheduled_clean_defaults_v2', 'true');
    return [];
  });
  const [newScheduledMessage, setNewScheduledMessage] = useState('');
  const [newScheduledInterval, setNewScheduledInterval] = useState(5); // default 5 minutes
  const [newScheduledMinChat, setNewScheduledMinChat] = useState(20); // default 20 chat messages
  const [instantMessage, setInstantMessage] = useState('');
  const [showInstantModal, setShowInstantModal] = useState(false);
  const [editingMsg, setEditingMsg] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const [editingMsgInterval, setEditingMsgInterval] = useState(5);
  const [editingMsgMinChat, setEditingMsgMinChat] = useState(20);

  const wsRef = useRef(null);
  const intervalsRef = useRef([]);
  const userMessagesCountRef = useRef(0);
  const detectedBirthdayUsersRef = useRef(new Set());

  // Estado y refs para Analytics Semanal del Stream (detecta stream online/offline y cuenta actividad por rol)
  const [liveStreamStatus, setLiveStreamStatus] = useState({ isLive: false });
  const [liveSessionStats, setLiveSessionStats] = useState({ messagesThisStream: 0 });
  const activeLiveStreamRef = useRef(null);
  const analyticsUserCountsRef = useRef(new Map());
  const analyticsDirtyUsersRef = useRef(new Set());

  const flushLiveAnalyticsToSupabase = useCallback(async (forceAll = false) => {
    const sess = activeLiveStreamRef.current;
    if (!sess || !sess.streamId) return;

    const dirtyNames = forceAll
      ? Array.from(analyticsUserCountsRef.current.keys())
      : Array.from(analyticsDirtyUsersRef.current);

    const dirtyUsersArray = dirtyNames
      .map(uname => analyticsUserCountsRef.current.get(uname))
      .filter(Boolean);

    const res = await syncStreamAnalyticsBatch(sess, dirtyUsersArray);
    if (res.ok) {
      analyticsDirtyUsersRef.current.clear();
    }
  }, []);

  const resetLocalAnalytics = useCallback(() => {
    analyticsUserCountsRef.current = new Map();
    analyticsDirtyUsersRef.current = new Set();
    if (activeLiveStreamRef.current) {
      activeLiveStreamRef.current = {
        ...activeLiveStreamRef.current,
        totalMessages: 0,
        viewerSamples: 1,
        viewerSum: activeLiveStreamRef.current.viewerCount || 0,
        peakViewers: activeLiveStreamRef.current.viewerCount || 0
      };
    }
    setLiveSessionStats({ messagesThisStream: 0 });
  }, []);
  const scheduledTimestampsRef = useRef({});
  const scheduledChatCountsRef = useRef({});
  const lastBdaySentTimestampRef = useRef(0);
  const lastBdayChatCountRef = useRef(0);

  const addBotLog = (text) => {
    const time = new Date().toLocaleTimeString();
    setBotLogs(prev => [`[${time}] ${text}`, ...prev.slice(0, 99)]);
  };

  const isManuallyDisconnectedRef = useRef(false);
  const reconnectTimeoutRef = useRef(null);
  const pingIntervalRef = useRef(null);
  const eventSubWsRef = useRef(null);
  const seenTwitchRedemptionIdsRef = useRef(new Set());
  const configuredRewardsRef = useRef(['GoodTokkii Pack X1', 'GoodTokkii Pack X3']);
  const [eventSubStatus, setEventSubStatus] = useState('disconnected'); // 'disconnected' | 'connecting' | 'connected' | 'missing_scope'

  const handleTwitchTTSMessage = (user, fullText, rawIrcMessage = '') => {
    try {
      const isTTSEnabled = localStorage.getItem('tts_bot_enabled') !== 'false';
      if (!isTTSEnabled) return;

      const ttsCmd = (localStorage.getItem('tts_bot_command') || '!voz').toLowerCase().trim();
      const prefix = ttsCmd + ' ';
      let rest = fullText.slice(prefix.length).trim();
      if (!rest) return;

      // Verificar cooldown
      const cooldownSec = Number(localStorage.getItem('tts_cooldown')) || 10;
      const now = Date.now();
      const lastUsed = ttsUserCooldownRef.current[user.toLowerCase()] || 0;
      if (now - lastUsed < cooldownSec * 1000) {
        return; // En cooldown
      }
      ttsUserCooldownRef.current[user.toLowerCase()] = now;

      // Cargar la voz actualmente en uso seleccionada en el Builder
      const activeVoiceId = localStorage.getItem('tts_active_default_voice_v8') || localStorage.getItem('tts_active_default_voice_v7') || 'locutor_latino';
      let charactersList = DEFAULT_CHARACTERS;
      try {
        const saved = localStorage.getItem('tts_characters_custom_v8');
        if (saved) charactersList = JSON.parse(saved);
      } catch (e) {}

      let targetChar = charactersList.find(c => c.id === activeVoiceId) || charactersList[0] || DEFAULT_CHARACTERS[0];
      let messageText = rest;

      if (!messageText) return;

      // Límite de caracteres
      const charLimit = Number(localStorage.getItem('tts_char_limit')) || 120;
      if (messageText.length > charLimit) {
        messageText = messageText.slice(0, charLimit) + '...';
      }

      // Filtro de censura / palabras bloqueadas
      const blacklistStr = localStorage.getItem('tts_blacklist') || '';
      if (blacklistStr) {
        const bannedWords = blacklistStr.split(',').map(w => w.trim().toLowerCase()).filter(w => w.length > 0);
        bannedWords.forEach(banned => {
          const reg = new RegExp(banned, 'gi');
          messageText = messageText.replace(reg, '***');
        });
      }

      // Reproducir en navegador
      const vol = Number(localStorage.getItem('tts_volume')) || 0.85;
      TTSSpeechEngine.speakText(messageText, targetChar, vol);

      // Emitir a OBS Overlay vía Supabase Realtime
      if (supabase) {
        const channel = supabase.channel('tts_realtime_channel');
        channel.send({
          type: 'broadcast',
          event: 'TTS_PLAY_EVENT',
          payload: {
            user,
            text: messageText,
            characterId: targetChar.id,
            volume: vol
          }
        });
      }

      // Guardar en historial
      try {
        const historySaved = JSON.parse(localStorage.getItem('tts_history_log') || '[]');
        const timeStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        const newEntry = {
          user,
          text: messageText,
          characterId: targetChar.id,
          characterName: targetChar.name,
          avatar: targetChar.avatar,
          time: timeStr
        };
        const updatedHistory = [newEntry, ...historySaved].slice(0, 50);
        localStorage.setItem('tts_history_log', JSON.stringify(updatedHistory));
      } catch (e) {}

      addBotLog(`[TTS Voz] 🎙️ @${user} usó la voz de ${targetChar.name}: "${messageText}"`);
    } catch (err) {
      console.error("Error processing TTS message:", err);
    }
  };

  const connectTwitchBot = async (forceReconnect = false) => {
    // Nunca conectar el bot de chat IRC cuando el Builder se abre como Overlay dentro de OBS
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('overlay')) {
      return;
    }

    let activeOauth = (localStorage.getItem('twitch_bot_oauth') || botOauthRef.current || botOauth || `oauth:${DEFAULT_BOT_TOKEN}`).trim();
    let activeUsername = (localStorage.getItem('twitch_bot_username') || botUsernameRef.current || botUsername || 'EmiliaMaria_exe').trim();
    const activeChannel = (localStorage.getItem('twitch_bot_channel') || botChannelRef.current || botChannel || 'eviltokkii').toLowerCase().replace(/^#/, '').trim();

    if (!activeOauth || !activeUsername || !activeChannel) {
      return;
    }

    // Blindaje dinámico: validar con Twitch API que el token del bot NO pertenezca al canal de la streamer (eviltokkii)
    const rawCandidate = activeOauth.replace(/^oauth:/i, '').trim();
    if (STREAMER_ONLY_TOKENS.includes(rawCandidate)) {
      activeOauth = `oauth:${DEFAULT_BOT_TOKEN}`;
      activeUsername = 'EmiliaMaria_exe';
      localStorage.setItem('twitch_bot_oauth', activeOauth);
      localStorage.setItem('twitch_bot_username', activeUsername);
    } else {
      try {
        const tokenInfo = await getTwitchTokenInfo(rawCandidate);
        if (tokenInfo && tokenInfo.login && tokenInfo.login.toLowerCase() === activeChannel) {
          addBotLog(`🛡️ Bloqueado token de la streamer (@${tokenInfo.login}) en chat IRC. Usando automáticamente @EmiliaMaria_exe.`);
          activeOauth = `oauth:${DEFAULT_BOT_TOKEN}`;
          activeUsername = 'EmiliaMaria_exe';
          localStorage.setItem('twitch_bot_oauth', activeOauth);
          localStorage.setItem('twitch_bot_username', activeUsername);
        }
      } catch (e) {}
    }

    // Sincronizar refs y estado con lo último guardado
    if (activeOauth !== botOauth) setBotOauth(activeOauth);
    if (activeUsername !== botUsername) setBotUsername(activeUsername);
    if (activeChannel !== botChannel) setBotChannel(activeChannel);
    botOauthRef.current = activeOauth;
    botUsernameRef.current = activeUsername;
    botChannelRef.current = activeChannel;
    
    isManuallyDisconnectedRef.current = false;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (!forceReconnect && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return;
    }
    
    if (wsRef.current) {
      try {
        wsRef.current.onclose = null;
        wsRef.current.close();
      } catch(e) {}
      wsRef.current = null;
    }
    
    addBotLog("Conectando a Twitch IRC (Modo Permanente)...");
    
    try {
      // Registrar timestamps actuales para que los temporizadores esperen su ciclo completo
      const connectNow = Date.now();
      scheduledMessages.forEach(msg => {
        scheduledTimestampsRef.current[msg.id] = connectNow;
        scheduledChatCountsRef.current[msg.id] = userMessagesCountRef.current;
      });
      lastBdaySentTimestampRef.current = connectNow;
      lastBdayChatCountRef.current = userMessagesCountRef.current;

      const ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443");
      wsRef.current = ws;

      ws.onopen = () => {
        addBotLog("¡Conectado al WebSocket de Twitch!");
        
        const formattedOauth = activeOauth.startsWith('oauth:') ? activeOauth : 'oauth:' + activeOauth;
        ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands");
        ws.send(`PASS ${formattedOauth}`);
        ws.send(`NICK ${activeUsername.toLowerCase().trim()}`);
        ws.send(`JOIN #${activeChannel}`);
        setIsBotConnected(true);
        addBotLog(`Autenticación enviada para @${activeUsername} en el canal #${activeChannel}`);

        // Iniciar detector de canjes en vivo EventSub WebSocket
        connectTwitchEventSub();

        // Keep-alive heartbeat every 4 minutes
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = setInterval(() => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send("PING :tmi.twitch.tv");
          }
        }, 240000);
      };

      ws.onmessage = (event) => {
        const rawMessage = event.data;
        
        if (rawMessage.startsWith("PING")) {
          ws.send("PONG :tmi.twitch.tv");
          return;
        }

        if (rawMessage.includes("001") || rawMessage.includes("366")) {
          setIsBotConnected(true);
          addBotLog(`✅ Bot @${botUsername} sincronizado y listo en #${botChannel}`);
        }

        if (rawMessage.includes("Login authentication failed")) {
          setIsBotConnected(false);
          addBotLog("❌ Twitch: Falló la autenticación. Por favor actualiza el Token OAuth.");
          return;
        }
        
        if (rawMessage.includes("PRIVMSG")) {
          const match = rawMessage.match(/:([^!]+)![^@]+@[^\s]+\s+PRIVMSG\s+#[^\s]+\s+:(.*)/);
          if (match) {
            const user = match[1];
            const text = match[2];
            addBotLog(`Chat - ${user}: ${text}`);
            if (user.toLowerCase() !== botUsername.toLowerCase()) {
              userMessagesCountRef.current += 1;
            }

            // Captura de actividad del chat para Analytics Semanal (solo mientras @eviltokkii está EN VIVO)
            if (activeLiveStreamRef.current && activeLiveStreamRef.current.isLive) {
              try {
                const parsedUsers = parseTwitchIrcPacketForAnalytics(rawMessage);
                if (parsedUsers.length > 0) {
                  for (const parsedUser of parsedUsers) {
                    const prev = analyticsUserCountsRef.current.get(parsedUser.username);
                    const nextCount = (prev?.messageCount || 0) + 1;
                    analyticsUserCountsRef.current.set(parsedUser.username, {
                      username: parsedUser.username,
                      displayName: parsedUser.displayName || prev?.displayName || parsedUser.username,
                      role: parsedUser.role === 'mod'
                        ? 'mod'
                        : (parsedUser.role === 'vip' && prev?.role !== 'mod' ? 'vip' : (prev?.role || parsedUser.role)),
                      isSub: !!(parsedUser.isSub || prev?.isSub),
                      messageCount: nextCount
                    });
                    analyticsDirtyUsersRef.current.add(parsedUser.username);
                    activeLiveStreamRef.current.totalMessages = (activeLiveStreamRef.current.totalMessages || 0) + 1;
                  }
                  setLiveSessionStats({ messagesThisStream: activeLiveStreamRef.current.totalMessages });
                }
              } catch (e) {}
            }

            // Birthday Viewer Chat Presence Detector
            try {
              const userLower = user.toLowerCase().trim();
              const savedBdays = localStorage.getItem('twitch_viewers_birthdays');
              if (savedBdays) {
                const parsedBdays = JSON.parse(savedBdays);
                const now = new Date();
                const curDay = now.getDate();
                const curMonth = now.getMonth() + 1;

                const matchedBday = parsedBdays.find(b => 
                  Number(b.day) === curDay && 
                  Number(b.month) === curMonth && 
                  b.active !== false && 
                  b.username.toLowerCase().trim() === userLower
                );

                if (matchedBday && !detectedBirthdayUsersRef.current.has(userLower)) {
                  detectedBirthdayUsersRef.current.add(userLower);
                  const defMsg = '¡Feliz cumpleaños @{user}! 🎉🎂 Toda la comunidad de EvilTokkii te desea un día increíble y lleno de bendiciones 🥳💜';
                  const template = matchedBday.message || defMsg;
                  const formattedMessage = template
                    .replace(/@{user}/gi, `@${user}`)
                    .replace(/{user}/gi, `@${user}`)
                    .replace(/@{usuario}/gi, `@${user}`)
                    .replace(/{usuario}/gi, `@${user}`);
                  
                  addBotLog(`[Cumpleaños] 🎂 ¡@${user} (cumpleañero de hoy) acaba de escribir en el chat! Enviando felicitaciones...`);
                  enviarMensajeTwitch(formattedMessage, true);
                }
              }
            } catch (bdayErr) {
              console.warn("Error detecting birthday chatter:", bdayErr);
            }



            // TTS Voice Command Parser
            const isTTSEnabled = localStorage.getItem('tts_bot_enabled') !== 'false';
            const ttsCmd = (localStorage.getItem('tts_bot_command') || '!voz').toLowerCase().trim();
            const textLower = text.toLowerCase().trim();

            if (isTTSEnabled && (textLower.startsWith(ttsCmd + ' ') || textLower === ttsCmd)) {
              handleTwitchTTSMessage(user, text, rawMessage);
            }

            // Song Request Command Parsers (Control Reactivo y Multi-Comando)
            const isSREnabled = localStorage.getItem('song_request_enabled') !== 'false';
            const currentSRCmd = (localStorage.getItem('song_request_command') || '!sr').toLowerCase().trim();

            // Lista de comandos válidos (el personalizado + alias comunes como !sr y !srfree)
            const validSRCommands = Array.from(new Set([currentSRCmd, '!sr', '!srfree', '!pedir', '!cancion'])).filter(Boolean);
            const matchedSRCmd = validSRCommands.find(cmd => textLower.startsWith(cmd + ' ') || textLower === cmd);

            if (isSREnabled && matchedSRCmd) {
              const query = text.trim().slice(matchedSRCmd.length).trim();
              if (query) {
                handleSongRequest(query, user);
              } else {
                enviarMensajeTwitch(`@${user} 🎵 Uso del comando: ${matchedSRCmd} [nombre de la canción o artista]`, true);
              }
            } else if (currentSRState && (textLower === "!song" || textLower === "!currentsong")) {
              handleGetActiveSong();
            } else if (currentSRState && textLower === "!skip") {
              if (user.toLowerCase() === botChannel.toLowerCase() || user.toLowerCase() === botUsername.toLowerCase()) {
                handleSkipSong();
              }
            } else {
              // Custom Commands checking
              const tokens = text.trim().split(/\s+/);
              const cmdWord = tokens[0].toLowerCase();
              const matchedCmd = chatCommands.find(c => c.command_name.toLowerCase() === cmdWord);
              let isCmdDisabled = false;
              try {
                const disabledList = JSON.parse(localStorage.getItem('twitch_commands_disabled') || '[]');
                if (disabledList.includes(cmdWord) || (matchedCmd && disabledList.includes(matchedCmd.command_name.toLowerCase()))) {
                  isCmdDisabled = true;
                }
              } catch (e) {}

              if (matchedCmd && !isCmdDisabled && matchedCmd.active !== false && matchedCmd.responses && matchedCmd.responses.length > 0) {
                let target = tokens[1] || '';
                if (target.startsWith('@')) {
                  target = target.slice(1);
                }
                if (!target) {
                  target = 'alguien';
                }

                // Choose a random response from options
                const resps = matchedCmd.responses;
                const rIndex = Math.floor(Math.random() * resps.length);
                let messageTemplate = resps[rIndex];

                // Versus helper logic
                const isUserWinner = Math.random() < 0.5;
                const winner = isUserWinner ? user : target;
                const loser = isUserWinner ? target : user;

                // Numbers logic
                const percentage = Math.floor(Math.random() * 101);
                const level = Math.floor(Math.random() * 101);

                // Dynamic replacements
                const finalMessage = messageTemplate
                  .replace(/{user}/g, `@${user}`)
                  .replace(/{caller}/g, `@${user}`)
                  .replace(/{target}/g, `@${target}`)
                  .replace(/{winner}/g, `@${winner}`)
                  .replace(/{loser}/g, `@${loser}`)
                  .replace(/{percentage}/g, `${percentage}`)
                  .replace(/{level}/g, `${level}`);

                enviarMensajeTwitch(finalMessage);
              }
            }
          }
        } else if (rawMessage.includes("366")) {
          addBotLog(`¡Unido con éxito al chat del canal #${botChannel}!`);
        } else if (rawMessage.includes("NOTICE") || rawMessage.includes("421") || rawMessage.includes("login failed") || rawMessage.includes("Login unsuccessful")) {
          addBotLog(`⚠️ Twitch Aviso: ${rawMessage.trim()}`);
          if (rawMessage.includes("Login authentication failed") || rawMessage.includes("Login unsuccessful")) {
            addBotLog("❌ Error de Autenticación en Twitch: El Token OAuth no es válido o ha expirado. Por favor genera uno nuevo en https://twitchapps.com/tmi/");
          }
        }
      };

      ws.onclose = () => {
        setIsBotConnected(false);
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        
        if (!isManuallyDisconnectedRef.current) {
          addBotLog("Conexión con Twitch IRC cerrada. Reintentando en 5 segundos automáticamente...");
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = setTimeout(() => {
            connectTwitchBot();
          }, 5000);
        } else {
          addBotLog("Conexión con Twitch IRC cerrada.");
        }
      };

      ws.onerror = (error) => {
        addBotLog("Aviso de WebSocket Twitch IRC.");
      };
    } catch (e) {
      addBotLog(`Error al inicializar WebSocket: ${e.message}`);
    }
  };

  const clearAllIntervals = () => {
    if (intervalsRef.current) {
      intervalsRef.current.forEach(timer => clearInterval(timer));
      intervalsRef.current = [];
    }
  };

  const disconnectTwitchBot = () => {
    isManuallyDisconnectedRef.current = true;
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (eventSubWsRef.current) {
      eventSubWsRef.current.close();
      eventSubWsRef.current = null;
    }
    clearAllIntervals();
    setIsBotConnected(false);
    setEventSubStatus('disconnected');
    addBotLog("Bot y Detector de Canjes desconectados manualmente.");
  };

// Caches para IDs y Client ID movidos al inicio

  const getTwitchTokenInfo = async (token) => {
    const clean = (token || '').replace(/^oauth:/i, '').trim();
    if (!clean) return null;
    if (twitchTokenInfoCacheRef.current && twitchTokenInfoCacheRef.current[clean]) {
      return twitchTokenInfoCacheRef.current[clean];
    }
    try {
      const res = await fetch('https://id.twitch.tv/oauth2/validate', {
        headers: { 'Authorization': `OAuth ${clean}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (!twitchTokenInfoCacheRef.current || typeof twitchTokenInfoCacheRef.current !== 'object') {
          twitchTokenInfoCacheRef.current = {};
        }
        twitchTokenInfoCacheRef.current[clean] = data;
        if (!twitchClientIdCacheRef.current || typeof twitchClientIdCacheRef.current !== 'object') {
          twitchClientIdCacheRef.current = {};
        }
        if (data.client_id) {
          twitchClientIdCacheRef.current[clean] = data.client_id;
        }
        return data;
      }
    } catch (e) {
      console.warn("Could not validate token info:", e);
    }
    return null;
  };

  const getTwitchClientId = async (token) => {
    const clean = (token || '').replace(/^oauth:/i, '').trim();
    if (!clean) return 'gp762nuuoqcoxypju8c569th9wz7q5';
    if (typeof twitchClientIdCacheRef.current === 'object' && twitchClientIdCacheRef.current !== null && twitchClientIdCacheRef.current[clean]) {
      return twitchClientIdCacheRef.current[clean];
    }
    const info = await getTwitchTokenInfo(clean);
    if (info?.client_id) return info.client_id;
    return 'gp762nuuoqcoxypju8c569th9wz7q5'; // TwitchTokenGenerator Client ID oficial
  };

  const getTwitchUserId = async (username, token) => {
    const cleanUser = (username || '').toLowerCase().replace(/^#/, '').trim();
    if (!cleanUser) return null;
    if (twitchUserIdsCacheRef.current[cleanUser]) return twitchUserIdsCacheRef.current[cleanUser];

    try {
      const clientId = await getTwitchClientId(token);
      const res = await fetch(`https://api.twitch.tv/helix/users?login=${cleanUser}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Client-Id': clientId
        }
      });
      if (res.ok) {
        const data = await res.json();
        const id = data.data?.[0]?.id;
        if (id) {
          twitchUserIdsCacheRef.current[cleanUser] = id;
          return id;
        }
      }
    } catch (e) {
      console.warn("Could not fetch user ID for", cleanUser, e);
    }
    return null;
  };

  // Detector de Canjes de Puntos de Canal en Tiempo Real (Twitch EventSub WebSocket)
  const connectTwitchEventSub = async () => {
    let broadcasterToken = (
      localStorage.getItem('twitch_broadcaster_oauth') ||
      botOauthRef.current ||
      localStorage.getItem('twitch_bot_oauth') ||
      DEFAULT_TWITCH_TOKEN
    ).replace(/^oauth:/i, '').trim();

    const oldTokensList = [
      'eqwqvqkwf6onasha2qzupnzxlardxd',
      'szvw0cs042vhhkl3payr6upao6rvsx',
      'x26zleknqyzh2vkbk1slzok3eq2fid',
      'mktgmpojizkoqyzcvaz90m287hjlui'
    ];
    if (!broadcasterToken || oldTokensList.includes(broadcasterToken)) {
      broadcasterToken = DEFAULT_TWITCH_TOKEN;
      localStorage.setItem('twitch_broadcaster_oauth', `oauth:${DEFAULT_TWITCH_TOKEN}`);
    }

    if (!broadcasterToken) {
      setEventSubStatus('missing_scope');
      return;
    }

    if (eventSubWsRef.current && eventSubWsRef.current.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      if (eventSubWsRef.current) {
        try {
          eventSubWsRef.current.onclose = null;
          eventSubWsRef.current.onerror = null;
          eventSubWsRef.current.close();
        } catch(e) {}
        eventSubWsRef.current = null;
      }

      setEventSubStatus('connecting');
      addBotLog("🔌 Conectando a Twitch EventSub WebSocket (Detector de Canjes y Eventos)...");

      const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      const wsUrl = isLocal
        ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/twitch-eventsub-ws`
        : 'wss://eventsub.wss.twitch.tv/ws';
      const esWs = new WebSocket(wsUrl);
      eventSubWsRef.current = esWs;

      esWs.onopen = () => {
        console.log("Twitch EventSub WebSocket conectado.");
      };

      // Helper centralizado para procesar y entregar reclamos (Puntos, Bits, Subs)
      // Reserva atómica por twitch_event_id para permitir ráfagas de 10+ sobres seguidos y evitar doble entrega con la Edge Function 24/7
      const dispatchClaimDelivery = async ({ eventId = null, rewardTitle, viewerName, redeemedAt, customConfig = null, logPrefix = '🎁 [Canje Twitch]' }) => {
        if (!viewerName || viewerName === 'Anónimo' || viewerName.toLowerCase() === 'anónimo') {
          addBotLog(`ℹ️ ${logPrefix}: Evento de usuario anónimo registrado (no se entrega sobre TCG por ser anónimo).`);
          return;
        }

        if (eventId && (twitchListRef.current || []).some(c => c.twitch_event_id && c.twitch_event_id === eventId)) {
          return;
        }

        const rewardConfig = customConfig || getRewardSettings(rewardTitle);

        // 1. Intentar reservar en Supabase primero con twitch_event_id UNIQUE
        let savedId = null;
        let usedExtendedColumns = true;

        try {
          const payloadWithEventId = {
            reward_name: rewardTitle,
            username: viewerName,
            created_at: redeemedAt,
            status: 'pendiente',
            ...(eventId ? { twitch_event_id: eventId } : {})
          };

          let { data: insData, error: insErr } = await supabase
            .from('twitch_redemptions')
            .insert([payloadWithEventId])
            .select();

          // Si el Edge Function 24/7 ya insertó este mismo eventId milisegundos antes -> no duplicar entrega
          if (insErr && insErr.code === '23505') {
            console.log(`ℹ️ [EventSub] Evento ${eventId} ya procesado por el servidor 24/7. Omitiendo duplicado.`);
            return;
          }

          // Fallback elegante si aún no se ejecutó el SQL de migración en Supabase
          if (insErr && (insErr.code === 'PGRST204' || insErr.code === '42703' || String(insErr.message || '').includes('column'))) {
            usedExtendedColumns = false;
            const retry = await supabase
              .from('twitch_redemptions')
              .insert([{
                reward_name: rewardTitle,
                username: viewerName,
                created_at: redeemedAt
              }])
              .select();
            insData = retry.data;
            insErr = retry.error;
          }

          if (insErr) {
            console.error("Error al reservar canje en Supabase:", insErr);
          }
          savedId = insData?.[0]?.id || null;
        } catch (insEx) {
          console.error("Excepción al reservar canje:", insEx);
        }

        console.log(`${logPrefix}: @${viewerName} activó "${rewardTitle}" -> Config:`, rewardConfig);
        addBotLog(`${logPrefix}: @${viewerName} activó "${rewardTitle}"`);

        // 2. Entregar sobre(s) de forma atómica/serializada en TCG
        let initialStatus = 'pendiente';
        try {
          const delivery = await deliverPackForRedemption(viewerName, rewardTitle, rewardConfig);
          if (delivery && delivery.isPack) {
            if (delivery.delivered) {
              initialStatus = 'entregado';
              addBotLog(`🎉 [TCG Automático]: ¡${delivery.packCount || rewardConfig.packCount} sobre(s) (${delivery.packType}) entregado(s) a @${viewerName}!`);
            } else {
              addBotLog(`⚠️ [TCG Automático]: @${viewerName} pendiente: ${delivery.message}`);
            }
          }
        } catch (delivErr) {
          console.warn("Error en auto-entrega TCG:", delivErr);
        }

        const finalId = savedId || `es_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        if (savedId) {
          setLocalClaimStatus(savedId, initialStatus);
          if (initialStatus === 'entregado' && usedExtendedColumns) {
            try {
              await supabase.from('twitch_redemptions').update({ status: 'entregado' }).eq('id', savedId);
            } catch (e) {}
          }
        }

        const optimisticClaim = {
          id: finalId,
          reward_name: rewardTitle,
          username: viewerName,
          created_at: redeemedAt,
          status: initialStatus,
          ...(eventId ? { twitch_event_id: eventId } : {})
        };

        setLatestIncomingClaim({ username: viewerName, reward: rewardTitle, time: Date.now() });
        setTwitchList(prev => deduplicateRedemptions([optimisticClaim, ...prev]));
        twitchListRef.current = deduplicateRedemptions([optimisticClaim, ...twitchListRef.current]);
        invalidateLibraryCache();
        triggerToast(`${logPrefix} @${viewerName}: "${rewardTitle}"! [${initialStatus === 'entregado' ? 'Sobre Entregado' : 'Pendiente'}]`);
      };

      esWs.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          const msgType = data.metadata?.message_type;

          if (msgType === 'session_welcome') {
            const sessionId = data.payload?.session?.id;
            const clientId = await getTwitchClientId(broadcasterToken);
            let broadcasterId = '1131620140'; // eviltokkii por defecto
            const targetChannel = (botChannelRef.current || localStorage.getItem('twitch_bot_channel') || 'eviltokkii').toLowerCase().replace(/^#/, '').trim();

            try {
              const valRes = await fetch('https://id.twitch.tv/oauth2/validate', {
                headers: { 'Authorization': `OAuth ${broadcasterToken}` }
              });
              if (valRes.ok) {
                const valData = await valRes.json();
                if (valData.user_id && (valData.login || '').toLowerCase() === targetChannel) {
                  broadcasterId = valData.user_id;
                } else {
                  const fetchedId = await getTwitchUserId(targetChannel, broadcasterToken);
                  if (fetchedId) broadcasterId = fetchedId;
                }
              }
            } catch(e) {}

            console.log("Suscribiendo EventSub session:", sessionId, "clientId:", clientId, "broadcasterId:", broadcasterId);

            // Lista de eventos de Helix EventSub a suscribir (Puntos de Canal, Bits, Suscripciones, Subs Regaladas)
            const topicsToSubscribe = [
              { type: 'channel.channel_points_custom_reward_redemption.add', version: '1', label: 'Puntos de Canal' },
              { type: 'channel.cheer', version: '1', label: 'Bits / Cheers' },
              { type: 'channel.subscribe', version: '1', label: 'Suscripciones Directas' },
              { type: 'channel.subscription.gift', version: '1', label: 'Subs Regaladas' },
              { type: 'channel.subscription.message', version: '1', label: 'Resubs' }
            ];

            let activeSubLabels = [];
            let missingPermissions = [];

            for (const topic of topicsToSubscribe) {
              try {
                const subRes = await fetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${broadcasterToken}`,
                    'Client-Id': clientId,
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({
                    type: topic.type,
                    version: topic.version,
                    condition: { broadcaster_user_id: broadcasterId },
                    transport: {
                      method: 'websocket',
                      session_id: sessionId
                    }
                  })
                });

                if (subRes.ok || subRes.status === 202) {
                  activeSubLabels.push(topic.label);
                } else {
                  const errData = await subRes.json().catch(() => ({}));
                  console.warn(`EventSub subscription ${topic.type} failed:`, subRes.status, errData);
                  if (subRes.status === 403 || subRes.status === 401) {
                    missingPermissions.push(topic.label);
                  }
                }
              } catch (subErr) {
                console.warn(`Error suscribiendo tópico ${topic.type}:`, subErr);
              }
            }

            if (activeSubLabels.length > 0) {
              setEventSubStatus('connected');
              addBotLog(`🟢 ¡Detector de Canjes y Eventos Twitch ACTIVO! (${activeSubLabels.join(', ')})`);
              if (missingPermissions.length > 0) {
                addBotLog(`ℹ️ Faltan permisos para: ${missingPermissions.join(', ')}. Puedes renovar el token para activarlos.`);
              }
              triggerToast(`🟢 ¡Detector Twitch ACTIVO! (${activeSubLabels.length} eventos en vivo)`);
            } else {
              setEventSubStatus('missing_scope');
              addBotLog("⚠️ Twitch EventSub: El token actual no tiene permisos suficientes para suscribirse a eventos.");
              triggerToast("⚠️ EventSub: Faltan permisos en el Token.");
            }
          } else if (msgType === 'notification') {
            const subType = data.metadata?.subscription_type;
            const ev = data.payload?.event;
            if (!ev) return;

            const eventUniqueId = ev.id || data.metadata?.message_id || null;
            if (eventUniqueId) {
              if (seenTwitchRedemptionIdsRef.current.has(eventUniqueId)) return;
              seenTwitchRedemptionIdsRef.current.add(eventUniqueId);
            }

            // 1. CANJES DE PUNTOS DE CANAL
            if (subType === 'channel.channel_points_custom_reward_redemption.add') {
              const rawTitle = ev.reward?.title || '';
              const rewardTitle = normalizeRewardName(rawTitle);
              const viewerName = ev.user_name || ev.user_login || 'Espectador';
              const redeemedAt = ev.redeemed_at || new Date().toISOString();

              // Ruleta Sangrienta
              const isRuletaReward = rewardTitle.toLowerCase() === 'ruleta sangrienta' ||
                rawTitle.toLowerCase() === 'ruleta sangrienta' ||
                (() => {
                  try {
                    const savedPowers = localStorage.getItem('ruleta_sangrienta_powers');
                    if (savedPowers) {
                      const parsed = JSON.parse(savedPowers);
                      return Array.isArray(parsed) && parsed.some(p => p.name.toLowerCase() === rawTitle.toLowerCase() || p.name.toLowerCase() === rewardTitle.toLowerCase());
                    }
                  } catch(e) {}
                  return false;
                })();

              const activeConfigured = (configuredRewardsRef.current && configuredRewardsRef.current.length > 0)
                ? configuredRewardsRef.current
                : ['GoodTokkii Pack X1', 'GoodTokkii Pack X3'];
              const isPackTitle = /goodtokkii\s*pack/i.test(rawTitle) || /goodtokkii\s*pack/i.test(rewardTitle) || rewardTitle.startsWith('GoodTokkii Pack');
              const isConfiguredReward = isPackTitle || activeConfigured.some(c => {
                const cleanC = c.trim().toLowerCase();
                return cleanC === rawTitle.trim().toLowerCase() ||
                  normalizeRewardName(c).toLowerCase() === rewardTitle.toLowerCase() ||
                  normalizeRewardName(c).toLowerCase() === normalizeRewardName(rawTitle).toLowerCase();
              });

              if (!isConfiguredReward && !isRuletaReward) return;

              if (isRuletaReward && !isConfiguredReward) {
                console.log(`🎰 [Ruleta Twitch Detectado]: @${viewerName} canjeó "${rawTitle}"`);
                addBotLog(`🎰 [Ruleta Twitch Detectado]: @${viewerName} canjeó "${rawTitle}"`);
                try {
                  await supabase.from('twitch_redemptions').insert([{
                    reward_name: rawTitle,
                    username: viewerName,
                    created_at: redeemedAt
                  }]);
                } catch(dbErr) {
                  console.warn("Error guardando canje de ruleta en Supabase:", dbErr);
                }
                return;
              }

              await dispatchClaimDelivery({
                eventId: eventUniqueId,
                rewardTitle,
                viewerName,
                redeemedAt,
                logPrefix: '🎁 [Puntos Twitch]'
              });
            }

            // 2. DONACIÓN DE BITS
            else if (subType === 'channel.cheer') {
              const bits = Number(ev.bits || 0);
              const viewerName = ev.is_anonymous ? 'Anónimo' : (ev.user_name || ev.user_login || 'Espectador');
              const redeemedAt = new Date().toISOString();

              // Buscar si hay categorías configuradas para Bits
              const allRewardNames = configuredRewardsRef.current || [];
              const bitsRewards = allRewardNames
                .map(name => ({ name, cfg: getRewardSettings(name) }))
                .filter(item => item.cfg.eventType === 'bits' && bits >= (item.cfg.minBits || 100))
                .sort((a, b) => (b.cfg.minBits || 100) - (a.cfg.minBits || 100)); // Tomar la de mayor umbral cumplido

              if (bitsRewards.length > 0) {
                const matched = bitsRewards[0];
                await dispatchClaimDelivery({
                  eventId: eventUniqueId,
                  rewardTitle: matched.name,
                  viewerName,
                  redeemedAt,
                  customConfig: matched.cfg,
                  logPrefix: `🟡 [Donación ${bits} Bits]`
                });
              } else {
                addBotLog(`🟡 [Bits Twitch]: @${viewerName} donó ${bits} bits (No coincide con ninguna categoría de bits configurada).`);
              }
            }

            // 3. SUSCRIPCIÓN DIRECTA
            else if (subType === 'channel.subscribe') {
              if (ev.is_gift) return; // Las regaladas se manejan en subscription.gift con el conteo exacto
              const viewerName = ev.user_name || ev.user_login || 'Espectador';
              const redeemedAt = new Date().toISOString();

              const allRewardNames = configuredRewardsRef.current || [];
              const subReward = allRewardNames
                .map(name => ({ name, cfg: getRewardSettings(name) }))
                .find(item => item.cfg.eventType === 'sub');

              if (subReward) {
                await dispatchClaimDelivery({
                  eventId: eventUniqueId,
                  rewardTitle: subReward.name,
                  viewerName,
                  redeemedAt,
                  customConfig: subReward.cfg,
                  logPrefix: '⭐ [Suscripción Directa]'
                });
              } else {
                addBotLog(`⭐ [Suscripción Twitch]: @${viewerName} se ha suscrito al canal.`);
              }
            }

            // 4. RESUB / MENSAJE DE SUSCRIPCIÓN
            else if (subType === 'channel.subscription.message') {
              const viewerName = ev.user_name || ev.user_login || 'Espectador';
              const redeemedAt = new Date().toISOString();
              const cumulativeMonths = ev.cumulative_months || 1;

              const allRewardNames = configuredRewardsRef.current || [];
              const subReward = allRewardNames
                .map(name => ({ name, cfg: getRewardSettings(name) }))
                .find(item => item.cfg.eventType === 'sub');

              if (subReward) {
                await dispatchClaimDelivery({
                  eventId: eventUniqueId,
                  rewardTitle: subReward.name,
                  viewerName,
                  redeemedAt,
                  customConfig: subReward.cfg,
                  logPrefix: `⭐ [Resub ${cumulativeMonths} meses]`
                });
              }
            }

            // 5. SUBS REGALADAS
            else if (subType === 'channel.subscription.gift') {
              const gifterName = ev.is_anonymous ? 'Anónimo' : (ev.user_name || ev.user_login || 'Espectador');
              const totalSubs = Number(ev.total || 1);
              const redeemedAt = new Date().toISOString();

              const allRewardNames = configuredRewardsRef.current || [];
              const giftSubReward = allRewardNames
                .map(name => ({ name, cfg: getRewardSettings(name) }))
                .find(item => item.cfg.eventType === 'gift_sub');

              if (giftSubReward) {
                const baseCfg = giftSubReward.cfg;
                const effectiveCount = baseCfg.giftSubMode === 'per_sub'
                  ? (baseCfg.packCount || 1) * totalSubs
                  : (baseCfg.packCount || 1);

                const finalCfg = {
                  ...baseCfg,
                  packCount: effectiveCount
                };

                await dispatchClaimDelivery({
                  eventId: eventUniqueId,
                  rewardTitle: giftSubReward.name,
                  viewerName: gifterName,
                  redeemedAt,
                  customConfig: finalCfg,
                  logPrefix: `🎁 [Regaló ${totalSubs} Sub(s)]`
                });
              } else {
                addBotLog(`🎁 [Subs Regaladas]: @${gifterName} regaló ${totalSubs} sub(s).`);
              }
            }
          }
        } catch (parseErr) {
          console.warn("Error parsing EventSub data:", parseErr);
        }
      };

      esWs.onclose = () => {
        setEventSubStatus('disconnected');
        const isBotEnabled = localStorage.getItem('twitch_bot_enabled') !== 'false';
        const hasBroadcasterToken = !!(
          localStorage.getItem('twitch_broadcaster_oauth') ||
          localStorage.getItem('twitch_bot_oauth') ||
          ''
        ).trim();
        if (isBotEnabled && hasBroadcasterToken && !isManuallyDisconnectedRef.current) {
          setTimeout(() => {
            connectTwitchEventSub();
          }, 8000);
        }
      };

      esWs.onerror = (e) => {
        console.warn("EventSub WebSocket error:", e);
      };
    } catch (err) {
      console.error("Error al inicializar EventSub:", err);
      setEventSubStatus('disconnected');
    }
  };

  // Validar token de streamer/canjes contra Twitch API
  const validateBroadcasterToken = async (tok) => {
    const raw = (tok !== undefined ? tok : broadcasterTokenInput || '').replace(/^oauth:/i, '').trim();
    if (!raw) {
      setBroadcasterTokenValidation(null);
      return;
    }
    setIsTestingToken(true);
    try {
      const res = await fetch('https://id.twitch.tv/oauth2/validate', {
        headers: { 'Authorization': `OAuth ${raw}` }
      });
      if (res.ok) {
        const data = await res.json();
        const hasRedemptions = (data.scopes || []).includes('channel:read:redemptions') || (data.scopes || []).includes('channel:manage:redemptions');
        const hasBits = (data.scopes || []).includes('bits:read');
        const hasSubscriptions = (data.scopes || []).includes('channel:read:subscriptions');
        const isBroadcaster = (data.login || '').toLowerCase() === 'eviltokkii';
        setBroadcasterTokenValidation({
          valid: true,
          login: data.login,
          userId: data.user_id,
          scopes: data.scopes || [],
          hasRedemptions,
          hasBits,
          hasSubscriptions,
          isBroadcaster,
          hasChat: (data.scopes || []).includes('chat:read') && (data.scopes || []).includes('chat:edit'),
          hasAnnounce: (data.scopes || []).includes('moderator:manage:announcements')
        });
      } else {
        setBroadcasterTokenValidation({ valid: false, scopes: [] });
      }
    } catch (e) {
      setBroadcasterTokenValidation({ valid: false, scopes: [] });
    } finally {
      setIsTestingToken(false);
    }
  };

  // Guardar token y reconectar
  const handleSaveBroadcasterToken = async () => {
    let clean = (broadcasterTokenInput || '').trim();
    if (!clean) {
      triggerToast('⚠️ Por favor ingresa un token válido');
      return;
    }
    if (!clean.startsWith('oauth:')) {
      clean = 'oauth:' + clean;
    }
    localStorage.setItem('twitch_broadcaster_oauth', clean);
    // NOTA: No sobrescribir twitch_bot_oauth ni twitch_bot_username para mantener a EmiliaMaria_exe enviando los mensajes del chat

    triggerToast('✅ Token de la streamer guardado. Conectando detector de canjes...');
    setShowTwitchTokenModal(false);
    
    // Reconectar EventSub con el nuevo token cerrando limpiamente el anterior
    if (eventSubWsRef.current) {
      try {
        eventSubWsRef.current.onclose = null;
        eventSubWsRef.current.onerror = null;
        eventSubWsRef.current.close();
      } catch(e) {}
      eventSubWsRef.current = null;
    }
    
    setTimeout(() => {
      connectTwitchEventSub();
    }, 200);
    
    // Sincronizar canjes anteriores
    setTimeout(() => {
      syncTwitchCustomRewards();
    }, 500);
  };

  // Sincronizar canjes previos de Twitch vía Helix API (Solicitudes del día y recientes)
  const syncTwitchCustomRewards = async () => {
    const broadcasterToken = (localStorage.getItem('twitch_broadcaster_oauth') || '').replace(/^oauth:/i, '').trim();
    const botToken = (botOauthRef.current || localStorage.getItem('twitch_bot_oauth') || '').replace(/^oauth:/i, '').trim();
    const rawToken = broadcasterToken || botToken;
    if (!rawToken) {
      triggerToast('⚠️ Conecta tu Token de Streamer con permiso de canjes primero.');
      return;
    }

    setIsSyncingTwitch(true);
    try {
      triggerToast('🔄 Consultando todas las solicitudes de canjes en Twitch...');
      const clientId = await getTwitchClientId(rawToken);
      let broadcasterId = '1131620140'; // eviltokkii por defecto
      const currentChannel = (botChannelRef.current || localStorage.getItem('twitch_bot_channel') || 'eviltokkii').toLowerCase().replace(/^#/, '').trim();

      try {
        const valRes = await fetch('https://id.twitch.tv/oauth2/validate', {
          headers: { 'Authorization': `OAuth ${rawToken}` }
        });
        if (valRes.ok) {
          const valData = await valRes.json();
          if (valData.user_id && (valData.login || '').toLowerCase() === currentChannel) {
            broadcasterId = valData.user_id;
          } else {
            const targetId = await getTwitchUserId(currentChannel, rawToken);
            if (targetId) broadcasterId = targetId;
          }
        }
      } catch(e) {}

      // 1. Obtener los custom rewards del canal
      const rewardsRes = await fetch(`https://api.twitch.tv/helix/channel_points/custom_rewards?broadcaster_id=${broadcasterId}&only_manageable_rewards=false`, {
        headers: {
          'Authorization': `Bearer ${rawToken}`,
          'Client-Id': clientId
        }
      });

      if (!rewardsRes.ok) {
        const err = await rewardsRes.json().catch(() => ({}));
        console.warn("Could not fetch rewards:", rewardsRes.status, err);
        if (rewardsRes.status === 403 || rewardsRes.status === 401) {
          triggerToast('⚠️ El token no tiene autorización para consultar canjes de @' + currentChannel + ' (requiere permiso channel:read:redemptions).');
        } else {
          triggerToast(`⚠️ Error al consultar canjes (${rewardsRes.status})`);
        }
        return;
      }

      const rewardsData = await rewardsRes.json();
      const rewards = rewardsData.data || [];
      console.log("Rewards de Twitch obtenidos:", rewards.map(r => r.title));

      // Sincronizar ÚNICAMENTE los canjes que la streamer ya tiene configurados en la casilla
      const activeConfigured = (configuredRewardsRef.current && configuredRewardsRef.current.length > 0)
        ? configuredRewardsRef.current
        : ['GoodTokkii Pack X1', 'GoodTokkii Pack X3'];
      const targetRewards = rewards.filter(r => {
        const rawTitle = (r.title || '').trim().toLowerCase();
        const norm = normalizeRewardName(r.title).toLowerCase();
        return /goodtokkii\s*pack/i.test(r.title) || activeConfigured.some(c => {
          const cleanC = c.trim().toLowerCase();
          return cleanC === rawTitle || normalizeRewardName(c).toLowerCase() === norm;
        });
      });

      if (targetRewards.length === 0) {
        triggerToast(`ℹ️ Ninguno de los canjes agregados (${activeConfigured.join(', ')}) se encontró en Twitch.`);
        setIsSyncingTwitch(false);
        return;
      }

      // Pre-cargar canjes existentes de Supabase para evitar duplicados (incluyendo lo ya procesado por Edge Function 24/7)
      await fetchLibraryItems(true);
      const { data: dbExisting } = await supabase
        .from('twitch_redemptions')
        .select('*');

      const knownClaims = [...(dbExisting || [])];
      const seenTwitchIds = new Set();
      let imported = 0;

      // Calcular el corte para solicitudes del día de hoy (desde las 00:00:00 de hoy en hora local)
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const cutoffTimeMs = startOfToday.getTime();

      for (const r of targetRewards) {
        const normTitle = normalizeRewardName(r.title);

        // Consultar tanto canjes en cola (UNFULFILLED) como completados/auto-aprobados (FULFILLED)
        for (const stat of ['UNFULFILLED', 'FULFILLED']) {
          let cursor = null;
          let page = 0;
          let hasMorePages = true;

          while (hasMorePages && page < 6) { // Hasta 300 canjes por cada estado
            page++;
            try {
              let url = `https://api.twitch.tv/helix/channel_points/custom_rewards/redemptions?broadcaster_id=${broadcasterId}&reward_id=${r.id}&status=${stat}&first=50&sort=NEWEST`;
              if (cursor) {
                url += `&after=${encodeURIComponent(cursor)}`;
              }

              const redRes = await fetch(url, {
                headers: {
                  'Authorization': `Bearer ${rawToken}`,
                  'Client-Id': clientId
                }
              });

              if (!redRes.ok) break;

              const redData = await redRes.json();
              const list = redData.data || [];
              if (list.length === 0) break;

              for (const item of list) {
                if (item.id) {
                  if (seenTwitchIds.has(item.id)) continue;
                  seenTwitchIds.add(item.id);
                }

                const uName = item.user_name || item.user_login;
                const redeemedAt = item.redeemed_at || new Date().toISOString();
                const targetTime = new Date(redeemedAt).getTime();

                // Si son canjes completados que son de días anteriores a hoy, detener paginación de este estado
                if (stat === 'FULFILLED' && targetTime < cutoffTimeMs) {
                  hasMorePages = false;
                  continue;
                }

                // Verificar si ya existe en Supabase o en memoria por ID único de Twitch (sin bloquear canjes seguidos)
                const alreadyExists = knownClaims.some(c => {
                  if (c.id && item.id && c.id === item.id) return true;
                  if (c.twitch_event_id && item.id && c.twitch_event_id === item.id) return true;
                  const sameUser = (c.username || '').toLowerCase() === (uName || '').toLowerCase();
                  const sameReward = normalizeRewardName(c.reward_name).toLowerCase() === normTitle.toLowerCase();
                  const diff = Math.abs(new Date(c.created_at).getTime() - targetTime);
                  return !c.twitch_event_id && sameUser && sameReward && diff <= 1000;
                });

                if (!alreadyExists) {
                  let savedClaim = null;
                  let usedExtended = true;
                  try {
                    let { data: insData, error: insErr } = await supabase.from('twitch_redemptions').insert([{
                      reward_name: normTitle,
                      username: uName,
                      created_at: redeemedAt,
                      status: 'pendiente',
                      ...(item.id ? { twitch_event_id: item.id } : {})
                    }]).select();

                    if (insErr && insErr.code === '23505') {
                      continue; // Ya registrado por Edge Function 24/7
                    }

                    if (insErr && (insErr.code === 'PGRST204' || insErr.code === '42703' || String(insErr.message || '').includes('column'))) {
                      usedExtended = false;
                      const retry = await supabase.from('twitch_redemptions').insert([{
                        reward_name: normTitle,
                        username: uName,
                        created_at: redeemedAt
                      }]).select();
                      insData = retry.data;
                    }

                    if (insData?.[0]) {
                      savedClaim = insData[0];
                    }
                  } catch (dbErr) {
                    console.warn("Error guardando canje en Supabase:", dbErr);
                  }

                  let initialStatus = 'pendiente';
                  try {
                    const rewardConfig = getRewardSettings(normTitle);
                    const delivery = await deliverPackForRedemption(uName, normTitle, rewardConfig);
                    if (delivery && delivery.delivered) {
                      initialStatus = 'entregado';
                      if (savedClaim?.id && usedExtended) {
                        await supabase.from('twitch_redemptions').update({ status: 'entregado' }).eq('id', savedClaim.id);
                      }
                    }
                  } catch (delivErr) {}

                  const claimObj = savedClaim || {
                    id: `twitch_${item.id || Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
                    reward_name: normTitle,
                    username: uName,
                    created_at: redeemedAt,
                    status: initialStatus
                  };

                  setLocalClaimStatus(claimObj.id, initialStatus);
                  knownClaims.push(claimObj);
                  const newSyncedClaim = { ...claimObj, status: initialStatus };
                  setTwitchList(prev => deduplicateRedemptions([newSyncedClaim, ...prev]));
                  imported++;
                }
              }

              cursor = redData.pagination?.cursor;
              if (!cursor) {
                hasMorePages = false;
              }
            } catch (pageErr) {
              console.warn(`Error en paginación de ${r.title} (${stat}):`, pageErr);
              break;
            }
          }
        }
      }

      invalidateLibraryCache();
      await fetchLibraryItems(true);
      if (imported > 0) {
        triggerToast(`🎉 ¡Éxito! Se sincronizaron ${imported} solicitudes de hoy para tus canjes agregados.`);
      } else {
        triggerToast(`✅ Canjes agregados al día. No hay nuevas solicitudes hoy.`);
      }
    } catch (e) {
      console.error("Error sincronizando con Twitch Helix:", e);
      triggerToast('⚠️ Error al sincronizar: ' + e.message);
    } finally {
      setIsSyncingTwitch(false);
    }
  };

  // Twitch Helix Official Announcement Sender Dinámico (EXCLUSIVO para la cuenta Bot EmiliaMaria_exe)
  const sendTwitchAnnouncement = async (messageText, preferredColor = 'primary') => {
    const botTok = (botOauthRef.current || localStorage.getItem('twitch_bot_oauth') || '').replace(/^oauth:/i, '').trim();
    const cleanBotTok = STREAMER_ONLY_TOKENS.includes(botTok) ? '' : botTok;

    // Usar ÚNICAMENTE el token del bot (EmiliaMaria_exe). Nunca usar el token de la streamer (EvilTokkii) para chat/anuncios.
    const candidateTokens = [...new Set([cleanBotTok, DEFAULT_BOT_TOKEN].filter(Boolean))];
    if (candidateTokens.length === 0) return false;

    const currentChannel = (botChannelRef.current || localStorage.getItem('twitch_bot_channel') || 'eviltokkii').toLowerCase().replace(/^#/, '').trim();
    const validColors = ['blue', 'green', 'orange', 'purple', 'primary'];
    const chosenColor = validColors.includes((preferredColor || '').toLowerCase()) ? preferredColor.toLowerCase() : 'primary';

    for (const token of candidateTokens) {
      try {
        const tokenInfo = await getTwitchTokenInfo(token);
        if (!tokenInfo || !tokenInfo.user_id) continue;

        // Blindaje absoluto: jamás enviar un /announce si el token pertenece a la streamer del canal (eviltokkii)
        if ((tokenInfo.login || '').toLowerCase() === currentChannel) {
          addBotLog(`🛡️ Anuncio bloqueado para token de @${tokenInfo.login} (solo permitido para el bot @EmiliaMaria_exe).`);
          continue;
        }

        const scopes = tokenInfo.scopes || [];
        const hasAnnounceScope = scopes.includes('moderator:manage:announcements');
        if (!hasAnnounceScope) continue;

        const clientId = tokenInfo.client_id || await getTwitchClientId(token);
        // IMPORTANTE: En Twitch Helix, moderator_id DEBE coincidir exactamente con el user_id del dueño del token
        const moderatorId = tokenInfo.user_id;

        let broadcasterId = '1131620140'; // eviltokkii por defecto
        if ((tokenInfo.login || '').toLowerCase() === currentChannel) {
          broadcasterId = tokenInfo.user_id;
        } else {
          const fetchedBroadcasterId = await getTwitchUserId(currentChannel, token);
          if (fetchedBroadcasterId) broadcasterId = fetchedBroadcasterId;
        }

        const res = await fetch(`https://api.twitch.tv/helix/chat/announcements?broadcaster_id=${broadcasterId}&moderator_id=${moderatorId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Client-Id': clientId,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: messageText.substring(0, 500),
            color: chosenColor
          })
        });

        if (res.status === 204 || res.ok) {
          addBotLog(`📢 [Anuncio Destacado (${chosenColor}) en #${currentChannel}]: "${messageText}"`);
          return true;
        } else {
          const errData = await res.json().catch(() => ({}));
          console.warn(`Twitch Helix announcement error (${res.status}):`, errData);
          addBotLog(`⚠️ Twitch Anuncio (${res.status}): ${errData.message || 'Error al enviar anuncio'}`);
        }
      } catch (err) {
        console.warn("Error sending Helix announcement:", err);
      }
    }
    return false;
  };

  const enviarMensajeTwitch = async (texto, silent = false) => {
    let formattedText = (texto || '').trim();
    const channelTarget = (botChannelRef.current || localStorage.getItem('twitch_bot_channel') || 'eviltokkii').toLowerCase().replace(/^#/, '').trim();

    // Detección de Anuncios (/announce o .announce o /anuncio)
    const announceMatch = formattedText.match(/^[/\\.](announce|announcement|anuncio)(?:\s+\[?(blue|green|orange|purple|primary)\]?)?\s+([\s\S]+)$/i);
    if (announceMatch) {
      const color = (announceMatch[2] || 'primary').toLowerCase();
      const content = announceMatch[3].trim();
      
      // 1. Intentar enviar Anuncio Oficial con Banner por API Helix
      try {
        const sentViaHelix = await sendTwitchAnnouncement(content, color);
        if (sentViaHelix) {
          if (!silent) triggerToast("📢 ¡Anuncio destacado enviado al chat!");
          return true;
        }
      } catch (e) {
        console.warn("Helix announce skipped:", e);
      }

      // 2. Si el token no tiene scope de anuncios de Helix, enviar el mensaje al chat como mensaje del bot para que NUNCA se pierda
      addBotLog("⚠️ El anuncio no pudo enviarse como banner oficial de Twitch, enviando como mensaje normal...");
      formattedText = content;
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(`PRIVMSG #${channelTarget} :${formattedText}`);
      addBotLog(`✅ Mensaje enviado a #${channelTarget}: ${formattedText}`);
      if (!silent) {
        triggerToast("💬 Mensaje enviado al chat con éxito");
      }
      return true;
    } else {
      addBotLog("❌ Error: El WebSocket no está abierto. Pulsa 'Activar y Conectar Bot'.");
      if (!silent) {
        triggerToast("⚠️ Conéctate a Twitch primero.");
      }
      return false;
    }
  };

  // Reloj Maestro Global Persistente con Timestamps Reales (Inmune a re-renders)
  useEffect(() => {
    if (intervalsRef.current) {
      intervalsRef.current.forEach(t => clearInterval(t));
      intervalsRef.current = [];
    }

    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('overlay')) return;
    if (!isBotConnected) return;

    const masterTimer = setInterval(() => {
      if (!isBotConnected) return;
      const now = Date.now();

      // ⏱️ MENSAJES PROGRAMADOS PERIÓDICOS (Misma lógica exacta y garantizada que Cumpleaños)
      scheduledMessages.forEach(msg => {
        if (!msg.active || !msg.text) return;

        const rawMins = msg.intervalMinutes || msg.interval_minutes || (msg.intervalMs ? msg.intervalMs / 60000 : 10);
        const intervalMinutes = Math.max(1, parseInt(rawMins, 10) || 10);
        const intervalMs = intervalMinutes * 60 * 1000;
        const minChat = Number(msg.minChatMessages) || 0;

        const lastSent = scheduledTimestampsRef.current[msg.id] || Number(localStorage.getItem('twitch_last_scheduled_sent_' + msg.id)) || 0;
        const timeElapsed = now - lastSent;

        if (timeElapsed >= intervalMs) {
          const curChats = userMessagesCountRef.current;
          const lastChats = scheduledChatCountsRef.current[msg.id] || 0;
          const diffChats = curChats - lastChats;

          if (minChat <= 0 || diffChats >= minChat) {
            addBotLog(`⏱️ [Mensaje Programado - cada ${intervalMinutes}m]: "${msg.text.substring(0, 30)}..."`);
            enviarMensajeTwitch(msg.text, true);
            scheduledTimestampsRef.current[msg.id] = now;
            scheduledChatCountsRef.current[msg.id] = curChats;
            localStorage.setItem('twitch_last_scheduled_sent_' + msg.id, String(now));
          } else {
            addBotLog(`⏳ [Mensaje Programado en Espera de Chat] "${msg.text.substring(0, 20)}..." (${diffChats}/${minChat} msgs requeridos)`);
          }
        }
      });
      // 🎂 AUTOMATIZACIÓN DE CUMPLEAÑOS EN STREAM (100% Garantizada y Precisa)
      const isBdayAuto = localStorage.getItem('twitch_birthdays_auto_enabled') !== 'false';
      if (isBdayAuto) {
        const rawMins = localStorage.getItem('twitch_birthdays_interval');
        const bdayIntervalMins = Math.max(1, Number(rawMins) || 20);
        const bdayIntervalMs = bdayIntervalMins * 60 * 1000;
        const bdayMinChat = Number(localStorage.getItem('twitch_birthdays_min_chat')) || 0;
        
        const savedBdaysStr = localStorage.getItem('twitch_viewers_birthdays');
        if (savedBdaysStr) {
          try {
            const allBdays = JSON.parse(savedBdaysStr);
            const today = new Date();
            const cDay = today.getDate();
            const cMonth = today.getMonth() + 1;
            const activeTodays = allBdays.filter(b => Number(b.day) === cDay && Number(b.month) === cMonth && b.active !== false);

            if (activeTodays.length > 0) {
              const lastBdaySent = lastBdaySentTimestampRef.current || Number(localStorage.getItem('twitch_last_bday_sent')) || 0;
              const bdayElapsed = now - lastBdaySent;

              if (bdayElapsed >= bdayIntervalMs) {
                const curChats = userMessagesCountRef.current;
                const lastChats = lastBdayChatCountRef.current || 0;
                const diffChats = curChats - lastChats;

                if (bdayMinChat <= 0 || diffChats >= bdayMinChat) {
                  activeTodays.forEach((item, idx) => {
                    setTimeout(() => {
                      const defMsg = '¡Feliz cumpleaños @{user}! 🎉🎂 Toda la comunidad de EvilTokkii te desea un día increíble y lleno de bendiciones 🥳💜';
                      const template = item.message || defMsg;
                      const formatted = template
                        .replace(/@{user}/gi, '@' + item.username)
                        .replace(/{user}/gi, '@' + item.username)
                        .replace(/@{usuario}/gi, '@' + item.username)
                        .replace(/{usuario}/gi, '@' + item.username);
                      addBotLog(`🎂 [Cumpleaños Automático - cada ${bdayIntervalMins}m]: Felicitando a @${item.username}`);
                      enviarMensajeTwitch(formatted, true);
                    }, idx * 7000);
                  });

                  lastBdaySentTimestampRef.current = now;
                  lastBdayChatCountRef.current = curChats;
                  localStorage.setItem('twitch_last_bday_sent', String(now));
                } else {
                  addBotLog(`⏳ [Cumpleaños en Espera de Chat] (${diffChats}/${bdayMinChat} msgs requeridos)`);
                }
              }
            }
          } catch (e) {
            console.warn("Error running auto birthday timer:", e);
          }
        }
      }
    }, 5000); // Revisa cada 5 segundos con precisión absoluta

    intervalsRef.current.push(masterTimer);

    return () => {
      if (intervalsRef.current) {
        intervalsRef.current.forEach(t => clearInterval(t));
        intervalsRef.current = [];
      }
    };
  }, [isBotConnected, scheduledMessages]);

  useEffect(() => {
    localStorage.setItem('twitch_bot_oauth', botOauth);
  }, [botOauth]);

  useEffect(() => {
    localStorage.setItem('twitch_bot_username', botUsername);
  }, [botUsername]);

  const botChannelRef = useRef(botChannel);
  const botUsernameRef = useRef(botUsername);
  const botOauthRef = useRef(botOauth);

  useEffect(() => {
    botChannelRef.current = botChannel;
    localStorage.setItem('twitch_bot_channel', botChannel);
  }, [botChannel]);

  useEffect(() => {
    botUsernameRef.current = botUsername;
    localStorage.setItem('twitch_bot_username', botUsername);
  }, [botUsername]);

  useEffect(() => {
    botOauthRef.current = botOauth;
    localStorage.setItem('twitch_bot_oauth', botOauth);
  }, [botOauth]);

  useEffect(() => {
    localStorage.setItem('twitch_scheduled_messages_v3', JSON.stringify(scheduledMessages));
    localStorage.setItem('twitch_scheduled_messages_v2', JSON.stringify(scheduledMessages));
  }, [scheduledMessages]);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      clearAllIntervals();
    };
  }, []);

  const [libraryItems, setLibraryItems] = useState([]); // Base de datos (Eventos/Sorteos)
  const [savedNews, setSavedNews] = useState([]); // Caché local para Noticias
  const [newsMonthFilter, setNewsMonthFilter] = useState('all');

  const [newsData, setNewsData] = useState({
    title: '',
    subtitle: '',
    header_image_url: '',
    content: []
  });

  const [itemData, setItemData] = useState({
    titulo: '',
    descripcion: '',
    detalles: '',
    fecha: '',
    imagen: '',
    estado: 'proximo',
    premios: '',
    normas: [],
    requiere_participacion: true,
    fecha_fin: ''
  });
  const [tipoItem, setTipoItem] = useState('evento');
  const [newNorma, setNewNorma] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);

  // Participations State
  const [eventsList, setEventsList] = useState([]);
  const [participations, setParticipations] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [isLoadingParticipations, setIsLoadingParticipations] = useState(false);

  // Twitch Redemptions State & Configurations
  const DEFAULT_TWITCH_REWARDS = ['GoodTokkii Pack X1', 'GoodTokkii Pack X3'];
  const DEFAULT_REWARD_SETTINGS = {
    'GoodTokkii Pack X1': {
      name: 'GoodTokkii Pack X1',
      eventType: 'points',
      twitchRewardTitle: 'GoodTokkii Pack X1',
      packType: 'pack_1',
      packCount: 1,
      minBits: 100,
      giftSubMode: 'per_sub',
      description: 'Puntos de Canal • Entrega 1 Sobre de 1 Carta'
    },
    'GoodTokkii Pack X3': {
      name: 'GoodTokkii Pack X3',
      eventType: 'points',
      twitchRewardTitle: 'GoodTokkii Pack X3',
      packType: 'pack_3',
      packCount: 1,
      minBits: 500,
      giftSubMode: 'per_sub',
      description: 'Puntos de Canal • Entrega 1 Sobre de 3 Cartas'
    }
  };

  const [configuredRewards, setConfiguredRewards] = useState(() => {
    try {
      localStorage.removeItem('twitch_configured_rewards');
      localStorage.removeItem('twitch_configured_rewards_v2');
      const saved = localStorage.getItem('twitch_configured_rewards_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch(e) {}
    return DEFAULT_TWITCH_REWARDS;
  });

  const [rewardConfigs, setRewardConfigs] = useState(() => {
    try {
      const saved = localStorage.getItem('twitch_reward_configs_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return { ...DEFAULT_REWARD_SETTINGS, ...parsed };
      }
    } catch(e) {}
    return DEFAULT_REWARD_SETTINGS;
  });

  const rewardConfigsRef = useRef(rewardConfigs);
  useEffect(() => {
    rewardConfigsRef.current = rewardConfigs;
  }, [rewardConfigs]);

  const getRewardSettings = (rewardName) => {
    if (!rewardName) return { name: 'Canje', eventType: 'points', packType: 'pack_1', packCount: 1 };
    const clean = normalizeRewardName(rewardName);
    const cfg = rewardConfigsRef.current?.[rewardName] || rewardConfigsRef.current?.[clean];
    if (cfg) return cfg;

    const lower = clean.toLowerCase();
    if (lower.includes('bit')) {
      return { name: clean, eventType: 'bits', packType: 'pack_3', packCount: 1, minBits: 500 };
    }
    if (lower.includes('sub regalada') || lower.includes('gift')) {
      return { name: clean, eventType: 'gift_sub', packType: 'pack_3', packCount: 1, giftSubMode: 'per_sub' };
    }
    if (lower.includes('sub')) {
      return { name: clean, eventType: 'sub', packType: 'pack_3', packCount: 1 };
    }
    if (lower.includes('x5') || lower.includes('5 carta')) {
      return { name: clean, eventType: 'points', packType: 'pack_5', packCount: 1, twitchRewardTitle: clean };
    }
    if (lower.includes('x3') || lower.includes('3 carta')) {
      return { name: clean, eventType: 'points', packType: 'pack_3', packCount: 1, twitchRewardTitle: clean };
    }
    return { name: clean, eventType: 'points', packType: 'pack_1', packCount: 1, twitchRewardTitle: clean };
  };

  const syncRewardConfigToSupabase = async (name, cfg) => {
    try {
      await supabase
        .from('twitch_reward_configs')
        .upsert({
          reward_name: name,
          event_type: cfg.eventType || 'points',
          pack_type: cfg.packType || 'pack_1',
          pack_count: Math.max(1, Number(cfg.packCount) || 1),
          min_bits: Number(cfg.minBits) || 100,
          gift_sub_mode: cfg.giftSubMode || 'per_sub',
          active: true,
          updated_at: new Date().toISOString()
        }, { onConflict: 'reward_name' });
    } catch (e) {
      console.warn('No se pudo sincronizar twitch_reward_configs (ejecuta supabase_migration.sql si aún no existe la tabla):', e);
    }
  };

  // Cargar configuraciones compartidas desde Supabase al iniciar
  useEffect(() => {
    const loadSharedConfigs = async () => {
      try {
        const { data, error } = await supabase
          .from('twitch_reward_configs')
          .select('*')
          .eq('active', true);

        if (!error && Array.isArray(data) && data.length > 0) {
          const remoteMap = {};
          const remoteNames = [];
          for (const row of data) {
            remoteNames.push(row.reward_name);
            remoteMap[row.reward_name] = {
              name: row.reward_name,
              eventType: row.event_type || 'points',
              packType: row.pack_type || 'pack_1',
              packCount: Number(row.pack_count) || 1,
              minBits: Number(row.min_bits) || 100,
              giftSubMode: row.gift_sub_mode || 'per_sub'
            };
          }
          const mergedConfigs = { ...rewardConfigsRef.current, ...remoteMap };
          setRewardConfigs(mergedConfigs);
          rewardConfigsRef.current = mergedConfigs;
          localStorage.setItem('twitch_reward_configs_v2', JSON.stringify(mergedConfigs));

          const mergedNames = Array.from(new Set([...(configuredRewardsRef.current || []), ...remoteNames]));
          setConfiguredRewards(mergedNames);
          configuredRewardsRef.current = mergedNames;
          localStorage.setItem('twitch_configured_rewards_v3', JSON.stringify(mergedNames));
        }
      } catch (e) {}
    };
    loadSharedConfigs();
  }, []);

  const saveRewardSettings = (name, newConfig) => {
    const finalCfg = {
      ...(rewardConfigsRef.current?.[name] || {}),
      ...newConfig,
      name
    };
    const updated = {
      ...rewardConfigsRef.current,
      [name]: finalCfg
    };
    setRewardConfigs(updated);
    rewardConfigsRef.current = updated;
    try {
      localStorage.setItem('twitch_reward_configs_v2', JSON.stringify(updated));
    } catch(e) {}
    syncRewardConfigToSupabase(name, finalCfg);
  };

  // State for Editing Reward Config modal
  const [editingRewardConfig, setEditingRewardConfig] = useState(null);

  // States for New Reward creation modal
  const [newRewardEventType, setNewRewardEventType] = useState('points');
  const [newRewardPackType, setNewRewardPackType] = useState('pack_1');
  const [newRewardPackCount, setNewRewardPackCount] = useState(1);
  const [newRewardMinBits, setNewRewardMinBits] = useState(500);
  const [newRewardGiftSubMode, setNewRewardGiftSubMode] = useState('per_sub');

  const [deliveringClaimId, setDeliveringClaimId] = useState(null);

  const handleDeliverClaimPack = async (claim) => {
    if (!claim || !claim.username) return;
    setDeliveringClaimId(claim.id);
    try {
      const rewardToDeliver = normalizeRewardName(claim.reward_name) || selectedRewardName || 'GoodTokkii Pack X1';
      const config = getRewardSettings(rewardToDeliver);
      const result = await deliverPackForRedemption(claim.username, rewardToDeliver, config);
      if (result.delivered) {
        setLocalClaimStatus(claim.id, 'entregado');
        try {
          await supabase.from('twitch_redemptions').update({ status: 'entregado' }).eq('id', claim.id);
        } catch (e) {}
        setTwitchList(prev => prev.map(c => c.id === claim.id ? { ...c, status: 'entregado' } : c));
        triggerToast(`🎉 ¡${result.packCount > 1 ? `${result.packCount}x ` : ''}Sobre (${result.packType}) acreditado con éxito a @${claim.username}!`);
      } else {
        triggerToast(`⚠️ ${result.message}`);
      }
    } catch (err) {
      console.error("Error al procesar entrega de sobre:", err);
      triggerToast(`❌ Error al conectar con TCG: ${err.message}`);
    } finally {
      setDeliveringClaimId(null);
    }
  };

  // Eliminar una categoría de canjes (sea oficial o personalizada)
  const handleDeleteCategory = (rewardName) => {
    if (!rewardName) return;
    showConfirm(`¿Eliminar la categoría "${rewardName}" del Builder? Los reclamos registrados de esta categoría también serán eliminados.`, async () => {
      closeConfirm();
      const updated = configuredRewards.filter(r => r.toLowerCase() !== rewardName.toLowerCase());
      setConfiguredRewards(updated);
      configuredRewardsRef.current = updated;
      try {
        localStorage.setItem('twitch_configured_rewards_v3', JSON.stringify(updated));
      } catch(e) {}

      if (selectedRewardName && selectedRewardName.toLowerCase() === rewardName.toLowerCase()) {
        setSelectedRewardName(null);
      }

      // Eliminar configuración y reclamos asociados en Supabase y localmente
      try {
        await supabase.from('twitch_reward_configs').delete().ilike('reward_name', rewardName);
        await supabase.from('twitch_redemptions').delete().ilike('reward_name', rewardName);
        setTwitchList(prev => prev.filter(c => normalizeRewardName(c.reward_name).toLowerCase() !== normalizeRewardName(rewardName).toLowerCase()));
        invalidateLibraryCache();
        fetchLibraryItems(true);
      } catch(e) {}

      triggerToast(`🗑️ Categoría "${rewardName}" eliminada del Builder.`);
    });
  };

  // Restaurar categorías de cartas oficiales por defecto (GoodTokkii Pack X1 y X3)
  const handleRestoreDefaultRewards = () => {
    const defaults = ['GoodTokkii Pack X1', 'GoodTokkii Pack X3'];
    setConfiguredRewards(defaults);
    configuredRewardsRef.current = defaults;
    try {
      localStorage.setItem('twitch_configured_rewards_v3', JSON.stringify(defaults));
    } catch(e) {}
    triggerToast('✨ Canjes restaurados a GoodTokkii Pack X1 y GoodTokkii Pack X3.');
  };

  useEffect(() => {
    configuredRewardsRef.current = configuredRewards;
  }, [configuredRewards]);
  const [twitchList, setTwitchList] = useState([]);
  const twitchListRef = useRef([]);
  useEffect(() => {
    twitchListRef.current = twitchList;
  }, [twitchList]);
  const [selectedRewardName, setSelectedRewardName] = useState(null);
  const [latestIncomingClaim, setLatestIncomingClaim] = useState(null);
  const [isLoadingTwitch, setIsLoadingTwitch] = useState(false);
  const [showAddRedemptionModal, setShowAddRedemptionModal] = useState(false);
  const [showNewRewardModal, setShowNewRewardModal] = useState(false);
  const [newRewardInput, setNewRewardInput] = useState('');
  const [manualRewardName, setManualRewardName] = useState('GoodTokkii Pack X1');
  const [manualUsername, setManualUsername] = useState('');
  const [isSubmittingManualRedemption, setIsSubmittingManualRedemption] = useState(false);
  const [showTwitchTokenModal, setShowTwitchTokenModal] = useState(false);
  const [twitchViewTab, setTwitchViewTab] = useState('canjes'); // 'canjes' | 'credenciales'
  const [showBroadcasterToken, setShowBroadcasterToken] = useState(false);
  const [broadcasterTokenInput, setBroadcasterTokenInput] = useState(() => {
    const saved = localStorage.getItem('twitch_broadcaster_oauth') || '';
    const clean = saved.replace(/^oauth:/i, '').trim();
    const revokedOrBotTokens = [
      'eqwqvqkwf6onasha2qzupnzxlardxd',
      'szvw0cs042vhhkl3payr6upao6rvsx',
      'x26zleknqyzh2vkbk1slzok3eq2fid',
      'mktgmpojizkoqyzcvaz90m287hjlui'
    ];
    if (!clean || revokedOrBotTokens.includes(clean)) {
      localStorage.setItem('twitch_broadcaster_oauth', `oauth:${DEFAULT_TWITCH_TOKEN}`);
      return DEFAULT_TWITCH_TOKEN;
    }
    return clean;
  });
  const [isTestingToken, setIsTestingToken] = useState(false);
  const [broadcasterTokenValidation, setBroadcasterTokenValidation] = useState(null);
  const [isSyncingTwitch, setIsSyncingTwitch] = useState(false);

  // Most Streamed Games State
  const [mostStreamed, setMostStreamed] = useState([]);
  const [isLoadingMostStreamed, setIsLoadingMostStreamed] = useState(false);

  // Ruleta States
  const [ruletaParticipants, setRuletaParticipants] = useState([]);
  const [ruletaInputValue, setRuletaInputValue] = useState('');
  const [ruletaIsMuted, setRuletaIsMuted] = useState(false);
  const [ruletaHideNames, setRuletaHideNames] = useState(false);
  const [ruletaEditingIndex, setRuletaEditingIndex] = useState(null);
  const [ruletaShowToast, setRuletaShowToast] = useState(false);

  const handleAddRuletaParticipant = () => {
    if (ruletaInputValue.trim()) {
      const names = ruletaInputValue
        .split(/\r\n|\r|\n/)
        .map(name => name.trim())
        .filter(name => name.length > 0);
      if (names.length > 0) {
        setRuletaParticipants(prev => [...prev, ...names]);
        setRuletaInputValue('');
      }
    }
  };

  const handleRemoveRuletaParticipant = (index) => {
    if (ruletaParticipants.length <= 2) {
      alert("Se necesitan al menos 2 participantes.");
      return;
    }
    setRuletaParticipants(prev => prev.filter((_, i) => i !== index));
  };

  const handleClearRuletaParticipants = () => {
    setRuletaParticipants([]);
    setRuletaShowToast(true);
    setTimeout(() => setRuletaShowToast(false), 3000);
  };

  // Twitch Giveaway States & Advanced Rule Handlers
  const [twitchGiveawayParticipants, setTwitchGiveawayParticipants] = useState([]);
  const [twitchGiveawayKeyword, setTwitchGiveawayKeyword] = useState('!web');
  const [twitchGiveawayIsStarted, setTwitchGiveawayIsStarted] = useState(false);
  const [twitchGiveawayWinner, setTwitchGiveawayWinner] = useState(null);

  // Reglas de Sorteo
  const [giveawaySubMultiplier, setGiveawaySubMultiplier] = useState(false);
  const [giveawaySubsOnly, setGiveawaySubsOnly] = useState(false);
  const [giveawayAllowMods, setGiveawayAllowMods] = useState(true);
  const [giveawayAllowVips, setGiveawayAllowVips] = useState(true);

  const twitchGiveawayClientRef = useRef(null);
  const twitchGiveawayParticipantsRef = useRef([]);

  useEffect(() => {
    twitchGiveawayParticipantsRef.current = twitchGiveawayParticipants;
  }, [twitchGiveawayParticipants]);

  const connectTwitchGiveaway = useCallback(() => {
    if (twitchGiveawayClientRef.current) return;
    try {
      const client = new tmi.Client({ channels: ['eviltokkii'] });
      client.connect().then(() => console.log('Sorteo conectó a Twitch')).catch(e => console.error(e));
      client.on('message', (_ch, tags, msg, self) => {
        if (self || !twitchGiveawayIsStarted) return;
        const text = msg.trim();
        const user = tags['display-name'] || tags.username;
        if (text.toLowerCase() === twitchGiveawayKeyword.trim().toLowerCase() && user) {
          // Detectar Insignias de Twitch
          const isSub = !!(tags.subscriber || tags.badges?.subscriber || tags.badges?.founder);
          const isMod = !!(tags.mod || tags.badges?.moderator || tags.badges?.broadcaster);
          const isVip = !!(tags.vip || tags.badges?.vip);

          // Filtros de Reglas
          if (giveawaySubsOnly && !isSub) return;
          if (!giveawayAllowMods && isMod) return;
          if (!giveawayAllowVips && isVip) return;

          const exists = twitchGiveawayParticipantsRef.current.some(p => (typeof p === 'object' ? p.username : p).toLowerCase() === user.toLowerCase());
          if (!exists) {
            const participantObj = {
              username: user,
              isSub,
              isMod,
              isVip
            };
            setTwitchGiveawayParticipants(prev => [participantObj, ...prev]);
          }
        }
      });
      twitchGiveawayClientRef.current = client;
    } catch (err) {
      console.error(err);
    }
  }, [twitchGiveawayIsStarted, twitchGiveawayKeyword, giveawaySubsOnly, giveawayAllowMods, giveawayAllowVips]);

  useEffect(() => {
    if (twitchGiveawayIsStarted) {
      connectTwitchGiveaway();
    }
  }, [twitchGiveawayIsStarted, connectTwitchGiveaway]);

  const handleStartTwitchGiveaway = () => {
    setTwitchGiveawayIsStarted(true);
    setTwitchGiveawayWinner(null);
  };

  const handleStopTwitchGiveaway = () => {
    setTwitchGiveawayIsStarted(false);
  };

  const handleDrawTwitchGiveaway = () => {
    if (twitchGiveawayParticipants.length === 0) {
      triggerToast("⚠️ No hay participantes todavía en la lista.");
      return;
    }
    setTwitchGiveawayIsStarted(false);

    // Bolsa de Tickets con Ponderación x2 para Subs si está activo
    const ticketPool = [];
    twitchGiveawayParticipants.forEach(item => {
      const user = typeof item === 'object' ? item.username : item;
      const isSub = typeof item === 'object' ? item.isSub : false;
      const entries = (giveawaySubMultiplier && isSub) ? 2 : 1;
      for (let i = 0; i < entries; i++) {
        ticketPool.push(user);
      }
    });

    const randomIndex = Math.floor(Math.random() * ticketPool.length);
    setTwitchGiveawayWinner(ticketPool[randomIndex]);
  };

  const handleClearTwitchGiveaway = () => {
    setTwitchGiveawayParticipants([]);
    setTwitchGiveawayWinner(null);
    triggerToast("🗑️ Lista de participantes limpiada.");
  };

  // Auto-conectar el bot de Twitch y detector EventSub al iniciar (deshabilitado en modo Overlay de OBS)
  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('overlay')) {
      return;
    }
    if (!localStorage.getItem('twitch_bot_username')) localStorage.setItem('twitch_bot_username', 'EmiliaMaria_exe');
    if (!localStorage.getItem('twitch_bot_channel')) localStorage.setItem('twitch_bot_channel', 'eviltokkii');
    if (localStorage.getItem('twitch_bot_enabled') === null) {
      localStorage.setItem('twitch_bot_enabled', 'true');
    }

    const isBotActive = localStorage.getItem('twitch_bot_enabled') !== 'false';
    if (isBotActive) {
      const timer = setTimeout(() => {
        // Inicializar timestamps al momento actual para evitar que dispare mensajes viejos de golpe
        const now = Date.now();
        scheduledMessages.forEach(msg => {
          scheduledTimestampsRef.current[msg.id] = now;
          scheduledChatCountsRef.current[msg.id] = userMessagesCountRef.current;
        });
        lastBdaySentTimestampRef.current = now;
        lastBdayChatCountRef.current = userMessagesCountRef.current;

        connectTwitchBot();
        connectTwitchEventSub();
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      addBotLog("Bot en estado DESACTIVADO. Pulsa 'Activar Bot' en la casilla de Credenciales para conectarlo.");
    }
  }, []);

  // Conectar EventSub en tiempo real de forma autónoma al iniciar la aplicación si hay credenciales
  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('overlay')) {
      return;
    }
    const broadcasterToken = (localStorage.getItem('twitch_broadcaster_oauth') || '').replace(/^oauth:/i, '').trim();
    const botToken = (localStorage.getItem('twitch_bot_oauth') || '').replace(/^oauth:/i, '').trim();
    if (broadcasterToken || botToken || DEFAULT_TWITCH_TOKEN) {
      connectTwitchEventSub();
    }
  }, []);

  // Monitor de Stream EN VIVO / OFFLINE + sincronización por lotes para Analytics Semanal (deshabilitado en Overlays de OBS)
  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('overlay')) {
      return;
    }

    const pollLiveStatus = async () => {
      const channel = (botChannelRef.current || localStorage.getItem('twitch_bot_channel') || 'eviltokkii').toLowerCase().replace(/^#/, '').trim();
      const token = (localStorage.getItem('twitch_broadcaster_oauth') || DEFAULT_TWITCH_TOKEN || DEFAULT_BOT_TOKEN).replace(/^oauth:/i, '').trim();
      const liveInfo = await checkTwitchStreamLive(channel, token);
      if (!liveInfo) return;

      if (liveInfo.isLive) {
        const prev = activeLiveStreamRef.current;
        if (!prev || prev.streamId !== liveInfo.streamId) {
          // Nuevo stream detectado o recarga a mitad de stream: hidratar conteos previos de Supabase para no perder progreso
          const hydrated = await fetchStreamActivityMap(liveInfo.streamId);
          analyticsUserCountsRef.current = hydrated.map;
          analyticsDirtyUsersRef.current = new Set();
          activeLiveStreamRef.current = {
            isLive: true,
            streamId: liveInfo.streamId,
            title: liveInfo.title,
            gameName: liveInfo.gameName,
            startedAt: liveInfo.startedAt,
            viewerCount: liveInfo.viewerCount,
            peakViewers: liveInfo.viewerCount,
            viewerSamples: 1,
            viewerSum: liveInfo.viewerCount,
            totalMessages: hydrated.totalMessages || 0,
            endedAt: null
          };
          setLiveSessionStats({ messagesThisStream: hydrated.totalMessages || 0 });
          addBotLog(`🔴 [Analytics] Stream EN VIVO detectado: "${liveInfo.title}" (${liveInfo.gameName})`);
          await flushLiveAnalyticsToSupabase(true);
        } else {
          // Actualizar métricas del stream activo
          prev.title = liveInfo.title;
          prev.gameName = liveInfo.gameName;
          prev.viewerCount = liveInfo.viewerCount;
          prev.peakViewers = Math.max(prev.peakViewers || 0, liveInfo.viewerCount);
          prev.viewerSamples = (prev.viewerSamples || 0) + 1;
          prev.viewerSum = (prev.viewerSum || 0) + liveInfo.viewerCount;
        }
        setLiveStreamStatus({ ...activeLiveStreamRef.current });
      } else {
        if (activeLiveStreamRef.current && activeLiveStreamRef.current.isLive) {
          activeLiveStreamRef.current.endedAt = new Date().toISOString();
          await flushLiveAnalyticsToSupabase(true);
          addBotLog('⚫ [Analytics] Stream finalizado. Datos sincronizados a Supabase Analytics.');
          activeLiveStreamRef.current = null;
        }
        setLiveStreamStatus({ isLive: false });
      }
    };

    pollLiveStatus();
    const statusInterval = setInterval(pollLiveStatus, 60000);
    const syncInterval = setInterval(() => {
      if (activeLiveStreamRef.current?.isLive && analyticsDirtyUsersRef.current.size > 0) {
        flushLiveAnalyticsToSupabase(false);
      }
    }, 45000);

    return () => {
      clearInterval(statusInterval);
      clearInterval(syncInterval);
    };
  }, [flushLiveAnalyticsToSupabase]);

  // Al abrir la vista de canjes, verificar conexión y sincronizar de Twitch de inmediato
  useEffect(() => {
    if (view === 'view_twitch') {
      invalidateLibraryCache();
      fetchLibraryItems(true);
      connectTwitchEventSub();
      syncTwitchCustomRewards();
    }
  }, [view]);

  // Validar sesión y username al cargar
  useEffect(() => {
    const validateSession = async () => {
      if (isAuthenticated && sessionEmail) {
        const { data, error } = await supabase
          .from('whitelist')
          .select('*')
          .eq('email', sessionEmail)
          .maybeSingle();
        
        if (!error && data) {
          if (!data.approved) {
            handleLogout();
            return;
          }
          if (!data.username) setNeedsUsername(true);
          else setSessionUsername(data.username);
          
          // Asegurar permisos dobles activos para eviltokkii y pamache_
          const cleanEmail = (sessionEmail || '').toLowerCase();
          const cleanUser = (data.username || '').toLowerCase();
          const isEviltokkiiOrPamache = cleanEmail.includes('eviltokkii') || 
                                        cleanEmail === 'pamacheyt@gmail.com' || 
                                        cleanUser === 'eviltokkii' || 
                                        cleanUser === 'pamache_';

          if (isEviltokkiiOrPamache) {
            data.access_song_request = true;
            data.access_song_request_queue = true;
            if (supabase) {
              supabase.from('whitelist').update({
                access_song_request: true,
                access_song_request_queue: true
              }).eq('email', sessionEmail).then(() => {}).catch(() => {});
            }
          }

          setSessionPermissions(data);
          localStorage.setItem('builder_permissions', JSON.stringify(data));
        }
      }
    };
    validateSession();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setLoginError('');
    
    try {
      const emailClean = loginEmail.trim().toLowerCase();
      const { data, error } = await supabase
        .from('whitelist')
        .select('*')
        .eq('email', emailClean)
        .maybeSingle();
        
      if (error) {
        console.error("Database error during login:", error);
        setLoginError('Ocurrió un error al verificar tu acceso.');
        setIsSubmitting(false);
        return;
      }
      
      // If user is NOT in the whitelist, register them as pending approval
      if (!data) {
        const { error: insertError } = await supabase
          .from('whitelist')
          .insert([
            {
              email: emailClean,
              approved: false,
              access_news: false,
              access_events: false,
              access_giveaways: false,
              access_participations: false,
              access_twitch: false,
              access_most_streamed: false,
              access_scheduled_messages: false,
              access_song_request: false,
              access_song_request_queue: false,
              access_commands: false,
              access_reports: false,
              access_minigames: false,
              access_ruleta: false,
              access_twitch_giveaway: false,
              access_birthdays: false,
              access_bot_credentials: false,
              access_tts_voices: false
            }
          ]);
          
        if (insertError) {
          console.error("Error creating whitelist request:", insertError);
          setLoginError('No se pudo registrar tu solicitud de acceso.');
        } else {
          setLoginError('Tu correo ha sido registrado para aprobación. Por favor, espera a que el administrador apruebe tu acceso.');
        }
        setIsSubmitting(false);
        return;
      }
      
      // If they are in the whitelist but NOT approved
      if (!data.approved) {
        setLoginError('Tu cuenta está pendiente de aprobación por el administrador.');
        setIsSubmitting(false);
        return;
      }
      
      localStorage.setItem('builder_email', data.email);
      localStorage.setItem('builder_permissions', JSON.stringify(data));
      setSessionEmail(data.email);
      setSessionPermissions(data);
      
      if (!data.username) {
        setNeedsUsername(true);
      } else {
        localStorage.setItem('builder_session', 'true');
        localStorage.setItem('builder_username', data.username);
        setSessionUsername(data.username);
        setIsAuthenticated(true);
      }
    } catch (err) {
      console.error(err);
      setLoginError('Ocurrió un error al verificar tu acceso.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetUsername = async (e) => {
    e.preventDefault();
    if (!newUsername.trim()) return;
    setIsSubmitting(true);
    
    try {
      const { error } = await supabase
        .from('whitelist')
        .update({ username: newUsername.trim() })
        .eq('email', sessionEmail);
        
      if (error) throw error;
      
      localStorage.setItem('builder_session', 'true');
      localStorage.setItem('builder_username', newUsername.trim());
      setSessionUsername(newUsername.trim());
      setNeedsUsername(false);
      setIsAuthenticated(true);
    } catch (err) {
      console.error(err);
      alert("Error guardando el nombre de usuario.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('builder_session');
    localStorage.removeItem('builder_email');
    localStorage.removeItem('builder_username');
    localStorage.removeItem('builder_permissions');
    setIsAuthenticated(false);
    setSessionEmail('');
    setSessionUsername('');
    setSessionPermissions('*');
    setView('home');
  };

  useEffect(() => {
    if (view === 'create_content_item' || view === 'create' || view === 'view_sync_news' || view === 'view_twitch' || view === 'view_participations' || view === 'view_most_streamed') {
      fetchLibraryItems();
      if (view === 'view_most_streamed') fetchMostStreamed();
    }
  }, [view, tipoItem]);

  // Claves y TTL para Caché Local Inteligente (Ahorro de Egress de Supabase)
  const BUILDER_LIBRARY_CACHE_KEY = 'tokkii_builder_library_cache_v3';
  const BUILDER_LIBRARY_CACHE_TIME_KEY = 'tokkii_builder_library_cache_time_v3';
  const BUILDER_STREAMED_CACHE_KEY = 'tokkii_builder_streamed_cache_v1';
  const BUILDER_STREAMED_CACHE_TIME_KEY = 'tokkii_builder_streamed_cache_time_v1';
  const BUILDER_CACHE_TTL = 20 * 60 * 1000; // 20 minutos de caché local

  const invalidateLibraryCache = () => {
    try {
      localStorage.removeItem(BUILDER_LIBRARY_CACHE_KEY);
      localStorage.removeItem(BUILDER_LIBRARY_CACHE_TIME_KEY);
      console.log("🧹 [Builder Cache] Caché de librería invalidado");
    } catch (e) {
      console.warn("Error invalidando caché de librería:", e);
    }
  };

  const invalidateStreamedCache = () => {
    try {
      localStorage.removeItem(BUILDER_STREAMED_CACHE_KEY);
      localStorage.removeItem(BUILDER_STREAMED_CACHE_TIME_KEY);
      console.log("🧹 [Builder Cache] Caché de most_streamed invalidado");
    } catch (e) {
      console.warn("Error invalidando caché most_streamed:", e);
    }
  };

  const fetchLibraryItems = async (forceRefresh = false) => {
    // 1. Revisar caché local si no se fuerza la recarga
    if (!forceRefresh) {
      try {
        const cachedRaw = localStorage.getItem(BUILDER_LIBRARY_CACHE_KEY);
        const cachedTime = localStorage.getItem(BUILDER_LIBRARY_CACHE_TIME_KEY);
        const age = Date.now() - Number(cachedTime || 0);

        if (cachedRaw && age < BUILDER_CACHE_TTL) {
          const cached = JSON.parse(cachedRaw);
          if (cached.news && cached.content && cached.redemptions) {
            setSavedNews(cached.news);
            setLibraryItems(cached.content);
            const localStatus = getLocalStatusMap();
            const mergedRedemptions = cached.redemptions.map(r => ({
              ...r,
              status: r.status || localStatus[r.id] || 'pendiente'
            }));
            setTwitchList(deduplicateRedemptions(mergedRedemptions));
            setIsLoadingLibrary(false);
            console.log("⚡ [Builder Cache] Librería cargada desde localStorage (0 consumo Supabase)");
            return;
          }
        }
      } catch (e) {
        console.warn("Error leyendo caché de librería:", e);
      }
    }

    setIsLoadingLibrary(true);
    try {
      const [newsRes, contentRes, redemptionsRes] = await Promise.allSettled([
        supabase.from('news_articles').select('*').order('created_at', { ascending: false }),
        supabaseWeb.from('content_items').select('*').order('created_at', { ascending: false }),
        supabase.from('twitch_redemptions').select('*').order('created_at', { ascending: false })
      ]);

      const news = newsRes.status === 'fulfilled' ? newsRes.value?.data : null;
      const content = contentRes.status === 'fulfilled' ? contentRes.value?.data : null;
      const redemptions = redemptionsRes.status === 'fulfilled' ? redemptionsRes.value?.data : null;
      
      if (news) setSavedNews(news);
      if (content) setLibraryItems(content);
      if (redemptions) {
        const localStatus = getLocalStatusMap();
        const mergedRedemptions = redemptions.map(r => ({
          ...r,
          status: r.status || localStatus[r.id] || 'pendiente'
        }));
        setTwitchList(deduplicateRedemptions(mergedRedemptions));
      }

      // Guardar en caché local
      if (news || content || redemptions) {
        try {
          localStorage.setItem(BUILDER_LIBRARY_CACHE_KEY, JSON.stringify({
            news: news || [],
            content: content || [],
            redemptions: redemptions || []
          }));
          localStorage.setItem(BUILDER_LIBRARY_CACHE_TIME_KEY, String(Date.now()));
        } catch (e) {
          console.warn("Error guardando en caché de librería:", e);
        }
      }
    } catch (err) {
      console.error("Error fetching library:", err);
    } finally {
      setIsLoadingLibrary(false);
    }
  };

  const fetchMostStreamed = async (isSilent = false, forceRefresh = false) => {
    if (!forceRefresh) {
      try {
        const cachedRaw = localStorage.getItem(BUILDER_STREAMED_CACHE_KEY);
        const cachedTime = localStorage.getItem(BUILDER_STREAMED_CACHE_TIME_KEY);
        const age = Date.now() - Number(cachedTime || 0);

        if (cachedRaw && age < BUILDER_CACHE_TTL) {
          const cached = JSON.parse(cachedRaw);
          if (Array.isArray(cached)) {
            setMostStreamed(cached);
            if (!isSilent) setIsLoadingMostStreamed(false);
            console.log("⚡ [Builder Cache] Most Streamed cargado desde localStorage (0 consumo Supabase)");
            return;
          }
        }
      } catch (e) {
        console.warn("Error leyendo caché most_streamed:", e);
      }
    }

    if (!isSilent) setIsLoadingMostStreamed(true);
    try {
      const { data, error } = await supabase
        .from('most_streamed')
        .select('*')
        .order('order_index', { ascending: true });
      if (data) {
        setMostStreamed(data);
        try {
          localStorage.setItem(BUILDER_STREAMED_CACHE_KEY, JSON.stringify(data));
          localStorage.setItem(BUILDER_STREAMED_CACHE_TIME_KEY, String(Date.now()));
        } catch (e) {
          console.warn("Error guardando en caché most_streamed:", e);
        }
      }
    } catch (err) {
      console.error("Error fetching most streamed:", err);
    } finally {
      if (!isSilent) setIsLoadingMostStreamed(false);
    }
  };

  const handleMostStreamedChange = (id, field, value) => {
    setMostStreamed(prev => prev.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const handleUploadMostStreamedImage = async (itemId, file) => {
    if (!file) return;
    try {
      triggerToast("⏳ Subiendo imagen a Cloudflare R2...");
      
      // 1. Pedir presigned URL a la Edge Function
      const { data, error } = await supabase.functions.invoke('clever-api', {
        body: { fileName: file.name, fileType: file.type }
      });
      if (error || !data) throw new Error(error ? error.message : "Error contactando Edge Function");

      // 2. Subir físicamente a Cloudflare R2
      const uploadRes = await fetch(data.presignedUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type }
      });

      if (!uploadRes.ok) throw new Error("AWS Server Error: " + uploadRes.status);

      const localBlob = URL.createObjectURL(file);
      window.__R2_MOCK_CACHE__[data.finalPublicUrl] = localBlob;

      handleMostStreamedChange(itemId, 'image_url', data.finalPublicUrl);
      triggerToast("✅ ¡Imagen subida a Cloudflare R2 con éxito!");
    } catch (err) {
      console.error("Error uploading game image:", err);
      alert("No se pudo subir a Cloudflare R2: " + err.message);
    }
  };

  const handleDeleteMostStreamedItem = async (id, title) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar "${title || 'este juego'}" de la lista?`)) return;
    try {
      const { error } = await supabase
        .from('most_streamed')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setMostStreamed(prev => prev.filter(i => i.id !== id));
      invalidateStreamedCache();
      triggerToast("🗑️ Juego eliminado correctamente");
    } catch (err) {
      console.error("Error deleting game:", err);
      alert("Error al eliminar juego: " + err.message);
    }
  };

  const handleAddMostStreamedItem = async () => {
    try {
      const newOrder = mostStreamed.length + 1;
      const { data, error } = await supabase
        .from('most_streamed')
        .insert([{
          title: 'Nuevo Juego',
          image_url: '',
          description: '',
          order_index: newOrder
        }])
        .select()
        .single();

      if (error) throw error;

      invalidateStreamedCache();
      if (data) {
        setMostStreamed(prev => [...prev, data]);
      } else {
        fetchMostStreamed(false, true);
      }
      triggerToast("✨ Nueva casilla de juego añadida");
    } catch (err) {
      console.error("Error adding game:", err);
      alert("Error al añadir juego: " + err.message);
    }
  };

  const saveMostStreamedItem = async (item) => {
    setSubmittingId(item.id);
    try {
      const payload = { 
          id: item.id,
          title: item.title, 
          image_url: item.image_url || '',
          description: item.description !== undefined ? item.description : '',
          order_index: item.order_index
      };
      const { error } = await supabase
        .from('most_streamed')
        .upsert(payload);
      
      if (error) throw error;
      
      invalidateStreamedCache();
      triggerToast(`¡"${item.title}" actualizado correctamente!`);
      
      // Sincronización silenciosa en segundo plano
      await fetchMostStreamed(true, true);
      
    } catch (err) {
      console.error("Error al guardar juego:", err);
      alert("Error al persistir cambios: " + (err.message || "Error desconocido"));
    } finally {
      setSubmittingId(null);
    }
  };

  useEffect(() => {
    if (view === 'view_participations') {
      fetchParticipationsAndEvents();
    } else if (view === 'view_reports') {
      fetchUserReports();
    } else if (view === 'view_minijuegos') {
      fetchMinigamesFromSupabase();
    } else if (view === 'view_most_streamed') {
      fetchMostStreamed();
    }
  }, [view]);

  const fetchParticipationsAndEvents = async () => {
    setIsLoadingParticipations(true);
    
    // 1. Cargar la lista de eventos
    const { data: eventsData, error: eventsError } = await supabaseWeb
      .from('content_items')
      .select('id, titulo, tipo, estado, created_at')
      .order('created_at', { ascending: false });

    // 2. Cargar la lista de participaciones
    const { data: partData, error: partError } = await supabaseWeb
      .from('participations')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (eventsError || partError) {
      console.error("Error fetching data:", eventsError || partError);
      alert("Hubo un error cargando los datos de Supabase. Revisa la consola.");
    } else {
      if (eventsData) setEventsList(eventsData);
      if (partData) setParticipations(partData);
    }
    setIsLoadingParticipations(false);
  };

  const handleDeleteParticipation = async (id, nombre) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar permanentemente a "${nombre}" de este evento? Esta acción no se puede deshacer.`)) {
      const { error } = await supabaseWeb.from('participations').delete().eq('id', id);
      if (!error) {
        setParticipations(prev => prev.filter(p => p.id !== id));
        alert('Participante eliminado con éxito.');
      } else {
        alert("Error al eliminar al participante: " + error.message);
      }
    }
  };

  const selectedEvent = eventsList.find(e => e.id === selectedEventId);
  const selectedParticipations = selectedEventId ? participations.filter(p => p.item_id === selectedEventId || p.item_titulo === (selectedEvent?.titulo || '')) : [];

  const handleMainChange = (e) => {
    const { name, value } = e.target;
    setNewsData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = async (e, typeContext = 'evento', blockId = null) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploadingImage(true);
    console.log(`Iniciando subida real de ${file.name} a R2 vía Edge Function...`);

    try {
      const { data, error } = await supabase.functions.invoke('clever-api', {
        body: { fileName: file.name, fileType: file.type }
      });

      if (error || !data) throw new Error(error ? error.message : "Error generando presigned URL localmente");

      const uploadRes = await fetch(data.presignedUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type }
      });

      if (!uploadRes.ok) throw new Error("Mala conexion con R2 BUCKET: " + uploadRes.statusText);

      const finalUrl = data.finalPublicUrl;
      
      // Inyectar previsualizador híbrido
      window.__R2_MOCK_CACHE__[finalUrl] = URL.createObjectURL(file);

      if (typeContext === 'evento' || typeContext === 'sorteo') {
        setItemData(prev => ({ ...prev, imagen: finalUrl }));
        triggerToast("✅ Imagen subida a Cloudflare R2 con éxito.", "center");
      } else if (typeContext === 'noticia_header') {
        setNewsData(prev => ({ ...prev, header_image_url: finalUrl }));
      } else if (typeContext === 'noticia_block' && blockId) {
        updateContentBlock(blockId, finalUrl);
      }
    } catch (err) {
      console.error(err);
      alert("Error subiendo al R2 Final: " + err.message);
    }
    
    setIsUploadingImage(false);
  };

  const handleItemChange = (e) => {
    const { name, value } = e.target;
    setItemData(prev => ({ ...prev, [name]: value }));
  };

  const addNorma = () => {
    if (newNorma.trim()) {
      setItemData(prev => ({ ...prev, normas: [...prev.normas, newNorma.trim()] }));
      setNewNorma('');
    }
  };

  const removeNorma = (index) => {
    setItemData(prev => ({
      ...prev,
      normas: prev.normas.filter((_, i) => i !== index)
    }));
  };

  const resetItemForm = (tipo) => {
    setEditingItemId(null);
    setTipoItem(tipo);
    setNewNorma('');
    setItemData({ 
      titulo: '', 
      descripcion: '', 
      detalles: '', 
      fecha: '', 
      imagen: '', 
      estado: 'proximo', 
      premios: '', 
      normas: [],
      requiere_participacion: true,
      fecha_fin: ''
    });
  };

  const handleEditItem = async (id, itemTypeHint = null) => {
    if (view === 'create' || itemTypeHint === 'noticia') {
      const { data: newsItem, error } = await supabase.from('news_articles').select('*').eq('id', id).single();
      if (error) {
        alert("Error cargando la noticia: " + error.message);
        return;
      }
      
      setEditingItemId(id);
      setNewsData({
        title: newsItem.title || '',
        subtitle: newsItem.subtitle || '',
        header_image_url: newsItem.header_image || '',
        content: (newsItem.content_blocks || []).map(block => ({
          id: crypto.randomUUID(),
          type: block.type,
          value: block.type === 'text' ? (block.content || '') : (block.url || '')
        }))
      });
      setView('create');
      return;
    }

    const { data: itemData, error } = await supabaseWeb.from('content_items').select('*').eq('id', id).single();
    if (error) {
      alert("Error cargando la información de Supabase: " + error.message);
      return;
    }
    
    setEditingItemId(id);
    setTipoItem(itemData.tipo || 'evento');
    setItemData({
      titulo: itemData.titulo || '',
      descripcion: itemData.descripcion || '',
      detalles: itemData.detalles || '',
      fecha: itemData.fecha || '',
      imagen: itemData.imagen || '',
      estado: itemData.estado || 'proximo',
      premios: itemData.premios || '',
      normas: itemData.normas || [],
      requiere_participacion: itemData.requiere_participacion !== false,
      fecha_fin: itemData.fecha_fin ? itemData.fecha_fin.substring(0, 16) : ''
    });
    setNewNorma('');
    setView('create_content_item');
  };

  const addContentBlock = (type) => {
    setNewsData(prev => ({
      ...prev,
      content: [...prev.content, { id: crypto.randomUUID(), type, value: '' }]
    }));
  };

  const updateContentBlock = (id, newValue) => {
    setNewsData(prev => ({
      ...prev,
      content: prev.content.map(block => 
        block.id === id ? { ...block, value: newValue } : block
      )
    }));
  };

  const removeContentBlock = (id) => {
    setNewsData(prev => ({
      ...prev,
      content: prev.content.filter(block => block.id !== id)
    }));
  };

    const handleDeleteNewsByMonth = (monthLabel, itemsToDelete) => {
    if (!itemsToDelete || itemsToDelete.length === 0) return;
    const count = itemsToDelete.length;
    const ids = itemsToDelete.map(item => item.id);

    showConfirm(
      `¿Seguro que deseas eliminar permanentemente TODAS las ${count} noticias de ${monthLabel}? Esta acción las borrará de Supabase y del Builder.`,
      async () => {
        const { error } = await supabase.from('news_articles').delete().in('id', ids);
        if (!error) {
          setSavedNews(prev => prev.filter(item => !ids.includes(item.id)));
          invalidateLibraryCache();
          setNewsMonthFilter('all');
          if (editingItemId && ids.includes(editingItemId)) {
            setEditingItemId(null);
            setNewsData({ title: '', subtitle: '', header_image_url: '', content: [] });
          }
          triggerToast(`✅ Se han eliminado ${count} noticias de ${monthLabel}.`);
        } else {
          alert("Error al eliminar noticias del mes: " + error.message);
        }
        closeConfirm();
      }
    );
  };

  const handleDeleteItem = (id) => {
    const msg = view === 'create' 
      ? "¿Seguro que deseas eliminar esta noticia permanentemente de Supabase?" 
      : "¿Seguro que deseas eliminar este registro permanentemente de Supabase?";
      
    showConfirm(msg, async () => {
      if (view === 'create') {
        const { error } = await supabase.from('news_articles').delete().eq('id', id);
        if (!error) {
          setSavedNews(prev => prev.filter(item => item.id !== id));
          invalidateLibraryCache();
          triggerToast("Noticia eliminada correctamente.");
        } else {
          alert("Error al eliminar noticia: " + error.message);
        }
      } else {
        const { error } = await supabaseWeb.from('content_items').delete().eq('id', id);
        if (!error) {
          setLibraryItems(prev => prev.filter(item => item.id !== id));
          invalidateLibraryCache();
          triggerToast("Registro eliminado correctamente.");
        } else {
          alert("Error al eliminar: " + error.message);
        }
      }
      closeConfirm();
    });
  };

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const payload = {
      tipo: tipoItem,
      titulo: itemData.titulo,
      slug: itemData.titulo.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
      descripcion: itemData.descripcion,
      detalles: itemData.detalles,
      fecha: itemData.fecha,
      imagen: itemData.imagen,
      estado: itemData.estado,
      premios: itemData.premios,
      normas: itemData.normas,
      requiere_participacion: itemData.requiere_participacion,
      fecha_fin: itemData.fecha_fin ? new Date(itemData.fecha_fin).toISOString() : null
    };

    if (editingItemId) {
      console.log(`Actualizando ${tipoItem} en Supabase en tiempo real...`);
      const { error } = await supabaseWeb
        .from('content_items')
        .update(payload)
        .eq('id', editingItemId);

      if (error) {
        console.error("Error actualizando en Supabase:", error);
        alert(`Error al guardar cambios: ${error.message}`);
        setIsSubmitting(false);
        return;
      }
      triggerToast(`¡${tipoItem === 'evento' ? 'Evento' : 'Sorteo'} actualizado exitosamente!`, 'center');
    } else {
      console.log(`Guardando nuevo ${tipoItem} en Supabase...`);
      const { error } = await supabaseWeb
        .from('content_items')
        .insert([payload]);

      if (error) {
        console.error("Error insertando en Supabase:", error);
        alert(`Error al guardar en base de datos: ${error.message}`);
        setIsSubmitting(false);
        return;
      }
      triggerToast(`¡${tipoItem === 'evento' ? 'Evento' : 'Sorteo'} generado exitosamente!`, 'center');
      resetItemForm(tipoItem);
    }

    // Invalida caché y refresca datos frescos
    invalidateLibraryCache();
    fetchLibraryItems(true);
    setIsSubmitting(false);
    
    // Permanece en la vista actual para fluidez
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const payload = {
      title: newsData.title,
      author: sessionUsername,
      slug: newsData.title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
      subtitle: newsData.subtitle || null,
      header_image: newsData.header_image_url,
      content_blocks: newsData.content.map(block => {
        if (block.type === 'text') {
           return { type: 'text', content: block.value };
        } else {
           return { type: 'image', url: block.value };
        }
      })
    };

    if (editingItemId) {
      const { error } = await supabase.from('news_articles').update(payload).eq('id', editingItemId);
      if (error) {
        console.error("Error actualizando en Supabase:", error);
        alert("Hubo un error guardando cambios: " + error.message);
        setIsSubmitting(false);
        return;
      }
      triggerToast('¡Noticia actualizada exitosamente!', 'center');
    } else {
      const { error } = await supabase.from('news_articles').insert([payload]);
      if (error) {
        console.error("Error al publicar en Supabase:", error);
        alert("Hubo un error guardando la noticia: " + error.message);
        setIsSubmitting(false);
        return;
      }
      triggerToast('¡Noticia publicada exitosamente!', 'center');
      setNewsData({ title: '', subtitle: '', header_image_url: '', content: [] });
    }

    invalidateLibraryCache();
    fetchLibraryItems(true); // Refrescar librería fresca
    setIsSubmitting(false);
    
    // Reset Form & stay in current view for fluidity
    setEditingItemId(null);
    setNewsData({ title: '', subtitle: '', header_image_url: '', content: [] });
  };

    const params = new URLSearchParams(window.location.search);
    const isOverlay = params.get('overlay') === 'true';

    if ((!isAuthenticated || needsUsername) && !isOverlay) {
    return (
      <div className="login-view">
        <div className="login-card animate-slide-down">
          {needsUsername ? (
            <>
              <div className="login-logo">
                <Users size={32} />
              </div>
              <h1 className="login-title">¡Bienvenido!</h1>
              <p className="login-subtitle">Parece que es tu primera vez aquí. Elige un nombre de usuario que aparecerá como autor en tus noticias.</p>
              
              <form onSubmit={handleSetUsername}>
                <div className="form-group">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Tu nombre de usuario o nick"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    required 
                    style={{ textAlign: 'center', marginBottom: '1rem' }}
                  />
                </div>
                <button 
                  type="submit" 
                  className="btn-submit" 
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Guardando...' : 'Comenzar a Crear'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="login-logo">
                <Lock size={32} />
              </div>
              <h1 className="login-title">Builder Tokkii</h1>
              <p className="login-subtitle">Ingresa tu correo autorizado para acceder al panel de control.</p>
              
              <form onSubmit={handleLogin}>
                {loginError && (
                  <div className="error-message">
                    <AlertCircle size={18} />
                    {loginError}
                  </div>
                )}
                <div className="form-group">
                  <input 
                    type="email" 
                    className="form-control" 
                    placeholder="correo@ejemplo.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required 
                    style={{ textAlign: 'center', marginBottom: '1rem' }}
                  />
                </div>
                <button 
                  type="submit" 
                  className="btn-submit" 
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Verificando...' : 'Entrar al Builder'}
                </button>
              </form>
            </>
          )}
          
          <p style={{ marginTop: '2rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Si no tienes acceso, contacta con el administrador.
          </p>
        </div>
      </div>
    );
  }

  // Handle Overlay Route
  const params2 = new URLSearchParams(window.location.search);
  const isOverlay2 = params2.get('overlay') === 'true';

  if (isOverlay2) {
    return <SongRequestOverlay currentSong={currentSong} volume={playerVolume} onEnded={playNextSong} />;
  }

  return (
    <div className="app-layout">
      {view === 'create' && <CloudflareImageGenerator />}
      
      {toast.show && (
        <div 
          className={toast.type === 'center' ? 'animate-modal-center' : 'animate-slide-up-fade'}
          style={toast.type === 'center' ? {
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'var(--bg-card)',
            border: '2px solid var(--primary)',
            color: 'var(--text-main)',
            padding: '2.5rem 4rem',
            borderRadius: '24px',
            fontSize: '1.3rem',
            fontWeight: '700',
            boxShadow: '0 20px 80px rgba(0,0,0,0.9), 0 0 30px rgba(168, 85, 247, 0.3)',
            zIndex: 6000,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px',
            textAlign: 'center',
            width: '90%',
            maxWidth: '500px'
          } : {
            position: 'fixed',
            bottom: '30px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--bg-card)',
            border: '1px solid var(--primary)',
            color: 'var(--text-main)',
            padding: '12px 24px',
            borderRadius: '50px',
            fontSize: '0.9rem',
            fontWeight: '600',
            boxShadow: '0 10px 30px rgba(236, 72, 153, 0.3)',
            zIndex: 3000,
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          {toast.type === 'center' && (
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(168, 85, 247, 0.1)', color: '#A855F7', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '5px' }}>
               <Save size={36} />
            </div>
          )}
          {toast.type !== 'center' && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 10px var(--primary)' }}></div>}
          {toast.message}
        </div>
      )}

      {editingMinigameItem && (
        <div 
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(2, 6, 23, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 4000
          }}
        >
          <div 
            className="login-card animate-modal-in" 
            style={{ 
              width: '100%', 
              maxWidth: '600px', 
              padding: '2.5rem', 
              border: '1px solid rgba(168, 85, 247, 0.3)',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              margin: '0 20px',
              textAlign: 'left',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Gamepad2 size={24} color="var(--primary)" />
              Editar Item #{editingMinigameItem.index + 1} ({activeMinigameTab.toUpperCase()})
            </h2>
            
            {(activeMinigameTab === 'overwatch' || activeMinigameTab === 'games' || activeMinigameTab === 'disney' || activeMinigameTab === 'covers') && (
              <>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Texto de la Pregunta</label>
                  <textarea 
                    className="form-control" 
                    rows={2}
                    value={editingMinigameItem.data.text}
                    onChange={(e) => {
                      const copy = { ...editingMinigameItem };
                      copy.data.text = e.target.value;
                      setEditingMinigameItem(copy);
                    }}
                    style={{ resize: 'vertical' }}
                  />
                </div>
                {activeMinigameTab === 'pokemon' && (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">URL de la Imagen (Artwork del Pokémon)</label>
                <input 
                  type="text" 
                  className="form-control"
                  value={editingMinigameItem.data.pokemonImage}
                  onChange={(e) => {
                    const copy = { ...editingMinigameItem };
                    copy.data.pokemonImage = e.target.value;
                    setEditingMinigameItem(copy);
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
                  <img 
                    src={editingMinigameItem.data.pokemonImage} 
                    alt="Preview Pokémon" 
                    style={{ height: '80px', objectFit: 'contain', background: 'rgba(0,0,0,0.1)', padding: '4px', borderRadius: '6px' }}
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/150?text=No+Image'; }}
                  />
                </div>
              </div>
            )}

            {(activeMinigameTab === 'disney' || activeMinigameTab === 'covers') && (
                  <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                    <label className="form-label">URL de la Imagen</label>
                    <input 
                      type="text" 
                      className="form-control"
                      value={editingMinigameItem.data.image}
                      onChange={(e) => {
                        const copy = { ...editingMinigameItem };
                        copy.data.image = e.target.value;
                        setEditingMinigameItem(copy);
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
                      <img 
                        src={editingMinigameItem.data.image} 
                        alt="Preview" 
                        style={{ height: '80px', objectFit: 'contain', background: 'rgba(0,0,0,0.1)', padding: '4px', borderRadius: '6px' }}
                        onError={(e) => { e.target.onerror = null; e.target.src = activeMinigameTab === 'disney' ? 'https://raw.githubusercontent.com/WebTokkii/tokkii-web/main/public/Imagenes/default_character.png' : 'https://raw.githubusercontent.com/WebTokkii/tokkii-web/main/public/Imagenes/default_perk.png'; }}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {activeMinigameTab === 'dbd' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                  <img 
                    src={getDbdPerkImageUrl(editingMinigameItem.data.image)} 
                    alt={editingMinigameItem.data.name} 
                    style={{ width: '80px', height: '80px', objectFit: 'contain', background: 'rgba(0,0,0,0.2)', padding: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}
                    onError={(e) => handlePerkImageError(e, editingMinigameItem.data.image)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Nombre del Perk</label>
                  <input 
                    type="text" 
                    className="form-control"
                    value={editingMinigameItem.data.name}
                    onChange={(e) => {
                      const copy = { ...editingMinigameItem };
                      copy.data.name = e.target.value;
                      setEditingMinigameItem(copy);
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Ruta de la Imagen Local</label>
                  <input 
                    type="text" 
                    className="form-control"
                    value={editingMinigameItem.data.image}
                    onChange={(e) => {
                      const copy = { ...editingMinigameItem };
                      copy.data.image = e.target.value;
                      setEditingMinigameItem(copy);
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Rol</label>
                  <select 
                    className="form-control"
                    value={editingMinigameItem.data.role}
                    onChange={(e) => {
                      const copy = { ...editingMinigameItem };
                      copy.data.role = e.target.value;
                      setEditingMinigameItem(copy);
                    }}
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', padding: '10px' }}
                  >
                    <option value="survivor">Survivor</option>
                    <option value="killer">Killer</option>
                  </select>
                </div>
              </>
            )}

            {activeMinigameTab === 'flags' && (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Código de Bandera (Minúsculas, ej: es, ar, mx)</label>
                <input 
                  type="text" 
                  className="form-control"
                  value={editingMinigameItem.data.flagCode}
                  onChange={(e) => {
                    const copy = { ...editingMinigameItem };
                    copy.data.flagCode = e.target.value;
                    setEditingMinigameItem(copy);
                  }}
                />
              </div>
            )}

            {activeMinigameTab === 'scramble' && (
              <>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Palabra Correcta (Mayúsculas)</label>
                  <input 
                    type="text" 
                    className="form-control"
                    value={editingMinigameItem.data.scrambleWord}
                    onChange={(e) => {
                      const copy = { ...editingMinigameItem };
                      copy.data.scrambleWord = e.target.value.toUpperCase();
                      setEditingMinigameItem(copy);
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Pista</label>
                  <input 
                    type="text" 
                    className="form-control"
                    value={editingMinigameItem.data.scrambleHint}
                    onChange={(e) => {
                      const copy = { ...editingMinigameItem };
                      copy.data.scrambleHint = e.target.value;
                      setEditingMinigameItem(copy);
                    }}
                  />
                </div>
              </>
            )}

            {activeMinigameTab === 'music' && (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">ID de Video de YouTube (11 caracteres)</label>
                <input 
                  type="text" 
                  className="form-control"
                  value={editingMinigameItem.data.youtubeId}
                  onChange={(e) => {
                    const copy = { ...editingMinigameItem };
                    copy.data.youtubeId = e.target.value;
                    setEditingMinigameItem(copy);
                  }}
                />
              </div>
            )}

            {editingMinigameItem.data.options && editingMinigameItem.data.options.length > 0 && (
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Opciones de Respuesta</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                  {editingMinigameItem.data.options.map((opt, oIdx) => (
                    <div key={oIdx} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input 
                        type="radio" 
                        name="minigame-correct-answer"
                        checked={editingMinigameItem.data.answerIndex === oIdx}
                        onChange={() => {
                          const copy = { ...editingMinigameItem };
                          copy.data.answerIndex = oIdx;
                          setEditingMinigameItem(copy);
                        }}
                        style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#4ADE80' }}
                        title="Marcar como respuesta correcta"
                      />
                      <input 
                        type="text" 
                        className="form-control"
                        value={opt}
                        onChange={(e) => {
                          const copy = { ...editingMinigameItem };
                          copy.data.options[oIdx] = e.target.value;
                          setEditingMinigameItem(copy);
                        }}
                        style={{ flex: 1, padding: '8px' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px', marginTop: '2rem' }}>
              <button 
                className="btn-submit" 
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-main)', flex: 1 }}
                onClick={() => setEditingMinigameItem(null)}
                disabled={isSavingMinigame}
              >
                Cancelar
              </button>
              <button 
                className="btn-submit" 
                style={{ background: 'var(--primary)', color: 'white', flex: 1 }}
                onClick={() => {
                  const items = [...minigamesData[activeMinigameTab]];
                  items[editingMinigameItem.index] = editingMinigameItem.data;
                  saveMinigameToSupabase(activeMinigameTab, items);
                }}
                disabled={isSavingMinigame}
              >
                {isSavingMinigame ? 'Guardando...' : 'Guardar en Supabase'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmModal.show && (
        <div 
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(2, 6, 23, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 4000
          }}
        >
          <div 
            className="login-card animate-modal-in" 
            style={{ 
              width: '100%', 
              maxWidth: '400px', 
              padding: '2rem', 
              textAlign: 'center',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              margin: '0 20px'
            }}
          >
            <div className="login-logo" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', marginBottom: '1.5rem' }}>
              <Trash2 size={32} />
            </div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: 'var(--text-main)' }}>¿Estás seguro?</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', lineHeight: '1.6' }}>
              {confirmModal.message}
            </p>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                className="btn-submit" 
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-main)' }}
                onClick={closeConfirm}
              >
                Cancelar
              </button>
              <button 
                className="btn-submit" 
                style={{ background: '#ef4444', color: 'white' }}
                onClick={confirmModal.onConfirm}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {editingMsg && (
        <div 
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(2, 6, 23, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 4000
          }}
        >
          <div 
            className="login-card animate-modal-in" 
            style={{ 
              width: '100%', 
              maxWidth: '500px', 
              padding: '2rem', 
              border: '1px solid rgba(168, 85, 247, 0.3)',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              margin: '0 20px',
              textAlign: 'left'
            }}
          >
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <MessageSquare size={24} color="var(--primary)" />
              {editingMsg.id === 'new' ? 'Nuevo Mensaje Programado' : 'Editar Mensaje Programado'}
            </h2>
            
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Texto del Mensaje</label>
              <textarea 
                className="form-control" 
                rows={3}
                placeholder="Escribe el contenido del mensaje automático..."
                value={editingMsgText}
                onChange={(e) => setEditingMsgText(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Intervalo (Minutos)</label>
              <input 
                type="number" 
                min="1"
                className="form-control"
                value={editingMsgInterval}
                onChange={(e) => setEditingMsgInterval(Math.max(1, parseInt(e.target.value, 10)))}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Mínimo de mensajes de chat (otros usuarios)</label>
              <input 
                type="number" 
                min="0"
                className="form-control"
                value={editingMsgMinChat}
                onChange={(e) => setEditingMsgMinChat(Math.max(0, parseInt(e.target.value, 10)))}
              />
              <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                El mensaje se enviará si se ha alcanzado el tiempo programado Y además se han recibido esta cantidad de mensajes de chat de otros usuarios desde el envío anterior.
              </small>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '2rem' }}>
              <button 
                className="btn-submit" 
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-main)', flex: 1 }}
                onClick={() => setEditingMsg(null)}
              >
                Cancelar
              </button>
              {editingMsg.id !== 'new' && (
                <button 
                  className="btn-submit" 
                  style={{ background: '#ef4444', color: 'white', flex: 1 }}
                  onClick={() => {
                    setScheduledMessages(scheduledMessages.filter(m => m.id !== editingMsg.id));
                    setEditingMsg(null);
                  }}
                >
                  Eliminar
                </button>
              )}
              <button 
                className="btn-submit" 
                style={{ background: 'var(--primary)', color: 'white', flex: 1 }}
                onClick={() => {
                  if (editingMsgText.trim()) {
                    if (editingMsg.id === 'new') {
                      setScheduledMessages([
                        ...scheduledMessages,
                        {
                          id: Date.now(),
                          text: editingMsgText.trim(),
                          intervalMs: editingMsgInterval * 60000,
                          minChatMessages: editingMsgMinChat,
                          active: true
                        }
                      ]);
                    } else {
                      setScheduledMessages(scheduledMessages.map(m => 
                        m.id === editingMsg.id 
                          ? { ...m, text: editingMsgText.trim(), intervalMs: editingMsgInterval * 60000, minChatMessages: editingMsgMinChat } 
                          : m
                      ));
                    }
                    setEditingMsg(null);
                  }
                }}
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {showInstantModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(2, 6, 23, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 4000
          }}
        >
          <div 
            className="login-card animate-modal-in" 
            style={{ 
              width: '100%', 
              maxWidth: '500px', 
              padding: '2rem', 
              border: '1px solid rgba(168, 85, 247, 0.3)',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              margin: '0 20px',
              textAlign: 'left'
            }}
          >
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Send size={24} color="var(--primary)" />
              Enviar mensaje ahora
            </h2>
            
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">Contenido del Mensaje</label>
              <textarea 
                className="form-control" 
                rows={4}
                placeholder="Escribe el mensaje que se enviará instantáneamente al chat..."
                value={instantMessage}
                onChange={(e) => setInstantMessage(e.target.value)}
                style={{ resize: 'vertical' }}
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '2rem' }}>
              <button 
                className="btn-submit" 
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-main)', flex: 1 }}
                onClick={() => {
                  setShowInstantModal(false);
                  setInstantMessage('');
                }}
              >
                Cancelar
              </button>
              <button 
                className="btn-submit" 
                style={{ background: 'var(--primary)', color: 'white', flex: 1 }}
                onClick={() => {
                  if (instantMessage.trim()) {
                    enviarMensajeTwitch(instantMessage);
                    setShowInstantModal(false);
                    setInstantMessage('');
                  }
                }}
              >
                Enviar Mensaje
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR ZONE */}
      {view === 'view_ruleta' ? (
        <aside className="sidebar animate-slide-down">
          <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Disc size={24} color="var(--primary)" />
              <h2 style={{ whiteSpace: 'nowrap', fontSize: '1.1rem', margin: 0 }}>Ruleta de Sorteos</h2>
            </div>
          </div>
          <div className="sidebar-content" style={{ padding: 0 }}>
            <RuletaSidebar
              participants={ruletaParticipants}
              setParticipants={setRuletaParticipants}
              inputValue={ruletaInputValue}
              setInputValue={setRuletaInputValue}
              addParticipant={handleAddRuletaParticipant}
              removeParticipant={handleRemoveRuletaParticipant}
              clearParticipants={handleClearRuletaParticipants}
              editingIndex={ruletaEditingIndex}
              setEditingIndex={setRuletaEditingIndex}
            />
          </div>
        </aside>
      ) : view === 'view_twitch_giveaway' ? (
        <aside className="sidebar animate-slide-down">
          <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Gift size={24} color="#3B82F6" />
              <h2 style={{ 
                whiteSpace: 'nowrap', 
                fontSize: '1.1rem', 
                margin: 0,
                color: '#3B82F6',
                background: 'none',
                WebkitTextFillColor: '#3B82F6',
                WebkitBackgroundClip: 'initial',
                textShadow: '0 0 12px rgba(59, 130, 246, 0.6)'
              }}>
                Sorteo en Vivo
              </h2>
            </div>
          </div>
          <div className="sidebar-content" style={{ padding: 0 }}>
            <TwitchGiveawaySidebar
              keyword={twitchGiveawayKeyword}
              setKeyword={setTwitchGiveawayKeyword}
              isStarted={twitchGiveawayIsStarted}
              handleStart={handleStartTwitchGiveaway}
              handleStop={handleStopTwitchGiveaway}
              handleClear={handleClearTwitchGiveaway}
              handleDraw={handleDrawTwitchGiveaway}
              participants={twitchGiveawayParticipants}
              winner={twitchGiveawayWinner}
              subMultiplierActive={giveawaySubMultiplier}
              setSubMultiplierActive={setGiveawaySubMultiplier}
              subsOnly={giveawaySubsOnly}
              setSubsOnly={setGiveawaySubsOnly}
              allowMods={giveawayAllowMods}
              setAllowMods={setGiveawayAllowMods}
              allowVips={giveawayAllowVips}
              setAllowVips={setGiveawayAllowVips}
            />
          </div>
        </aside>
      ) : ['create', 'create_content_item', 'view_participations', 'view_twitch'].includes(view) && (() => {
        const dynamicRewards = [...new Set([
          ...DEFAULT_TWITCH_REWARDS,
          ...configuredRewards
        ])];
        const activeList = view === 'view_participations' ? eventsList : 
                           view === 'view_twitch' ? dynamicRewards.map(name => ({ id: name, titulo: name, tipo: 'Canje Twitch', created_at: new Date() })) :
                           view === 'create' ? savedNews : 
                           view === 'view_scheduled_messages' ? scheduledMessages :
                           view === 'view_commands' ? chatCommands :
                           libraryItems.filter(item => {
                             if (view === 'create_content_item') return true;
                             const type = (item.tipo || '').toLowerCase().trim();
                             const currentType = (tipoItem || '').toLowerCase().trim();
                             if (currentType === 'sorteo') return type === 'sorteo';
                             if (currentType === 'evento') return type === 'evento';
                             return true;
                           });

        const iconName = view === 'view_participations' ? <Users size={24} color="var(--primary)" /> :
                         view === 'view_twitch' ? <LayoutTemplate size={24} color="var(--primary)" /> :
                         view === 'create' ? <Newspaper size={24} color="var(--primary)" /> : 
                         view === 'view_scheduled_messages' ? <MessageSquare size={24} color="var(--primary)" /> :
                         view === 'view_commands' ? <Settings size={24} color="var(--primary)" /> :
                         view === 'create_content_item' ? <LayoutTemplate size={24} color="var(--primary)" /> :
                         tipoItem === 'sorteo' ? <Gift size={24} color="var(--primary)" /> : 
                         <Calendar size={24} color="var(--primary)" />;

        const titleText = view === 'view_participations' ? 'Librería de Eventos' :
                          view === 'view_twitch' ? 'Canjes por Tipo' :
                          view === 'create' ? 'Noticias' : 
                          view === 'view_scheduled_messages' ? 'Mensajes Programados' :
                          view === 'view_commands' ? 'Comandos Creados' :
                          view === 'create_content_item' ? 'Sorteos y Eventos' :
                          tipoItem === 'sorteo' ? 'Sorteos' : 'Eventos';

        return (
          <aside className="sidebar animate-slide-down">
            <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {iconName}
                <h2 style={{ whiteSpace: 'nowrap', fontSize: '1.1rem', margin: 0 }}>{titleText} ({(activeList || []).length})</h2>
              </div>
              {view !== 'view_participations' && view !== 'view_twitch' && (
                <button 
                  className="btn-add" 
                  title={view === 'view_scheduled_messages' ? "Crear nuevo mensaje" : view === 'view_commands' ? "Crear nuevo comando" : `Crear nuevo ${tipoItem}`}
                  onClick={() => {
                    setEditingItemId(null);
                    if (view === 'create') {
                      setNewsData({ title: '', subtitle: '', header_image_url: '', content: [] });
                    } else if (view === 'view_scheduled_messages') {
                      setEditingMsg({ id: 'new', text: '', intervalMs: 300000, active: false, minChatMessages: 20 });
                      setEditingMsgText('');
                      setEditingMsgInterval(5);
                      setEditingMsgMinChat(20);
                    } else if (view === 'view_commands') {
                      setCmdFormName('');
                      setCmdFormDesc('');
                      setCmdFormType('versus');
                      setCmdFormResponses(['']);
                    } else {
                      resetItemForm(tipoItem);
                    }
                  }}
                  style={{ width: '30px', height: '30px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Plus size={18} />
                </button>
              )}
            </div>
            <div className="sidebar-content">
              {isLoadingLibrary && (activeList || []).length === 0 ? (
                <div className="empty-sidebar" style={{ opacity: 0.6, transition: 'opacity 0.2s' }}>
                  <div style={{ marginBottom: '10px' }}><LayoutTemplate size={40} /></div>
                  Cargando librería en vivo...
                </div>
              ) : (activeList || []).length === 0 ? (
                <div className="empty-sidebar">
                  <div style={{ opacity: 0.5 }}><LayoutTemplate size={40} /></div>
                  Aún no hay registros de {titleText.toLowerCase()}.
                </div>
              ) : (
                (activeList || []).map(item => {
                  const isActive = selectedEventId === item.id || 
                                   selectedRewardName === item.id;

                  return (
                    <div 
                      key={item.id} 
                      className={`news-item animate-slide-down ${isActive ? 'active' : ''}`} 
                      style={{ 
                        cursor: 'pointer',
                        borderLeft: isActive ? '4px solid var(--primary)' : 'none',
                        backgroundColor: isActive ? 'var(--bg-card-hover)' : 'var(--bg-card)'
                      }} 
                      onClick={() => { 
                        if (view === 'view_participations') {
                          setSelectedEventId(item.id);
                        } else if (view === 'view_twitch') {
                          setSelectedRewardName(item.id);
                        } else {
                          handleEditItem(item.id);
                        }
                      }}
                    >
                      {view !== 'view_participations' && view !== 'view_twitch' && (
                        <button 
                          className="btn-delete-news" 
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            handleDeleteItem(item.id);
                          }}
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      <div className="news-item-title" style={{ paddingRight: '20px' }}>
                        {item.titulo || item.title || item.text || item.command_name}
                      </div>
                      <div className="news-item-date" style={{ textTransform: 'capitalize', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div>
                          {view === 'view_twitch' ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#A855F7', fontWeight: 600 }}>
                              <Gift size={12} /> {(twitchList || []).filter(t => normalizeRewardName(t.reward_name) === normalizeRewardName(item.id)).length} reclamos
                            </span>
                          ) : (item.tipo || 'Objeto')} 
                           {view !== 'view_twitch' && ` • ${new Date(item.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric'})}`}
                        </div>
                        {(view === 'create_content_item' || view === 'view_participations') && item.tipo && (
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '2px' }}>
                            <span style={{
                              padding: '1px 6px',
                              borderRadius: '4px',
                              fontSize: '0.7rem',
                              fontWeight: 'bold',
                              textTransform: 'uppercase',
                              backgroundColor: item.tipo === 'sorteo' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                              color: item.tipo === 'sorteo' ? '#e9d5ff' : '#bfdbfe',
                              border: item.tipo === 'sorteo' ? '1px solid rgba(168, 85, 247, 0.4)' : '1px solid rgba(59, 130, 246, 0.4)'
                            }}>
                              {item.tipo}
                            </span>
                            {item.estado === 'terminado' && (
                              <span style={{
                                padding: '1px 6px',
                                borderRadius: '4px',
                                fontSize: '0.7rem',
                                fontWeight: 'bold',
                                textTransform: 'uppercase',
                                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                                color: '#fca5a5',
                                border: '1px solid rgba(239, 68, 68, 0.4)'
                              }}>
                                Terminado
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        );
      })()}

      {/* MAIN CONTENT ZONE */}
      <main className="main-area">
        {view === 'home' ? (
          <div className="home-view animate-slide-down">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 className="home-header-title">Builder de EvilTokkii</h1>
              <button 
                onClick={handleLogout}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}
                title="Cerrar Sesión"
              >
                <LogOut size={18} /> Salir ({sessionUsername})
              </button>
            </div>
            <p className="home-header-subtitle">
              Gestiona el contenido estructurado de la web, Bot y contenido para Twitch. Bienvenidos y usar con mucha responsabilidad.
            </p>
            
            {isPamacheAdmin && (
              <>
                <h2 className="section-title" style={{ marginTop: '2rem', marginBottom: '1.2rem', color: '#F59E0B', fontSize: '1.4rem', fontWeight: 600, borderBottom: '1px solid rgba(245, 158, 11, 0.2)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Crown size={22} color="#F59E0B" /> Panel de Superadministrador (Pamache)
                </h2>
                <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', marginBottom: '2.5rem' }}>
                  
                  {/* Pendientes de Autorización */}
                  <div 
                    className="dashboard-card theme-amber" 
                    onClick={() => restrictedNavigate('view_pending_authorizations', 'user_permissions')}
                    style={{ position: 'relative' }}
                  >
                    {pendingUsersCount > 0 && (
                      <span style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        background: '#EF4444',
                        color: '#FFF',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        padding: '3px 10px',
                        borderRadius: '20px',
                        boxShadow: '0 0 12px rgba(239, 68, 68, 0.6)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <AlertCircle size={12} /> {pendingUsersCount} {pendingUsersCount === 1 ? 'Pendiente' : 'Pendientes'}
                      </span>
                    )}
                    <div className="icon-bg" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B' }}>
                      <UserCheck size={26} />
                    </div>
                    <div className="dashboard-card-info">
                      <h3 style={{ color: '#F59E0B' }}>Pendientes de Autorización</h3>
                      <p>Revisa, aprueba o rechaza solicitudes de nuevos usuarios registrados en el Builder con 1 solo clic.</p>
                    </div>
                  </div>

                  {/* Gestión de Permisos */}
                  <div 
                    className="dashboard-card theme-amber" 
                    onClick={() => restrictedNavigate('view_user_permissions', 'user_permissions')}
                  >
                    <div className="icon-bg" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B' }}>
                      <ShieldCheck size={26} />
                    </div>
                    <div className="dashboard-card-info">
                      <h3 style={{ color: '#F59E0B' }}>Gestión de Permisos</h3>
                      <p>Activa o desactiva casillas del Builder para cada usuario con interruptores On/Off sin entrar a Supabase.</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 1. SECCIÓN: BOT PARA TWITCH (Verde #10B981) */}
            <h2 className="section-title" style={{ marginTop: '2rem', marginBottom: '1.2rem', color: '#10B981', fontSize: '1.4rem', fontWeight: 600, borderBottom: '1px solid rgba(16, 185, 129, 0.2)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bot size={22} color="#10B981" /> Bot para Twitch
            </h2>
            <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: '2.5rem', gap: '1.2rem' }}>
              
              {/* Cumpleaños */}
              <div 
                className={`dashboard-card theme-green ${!hasAccess('birthdays') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_birthdays', 'birthdays')}
              >
                <div className="icon-bg" style={{ background: hasAccess('birthdays') ? 'rgba(16, 185, 129, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#10B981' }}>
                  <Cake size={26} color="#10B981" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Cumpleaños</h3>
                  <p>Registra fechas de cumpleaños de viewers y programa felicitaciones automáticas en el chat.</p>
                </div>
              </div>

              {/* Mensajes Programados */}
              <div 
                className={`dashboard-card theme-green ${!hasAccess('scheduled_messages') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_scheduled_messages', 'scheduled_messages')}
              >
                <div className="icon-bg" style={{ background: hasAccess('scheduled_messages') ? 'rgba(16, 185, 129, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#10B981' }}>
                  <MessageSquare size={26} color="#10B981" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Mensajes programados</h3>
                  <p>Programa mensajes automatizados periódicos para el chat de Twitch de EvilTokkii.</p>
                </div>
              </div>

              {/* Comandos del Chat */}
              <div 
                className={`dashboard-card theme-green ${!hasAccess('commands') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_commands', 'commands')}
              >
                <div className="icon-bg" style={{ background: hasAccess('commands') ? 'rgba(16, 185, 129, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#10B981' }}>
                  <Settings size={26} color="#10B981" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Comandos del Chat</h3>
                  <p>Crea comandos personalizados y plantillas interactivas (ej: versus/peleas) para el chat.</p>
                </div>
              </div>

              {/* Analytics Semanal */}
              <div 
                className={`dashboard-card theme-green ${!hasAccess('stream_analytics') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_stream_analytics', 'stream_analytics')}
              >
                <div className="icon-bg" style={{ background: hasAccess('stream_analytics') ? 'rgba(16, 185, 129, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#10B981' }}>
                  <BarChart3 size={26} color="#10B981" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>
                    Analytics Semanal {liveStreamStatus?.isLive && <span style={{ fontSize: '0.7rem', color: '#F87171', marginLeft: '6px' }}>● EN VIVO</span>}
                  </h3>
                  <p>Detecta streams en vivo, mide Mods/VIPs/Viewers más activos y envía el ranking semanal a Discord.</p>
                </div>
              </div>

            </div>

            {/* 2. SECCIÓN: HERRAMIENTAS DE LA WEB (Rosa #EC4899) */}
            <h2 className="section-title" style={{ marginTop: '1.5rem', marginBottom: '1.2rem', color: '#EC4899', fontSize: '1.4rem', fontWeight: 600, borderBottom: '1px solid rgba(236, 72, 153, 0.2)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={22} color="#EC4899" /> Herramientas de la Web
            </h2>
            <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: '2.5rem', gap: '1.2rem' }}>
              <div 
                className={`dashboard-card theme-pink ${!hasAccess('events_and_giveaways') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('create_content_item', 'events_and_giveaways')}
              >
                <div className="icon-bg" style={{ background: hasAccess('events_and_giveaways') ? 'rgba(236, 72, 153, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#EC4899' }}>
                  <Calendar size={26} color="#EC4899" />
                </div>
                <div className="dashboard-card-info">
                  <h3>Crear Sorteo o Evento</h3>
                  <p>Configura sorteos y eventos interactivos en un creador unificado con normas, premios y fechas.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-pink ${!hasAccess('participations') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_participations', 'participations')}
              >
                <div className="icon-bg" style={{ background: hasAccess('participations') ? 'rgba(236, 72, 153, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#EC4899' }}>
                  <Users size={26} color="#EC4899" />
                </div>
                <div className="dashboard-card-info">
                  <h3>Gestionar Participaciones</h3>
                  <p>Revisa y gestiona los usuarios inscritos a los diferentes eventos y sorteos activos.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-pink ${!hasAccess('most_streamed') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_most_streamed', 'most_streamed')}
              >
                <div className="icon-bg" style={{ background: hasAccess('most_streamed') ? 'rgba(236, 72, 153, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#EC4899' }}>
                  <Gamepad2 size={26} color="#EC4899" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Lo mas Streameable</h3>
                  <p>Gestiona los 6 juegos destacados que aparecen en la sección principal de la web.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-pink ${!hasAccess('minigames') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_minijuegos', 'minigames')}
              >
                <div className="icon-bg" style={{ background: hasAccess('minigames') ? 'rgba(236, 72, 153, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#EC4899' }}>
                  <Gamepad2 size={26} color="#EC4899" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Minijuegos</h3>
                  <p>Visualiza y edita manualmente el banco de preguntas, perks y palabras de todas las dinámicas.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-pink ${!hasAccess('tierlists') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_tierlists', 'tierlists')}
              >
                <div className="icon-bg" style={{ background: hasAccess('tierlists') ? 'rgba(236, 72, 153, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#EC4899' }}>
                  <Layers size={26} color="#EC4899" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Contenido Tierlists</h3>
                  <p>Gestiona, añade y actualiza personajes e imágenes en las 4 Tierlists oficiales de la web.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-pink ${!hasAccess('ruleta_sangrienta') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_ruleta_sangrienta', 'ruleta_sangrienta')}
              >
                <div className="icon-bg" style={{ background: hasAccess('ruleta_sangrienta') ? 'rgba(244, 114, 182, 0.15)' : 'rgba(15, 23, 42, 0.5)', color: '#F472B6' }}>
                  <Skull size={26} color="#F472B6" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Ruleta Sangrienta</h3>
                  <p>Doble ruleta temática con overlay transparente 1920x1080 para OBS y gestión de participantes.</p>
                </div>
              </div>
            </div>

            {/* 3. SECCIÓN: HERRAMIENTAS TWITCH (Celeste #38BDF8) */}
            <h2 className="section-title" style={{ marginTop: '2.5rem', marginBottom: '1.2rem', color: '#38BDF8', fontSize: '1.4rem', fontWeight: 600, borderBottom: '1px solid rgba(56, 189, 248, 0.2)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Tv size={22} color="#38BDF8" /> Herramientas Twitch
            </h2>
            <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.2rem' }}>
              <div 
                className={`dashboard-card theme-cyan ${!hasAccess('ruleta') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_ruleta', 'ruleta')}
              >
                <div className="icon-bg" style={{ background: hasAccess('ruleta') ? 'rgba(56, 189, 248, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#38BDF8' }}>
                  <Disc size={26} color="#38BDF8" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Ruleta de Sorteos</h3>
                  <p>Girador de ruleta animada personalizable para realizar sorteos en directo.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-cyan ${!hasAccess('twitch_giveaway') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_twitch_giveaway', 'twitch_giveaway')}
              >
                <div className="icon-bg" style={{ background: hasAccess('twitch_giveaway') ? 'rgba(56, 189, 248, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#38BDF8' }}>
                  <Gift size={26} color="#38BDF8" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Sorteo en Vivo (Chat)</h3>
                  <p>Escucha el chat de Twitch en tiempo real por palabras clave para sortear ganadores.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-cyan ${!hasAccess('twitch') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_twitch', 'twitch')}
              >
                <div className="icon-bg" style={{ background: hasAccess('twitch') ? 'rgba(56, 189, 248, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#38BDF8' }}>
                  <LayoutTemplate size={26} color="#38BDF8" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Inscripciones por canje</h3>
                  <p>Monitorea y organiza los reclamos de recompensas de puntos de canal vinculados.</p>
                </div>
              </div>

              <div 
                className={`dashboard-card theme-cyan ${!hasAccess('song_request') ? 'restricted' : ''}`} 
                onClick={() => restrictedNavigate('view_song_request', 'song_request')}
              >
                <div className="icon-bg" style={{ background: hasAccess('song_request') ? 'rgba(56, 189, 248, 0.12)' : 'rgba(15, 23, 42, 0.5)', color: '#38BDF8' }}>
                  <Play size={26} color="#38BDF8" />
                </div>
                <div className="dashboard-card-info">
                  <h3 style={{ color: 'var(--text-main)' }}>Song Request</h3>
                  <p>Gestiona la cola de canciones pedidas por el chat y visualiza el reproductor.</p>
                </div>
              </div>


            </div>
          </div>
        ) : view === 'create_content_item' ? (
          <div className="builder-view">
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
              <h1 className="header-title" style={{ fontSize: '1.8rem', flex: 1, textAlign: 'center', paddingRight: '100px' }}>
                {editingItemId ? `Editar ${tipoItem === 'evento' ? 'Evento' : 'Sorteo'}` : `Generador de ${tipoItem === 'evento' ? 'Evento' : 'Sorteo'}`}
              </h1>
            </div>

            <form onSubmit={handleItemSubmit}>
              <div className="card animate-slide-down" style={{ animationDelay: '0.1s' }}>
                <div className="form-group">
                  <label className="form-label">Tipo de Publicación</label>
                  <select 
                    className="form-control" 
                    value={tipoItem} 
                    onChange={(e) => setTipoItem(e.target.value)}
                  >
                    <option value="evento">Evento</option>
                    <option value="sorteo">Sorteo</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Título del {tipoItem}</label>
                  <input type="text" name="titulo" className="form-control" value={itemData.titulo} onChange={handleItemChange} required />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '15px 0 20px 0' }}>
                  <input 
                    type="checkbox" 
                    id="requiere_participacion" 
                    name="requiere_participacion" 
                    checked={itemData.requiere_participacion} 
                    onChange={(e) => setItemData(prev => ({ ...prev, requiere_participacion: e.target.checked }))} 
                    style={{ width: '20px', height: '20px', cursor: 'pointer', accentColor: 'var(--primary)' }}
                  />
                  <label htmlFor="requiere_participacion" className="form-label" style={{ margin: 0, cursor: 'pointer', userSelect: 'none' }}>
                    Permitir participación (Mostrar botón de inscripción)
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Descripción Breve</label>
                  <AutoResizeTextarea name="descripcion" className="form-control" value={itemData.descripcion} onChange={handleItemChange} rows={2} />
                </div>
                <div className="form-group">
                  <label className="form-label">Detalles de Participación (Opcional)</label>
                  <AutoResizeTextarea name="detalles" className="form-control" value={itemData.detalles} onChange={handleItemChange} rows={3} />
                </div>
                <div className="form-group">
                  <label className="form-label">Fecha Estimada (Texto)</label>
                  <input type="text" name="fecha" className="form-control" placeholder="Ej: Este Sábado, 20:00 Horas" value={itemData.fecha} onChange={handleItemChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Fecha y Hora de Finalización (Expiración Automática)</label>
                  <input 
                    type="datetime-local" 
                    name="fecha_fin" 
                    className="form-control" 
                    value={itemData.fecha_fin} 
                    onChange={handleItemChange} 
                  />
                  <small style={{ color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                    Al superar esta fecha y hora, el elemento se marcará automáticamente como terminado.
                  </small>
                </div>
                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <label className="form-label" style={{ margin: 0 }}>
                      Imagen principal (Cloudflare R2)
                    </label>
                    <label
                      className="btn-submit"
                      style={{
                        width: 'auto',
                        padding: '6px 14px',
                        fontSize: '0.8rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: isUploadingImage ? 'not-allowed' : 'pointer',
                        background: 'rgba(236,72,153,0.18)',
                        border: '1px solid rgba(236,72,153,0.45)',
                        color: 'var(--primary)',
                        margin: 0,
                        borderRadius: '8px',
                        fontWeight: 600,
                        transition: 'all 0.2s'
                      }}
                    >
                      {isUploadingImage ? (
                        <>
                          <Loader2 size={15} className="animate-spin" /> Subiendo a R2...
                        </>
                      ) : (
                        <>
                          <Upload size={15} /> Subir Imagen a R2
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, tipoItem)}
                        style={{ display: 'none' }}
                        disabled={isUploadingImage}
                      />
                    </label>
                  </div>
                  <input 
                    type="url" 
                    name="imagen" 
                    className="form-control" 
                    placeholder={`${CLOUDFLARE_R2_BASE_URL}/imagen.png o sube un archivo...`} 
                    value={itemData.imagen} 
                    onChange={handleItemChange} 
                    required 
                  />
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                    Sube una imagen desde tu equipo para guardarla automáticamente en tu bucket R2 o pega la URL directamente.
                  </small>
                  <AdvancedImagePreview imageUrl={itemData.imagen} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estado Inicial</label>
                  <select name="estado" className="form-control" value={itemData.estado} onChange={handleItemChange}>
                    <option value="activo">Activo</option>
                    <option value="proximo">Próximo</option>
                    <option value="terminado">Terminado</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Premios Disponibles</label>
                  <AutoResizeTextarea name="premios" className="form-control" placeholder="Describe los premios" value={itemData.premios} onChange={handleItemChange} rows={2} />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Normas y Requisitos (JSONB Array)</label>
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Nueva norma (Ej: Seguir cuenta de Twitter)..." 
                      value={newNorma} 
                      onChange={(e) => setNewNorma(e.target.value)}
                      onKeyDown={(e) => { if(e.key === 'Enter') { e.preventDefault(); addNorma(); } }}
                    />
                    <button type="button" className="btn-submit" style={{ padding: '0 20px', width: 'auto' }} onClick={addNorma}>Añadir</button>
                  </div>
                  {itemData.normas.length > 0 && (
                    <ul style={{ background: 'var(--bg-card-hover)', padding: '15px 15px 15px 30px', borderRadius: '8px' }}>
                      {itemData.normas.map((norma, idx) => (
                        <li key={idx} style={{ marginBottom: '8px' }}>
                          {norma} 
                          <button type="button" onClick={() => removeNorma(idx)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', marginLeft: '10px', cursor: 'pointer' }}><Trash2 size={14}/></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <button type="submit" className="btn-submit animate-slide-down" style={{ animationDelay: '0.2s' }} disabled={isSubmitting}>
                {isSubmitting ? 'Procesando...' : editingItemId ? <><Save size={20} /> Guardar Cambios</> : <><Save size={20} /> Publicar {tipoItem}</>}
              </button>
            </form>
          </div>
        ) : view === 'view_participations' ? (
          <div className="builder-view">
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => { setView('home'); setSelectedEventId(null); }}>
                <ChevronLeft size={18} /> Volver
              </button>
              <h1 className="header-title" style={{ fontSize: '1.8rem', flex: 1, textAlign: 'center', paddingRight: '100px' }}>
                Registro de Participantes
              </h1>
            </div>

            <div className="card animate-slide-down" style={{ minHeight: '60vh' }}>
              {isLoadingParticipations ? (
                <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                  <Users size={48} opacity={0.3} style={{ marginBottom: '10px' }} />
                  <br />
                  Cargando participaciones desde Supabase...
                </div>
              ) : !selectedEventId ? (
                <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                  <LayoutTemplate size={48} opacity={0.3} style={{ marginBottom: '10px' }} />
                  <br />
                  Selecciona un evento o sorteo en la librería izquierda para ver sus participantes.
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '15px', marginBottom: '20px' }}>
                    <h2 style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                      {selectedEvent?.tipo === 'sorteo' ? <Gift size={24} /> : <Calendar size={24} />}
                      {selectedEvent?.titulo}
                    </h2>
                    <span style={{ background: 'rgba(236,72,153,0.1)', color: 'var(--text)', padding: '5px 12px', borderRadius: '20px', fontWeight: 'bold' }}>
                      {selectedParticipations.length} Registrado{selectedParticipations.length !== 1 && 's'}
                    </span>
                  </div>
                  
                  {selectedParticipations.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontStyle: 'italic', background: 'var(--bg-card-hover)', borderRadius: '8px' }}>
                      Nadie se ha inscrito aún en este {selectedEvent?.tipo}.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {selectedParticipations.map(part => (
                        <div key={part.id} style={{ background: 'var(--bg-card-hover)', padding: '15px 20px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid var(--primary)' }}>
                          <div>
                            <strong style={{ display: 'block', fontSize: '1.1rem', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Users size={16} color="var(--primary)" /> {part.nombre}
                            </strong>
                            <span style={{ color: 'var(--text)', fontSize: '0.95rem' }}>
                              <strong>Detalles Provistos:</strong> {part.mensaje || 'Ninguno'}
                            </span>
                            <div style={{ fontSize: '0.80rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                              Inscrito el {new Date(part.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                          
                          <button 
                            className="btn-delete-news"
                            style={{ position: 'relative', top: '0', right: '0', opacity: 1, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '6px', width: 'auto', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}
                            title="Eliminar participante permanentemente"
                            onClick={() => handleDeleteParticipation(part.id, part.nombre)}
                          >
                            <Trash2 size={16} /> Eliminar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : view === 'view_ruleta' ? (
          <div className="builder-view" style={{ maxWidth: '100%', margin: 0, padding: '1.5rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: 'calc(100vh - 40px)' }}>
            <div className="builder-header animate-slide-down" style={{ width: '100%', justifyContent: 'flex-start', position: 'relative', minHeight: '40px', marginBottom: '1rem' }}>
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
              <h1 style={{ 
                fontSize: '2.2rem', 
                fontWeight: 900,
                textTransform: 'uppercase',
                color: '#EC4899',
                background: 'none',
                WebkitTextFillColor: '#EC4899',
                WebkitBackgroundClip: 'initial',
                textShadow: '0 0 20px rgba(236, 72, 153, 0.75), 0 0 45px rgba(236, 72, 153, 0.45)',
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
                margin: 0,
                whiteSpace: 'nowrap'
              }}>
                Ruleta de Sorteos EvilTokkii
              </h1>
            </div>

            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <RuletaWheel
                participants={ruletaParticipants}
                isMuted={ruletaIsMuted}
                setIsMuted={setRuletaIsMuted}
                hideNames={ruletaHideNames}
                setHideNames={setRuletaHideNames}
                showToast={ruletaShowToast}
              />
            </div>
          </div>
        ) : view === 'view_twitch_giveaway' ? (
          <div className="builder-view" style={{ maxWidth: '100%', margin: 0, padding: '1.5rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: 'calc(100vh - 40px)' }}>
            <div className="builder-header animate-slide-down" style={{ width: '100%', justifyContent: 'flex-start', position: 'relative', minHeight: '40px', marginBottom: '1rem' }}>
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
              <h1 style={{ 
                fontSize: '2.2rem', 
                fontWeight: 900,
                textTransform: 'uppercase',
                color: '#3B82F6',
                background: 'none',
                WebkitTextFillColor: '#3B82F6',
                WebkitBackgroundClip: 'initial',
                textShadow: '0 0 20px rgba(59, 130, 246, 0.85), 0 0 45px rgba(59, 130, 246, 0.55)',
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
                margin: 0,
                whiteSpace: 'nowrap'
              }}>
                Sorteo en Vivo
              </h1>
            </div>

            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <TwitchGiveawayMain
                keyword={twitchGiveawayKeyword}
                isStarted={twitchGiveawayIsStarted}
                winner={twitchGiveawayWinner}
                setWinner={setTwitchGiveawayWinner}
                participants={twitchGiveawayParticipants}
                subMultiplierActive={giveawaySubMultiplier}
                subsOnly={giveawaySubsOnly}
                allowMods={giveawayAllowMods}
                allowVips={giveawayAllowVips}
              />
            </div>
          </div>
        ) : view === 'view_twitch' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
              <button className="btn-back" onClick={() => { setView('home'); setSelectedRewardName(null); setExpandedDates({}); }}>
                <ChevronLeft size={18} /> Volver
              </button>
              
              <h1 className="header-title" style={{ fontSize: '1.8rem', margin: 0, textAlign: 'center', flex: 1 }}>
                Inscripciones por Canje de Twitch
              </h1>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {/* EventSub Status Pill */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: eventSubStatus === 'connected' ? 'rgba(34, 197, 94, 0.15)' : eventSubStatus === 'connecting' ? 'rgba(56, 189, 248, 0.15)' : eventSubStatus === 'missing_scope' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                  border: eventSubStatus === 'connected' ? '1px solid rgba(34, 197, 94, 0.4)' : eventSubStatus === 'connecting' ? '1px solid rgba(56, 189, 248, 0.4)' : eventSubStatus === 'missing_scope' ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(148, 163, 184, 0.3)',
                  color: eventSubStatus === 'connected' ? '#22c55e' : eventSubStatus === 'connecting' ? '#38bdf8' : eventSubStatus === 'missing_scope' ? '#f59e0b' : '#94a3b8'
                }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: eventSubStatus === 'connected' ? '#22c55e' : eventSubStatus === 'connecting' ? '#38bdf8' : eventSubStatus === 'missing_scope' ? '#f59e0b' : '#94a3b8' }}></span>
                  {eventSubStatus === 'connected' ? 'Detector de Canjes Activo' : eventSubStatus === 'connecting' ? 'Conectando Detector...' : eventSubStatus === 'missing_scope' ? 'Falta Token de @eviltokkii' : 'EventSub Desconectado'}
                </div>

                <button
                  type="button"
                  className="btn-add"
                  onClick={() => {
                    const current = localStorage.getItem('twitch_broadcaster_oauth') || `oauth:${DEFAULT_TWITCH_TOKEN}`;
                    setBroadcasterTokenInput(current);
                    validateBroadcasterToken(current);
                    setTwitchViewTab('credenciales');
                  }}
                  style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(168, 85, 247, 0.4)', color: '#C084FC', background: 'rgba(168, 85, 247, 0.1)' }}
                  title="Configurar Token con permiso channel:read:redemptions de @eviltokkii"
                >
                  <Key size={15} /> Credenciales @eviltokkii
                </button>

                <button
                  type="button"
                  className="btn-add"
                  onClick={syncTwitchCustomRewards}
                  disabled={isSyncingTwitch}
                  style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                  title="Sincronizar canjes pendientes directamente desde la API de Twitch"
                >
                  <RefreshCw size={15} className={isSyncingTwitch ? 'animate-spin' : ''} /> {isSyncingTwitch ? 'Sincronizando...' : 'Sincronizar Twitch'}
                </button>

                <button
                  type="button"
                  className="btn-add"
                  onClick={() => setShowNewRewardModal(true)}
                  style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(168, 85, 247, 0.4)', color: '#C084FC' }}
                  title="Añadir una nueva categoría de canje al Builder"
                >
                  <Plus size={15} /> Añadir Categoría
                </button>

                <button
                  type="button"
                  className="btn-submit"
                  onClick={() => setShowAddRedemptionModal(true)}
                  style={{ width: 'auto', padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #A855F7, #7C3AED)', color: '#fff', fontWeight: 700 }}
                >
                  <Plus size={16} /> Añadir Reclamo / Prueba
                </button>
              </div>
            </div>

            {/* Selector de Pestañas: Canjes e Inscripciones vs Credenciales de EvilTokkii */}
            <div style={{
              display: 'flex',
              gap: '10px',
              background: 'rgba(15, 23, 42, 0.65)',
              padding: '6px',
              borderRadius: '14px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              width: 'fit-content',
              marginBottom: '18px',
              flexWrap: 'wrap'
            }}>
              <button
                type="button"
                onClick={() => setTwitchViewTab('canjes')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: twitchViewTab === 'canjes' ? '1px solid rgba(168, 85, 247, 0.5)' : '1px solid transparent',
                  background: twitchViewTab === 'canjes' ? 'linear-gradient(135deg, rgba(168, 85, 247, 0.25), rgba(124, 58, 237, 0.18))' : 'transparent',
                  color: twitchViewTab === 'canjes' ? '#fff' : 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <Gift size={16} color={twitchViewTab === 'canjes' ? '#c084fc' : 'currentColor'} />
                Inscripciones y Canjes
              </button>
              <button
                type="button"
                onClick={() => {
                  const current = localStorage.getItem('twitch_broadcaster_oauth') || `oauth:${DEFAULT_TWITCH_TOKEN}`;
                  setBroadcasterTokenInput(current);
                  validateBroadcasterToken(current);
                  setTwitchViewTab('credenciales');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: twitchViewTab === 'credenciales' ? '1px solid rgba(236, 72, 153, 0.5)' : '1px solid transparent',
                  background: twitchViewTab === 'credenciales' ? 'linear-gradient(135deg, rgba(236, 72, 153, 0.22), rgba(145, 70, 255, 0.18))' : 'transparent',
                  color: twitchViewTab === 'credenciales' ? '#fff' : 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <Key size={16} color={twitchViewTab === 'credenciales' ? '#f472b6' : 'currentColor'} />
                Credenciales de EvilTokkii (Canjes / EventSub)
              </button>
            </div>

            {twitchViewTab === 'canjes' ? (
            <>
            {/* Sub-header info banner if scope is missing or not connected */}
            {eventSubStatus !== 'connected' && (
              <div className="card animate-slide-down" style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '14px 20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <AlertCircle size={20} color="#f59e0b" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.88rem', color: '#f8fafc' }}>
                    Twitch requiere que los canjes de puntos de canal (<strong>GoodTokkii Pack X1 y X3</strong>) sean autorizados por la cuenta de <strong>@eviltokkii</strong> con el permiso <code>channel:read:redemptions</code>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const current = localStorage.getItem('twitch_broadcaster_oauth') || `oauth:${DEFAULT_TWITCH_TOKEN}`;
                    setBroadcasterTokenInput(current);
                    validateBroadcasterToken(current);
                    setTwitchViewTab('credenciales');
                  }}
                  style={{ color: '#fff', background: '#9146FF', padding: '8px 16px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Key size={14} /> Configurar Credenciales de @eviltokkii
                </button>
              </div>
            )}

            <div className="card animate-slide-down" style={{ minHeight: '60vh', padding: '24px' }}>
              {!selectedRewardName ? (
                <div>
                  <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <h2 style={{ color: 'var(--text-main)', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                        <Gift size={22} color="#A855F7" /> Canjes Oficiales Configurados
                      </h2>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '6px', margin: 0 }}>
                        Selecciona cualquiera de tus canjes para consultar la lista de viewers que lo reclamaron, ordenados por fecha y listos para copiar con 1 click.
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-submit"
                        onClick={() => setSelectedRewardName('ALL')}
                        style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #9333EA, #7C3AED)' }}
                        title="Ver todos los canjes recibidos juntos en vivo"
                      >
                        <Layers size={16} /> Ver Todos los Canjes ({twitchList.length})
                      </button>
                      <button
                        type="button"
                        className="btn-add"
                        onClick={handleRestoreDefaultRewards}
                        style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                        title="Dejar únicamente GoodTokkii Pack X1 y GoodTokkii Pack X3"
                      >
                        <RefreshCw size={13} /> Dejar solo Pack X1 y X3
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    {(() => {
                      const allRewardsList = configuredRewards;

                      if (allRewardsList.length === 0) {
                        return (
                          <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', background: 'var(--bg-card)', borderRadius: '14px', border: '1px dashed rgba(168, 85, 247, 0.4)', gridColumn: '1 / -1' }}>
                            <Gift size={48} color="#A855F7" style={{ opacity: 0.4, marginBottom: '14px' }} />
                            <h3 style={{ color: 'var(--text-main)', fontSize: '1.2rem', marginBottom: '8px' }}>
                              No hay canjes configurados
                            </h3>
                            <p style={{ maxWidth: '460px', margin: '0 auto 20px auto', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                              Puedes añadir un nuevo canje con el mismo nombre que tengas en Twitch o restaurar los canjes oficiales de cartas del TCG.
                            </p>
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn-add"
                                onClick={handleRestoreDefaultRewards}
                                style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                              >
                                <RefreshCw size={15} /> Restaurar Packs de Cartas
                              </button>
                              <button
                                type="button"
                                className="btn-submit"
                                onClick={() => setShowNewRewardModal(true)}
                                style={{ padding: '8px 18px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                              >
                                <Plus size={15} /> Añadir Canje
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return allRewardsList.map(rewardName => {
                        const claims = deduplicateRedemptions((twitchList || []).filter(t => normalizeRewardName(t.reward_name) === normalizeRewardName(rewardName)));
                        const isDefault = ['GoodTokkii Pack X1', 'GoodTokkii Pack X2', 'GoodTokkii Pack X3', 'GoodTokkii Pack X5'].includes(rewardName);
                        const cfg = getRewardSettings(rewardName);

                        const eventBadgeInfo = {
                          points: { label: '🟣 Puntos de Canal', bg: 'rgba(168, 85, 247, 0.15)', border: 'rgba(168, 85, 247, 0.35)', color: '#C084FC' },
                          bits: { label: `🟡 ${cfg.minBits || 100} Bits Mín.`, bg: 'rgba(234, 179, 8, 0.15)', border: 'rgba(234, 179, 8, 0.35)', color: '#facc15' },
                          sub: { label: '⭐ Suscripción', bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.35)', color: '#38bdf8' },
                          gift_sub: { label: `🎁 Subs Regaladas (${cfg.giftSubMode === 'per_sub' ? 'x sub' : 'fijo'})`, bg: 'rgba(244, 63, 94, 0.15)', border: 'rgba(244, 63, 94, 0.35)', color: '#fb7185' }
                        }[cfg.eventType] || { label: '🟣 Puntos', bg: 'rgba(168, 85, 247, 0.15)', border: 'rgba(168, 85, 247, 0.35)', color: '#C084FC' };

                        const packLabel = cfg.packType === 'pack_1' ? '1 Carta' : cfg.packType === 'pack_5' ? '5 Cartas' : '3 Cartas';

                        return (
                          <div 
                            key={rewardName}
                            onClick={() => setSelectedRewardName(rewardName)}
                            style={{
                              background: 'var(--bg-card-hover)',
                              border: '1px solid rgba(168, 85, 247, 0.3)',
                              borderRadius: '14px',
                              padding: '20px',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '14px',
                              transition: 'all 0.2s ease',
                              position: 'relative',
                              overflow: 'hidden'
                            }}
                            onMouseEnter={e => e.currentTarget.style.borderColor = '#A855F7'}
                            onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.3)'}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: eventBadgeInfo.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: eventBadgeInfo.color }}>
                                  <Gift size={22} />
                                </div>
                                <div>
                                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-main)', fontWeight: 800 }}>
                                    {rewardName}
                                  </h3>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '0.72rem', color: eventBadgeInfo.color, fontWeight: 700, background: eventBadgeInfo.bg, border: `1px solid ${eventBadgeInfo.border}`, padding: '1px 8px', borderRadius: '8px' }}>
                                      {eventBadgeInfo.label}
                                    </span>
                                    <span style={{ fontSize: '0.72rem', color: '#a78bfa', fontWeight: 700, background: 'rgba(167, 139, 250, 0.12)', border: '1px solid rgba(167, 139, 250, 0.3)', padding: '1px 8px', borderRadius: '8px' }}>
                                      📦 {cfg.packCount || 1}x Sobre ({packLabel})
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  title={`Ajustes de entrega para "${rewardName}"`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingRewardConfig({
                                      name: rewardName,
                                      ...cfg
                                    });
                                  }}
                                  style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}
                                  onMouseEnter={e => { e.currentTarget.style.color = '#C084FC'; e.currentTarget.style.borderColor = '#A855F7'; }}
                                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'; }}
                                >
                                  <Settings size={15} />
                                </button>
                                <button
                                  type="button"
                                  title={`Eliminar categoría "${rewardName}" del Builder`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteCategory(rewardName);
                                  }}
                                  style={{ background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}
                                  onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.borderColor = '#ef4444'; }}
                                  onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'; }}
                                >
                                  <Trash2 size={15} />
                                </button>
                                <span style={{
                                  padding: '4px 10px',
                                  borderRadius: '20px',
                                  fontSize: '0.8rem',
                                  fontWeight: 800,
                                  background: claims.length > 0 ? 'rgba(168, 85, 247, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                                  color: claims.length > 0 ? '#C084FC' : 'var(--text-muted)'
                                }}>
                                  {claims.length} {claims.length === 1 ? 'Reclamo' : 'Reclamos'}
                                </span>
                              </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {claims.length > 0 ? `Último: ${new Date(claims[0].created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}` : 'Sin reclamos registrados'}
                              </span>
                              <span style={{ color: '#A855F7', fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                Ver Lista →
                              </span>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>

                  <div style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '18px 24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <HelpCircle size={28} color="#A855F7" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                      <strong style={{ color: 'var(--text-main)', display: 'block', marginBottom: '2px' }}>¿Cómo funciona la sincronización con Twitch?</strong>
                      Cuando tus espectadores canjean <strong>GoodTokkii Pack X1</strong>, <strong>GoodTokkii Pack X2</strong> o <strong>GoodTokkii Pack X3</strong> con puntos de canal en Twitch, el detector recibe el evento en vivo y lo registra automáticamente.
                    </div>
                  </div>
                </div>
              ) : (() => {
                  const claimsForReward = deduplicateRedemptions((twitchList || []).filter(t => {
                    if (selectedRewardName === 'ALL') return true;
                    return normalizeRewardName(t.reward_name) === normalizeRewardName(selectedRewardName);
                  }));
                  
                  // Agrupar por día
                  const groupedByDay = claimsForReward.reduce((acc, claim) => {
                    const day = new Date(claim.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
                    if (!acc[day]) acc[day] = [];
                    acc[day].push(claim);
                    return acc;
                  }, {});

                  const sortedDays = Object.keys(groupedByDay).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

                  const copyAllUsers = () => {
                    if (claimsForReward.length === 0) return;
                    const list = claimsForReward.map(c => c.username).join('\n');
                    navigator.clipboard.writeText(list);
                    triggerToast(`📋 ¡${claimsForReward.length} usuarios copiados al portapapeles!`);
                  };

                  return (
                    <>
                      {/* Top Bar for Selected Reward */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <button 
                            type="button" 
                            className="btn-back" 
                            onClick={() => setSelectedRewardName(null)}
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                          >
                            <ChevronLeft size={16} /> Volver a Categorías
                          </button>
                          <h2 style={{ color: '#A855F7', display: 'flex', alignItems: 'center', gap: '10px', margin: 0, fontSize: '1.3rem' }}>
                            <Gift size={24} />
                            {selectedRewardName === 'ALL' ? 'Todos los Canjes de Twitch' : `Canje: "${selectedRewardName}"`}
                          </h2>
                          <span style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#A855F7', padding: '4px 12px', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.85rem' }}>
                            {claimsForReward.length} {claimsForReward.length === 1 ? 'Reclamo' : 'Reclamos'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          {claimsForReward.length > 0 && (
                            <button 
                              className="btn-add" 
                              onClick={copyAllUsers}
                              style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(168, 85, 247, 0.2)', color: '#C084FC', border: '1px solid rgba(168, 85, 247, 0.4)' }}
                            >
                              <Copy size={15} /> Copiar TODOS ({claimsForReward.length})
                            </button>
                          )}
                          <button
                            className="btn-submit"
                            onClick={() => {
                              setManualRewardName(selectedRewardName === 'ALL' ? (configuredRewards[0] || 'GoodTokkii Pack X1') : selectedRewardName);
                              setShowAddRedemptionModal(true);
                            }}
                            style={{ width: 'auto', padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Plus size={15} /> Añadir Usuario
                          </button>
                          {selectedRewardName !== 'ALL' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(selectedRewardName)}
                              style={{
                                position: 'static',
                                width: 'auto',
                                padding: '8px 14px',
                                fontSize: '0.85rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: 'rgba(239, 68, 68, 0.15)',
                                color: '#EF4444',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 600,
                                transition: 'all 0.2s ease'
                              }}
                              onMouseEnter={e => {
                                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
                                e.currentTarget.style.borderColor = '#EF4444';
                              }}
                              onMouseLeave={e => {
                                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.35)';
                              }}
                              title="Eliminar este canje de la lista de categorías del Builder"
                            >
                              <Trash2 size={15} /> Eliminar Canje
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Category Switcher Tabs */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px', padding: '10px 14px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '12px', border: '1px solid var(--border-color)', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginRight: '4px' }}>
                          Filtrar:
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedRewardName('ALL')}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: selectedRewardName === 'ALL' ? '1px solid #A855F7' : '1px solid rgba(255, 255, 255, 0.1)',
                            background: selectedRewardName === 'ALL' ? 'rgba(168, 85, 247, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                            color: selectedRewardName === 'ALL' ? '#C084FC' : 'var(--text-muted)',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          🌐 Todos los Canjes ({twitchList.length})
                        </button>
                        {configuredRewards.map(reward => {
                          const count = (twitchList || []).filter(t => normalizeRewardName(t.reward_name) === normalizeRewardName(reward)).length;
                          const isSel = selectedRewardName === reward;
                          return (
                            <button
                              key={reward}
                              type="button"
                              onClick={() => setSelectedRewardName(reward)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: '8px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                border: isSel ? '1px solid #A855F7' : '1px solid rgba(255, 255, 255, 0.1)',
                                background: isSel ? 'rgba(168, 85, 247, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                                color: isSel ? '#C084FC' : 'var(--text-muted)',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              🎁 {reward} ({count})
                            </button>
                          );
                        })}
                      </div>

                      {/* Banner si llega un canje en vivo en otra categoría */}
                      {latestIncomingClaim && selectedRewardName && selectedRewardName !== 'ALL' && normalizeRewardName(selectedRewardName) !== normalizeRewardName(latestIncomingClaim.reward) && (
                        <div style={{
                          background: 'linear-gradient(90deg, rgba(168, 85, 247, 0.2) 0%, rgba(56, 189, 248, 0.15) 100%)',
                          border: '1px solid #A855F7',
                          borderRadius: '10px',
                          padding: '12px 18px',
                          marginBottom: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          flexWrap: 'wrap'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Sparkles size={18} color="#A855F7" />
                            <span style={{ fontSize: '0.88rem', color: '#F8FAFC' }}>
                              ¡Nuevo canje en vivo! <strong>@{latestIncomingClaim.username}</strong> canjeó <strong>"{latestIncomingClaim.reward}"</strong>.
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => setSelectedRewardName(latestIncomingClaim.reward)}
                              style={{ background: '#A855F7', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              Ir a {latestIncomingClaim.reward}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedRewardName('ALL')}
                              style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#F8FAFC', border: '1px solid rgba(255, 255, 255, 0.25)', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                            >
                              Ver Todos
                            </button>
                            <button
                              type="button"
                              onClick={() => setLatestIncomingClaim(null)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </div>
                      )}
                      
                      {claimsForReward.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
                          <Gift size={48} opacity={0.3} color="#A855F7" style={{ marginBottom: '14px' }} />
                          <h3 style={{ color: 'var(--text-main)', fontSize: '1.2rem', marginBottom: '8px' }}>
                            {selectedRewardName === 'ALL' ? 'Aún no hay canjes registrados en Twitch' : `Aún no hay reclamos para "${selectedRewardName}"`}
                          </h3>
                          <p style={{ maxWidth: '500px', margin: '0 auto 20px auto', fontSize: '0.88rem' }}>
                            En cuanto un espectador canjee una recompensa en tu stream de Twitch con puntos de canal, aparecerá automáticamente aquí.
                          </p>
                          <button
                            type="button"
                            className="btn-submit"
                            onClick={async () => {
                              const testUser = `Viewer_Prueba_${Math.floor(Math.random() * 900 + 100)}`;
                              const targetReward = selectedRewardName === 'ALL' ? (configuredRewards[0] || 'GoodTokkii Pack X1') : selectedRewardName;
                              let initialStatus = 'pendiente';
                              try {
                                const delivery = await deliverPackForRedemption(testUser, targetReward);
                                if (delivery && delivery.delivered) {
                                  initialStatus = 'entregado';
                                }
                              } catch (dErr) {}

                              const tempTestId = `test_${Date.now()}`;
                              const testClaim = {
                                id: tempTestId,
                                reward_name: targetReward,
                                username: testUser,
                                created_at: new Date().toISOString(),
                                status: initialStatus
                              };
                              setTwitchList(prev => deduplicateRedemptions([testClaim, ...prev]));

                              const { data: insData } = await supabase.from('twitch_redemptions').insert([{
                                reward_name: targetReward,
                                username: testUser,
                                created_at: testClaim.created_at
                              }]).select();

                              const savedId = insData?.[0]?.id;
                              if (savedId) {
                                setLocalClaimStatus(savedId, initialStatus);
                                setTwitchList(prev => prev.map(c => c.id === tempTestId ? { ...c, id: savedId } : c));
                              }

                              invalidateLibraryCache();
                              triggerToast(`🧪 Canje de prueba registrado para @${testUser} (${initialStatus})`);
                            }}
                            style={{ width: 'auto', padding: '8px 20px', borderRadius: '8px', fontSize: '0.85rem', margin: '0 auto', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Sparkles size={16} /> Crear Reclamo de Prueba
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: '20px' }}>
                          {sortedDays.map(day => (
                            <div key={day} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', background: 'rgba(15, 23, 42, 0.3)' }}>
                              {/* Header del día */}
                              <div 
                                style={{ 
                                  display: 'flex', 
                                  justifyContent: 'space-between', 
                                  alignItems: 'center', 
                                  padding: '12px 20px', 
                                  background: 'var(--bg-card-hover)', 
                                  cursor: 'pointer',
                                  borderBottom: expandedDates[day] !== false ? '1px solid var(--border-color)' : 'none'
                                }}
                                onClick={() => setExpandedDates(prev => ({ ...prev, [day]: prev[day] === false ? true : false }))}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  {expandedDates[day] === false ? <ChevronDown size={18} color="#A855F7" /> : <ChevronUp size={18} color="#A855F7" />}
                                  <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{day}</span>
                                  <span style={{ fontSize: '0.8rem', background: '#A855F7', color: 'white', padding: '2px 8px', borderRadius: '10px' }}>{groupedByDay[day].length}</span>
                                </div>
                                
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <button 
                                    type="button"
                                    className="btn-add" 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const list = groupedByDay[day].map(c => c.username).join('\n');
                                      navigator.clipboard.writeText(list);
                                      triggerToast(`📋 ¡${groupedByDay[day].length} usuarios de ${day} copiados!`);
                                    }}
                                    style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    title={`Copiar lista de usuarios de ${day}`}
                                  >
                                    <Copy size={14} /> Copiar ({groupedByDay[day].length})
                                  </button>

                                  <button
                                    type="button"
                                    className="btn-delete-news"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const count = groupedByDay[day].length;
                                      showConfirm(`¿Eliminar todos los ${count} canjes del día ${day}? Esta acción los borrará permanentemente de la base de datos.`, async () => {
                                        closeConfirm();
                                        const idsToDelete = groupedByDay[day].map(c => c.id);
                                        const idsSet = new Set(idsToDelete);

                                        // Actualización visual instantánea
                                        setTwitchList(prev => prev.filter(c => !idsSet.has(c.id)));
                                        invalidateLibraryCache();

                                        try {
                                          const statusMap = getLocalStatusMap();
                                          idsToDelete.forEach(id => {
                                            if (statusMap[id]) delete statusMap[id];
                                          });
                                          localStorage.setItem('tokkii_redemptions_status_map', JSON.stringify(statusMap));
                                        } catch (err) {}

                                        const { error } = await supabase.from('twitch_redemptions').delete().in('id', idsToDelete);
                                        if (!error) {
                                          triggerToast(`🗑️ ¡${count} canjes del ${day} eliminados correctamente!`);
                                          fetchLibraryItems(true);
                                        } else {
                                          triggerToast(`⚠️ Error al eliminar en base de datos: ${error.message}`);
                                          fetchLibraryItems(true);
                                        }
                                      });
                                    }}
                                    style={{
                                      position: 'relative',
                                      top: '0',
                                      right: '0',
                                      opacity: 1,
                                      padding: '6px 12px',
                                      fontSize: '0.8rem',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      width: 'auto',
                                      background: 'rgba(239, 68, 68, 0.12)',
                                      color: '#f87171',
                                      border: '1px solid rgba(239, 68, 68, 0.3)',
                                      borderRadius: '6px',
                                      cursor: 'pointer'
                                    }}
                                    title={`Eliminar todos los ${groupedByDay[day].length} canjes del día ${day}`}
                                  >
                                    <Trash2 size={14} /> Eliminar día ({groupedByDay[day].length})
                                  </button>
                                </div>
                              </div>

                              {/* Lista de usuarios con botones Entregado / Pendiente y Eliminar */}
                              {expandedDates[day] !== false && (
                                <div style={{ display: 'grid', gap: '8px', padding: '15px' }} className="animate-slide-down">
                                  {groupedByDay[day].map(claim => {
                                    const isDelivered = claim.status === 'entregado';
                                    const isDelivering = deliveringClaimId === claim.id;

                                    return (
                                      <div 
                                        key={claim.id} 
                                        style={{ 
                                          background: 'var(--bg-card)', 
                                          padding: '10px 15px', 
                                          borderRadius: '8px', 
                                          display: 'flex', 
                                          justifyContent: 'space-between', 
                                          alignItems: 'center', 
                                          borderLeft: isDelivered ? '3px solid #22c55e' : '3px solid #eab308' 
                                        }}
                                      >
                                        <div>
                                          <strong style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', color: 'var(--text-main)', flexWrap: 'wrap' }}>
                                            <Users size={14} color={isDelivered ? "#22c55e" : "#eab308"} /> {claim.username}
                                            <span style={{ fontSize: '0.72rem', background: 'rgba(168, 85, 247, 0.15)', color: '#C084FC', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                                              {claim.reward_name}
                                            </span>
                                          </strong>
                                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            A las {new Date(claim.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                                          </span>
                                        </div>
                                        
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          {/* Botón de Estado / Entrega */}
                                          {isDelivered ? (
                                            <span 
                                              title="Sobre entregado con éxito al usuario en el TCG."
                                              style={{
                                                padding: '6px 12px',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                borderRadius: '6px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                background: 'rgba(34, 197, 94, 0.15)',
                                                color: '#22c55e',
                                                border: '1px solid rgba(34, 197, 94, 0.4)',
                                                cursor: 'default',
                                                userSelect: 'none'
                                              }}
                                            >
                                              <CheckCircle2 size={13} />
                                              Entregado
                                            </span>
                                          ) : (
                                            <button 
                                              type="button"
                                              onClick={() => handleDeliverClaimPack(claim)}
                                              disabled={isDelivering}
                                              title="El usuario no se ha registrado aún en el TCG de cartas. Clic aquí para verificar si ya inició sesión y entregar el sobre."
                                              style={{
                                                padding: '6px 12px',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                borderRadius: '6px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                background: 'rgba(234, 179, 8, 0.15)',
                                                color: '#eab308',
                                                border: '1px solid rgba(234, 179, 8, 0.4)',
                                                cursor: isDelivering ? 'wait' : 'pointer'
                                              }}
                                            >
                                              {isDelivering ? (
                                                <Loader2 size={13} className="animate-spin" />
                                              ) : (
                                                <AlertCircle size={13} />
                                              )}
                                              {isDelivering ? 'Verificando...' : 'Pendiente'}
                                            </button>
                                          )}

                                          {/* Botón de Eliminar */}
                                          <button 
                                            className="btn-delete-news"
                                            style={{ position: 'relative', top: '0', right: '0', opacity: 1, padding: '6px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', width: 'auto', background: 'rgba(239,68,68,0.08)' }}
                                            onClick={() => showConfirm(`¿Eliminar reclamo de ${claim.username}?`, async () => {
                                              closeConfirm();
                                              // Actualización visual instantánea en tiempo real
                                              setTwitchList(prev => prev.filter(c => c.id !== claim.id));
                                              invalidateLibraryCache();
                                              try {
                                                const statusMap = getLocalStatusMap();
                                                if (statusMap[claim.id]) {
                                                  delete statusMap[claim.id];
                                                  localStorage.setItem('tokkii_redemptions_status_map', JSON.stringify(statusMap));
                                                }
                                              } catch (e) {}

                                              const { error } = await supabase.from('twitch_redemptions').delete().eq('id', claim.id);
                                              if (!error) {
                                                triggerToast(`🗑️ Reclamo de @${claim.username} eliminado.`);
                                                fetchLibraryItems(true);
                                              } else {
                                                triggerToast(`⚠️ Error al eliminar en base de datos: ${error.message}`);
                                                fetchLibraryItems(true);
                                              }
                                            })}
                                          >
                                            <Trash2 size={14} /> Eliminar
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  );
              })()}
            </div>
            </>
            ) : (
              /* PESTAÑA 2: CREDENCIALES DE EVILTOKKII (EXCLUSIVO PARA CANJES / EVENTSUB) */
              <div className="card animate-slide-down" style={{ padding: '28px', maxWidth: '820px', margin: '0 auto', border: '1px solid rgba(236, 72, 153, 0.35)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', borderBottom: '1px solid var(--border)', paddingBottom: '18px', marginBottom: '22px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #EC4899, #9146FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 6px 18px rgba(236, 72, 153, 0.3)' }}>
                      <Key size={24} />
                    </div>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--text-main)', fontWeight: 800 }}>
                        Credenciales de la Streamer (@eviltokkii)
                      </h2>
                      <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        Token exclusivo para leer <strong>Canjes de Puntos de Canal, Bits y Suscripciones</strong> vía EventSub.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => connectTwitchEventSub()}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      borderRadius: '10px',
                      background: 'rgba(145, 70, 255, 0.15)',
                      border: '1px solid rgba(145, 70, 255, 0.4)',
                      color: '#c084fc',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <RefreshCw size={14} /> Reconectar EventSub
                  </button>
                </div>

                {/* Aviso de separación de cuentas */}
                <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '12px', padding: '14px 16px', marginBottom: '20px', fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.55 }}>
                  <strong style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <ShieldCheck size={16} /> Cuentas Separadas de Forma Segura:
                  </strong>
                  Este token pertenece exclusivamente a <strong>@eviltokkii</strong> y <strong>NO envía mensajes ni anuncios al chat</strong> (eso lo gestiona la cuenta bot <strong>@EmiliaMaria_exe</strong> en la casilla de <em>Mensajes Programados</em>). Así evitamos que la cuenta de la streamer spamee el chat.
                </div>

                {/* Paso 1: Generar Token */}
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: '8px' }}>
                    Paso 1: Genera o renueva el Token iniciando sesión como @eviltokkii
                  </label>
                  <a
                    href="https://twitchtokengenerator.com/?scope=channel:read:redemptions+bits:read+channel:read:subscriptions"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'linear-gradient(135deg, #EC4899, #9146FF)',
                      color: '#fff',
                      padding: '10px 18px',
                      borderRadius: '10px',
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      textDecoration: 'none',
                      boxShadow: '0 4px 14px rgba(145, 70, 255, 0.3)'
                    }}
                  >
                    <ExternalLink size={16} /> Abrir TwitchTokenGenerator para @eviltokkii
                  </a>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>
                    Permisos solicitados: <code>channel:read:redemptions</code>, <code>bits:read</code> y <code>channel:read:subscriptions</code>.
                  </span>
                </div>

                {/* Paso 2: Input de Token */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                      Token OAuth de @eviltokkii (Canjes y EventSub):
                    </label>
                    {broadcasterTokenInput && (
                      <button
                        type="button"
                        onClick={() => validateBroadcasterToken(broadcasterTokenInput)}
                        style={{ background: 'none', border: 'none', color: '#C084FC', fontSize: '0.78rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}
                      >
                        <RefreshCw size={12} className={isTestingToken ? 'animate-spin' : ''} /> {isTestingToken ? 'Comprobando...' : 'Verificar Token'}
                      </button>
                    )}
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showBroadcasterToken ? 'text' : 'password'}
                      className="form-control"
                      placeholder="oauth:xxxxxxxxxxxxxxxxxxxx"
                      value={broadcasterTokenInput}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setBroadcasterTokenInput(val);
                        validateBroadcasterToken(val);
                      }}
                      style={{ fontFamily: 'monospace', fontSize: '0.88rem', paddingRight: '42px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowBroadcasterToken(!showBroadcasterToken)}
                      style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                      title={showBroadcasterToken ? 'Ocultar token' : 'Mostrar token'}
                    >
                      {showBroadcasterToken ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Diagnóstico del Token de EvilTokkii */}
                {broadcasterTokenValidation && (
                  <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px', marginBottom: '22px' }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, marginBottom: '10px', color: 'var(--text-main)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Diagnóstico del Token de la Streamer:</span>
                      <span style={{ color: broadcasterTokenValidation.valid ? '#22c55e' : '#ef4444' }}>
                        {broadcasterTokenValidation.valid ? '✅ Token Válido' : '❌ Token Inválido o Expirado'}
                      </span>
                    </div>

                    {broadcasterTokenValidation.valid && (
                      <div style={{ display: 'grid', gap: '8px', fontSize: '0.82rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Cuenta autorizada:</span>
                          <strong style={{ color: broadcasterTokenValidation.isBroadcaster ? '#22c55e' : '#f59e0b' }}>
                            @{broadcasterTokenValidation.login} {broadcasterTokenValidation.isBroadcaster ? '(Streamer Propietaria ✅)' : '(No es @eviltokkii ⚠️)'}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Canjes de Puntos (channel:read:redemptions):</span>
                          <strong style={{ color: broadcasterTokenValidation.hasRedemptions ? '#22c55e' : '#ef4444' }}>
                            {broadcasterTokenValidation.hasRedemptions ? '✅ Activo' : '❌ Falta permiso'}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Bits y Suscripciones:</span>
                          <strong style={{ color: (broadcasterTokenValidation.scopes?.includes('bits:read') && broadcasterTokenValidation.scopes?.includes('channel:read:subscriptions')) ? '#22c55e' : '#f59e0b' }}>
                            {(broadcasterTokenValidation.scopes?.includes('bits:read') && broadcasterTokenValidation.scopes?.includes('channel:read:subscriptions')) ? '✅ Activos' : '⚠️ Parcial'}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="btn-submit"
                  onClick={handleSaveBroadcasterToken}
                  style={{
                    width: '100%',
                    padding: '12px 20px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #EC4899, #9146FF)',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: 'pointer'
                  }}
                >
                  <Save size={18} /> Guardar Credenciales de @eviltokkii y Reconectar Canjes
                </button>
              </div>
            )}

            {/* Modal para añadir reclamo manual o de prueba */}
            {showAddRedemptionModal && (
              <div className="modal-overlay animate-fade-in" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                <div className="card animate-slide-down" style={{ width: '90%', maxWidth: '440px', padding: '24px', position: 'relative', border: '1px solid rgba(168, 85, 247, 0.4)' }}>
                  <button 
                    type="button" 
                    onClick={() => setShowAddRedemptionModal(false)}
                    style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    <X size={20} />
                  </button>

                  <h3 style={{ margin: '0 0 16px 0', fontSize: '1.2rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Plus size={18} color="#A855F7" /> Registrar Reclamo
                  </h3>

                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    if (!manualUsername.trim()) return;
                    setIsSubmittingManualRedemption(true);
                    try {
                      const cleanUser = manualUsername.trim().replace(/^@/, '');
                      let initialStatus = 'pendiente';
                      try {
                        const delivery = await deliverPackForRedemption(cleanUser, manualRewardName);
                        if (delivery && delivery.delivered) {
                          initialStatus = 'entregado';
                        }
                      } catch (dErr) {
                        console.warn("No se pudo auto-entregar:", dErr);
                      }

                      const tempManualId = `manual_${Date.now()}`;
                      const manualClaim = {
                        id: tempManualId,
                        reward_name: manualRewardName,
                        username: cleanUser,
                        created_at: new Date().toISOString(),
                        status: initialStatus
                      };
                      setTwitchList(prev => deduplicateRedemptions([manualClaim, ...prev]));

                      const { data: insData } = await supabase.from('twitch_redemptions').insert([{
                        reward_name: manualRewardName,
                        username: cleanUser,
                        created_at: manualClaim.created_at
                      }]).select();

                      const savedId = insData?.[0]?.id;
                      if (savedId) {
                        setLocalClaimStatus(savedId, initialStatus);
                        setTwitchList(prev => prev.map(c => c.id === tempManualId ? { ...c, id: savedId } : c));
                      }

                      triggerToast(initialStatus === 'entregado'
                        ? `🎉 ¡Reclamo añadido y sobre entregado en TCG a @${cleanUser}!`
                        : `⚠️ Reclamo añadido para @${cleanUser} (Pendiente: no registrado aún en TCG)`
                      );
                      invalidateLibraryCache();
                      setManualUsername('');
                      setShowAddRedemptionModal(false);
                    } catch (err) {
                      alert("Error: " + err.message);
                    } finally {
                      setIsSubmittingManualRedemption(false);
                    }
                  }}>
                    <div className="form-group" style={{ marginBottom: '14px' }}>
                      <label className="form-label" style={{ fontSize: '0.85rem' }}>Tipo de Canje:</label>
                      <select 
                        className="form-control"
                        value={manualRewardName}
                        onChange={(e) => setManualRewardName(e.target.value)}
                        required
                      >
                        {configuredRewards.map(rn => (
                          <option key={rn} value={rn}>{rn}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group" style={{ marginBottom: '20px' }}>
                      <label className="form-label" style={{ fontSize: '0.85rem' }}>Nombre de Usuario (Twitch):</label>
                      <input 
                        type="text"
                        className="form-control"
                        placeholder="Ej: TokkiiViewer"
                        value={manualUsername}
                        onChange={(e) => setManualUsername(e.target.value)}
                        required
                        autoFocus
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        className="btn-add"
                        onClick={() => setShowAddRedemptionModal(false)}
                        style={{ flex: 1, padding: '10px' }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="btn-submit"
                        disabled={isSubmittingManualRedemption || !manualUsername.trim()}
                        style={{ flex: 1, padding: '10px', background: '#A855F7', color: '#fff' }}
                      >
                        {isSubmittingManualRedemption ? 'Guardando...' : 'Guardar Reclamo'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Modal para añadir nueva categoría/canje personalizado */}
            {/* Modal para añadir nueva categoría/canje personalizado con configuración de cartas */}
            {showNewRewardModal && (
              <div className="modal-overlay animate-fade-in" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(3px)' }}>
                <div className="card animate-slide-down" style={{ width: '92%', maxWidth: '500px', padding: '26px', position: 'relative', border: '1px solid rgba(168, 85, 247, 0.4)', maxHeight: '92vh', overflowY: 'auto' }}>
                  <button 
                    type="button" 
                    onClick={() => setShowNewRewardModal(false)}
                    style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    <X size={20} />
                  </button>

                  <h3 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={18} color="#A855F7" /> Añadir Categoría de Canje / Evento
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '18px', lineHeight: 1.5 }}>
                    Configura el tipo de evento y los sobres de cartas que entregará automáticamente el bot del TCG.
                  </p>

                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    const trimmed = newRewardInput.trim();
                    if (!trimmed) return;
                    const normalized = normalizeRewardName(trimmed);
                    const alreadyExists = configuredRewards.some(c => c.toLowerCase() === normalized.toLowerCase() || c.toLowerCase() === trimmed.toLowerCase());
                    
                    const rewardSettingsToSave = {
                      eventType: newRewardEventType,
                      packType: newRewardPackType,
                      packCount: Math.max(1, Number(newRewardPackCount) || 1),
                      minBits: Number(newRewardMinBits) || 100,
                      giftSubMode: newRewardGiftSubMode || 'per_sub'
                    };

                    saveRewardSettings(normalized, rewardSettingsToSave);

                    if (!alreadyExists) {
                      const updated = [...configuredRewards, normalized];
                      setConfiguredRewards(updated);
                      configuredRewardsRef.current = updated;
                      try {
                        localStorage.setItem('twitch_configured_rewards_v3', JSON.stringify(updated));
                      } catch(e) {}
                      triggerToast(`✨ Canje "${normalized}" añadido y configurado con éxito.`);
                      
                      const token = (broadcasterOauthRef.current || localStorage.getItem('twitch_broadcaster_oauth') || botOauthRef.current || localStorage.getItem('twitch_bot_oauth') || '').replace(/^oauth:/i, '').trim();
                      if (token) {
                        syncTwitchCustomRewards();
                      }
                    } else {
                      triggerToast(`⚙️ Configuración del canje "${normalized}" actualizada.`);
                    }

                    setNewRewardInput('');
                    setShowNewRewardModal(false);
                  }}>
                    {/* Nombre del Canje */}
                    <div className="form-group" style={{ marginBottom: '16px' }}>
                      <label className="form-label" style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                        Nombre de la Recompensa / Evento:
                      </label>
                      <input 
                        type="text"
                        className="form-control"
                        placeholder="Ej: GoodTokkii Pack X1, Donación 500 Bits, Suscripción..."
                        value={newRewardInput}
                        onChange={(e) => setNewRewardInput(e.target.value)}
                        required
                        autoFocus
                        style={{ padding: '10px 14px', fontSize: '0.9rem' }}
                      />
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                        Si es por Puntos de Canal, debe coincidir exactamente con el nombre creado en Twitch.
                      </span>
                    </div>

                    {/* Tipo de Activador y Requisitos */}
                    <div style={{ display: 'grid', gridTemplateColumns: (newRewardEventType === 'bits' || newRewardEventType === 'gift_sub') ? '1fr 1fr' : '1fr', gap: '12px', marginBottom: '16px' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                          Tipo de Activador:
                        </label>
                        <select 
                          className="form-control" 
                          value={newRewardEventType} 
                          onChange={(e) => setNewRewardEventType(e.target.value)}
                          style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                        >
                          <option value="points">🟣 Puntos de Canal</option>
                          <option value="bits">🟡 Donación de Bits</option>
                          <option value="sub">⭐ Suscripción Directa</option>
                          <option value="gift_sub">🎁 Subs Regaladas</option>
                        </select>
                      </div>

                      {newRewardEventType === 'bits' && (
                        <div className="form-group">
                          <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                            Bits Mínimos Requeridos:
                          </label>
                          <input 
                            type="number"
                            min="1"
                            step="50"
                            className="form-control"
                            value={newRewardMinBits}
                            onChange={(e) => setNewRewardMinBits(Number(e.target.value) || 100)}
                            style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                            placeholder="100"
                          />
                        </div>
                      )}

                      {newRewardEventType === 'gift_sub' && (
                        <div className="form-group">
                          <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                            Modo de Entrega:
                          </label>
                          <select 
                            className="form-control" 
                            value={newRewardGiftSubMode} 
                            onChange={(e) => setNewRewardGiftSubMode(e.target.value)}
                            style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                          >
                            <option value="per_sub">Por cada sub regalada (Multiplica)</option>
                            <option value="fixed">Fijo por regalo (Sin multiplicar)</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Tipo de Sobre TCG (Ancho Completo para que se lea completo) */}
                    <div className="form-group" style={{ marginBottom: '16px' }}>
                      <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                        Tipo de Sobre TCG:
                      </label>
                      <select 
                        className="form-control" 
                        value={newRewardPackType} 
                        onChange={(e) => setNewRewardPackType(e.target.value)}
                        style={{ padding: '10px 12px', fontSize: '0.9rem', width: '100%' }}
                      >
                        <option value="pack_1">🎴 Sobre de 1 Carta (GoodTokkii Pack X1)</option>
                        <option value="pack_3">🎴 Sobre de 3 Cartas (GoodTokkii Pack X3)</option>
                        <option value="pack_5">🎴 Sobre de 5 Cartas (GoodTokkii Pack X5)</option>
                      </select>
                    </div>

                    {/* Cantidad de Sobres (Digitalizable directamente) */}
                    <div className="form-group" style={{ marginBottom: '22px' }}>
                      <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                        Cantidad de Sobres a Entregar:
                      </label>
                      <input 
                        type="number"
                        min="1"
                        max="999"
                        className="form-control"
                        value={newRewardPackCount}
                        onChange={(e) => setNewRewardPackCount(Math.max(1, parseInt(e.target.value) || 1))}
                        placeholder="Digitaliza la cantidad (ej: 1, 2, 5...)"
                        style={{ padding: '10px 14px', fontSize: '0.9rem' }}
                        required
                      />
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                        Escribe el número de sobres que recibirá el viewer al activar este canje.
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        className="btn-add"
                        onClick={() => {
                          setNewRewardInput('');
                          setShowNewRewardModal(false);
                        }}
                        style={{ flex: 1, padding: '10px' }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="btn-submit"
                        disabled={!newRewardInput.trim()}
                        style={{ flex: 1, padding: '10px', background: '#A855F7', color: '#fff', fontWeight: 600 }}
                      >
                        Guardar Categoría
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Modal de Ajustes para Canje Existente */}
            {editingRewardConfig && (
              <div className="modal-overlay animate-fade-in" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(3px)' }}>
                <div className="card animate-slide-down" style={{ width: '92%', maxWidth: '500px', padding: '26px', position: 'relative', border: '1px solid rgba(168, 85, 247, 0.4)', maxHeight: '92vh', overflowY: 'auto' }}>
                  <button 
                    type="button" 
                    onClick={() => setEditingRewardConfig(null)}
                    style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    <X size={20} />
                  </button>

                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.25rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Settings size={20} color="#A855F7" /> Ajustes de Canje
                  </h3>
                  <div style={{ fontSize: '0.95rem', color: '#C084FC', fontWeight: 800, marginBottom: '18px', padding: '6px 12px', background: 'rgba(168, 85, 247, 0.1)', borderRadius: '8px', border: '1px solid rgba(168, 85, 247, 0.25)', display: 'inline-block' }}>
                    {editingRewardConfig.name}
                  </div>

                  <form onSubmit={(e) => {
                    e.preventDefault();
                    saveRewardSettings(editingRewardConfig.name, editingRewardConfig);
                    triggerToast(`⚙️ Ajustes guardados para "${editingRewardConfig.name}"`);
                    setEditingRewardConfig(null);
                  }}>
                    {/* Tipo de Activador y Requisitos */}
                    <div style={{ display: 'grid', gridTemplateColumns: (editingRewardConfig.eventType === 'bits' || editingRewardConfig.eventType === 'gift_sub') ? '1fr 1fr' : '1fr', gap: '12px', marginBottom: '16px' }}>
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                          Tipo de Activador:
                        </label>
                        <select 
                          className="form-control" 
                          value={editingRewardConfig.eventType || 'points'} 
                          onChange={(e) => setEditingRewardConfig(prev => ({ ...prev, eventType: e.target.value }))}
                          style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                        >
                          <option value="points">🟣 Puntos de Canal</option>
                          <option value="bits">🟡 Donación de Bits</option>
                          <option value="sub">⭐ Suscripción Directa</option>
                          <option value="gift_sub">🎁 Subs Regaladas</option>
                        </select>
                      </div>

                      {editingRewardConfig.eventType === 'bits' && (
                        <div className="form-group">
                          <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                            Bits Mínimos Requeridos:
                          </label>
                          <input 
                            type="number"
                            min="1"
                            step="50"
                            className="form-control"
                            value={editingRewardConfig.minBits || 100}
                            onChange={(e) => setEditingRewardConfig(prev => ({ ...prev, minBits: Number(e.target.value) || 100 }))}
                            style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                            placeholder="100"
                          />
                        </div>
                      )}

                      {editingRewardConfig.eventType === 'gift_sub' && (
                        <div className="form-group">
                          <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                            Modo de Entrega:
                          </label>
                          <select 
                            className="form-control" 
                            value={editingRewardConfig.giftSubMode || 'per_sub'} 
                            onChange={(e) => setEditingRewardConfig(prev => ({ ...prev, giftSubMode: e.target.value }))}
                            style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                          >
                            <option value="per_sub">Por cada sub regalada (Multiplica)</option>
                            <option value="fixed">Fijo por regalo (Sin multiplicar)</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Tipo de Sobre TCG (Ancho Completo para que se lea completo) */}
                    <div className="form-group" style={{ marginBottom: '16px' }}>
                      <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                        Tipo de Sobre TCG:
                      </label>
                      <select 
                        className="form-control" 
                        value={editingRewardConfig.packType || 'pack_3'} 
                        onChange={(e) => setEditingRewardConfig(prev => ({ ...prev, packType: e.target.value }))}
                        style={{ padding: '10px 12px', fontSize: '0.9rem', width: '100%' }}
                      >
                        <option value="pack_1">🎴 Sobre de 1 Carta (GoodTokkii Pack X1)</option>
                        <option value="pack_3">🎴 Sobre de 3 Cartas (GoodTokkii Pack X3)</option>
                        <option value="pack_5">🎴 Sobre de 5 Cartas (GoodTokkii Pack X5)</option>
                      </select>
                    </div>

                    {/* Cantidad de Sobres (Digitalizable directamente) */}
                    <div className="form-group" style={{ marginBottom: '22px' }}>
                      <label className="form-label" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                        Cantidad de Sobres a Entregar:
                      </label>
                      <input 
                        type="number"
                        min="1"
                        max="999"
                        className="form-control"
                        value={editingRewardConfig.packCount || 1} 
                        onChange={(e) => setEditingRewardConfig(prev => ({ ...prev, packCount: Math.max(1, parseInt(e.target.value) || 1) }))}
                        placeholder="Digitaliza la cantidad (ej: 1, 2, 5...)"
                        style={{ padding: '10px 14px', fontSize: '0.9rem' }}
                        required
                      />
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                        Escribe el número de sobres que recibirá el viewer al activar este canje.
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        className="btn-add"
                        onClick={() => setEditingRewardConfig(null)}
                        style={{ flex: 1, padding: '10px' }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="btn-submit"
                        style={{ flex: 1, padding: '10px', background: '#A855F7', color: '#fff', fontWeight: 600 }}
                      >
                        Guardar Ajustes
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {showTwitchTokenModal && (
              <div className="modal-overlay animate-fade-in" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
                <div className="card animate-slide-down" style={{ width: '90%', maxWidth: '540px', padding: '28px', position: 'relative', border: '1px solid rgba(168, 85, 247, 0.4)', maxHeight: '90vh', overflowY: 'auto' }}>
                  <button 
                    type="button" 
                    onClick={() => setShowTwitchTokenModal(false)}
                    style={{ position: 'absolute', top: '18px', right: '18px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    <X size={20} />
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'linear-gradient(135deg, #9146FF, #772CE8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 4px 12px rgba(145, 70, 255, 0.4)' }}>
                      <Key size={22} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-main)', fontWeight: 800 }}>
                        Vincular Token de Canjes de Twitch
                      </h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Para GoodTokkii Pack X1 (3000 pts) y GoodTokkii Pack X3 (5000 pts)
                      </span>
                    </div>
                  </div>

                  <div style={{ background: 'rgba(145, 70, 255, 0.1)', border: '1px solid rgba(145, 70, 255, 0.3)', borderRadius: '10px', padding: '14px', marginBottom: '18px', fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                    <strong style={{ color: '#C084FC', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <AlertCircle size={15} /> Requisitos de Twitch para Canjes, Bits y Subs:
                    </strong>
                    Para que el Bot detecte automáticamente <strong>Puntos de Canal, Bits y Suscripciones/Regalos</strong>, el token debe ser generado con la cuenta de la streamer (<strong>@eviltokkii</strong>) autorizando los permisos: <code>channel:read:redemptions</code>, <code>bits:read</code> y <code>channel:read:subscriptions</code>.
                  </div>

                  {/* Paso 1: Enlace generador */}
                  <div style={{ marginBottom: '18px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: '6px' }}>
                      Paso 1: Genera el Token con los permisos necesarios
                    </label>
                    <a
                      href="https://twitchtokengenerator.com/?scope=chat:read+chat:edit+moderator:manage:announcements+channel:read:redemptions+bits:read+channel:read:subscriptions"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        background: 'linear-gradient(135deg, #9146FF, #772CE8)',
                        color: '#fff',
                        padding: '11px 16px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        textDecoration: 'none',
                        boxShadow: '0 4px 14px rgba(145, 70, 255, 0.3)'
                      }}
                    >
                      <ExternalLink size={16} /> Abrir TwitchTokenGenerator para @eviltokkii
                    </a>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'block', marginTop: '5px' }}>
                      * Asegúrate de estar logueado en Twitch como <strong>eviltokkii</strong> en tu navegador antes de autorizar.
                    </span>
                  </div>

                  {/* Paso 2: Pegar Token */}
                  <div style={{ marginBottom: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                        Paso 2: Pega el ACCESS TOKEN generado
                      </label>
                      {broadcasterTokenInput && (
                        <button
                          type="button"
                          onClick={() => validateBroadcasterToken(broadcasterTokenInput)}
                          style={{ background: 'none', border: 'none', color: '#A855F7', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}
                        >
                          <RefreshCw size={12} /> {isTestingToken ? 'Comprobando...' : 'Re-verificar'}
                        </button>
                      )}
                    </div>
                    <input 
                      type="password"
                      className="form-control"
                      placeholder="oauth:xxxxxxxxxxxxxxxxxxxx o xxxxxxxxxxxxxxxxxxxx"
                      value={broadcasterTokenInput}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setBroadcasterTokenInput(val);
                        validateBroadcasterToken(val);
                      }}
                      style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                    />
                  </div>

                  {/* Tarjeta de Diagnóstico / Validación */}
                  {broadcasterTokenValidation && (
                    <div style={{ background: 'var(--bg-card-hover)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-main)', display: 'flex', justifyContent: 'space-between' }}>
                        <span>Diagnóstico del Token:</span>
                        <span style={{ color: broadcasterTokenValidation.valid ? '#22c55e' : '#ef4444' }}>
                          {broadcasterTokenValidation.valid ? '✅ Token Válido' : '❌ Token Inválido o Expirado'}
                        </span>
                      </div>

                      {broadcasterTokenValidation.valid && (
                        <div style={{ display: 'grid', gap: '6px', fontSize: '0.78rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Cuenta autorizada:</span>
                            <strong style={{ color: broadcasterTokenValidation.isBroadcaster ? '#22c55e' : '#f59e0b' }}>
                              @{broadcasterTokenValidation.login} {broadcasterTokenValidation.isBroadcaster ? '(Streamer Propietario ✅)' : '(Moderador / Bot ⚠️)'}
                            </strong>
                          </div>

                          {!broadcasterTokenValidation.isBroadcaster && (
                            <div style={{ color: '#f59e0b', fontSize: '0.74rem', background: 'rgba(245, 158, 11, 0.1)', padding: '6px 8px', borderRadius: '6px', margin: '4px 0' }}>
                              ⚠️ Este token pertenece a <strong>@{broadcasterTokenValidation.login}</strong>. Para recibir los canjes de puntos de canal, el token debe pertenecer a <strong>@eviltokkii</strong>.
                            </div>
                          )}

                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Puntos de Canal (channel:read:redemptions):</span>
                            <strong style={{ color: broadcasterTokenValidation.hasRedemptions ? '#22c55e' : '#ef4444' }}>
                              {broadcasterTokenValidation.hasRedemptions ? '✅ ACTIVO' : '❌ FALTA ESTE PERMISO'}
                            </strong>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Donaciones de Bits (bits:read):</span>
                            <strong style={{ color: broadcasterTokenValidation.hasBits ? '#22c55e' : '#f59e0b' }}>
                              {broadcasterTokenValidation.hasBits ? '✅ ACTIVO' : '⚠️ FALTA PERMISO BITS'}
                            </strong>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Subs y Regalos (channel:read:subscriptions):</span>
                            <strong style={{ color: broadcasterTokenValidation.hasSubscriptions ? '#22c55e' : '#f59e0b' }}>
                              {broadcasterTokenValidation.hasSubscriptions ? '✅ ACTIVO' : '⚠️ FALTA PERMISO SUBS'}
                            </strong>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Permiso Chat / Anuncios:</span>
                            <span style={{ color: broadcasterTokenValidation.hasChat ? '#22c55e' : 'var(--text-muted)' }}>
                              {broadcasterTokenValidation.hasChat ? '✅ Listo para chat' : 'No incluido'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Botones de acción */}
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn-add"
                      onClick={() => setShowTwitchTokenModal(false)}
                      style={{ flex: 1, padding: '10px' }}
                    >
                      Cerrar
                    </button>
                    <button
                      type="button"
                      className="btn-submit"
                      onClick={handleSaveBroadcasterToken}
                      disabled={!broadcasterTokenInput.trim()}
                      style={{ flex: 1.4, padding: '10px', background: 'linear-gradient(135deg, #A855F7, #7C3AED)', color: '#fff', fontWeight: 800 }}
                    >
                      Guardar y Conectar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : view === 'view_most_streamed' ? (
          <div className="builder-view" style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
              <h1 className="header-title" style={{ fontSize: '1.8rem', margin: 0, textAlign: 'center', flex: 1 }}>
                Lo más Streameable
              </h1>
              <button 
                className="btn-submit"
                onClick={handleAddMostStreamedItem}
                style={{ width: 'auto', padding: '10px 20px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, var(--primary), #ec4899)', fontWeight: 700 }}
              >
                <Plus size={18} /> Añadir Juego
              </button>
            </div>

            <div className="card animate-slide-down" style={{ minHeight: '60vh', padding: '24px' }}>
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '15px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0, fontSize: '1.4rem' }}>
                    <Gamepad2 size={24} />
                    Catálogo de Juegos más Streameados ({mostStreamed.length})
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '4px', margin: 0 }}>
                    Estos juegos se muestran en la sección principal de la web. Puedes subir portadas a R2, editarlos o eliminarlos.
                  </p>
                </div>
              </div>

              {isLoadingMostStreamed ? (
                <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                  <LayoutTemplate size={48} opacity={0.3} style={{ marginBottom: '10px' }} />
                  <br />
                  Cargando juegos desde Supabase...
                </div>
              ) : mostStreamed.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                  <Gamepad2 size={48} opacity={0.3} style={{ marginBottom: '10px' }} />
                  <p>No hay juegos registrados en el catálogo.</p>
                  <button className="btn-submit" onClick={handleAddMostStreamedItem} style={{ width: 'auto', margin: '0 auto' }}>
                    <Plus size={16} /> Crear Primer Juego
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                  {mostStreamed.map((item, index) => (
                    <div 
                      key={item.id} 
                      className="card animate-slide-down" 
                      style={{ 
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.03), rgba(15, 23, 42, 0.6))', 
                        border: '1px solid rgba(233, 176, 255, 0.2)', 
                        borderRadius: '20px', 
                        padding: 0,
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'stretch',
                        gap: '24px',
                        position: 'relative',
                        overflow: 'hidden',
                        minHeight: '230px',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.35)'
                      }}
                    >
                      {/* Botón Eliminar Casilla Arriba a la Derecha */}
                      <button
                        type="button"
                        onClick={() => handleDeleteMostStreamedItem(item.id, item.title)}
                        style={{
                          position: 'absolute',
                          top: '16px',
                          right: '16px',
                          background: 'rgba(239, 68, 68, 0.12)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          color: '#ef4444',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          zIndex: 10,
                          transition: 'all 0.2s ease'
                        }}
                        title="Eliminar este juego"
                      >
                        <Trash2 size={15} /> Eliminar
                      </button>

                      {/* Left: Portada a Altura Completa (100% alto) */}
                      <div style={{
                        width: '145px',
                        minWidth: '145px',
                        maxWidth: '145px',
                        alignSelf: 'stretch',
                        background: '#0d0714',
                        borderRight: '1px solid rgba(233, 176, 255, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        overflow: 'hidden',
                        flexShrink: 0
                      }}>
                        {item.image_url ? (
                          <img 
                            src={resolveGameImage(item.image_url)} 
                            alt={item.title} 
                            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
                            onError={(e) => { 
                              e.target.onerror = null;
                              e.target.src = '/Imagenes/minijuego_games.png'; 
                            }} 
                          />
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', padding: '10px', textAlign: 'center' }}>
                            <Gamepad2 size={36} opacity={0.35} />
                            <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>Sin Portada</span>
                          </div>
                        )}
                        <span style={{
                          position: 'absolute',
                          top: '10px',
                          left: '10px',
                          background: 'linear-gradient(135deg, var(--primary), #772ce8)',
                          color: '#fff',
                          fontWeight: 800,
                          fontSize: '0.8rem',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
                          zIndex: 2
                        }}>
                          #{index + 1}
                        </span>
                      </div>

                      {/* Right: Contenedor con Título Arriba, Casilla para Subir Imagen a R2 y Descripción Abajo */}
                      <div style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '14px',
                        padding: '18px 24px 18px 0',
                        paddingRight: '125px'
                      }}>
                        {/* 1. Título del Juego Arriba */}
                        <div>
                          <label className="form-label" style={{ fontSize: '0.82rem', marginBottom: '6px', fontWeight: 700, color: 'var(--text-main)' }}>
                            Título del Juego
                          </label>
                          <input 
                            type="text" 
                            className="form-control" 
                            value={item.title} 
                            onChange={(e) => handleMostStreamedChange(item.id, 'title', e.target.value)} 
                            placeholder="Ej: Overwatch"
                            style={{ fontWeight: 600, fontSize: '0.95rem' }}
                          />
                        </div>

                        {/* 2. Subir Imagen a Cloudflare R2 + Enlace */}
                        <div>
                          <label className="form-label" style={{ fontSize: '0.82rem', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700 }}>URL de la Imagen (Cloudflare R2)</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sube un archivo directo o escribe la ruta</span>
                          </label>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <input 
                              type="text" 
                              className="form-control" 
                              value={item.image_url} 
                              placeholder="https://pub-0bf9a87cec964ff49bfd058873c948c3.r2.dev/public/... o Imagenes/Nombre.png"
                              onChange={(e) => handleMostStreamedChange(item.id, 'image_url', e.target.value)} 
                              style={{ fontSize: '0.85rem' }}
                            />
                            <label 
                              style={{
                                padding: '0 16px',
                                background: 'linear-gradient(135deg, #0284c7, #2563eb)',
                                color: '#fff',
                                borderRadius: '8px',
                                fontWeight: 700,
                                fontSize: '0.82rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                userSelect: 'none',
                                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)'
                              }}
                              title="Seleccionar archivo desde tu PC y subirlo automáticamente a Cloudflare R2"
                            >
                              <ImageIcon size={16} /> Subir Imagen a R2
                              <input 
                                type="file" 
                                accept="image/*" 
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    handleUploadMostStreamedImage(item.id, e.target.files[0]);
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>

                        {/* 3. Descripción del Juego / Contenido Abajo */}
                        <div>
                          <label className="form-label" style={{ fontSize: '0.82rem', marginBottom: '6px', fontWeight: 700, color: 'var(--text-main)' }}>
                            Descripción del Juego / Contenido
                          </label>
                          <textarea 
                            className="form-control" 
                            rows="2"
                            placeholder="Escribe una pequeña descripción del contenido en directo sin límite de caracteres..."
                            value={item.description || ''} 
                            onChange={(e) => handleMostStreamedChange(item.id, 'description', e.target.value)} 
                            style={{ resize: 'vertical', minHeight: '65px', fontSize: '0.88rem' }}
                          />
                        </div>

                        {/* 4. Botón Guardar Cambios */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                          <button 
                            className="btn-submit" 
                            style={{ 
                              width: 'auto', 
                              padding: '10px 24px', 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '8px',
                              background: 'linear-gradient(135deg, var(--primary), #772ce8)',
                              color: '#fff',
                              borderRadius: '10px',
                              fontWeight: 700,
                              boxShadow: '0 4px 15px rgba(236, 72, 153, 0.3)'
                            }} 
                            onClick={() => saveMostStreamedItem(item)}
                            disabled={submittingId === item.id}
                          >
                            {submittingId === item.id ? 'Guardando...' : <><Save size={16} /> Guardar Cambios</>}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : view === 'view_scheduled_messages' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down" style={{ width: '100%', justifyContent: 'flex-start', position: 'relative', minHeight: '40px', marginBottom: '1.5rem' }}>
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>
            <ScheduledMessagesManager 
              supabase={supabase} 
              triggerToast={triggerToast}
              isBotConnected={isBotConnected}
              connectTwitchBot={connectTwitchBot}
              disconnectTwitchBot={disconnectTwitchBot}
              enviarMensajeTwitch={enviarMensajeTwitch}
              botLogs={botLogs}
              setBotLogs={setBotLogs}
              messages={scheduledMessages}
              setMessages={setScheduledMessages}
              eventSubStatus={eventSubStatus}
              connectTwitchEventSub={connectTwitchEventSub}
            />
          </div>
        ) : view === 'view_ruleta_sangrienta' ? (
          <RuletaSangrientaManager onBack={() => setView('home')} supabase={supabase} />
        ) : view === 'view_commands' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down" style={{ width: '100%', justifyContent: 'flex-start', position: 'relative', minHeight: '40px', marginBottom: '1.5rem' }}>
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>

            <ChatCommandsManager 
              supabase={supabase}
              triggerToast={triggerToast}
              chatCommands={chatCommands}
              fetchChatCommands={fetchChatCommands}
              handleSaveChatCommand={handleSaveChatCommand}
              handleDeleteChatCommand={handleDeleteChatCommand}
              enviarMensajeTwitch={enviarMensajeTwitch}
              isBotConnected={isBotConnected}
            />
          </div>
        ) : view === 'view_minijuegos' ? (
          <div className="builder-view" style={{ maxWidth: '1600px', width: '98%' }}>
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => { setView('home'); setMinigameSearch(''); setMinigamePage(1); setEditingMinigameItem(null); }}>
                <ChevronLeft size={18} /> Volver
              </button>
              <h1 className="header-title" style={{ fontSize: '1.8rem', flex: 1, textAlign: 'center', paddingRight: '100px' }}>
                Gestor de Minijuegos
              </h1>
            </div>

            {/* Layout en 2 Columnas: Barra Lateral Izquierda (Menú + Filtros) y Contenido Principal Derecha */}
            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '20px', alignItems: 'start' }}>
              {/* Barra Lateral Izquierda */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', position: 'sticky', top: '20px' }}>
                {/* Selector de Minijuegos en lista vertical */}
                <div className="card animate-slide-down" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
                    Seleccionar Minijuego
                  </span>
                  {[
                    { id: 'overwatch', label: '🛡️ Overwatch' },
                    { id: 'dbd', label: '💀 DBD Perks' },
                    { id: 'games', label: '🎮 Trivia Juegos' },
                    { id: 'flags', label: '🏳️ Banderas' },
                    { id: 'scramble', label: '🔤 Scramble' },
                    { id: 'music', label: '🎵 Música' },
                    { id: 'disney', label: '🏰 Disney' },
                    { id: 'covers', label: '🎮 Carátulas' },
                    { id: 'pokemon', label: '😺 Pokémon' },
                    { id: 'brands', label: '🏷️ Marcas' },
                    { id: 'history', label: '🌍 Eventos Mundiales' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveMinigameTab(tab.id);
                        setMinigameSearch('');
                        setMinigamePage(1);
                        setEditingMinigameItem(null);
                      }}
                      className={`btn-add ${activeMinigameTab === tab.id ? 'active' : ''}`}
                      style={{
                        padding: '10px 14px',
                        background: activeMinigameTab === tab.id ? 'var(--primary)' : 'rgba(255, 255, 255, 0.03)',
                        border: activeMinigameTab === tab.id ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.08)',
                        color: 'var(--text-main)',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: 'bold',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        transition: 'all 0.2s ease',
                        boxShadow: activeMinigameTab === tab.id ? '0 4px 12px rgba(255, 0, 110, 0.25)' : 'none'
                      }}
                    >
                      <span>{tab.label}</span>
                      <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                        ({(minigamesData[tab.id] || []).length})
                      </span>
                    </button>
                  ))}
                </div>

                {/* Buscador y Botones de Acción */}
                <div className="card animate-slide-down" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    Acciones y Búsqueda
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Buscar por texto..."
                    value={minigameSearch}
                    onChange={(e) => {
                      setMinigameSearch(e.target.value);
                      setMinigamePage(1);
                    }}
                    style={{ width: '100%', margin: 0, padding: '8px 12px', fontSize: '0.9rem' }}
                  />
                  <button
                    onClick={fetchMinigamesFromSupabase}
                    className="btn-submit"
                    style={{ width: '100%', padding: '8px 16px', margin: 0 }}
                    disabled={loadingMinigames || isSavingMinigame}
                  >
                    {loadingMinigames ? 'Cargando...' : '🔄 Actualizar Lista'}
                  </button>
                  <button
                    onClick={() => resetMinigameToDefault(activeMinigameTab)}
                    className="btn-submit"
                    style={{ width: '100%', padding: '8px 16px', margin: 0, background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.2)' }}
                    disabled={loadingMinigames || isSavingMinigame}
                  >
                    ⚠️ Restaurar Defectos
                  </button>
                </div>
              </div>

              {/* Panel Principal Derecha (Contenido de cada Minijuego) */}
              <div>
                {loadingMinigames ? (
                  <div className="card text-center" style={{ padding: '40px' }}>
                    <p style={{ color: 'var(--text-muted)' }}>Cargando datos del minijuego desde Supabase...</p>
                  </div>
                ) : (() => {
              const items = minigamesData[activeMinigameTab] || [];
              
              const filtered = items.filter((item) => {
                if (!minigameSearch) return true;
                const searchLower = minigameSearch.toLowerCase();
                if (activeMinigameTab === 'overwatch' || activeMinigameTab === 'games' || activeMinigameTab === 'history') {
                  return (item.text || '').toLowerCase().includes(searchLower) ||
                         (item.options || []).some(opt => opt.toLowerCase().includes(searchLower));
                } else if (activeMinigameTab === 'dbd') {
                  return (item.name || '').toLowerCase().includes(searchLower) ||
                         (item.role || '').toLowerCase().includes(searchLower);
                } else if (activeMinigameTab === 'flags') {
                  return (item.options || []).some(opt => opt.toLowerCase().includes(searchLower)) ||
                         (item.flagCode || '').toLowerCase().includes(searchLower);
                } else if (activeMinigameTab === 'scramble') {
                  return (item.scrambleWord || '').toLowerCase().includes(searchLower) ||
                         (item.scrambleHint || '').toLowerCase().includes(searchLower);
                } else if (activeMinigameTab === 'music') {
                  return (item.options || []).some(opt => opt.toLowerCase().includes(searchLower)) ||
                         (item.youtubeId || '').toLowerCase().includes(searchLower);
                } else if (activeMinigameTab === 'brands') {
                  return (item.brandName || '').toLowerCase().includes(searchLower) ||
                         (item.logoUrl || '').toLowerCase().includes(searchLower);
                }
                return true;
              });

              const itemsPerPage = 15;
              const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
              const startIdx = (minigamePage - 1) * itemsPerPage;
              const paginated = filtered.slice(startIdx, startIdx + itemsPerPage);

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
                    {paginated.map((item, localIdx) => {
                      const absoluteIdx = startIdx + localIdx;
                      const originalIdx = items.indexOf(item);
                      
                      if (activeMinigameTab === 'dbd') {
                        return (
                          <div 
                            key={originalIdx !== -1 ? originalIdx : absoluteIdx} 
                            className="card animate-slide-down" 
                            style={{ 
                              padding: '12px 16px', 
                              display: 'flex', 
                              gap: '15px',
                              alignItems: 'center',
                              borderLeft: '4px solid var(--primary)', 
                              margin: 0,
                              position: 'relative',
                              minHeight: '100px'
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                              <img 
                                src={getDbdPerkImageUrl(item.image)} 
                                alt={item.name} 
                                style={{ width: '64px', height: '64px', objectFit: 'contain' }}
                                onError={(e) => handlePerkImageError(e, item.image)}
                              />
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 'bold', marginTop: '4px' }}>
                                #{originalIdx + 1}
                              </span>
                            </div>

                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', paddingBottom: '20px' }}>
                              <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 'bold', color: 'var(--text-main)', lineHeight: '1.2' }}>
                                {item.name}
                              </h4>
                              <span style={{
                                fontSize: '0.7rem',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                fontWeight: 'bold',
                                width: 'fit-content',
                                background: item.role === 'killer' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                                color: item.role === 'killer' ? '#EF4444' : '#10B981',
                                textTransform: 'uppercase'
                              }}>
                                {item.role === 'killer' ? 'Asesino' : 'Superviviente'}
                              </span>
                            </div>

                            <div style={{ 
                              position: 'absolute',
                              right: '16px',
                              bottom: '12px',
                              display: 'flex',
                              gap: '8px'
                            }}>
                              <button
                                type="button"
                                className="btn-add"
                                style={{ 
                                  width: 'auto', 
                                  padding: '4px 12px', 
                                  fontSize: '0.8rem',
                                  background: 'rgba(239, 68, 68, 0.1)',
                                  color: '#EF4444',
                                  border: '1px solid rgba(239, 68, 68, 0.2)'
                                }}
                                onClick={() => deleteMinigameItem(originalIdx)}
                              >
                                Eliminar
                              </button>
                              <button
                                type="button"
                                className="btn-add"
                                style={{ 
                                  width: 'auto', 
                                  padding: '4px 12px', 
                                  fontSize: '0.8rem'
                                }}
                                onClick={() => setEditingMinigameItem({ index: originalIdx, data: JSON.parse(JSON.stringify(item)) })}
                              >
                                Editar
                              </button>
                            </div>
                          </div>
                        );
                      }
                      
                      if (activeMinigameTab === 'covers' || activeMinigameTab === 'pokemon') {
                        return (
                          <div 
                            key={originalIdx !== -1 ? originalIdx : absoluteIdx} 
                            className="card animate-slide-down" 
                            style={{ 
                              padding: '0', 
                              display: 'flex', 
                              flexDirection: 'row', 
                              borderLeft: '4px solid var(--primary)', 
                              margin: 0,
                              overflow: 'hidden',
                              background: 'rgba(255,255,255,0.01)',
                              minHeight: '220px'
                            }}
                          >
                            {/* Imagen de carátula o Pokémon a la izquierda */}
                            <div style={{ width: '150px', flexShrink: 0, background: '#000', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '10px' }}>
                              <img 
                                src={activeMinigameTab === 'pokemon' ? item.pokemonImage : item.image} 
                                alt={activeMinigameTab === 'pokemon' ? 'Pokémon' : 'Carátula'} 
                                style={{ width: '100%', height: '100%', objectFit: activeMinigameTab === 'pokemon' ? 'contain' : 'cover' }}
                                onError={(e) => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/150?text=No+Image'; }}
                              />
                            </div>

                            {/* Contenido a la derecha */}
                            <div style={{ flex: 1, padding: '16px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                              <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>
                                    #{originalIdx + 1}
                                  </span>
                                </div>
                                <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem', lineHeight: '1.4', color: 'var(--text-main)' }}>
                                  {activeMinigameTab === 'pokemon' ? '¿Quién es este Pokémon?' : item.text}
                                </h4>

                                {item.options && item.options.length > 0 && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '10px' }}>
                                    {item.options.map((opt, oIdx) => {
                                      const isCorrect = oIdx === item.answerIndex;
                                      return (
                                        <div 
                                          key={oIdx} 
                                          style={{
                                            padding: '4px 8px',
                                            borderRadius: '4px',
                                            fontSize: '0.8rem',
                                            background: isCorrect ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                                            border: isCorrect ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.05)',
                                            color: isCorrect ? '#4ADE80' : 'var(--text-muted)'
                                          }}
                                        >
                                          {isCorrect ? '✅ ' : '• '} {opt}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                                <button
                                  type="button"
                                  className="btn-delete"
                                  style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem' }}
                                  onClick={() => handleDeleteMinigameItem(originalIdx)}
                                >
                                  Eliminar
                                </button>
                                <button
                                  type="button"
                                  className="btn-add"
                                  style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem' }}
                                  onClick={() => setEditingMinigameItem({ index: originalIdx, data: JSON.parse(JSON.stringify(item)) })}
                                >
                                  Editar
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      
                      if (activeMinigameTab === 'covers') {
                        return (
                          <div 
                            key={originalIdx !== -1 ? originalIdx : absoluteIdx} 
                            className="card animate-slide-down" 
                            style={{ 
                              padding: '0', 
                              display: 'flex', 
                              flexDirection: 'row', 
                              borderLeft: '4px solid var(--primary)', 
                              margin: 0,
                              overflow: 'hidden',
                              background: 'rgba(255,255,255,0.01)',
                              minHeight: '220px'
                            }}
                          >
                            {/* Imagen de carátula a la izquierda */}
                            <div style={{ width: '150px', flexShrink: 0, background: '#000', position: 'relative' }}>
                              <img 
                                src={item.image} 
                                alt="Carátula" 
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => { e.target.onerror = null; e.target.src = 'https://raw.githubusercontent.com/WebTokkii/tokkii-web/main/public/Imagenes/default_perk.png'; }}
                              />
                            </div>

                            {/* Contenido a la derecha */}
                            <div style={{ flex: 1, padding: '16px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                              <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>
                                    #{originalIdx + 1}
                                  </span>
                                </div>
                                <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem', lineHeight: '1.4', color: 'var(--text-main)' }}>
                                  {item.text}
                                </h4>

                                {item.options && item.options.length > 0 && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '10px' }}>
                                    {item.options.map((opt, oIdx) => {
                                      const isCorrect = oIdx === item.answerIndex;
                                      return (
                                        <div 
                                          key={oIdx} 
                                          style={{
                                            padding: '4px 8px',
                                            borderRadius: '4px',
                                            fontSize: '0.8rem',
                                            background: isCorrect ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                                            border: isCorrect ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.05)',
                                            color: isCorrect ? '#4ADE80' : 'var(--text-muted)'
                                          }}
                                        >
                                          {isCorrect ? '✅ ' : '• '} {opt}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                                <button
                                  type="button"
                                  className="btn-delete"
                                  style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem' }}
                                  onClick={() => handleDeleteMinigameItem(originalIdx)}
                                >
                                  Eliminar
                                </button>
                                <button
                                  type="button"
                                  className="btn-add"
                                  style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem' }}
                                  onClick={() => setEditingMinigameItem({ index: originalIdx, data: JSON.parse(JSON.stringify(item)) })}
                                >
                                  Editar
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      
                      return (
                        <div 
                          key={originalIdx !== -1 ? originalIdx : absoluteIdx} 
                          className="card animate-slide-down" 
                          style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderLeft: '4px solid var(--primary)', margin: 0 }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>
                                #{originalIdx + 1}
                              </span>
                              
                              {activeMinigameTab === 'dbd' && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{
                                    fontSize: '0.7rem',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    fontWeight: 'bold',
                                    background: item.role === 'killer' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                                    color: item.role === 'killer' ? '#EF4444' : '#10B981',
                                    textTransform: 'uppercase'
                                  }}>
                                    {item.role === 'killer' ? 'Asesino' : 'Superviviente'}
                                  </span>
                                  <img 
                                    src={getDbdPerkImageUrl(item.image)} 
                                    alt={item.name} 
                                    style={{ width: '64px', height: '64px', objectFit: 'contain' }}
                                    onError={(e) => handlePerkImageError(e, item.image)}
                                  />
                                </div>
                              )}
                              {activeMinigameTab === 'covers' && (
                                <img 
                                  src={item.image} 
                                  alt="Carátula" 
                                  style={{ width: '64px', height: '80px', objectFit: 'cover', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)' }}
                                  onError={(e) => { e.target.onerror = null; e.target.src = 'https://raw.githubusercontent.com/WebTokkii/tokkii-web/main/public/Imagenes/default_perk.png'; }}
                                />
                              )}
                              
                              {activeMinigameTab === 'flags' && (
                                <img 
                                  src={`https://flagcdn.com/h80/${item.flagCode}.png`} 
                                  alt={item.flagCode}
                                  style={{ height: '24px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }}
                                  onError={(e) => { e.target.style.display = 'none'; }}
                                />
                              )}

                              {activeMinigameTab === 'music' && (
                                <span style={{ fontSize: '0.75rem', color: '#38BDF8', fontFamily: 'monospace' }}>
                                  YT: {item.youtubeId}
                                </span>
                              )}
                            </div>

                            {(activeMinigameTab === 'overwatch' || activeMinigameTab === 'games' || activeMinigameTab === 'disney' || activeMinigameTab === 'covers' || activeMinigameTab === 'history') && (
                              <h4 style={{ margin: '0 0 12px 0', fontSize: '1rem', lineHeight: '1.4', color: 'var(--text-main)' }}>
                                {item.text}
                              </h4>
                            )}

                            {activeMinigameTab === 'disney' && (
                              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                                <img 
                                  src={item.image} 
                                  alt="Imagen" 
                                  style={{ height: '80px', objectFit: 'contain', background: 'rgba(0,0,0,0.1)', padding: '4px', borderRadius: '6px' }}
                                  onError={(e) => { e.target.onerror = null; e.target.src = 'https://raw.githubusercontent.com/WebTokkii/tokkii-web/main/public/Imagenes/default_character.png'; }}
                                />
                              </div>
                            )}

                            {activeMinigameTab === 'dbd' && (
                              <h4 style={{ margin: '0 0 12px 0', fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--text-main)' }}>
                                {item.name}
                              </h4>
                            )}

                            {activeMinigameTab === 'flags' && (
                              <h4 style={{ margin: '0 0 12px 0', fontSize: '1rem', color: 'var(--text-muted)' }}>
                                Adivina el país para la bandera: <strong style={{ color: 'var(--text-main)', textTransform: 'uppercase' }}>{item.flagCode}</strong>
                              </h4>
                            )}

                            {activeMinigameTab === 'scramble' && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold', letterSpacing: '2px', color: 'var(--primary)' }}>
                                  {item.scrambleWord}
                                </div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                  💡 Pista: {item.scrambleHint}
                                </div>
                              </div>
                            )}

                            {activeMinigameTab === 'brands' && (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                <div style={{ padding: '8px', background: '#fff', borderRadius: '8px', display: 'inline-flex' }}>
                                  <img 
                                    src={item.logoUrl} 
                                    alt={item.brandName} 
                                    style={{ height: '50px', maxWidth: '140px', objectFit: 'contain' }}
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                  />
                                </div>
                                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--primary)', marginTop: '4px' }}>
                                  {item.brandName}
                                </div>
                              </div>
                            )}

                            {activeMinigameTab === 'music' && (
                              <div style={{ marginBottom: '12px' }}>
                                {item.audioUrl ? (
                                  <audio 
                                    controls 
                                    src={item.audioUrl} 
                                    style={{ width: '100%', height: '40px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', padding: '2px' }}
                                  />
                                ) : item.youtubeId ? (
                                  <div style={{ 
                                    height: '80px', 
                                    background: '#000', 
                                    borderRadius: '6px', 
                                    overflow: 'hidden', 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    justifyContent: 'center',
                                    marginBottom: '8px'
                                  }}>
                                    <img 
                                      src={`https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg`} 
                                      alt="thumbnail" 
                                      style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6 }} 
                                    />
                                  </div>
                                ) : (
                                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                    Sin vista previa de audio
                                  </span>
                                )}
                              </div>
                            )}

                            {item.options && item.options.length > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '15px' }}>
                                {item.options.map((opt, oIdx) => {
                                  const isCorrect = oIdx === item.answerIndex;
                                  return (
                                    <div 
                                      key={oIdx} 
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: '6px',
                                        fontSize: '0.85rem',
                                        background: isCorrect ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                                        border: isCorrect ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.05)',
                                        color: isCorrect ? '#4ADE80' : 'var(--text-muted)'
                                      }}
                                    >
                                      {isCorrect ? '✅ ' : '• '} {opt}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '15px', gap: '8px' }}>
                            <button
                              type="button"
                              className="btn-add"
                              style={{ 
                                width: 'auto', 
                                padding: '6px 16px', 
                                fontSize: '0.85rem',
                                background: 'rgba(239, 68, 68, 0.1)',
                                color: '#EF4444',
                                border: '1px solid rgba(239, 68, 68, 0.2)'
                              }}
                              onClick={() => deleteMinigameItem(originalIdx)}
                            >
                              Eliminar
                            </button>
                            <button
                              type="button"
                              className="btn-add"
                              style={{ width: 'auto', padding: '6px 16px', fontSize: '0.85rem' }}
                              onClick={() => setEditingMinigameItem({ index: originalIdx, data: JSON.parse(JSON.stringify(item)) })}
                            >
                              Editar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', marginTop: '20px', marginBottom: '40px' }}>
                      <button
                        className="btn-add"
                        style={{ width: 'auto', padding: '6px 12px' }}
                        disabled={minigamePage === 1}
                        onClick={() => setMinigamePage(p => p - 1)}
                      >
                        Anterior
                      </button>
                      <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        Página <strong>{minigamePage}</strong> de {totalPages}
                      </span>
                      <button
                        className="btn-add"
                        style={{ width: 'auto', padding: '6px 12px' }}
                        disabled={minigamePage === totalPages}
                        onClick={() => setMinigamePage(p => p + 1)}
                      >
                        Siguiente
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
              </div>
            </div>
          </div>
        ) : view === 'view_pending_authorizations' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down" style={{ width: '100%', justifyContent: 'flex-start', position: 'relative', minHeight: '40px', marginBottom: '1.5rem' }}>
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver al Inicio
              </button>
            </div>

            <PendingAuthorizationsManager 
              supabase={supabase}
              triggerToast={triggerToast}
              sessionEmail={sessionEmail}
              onGoToPermissions={() => setView('view_user_permissions')}
            />
          </div>
        ) : view === 'view_user_permissions' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>
            <UserPermissionsManager 
              supabase={supabase} 
              triggerToast={triggerToast} 
              sessionEmail={sessionEmail}
            />
          </div>
        ) : view === 'view_bot_credentials' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>
            <BotCredentialsManager 
              supabase={supabase} 
              triggerToast={triggerToast} 
              isBotConnected={isBotConnected}
              connectTwitchBot={connectTwitchBot}
              disconnectTwitchBot={disconnectTwitchBot}
              enviarMensajeTwitch={enviarMensajeTwitch}
              botLogs={botLogs}
              setBotLogs={setBotLogs}
              eventSubStatus={eventSubStatus}
              connectTwitchEventSub={connectTwitchEventSub}
            />
          </div>
        ) : view === 'view_birthdays' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>
            <BirthdaysManager 
              supabase={supabase} 
              triggerToast={triggerToast} 
              enviarMensajeTwitch={enviarMensajeTwitch}
              isBotConnected={isBotConnected}
            />
          </div>
        ) : view === 'view_stream_analytics' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>
            <StreamAnalyticsManager
              triggerToast={triggerToast}
              liveStreamStatus={liveStreamStatus}
              liveSessionStats={liveSessionStats}
              onForceSyncAnalytics={() => flushLiveAnalyticsToSupabase(true)}
              onResetLocalAnalytics={resetLocalAnalytics}
            />
          </div>
        ) : view === 'view_song_request' ? (
          <div className="builder-view" style={{ maxWidth: '1400px', width: '95%', margin: '0 auto' }}>
            <div className="builder-header animate-slide-down">
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>
            <SpotifySongRequestManager 
              supabase={supabase} 
              triggerToast={triggerToast} 
              songRequestCommand={songRequestCommand}
              setSongRequestCommand={setSongRequestCommand}
              isSongRequestEnabled={isSongRequestEnabled}
              setIsSongRequestEnabled={setIsSongRequestEnabled}
              canEditFullConfig={hasAccess('song_request_config')}
              canManageQueue={hasAccess('song_request_queue')}
              sessionUsername={sessionUsername}
              sessionEmail={sessionEmail}
            />
          </div>
        ) : view === 'view_tierlists' ? (
          <div className="builder-view" style={{ maxWidth: '100%', margin: 0, padding: '1.5rem 2rem' }}>
            <div className="builder-header animate-slide-down" style={{ width: '100%', justifyContent: 'flex-start', position: 'relative', minHeight: '40px', marginBottom: '1.5rem' }}>
              <button className="btn-back" onClick={() => setView('home')}>
                <ChevronLeft size={18} /> Volver
              </button>
            </div>
            <TierlistsManager supabase={supabase} triggerToast={triggerToast} />
          </div>
        ) : null}
      </main>
    </div>
  );
}

const YoutubePlayer = ({ videoId, onEnded, volume = 50, isPlaying = true }) => {
  const playerRef = useRef(null);
  const containerId = useRef(`yt-player-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    let player;
    const initPlayer = () => {
      player = new window.YT.Player(containerId.current, {
        host: 'https://www.youtube-nocookie.com',
        height: '100%',
        width: '100%',
        videoId: videoId,
        playerVars: {
          autoplay: isPlaying ? 1 : 0,
          controls: 1,
          modestbranding: 1,
          rel: 0
        },
        events: {
          onReady: (event) => {
            event.target.setVolume(volume);
            if (isPlaying) {
              event.target.playVideo();
            } else {
              event.target.pauseVideo();
            }
          },
          onStateChange: (event) => {
            if (event.data === 0) { // YT.PlayerState.ENDED is 0
              onEnded();
            }
          }
        }
      });
      playerRef.current = player;
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      if (!document.getElementById('youtube-iframe-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api-script';
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName('script')[0];
        if (firstScriptTag) {
          firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        } else {
          document.head.appendChild(tag);
        }
      }
      
      const previousCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (previousCallback) previousCallback();
        initPlayer();
      };
    }

    return () => {
      if (player) {
        try {
          player.destroy();
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, [videoId]);

  useEffect(() => {
    if (playerRef.current && typeof playerRef.current.setVolume === 'function') {
      playerRef.current.setVolume(volume);
    }
  }, [volume]);

  useEffect(() => {
    if (playerRef.current) {
      if (isPlaying && typeof playerRef.current.playVideo === 'function') {
        playerRef.current.playVideo();
      } else if (!isPlaying && typeof playerRef.current.pauseVideo === 'function') {
        playerRef.current.pauseVideo();
      }
    }
  }, [isPlaying]);

  return <div style={{ width: '100%', height: '100%' }} id={containerId.current}></div>;
};

// Sleek Stream overlay widget for OBS browser source
const SongRequestOverlay = ({ currentSong, volume, onEnded }) => {
  const isPlaying = currentSong ? (currentSong.is_playing !== false) : false;

  useEffect(() => {
    const channel = supabase
      .channel('obs_reload_channel')
      .on('broadcast', { event: 'reload_widget' }, () => {
        window.location.reload(true); // force reload bypassing cache
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: 'transparent',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-start',
      overflow: 'hidden',
      fontFamily: 'system-ui, sans-serif',
      color: '#fff',
      padding: '20px',
      boxSizing: 'border-box'
    }}>
      {currentSong && (
        <div style={{ position: 'absolute', width: '1px', height: '1px', opacity: 0.01, pointerEvents: 'none' }}>
          <YoutubePlayer videoId={currentSong.video_id} onEnded={onEnded} volume={volume} isPlaying={isPlaying} />
        </div>
      )}
      
      {currentSong ? (
        <div style={{
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(168, 85, 247, 0.4)',
          borderRadius: '16px',
          padding: '16px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(168, 85, 247, 0.2)',
          maxWidth: '450px',
          animation: 'slideIn 0.5s ease-out'
        }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            overflow: 'hidden',
            border: '2px solid #A855F7',
            animation: isPlaying ? 'spin 10s linear infinite' : 'none',
            flexShrink: 0,
            background: '#000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <img 
              src={`https://img.youtube.com/vi/${currentSong.video_id}/mqdefault.jpg`} 
              alt="cover" 
              style={{ width: '140%', height: '140%', objectFit: 'cover' }} 
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', overflow: 'hidden' }}>
            <span style={{ fontSize: '0.8rem', color: '#A855F7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
              {isPlaying ? 'Sonando ahora' : 'Pausado'}
            </span>
            <span style={{ fontSize: '1.05rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{currentSong.title}</span>
            <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Pedida por: <strong style={{ color: '#E9D5FF' }}>@{currentSong.requested_by}</strong></span>
          </div>
        </div>
      ) : (
        <div style={{
          background: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(8px)',
          border: '1px dashed rgba(148, 163, 184, 0.3)',
          borderRadius: '16px',
          padding: '16px 24px',
          fontSize: '0.9rem',
          color: '#94A3B8',
          animation: 'pulse 2s infinite'
        }}>
          Sin canciones en cola. ¡Usa tu comando en el chat!
        </div>
      )}
      
      <style>{`
        @keyframes slideIn {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0% { opacity: 0.6; }
          50% { opacity: 1; }
          100% { opacity: 0.6; }
        }
      `}</style>
    </div>
  );
};

export default App;
