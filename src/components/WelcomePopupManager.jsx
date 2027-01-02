import React, { useEffect, useState, useCallback } from 'react';
import { Sparkles, Save, RotateCcw, Eye, Globe, Layers, X, Loader2, Image as ImageIcon, CheckCircle2 } from 'lucide-react';

const POPUP_SLUG = 'emergente-inicial';
const POPUP_TIPO = 'welcome_popup';
const SUMMER_PRESET_VERSION = 'tokkithon-verano-2027';

const DEFAULT_FORM = {
  enabled: true,
  showWeb: true,
  showVisor: true,
  badge: '☀️🌴 TOKKITHON DE VERANO',
  title: 'Tokkithon de Verano',
  subtitle: '',
  message:
    'No te pierdas el evento TOKKITHON DE VERANO disponible en los directos de Twitch.',
  signature: '',
  buttonText: 'Ir al canal de Twitch',
  buttonUrl: 'https://www.twitch.tv/eviltokkii',
  imageUrl: 'https://eviltokkii.online/Tokkiton_Enero.png',
};

const parsePopupRow = (row) => {
  if (!row) return { ...DEFAULT_FORM };
  const meta =
    row.normas && typeof row.normas === 'object' && !Array.isArray(row.normas)
      ? row.normas
      : {};
  return {
    enabled: row.estado === 'activo',
    showWeb: meta.showWeb !== false,
    showVisor: meta.showVisor !== false,
    badge: typeof meta.badge === 'string' ? meta.badge : DEFAULT_FORM.badge,
    title: typeof row.titulo === 'string' ? row.titulo : DEFAULT_FORM.title,
    subtitle: typeof row.descripcion === 'string' ? row.descripcion : DEFAULT_FORM.subtitle,
    message: typeof row.detalles === 'string' ? row.detalles : DEFAULT_FORM.message,
    signature: typeof row.fecha === 'string' ? row.fecha : DEFAULT_FORM.signature,
    buttonText: typeof row.premios === 'string' ? row.premios : DEFAULT_FORM.buttonText,
    buttonUrl: typeof meta.buttonUrl === 'string' ? meta.buttonUrl : DEFAULT_FORM.buttonUrl,
    imageUrl: typeof row.imagen === 'string' ? row.imagen : '',
  };
};

export default function WelcomePopupManager({ supabaseWeb, triggerToast }) {
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [rowId, setRowId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState('web'); // 'web' | 'visor'
  const [statusNote, setStatusNote] = useState(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabaseWeb
        .from('content_items')
        .select('*')
        .eq('tipo', POPUP_TIPO)
        .eq('slug', POPUP_SLUG)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error cargando emergente inicial:', error);
        setStatusNote({ type: 'error', text: `No se pudo leer la configuración: ${error.message}` });
      } else if (data) {
        setRowId(data.id);
        setForm(parsePopupRow(data));
      } else {
        setRowId(null);
        setForm({ ...DEFAULT_FORM });
        setStatusNote({
          type: 'info',
          text: 'Aún no guardado en base de datos. Se está mostrando el saludo festivo por defecto.',
        });
      }
    } catch (err) {
      setStatusNote({ type: 'error', text: err?.message || 'Error al cargar datos.' });
    } finally {
      setLoading(false);
    }
  }, [supabaseWeb]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const persistConfig = async (nextForm, successMsg) => {
    setSaving(true);
    setStatusNote(null);
    const payload = {
      tipo: POPUP_TIPO,
      titulo: (nextForm.title || '').trim() || DEFAULT_FORM.title,
      slug: POPUP_SLUG,
      descripcion: (nextForm.subtitle || '').trim(),
      detalles: (nextForm.message || '').trim() || DEFAULT_FORM.message,
      fecha: (nextForm.signature || '').trim(),
      imagen: (nextForm.imageUrl || '').trim(),
      estado: nextForm.enabled ? 'activo' : 'inactivo',
      premios: (nextForm.buttonText || '').trim() || DEFAULT_FORM.buttonText,
      normas: {
        showWeb: !!nextForm.showWeb,
        showVisor: !!nextForm.showVisor,
        badge: (nextForm.badge || '').trim(),
        buttonUrl: (nextForm.buttonUrl || '').trim(),
        presetVersion: SUMMER_PRESET_VERSION,
      },
      requiere_participacion: false,
      fecha_fin: null,
    };

    try {
      const adminSecret = import.meta.env.VITE_CONTENT_ADMIN_SECRET || 'tk_admin_2026_x9Qp7mK4vR2nL8wZ';
      let { data, error } = await supabaseWeb.rpc('admin_upsert_content_item', {
        p_secret: adminSecret,
        p_id: rowId,
        p_payload: payload,
      });

      if (error && (error.code === '42883' || error.code === 'PGRST202')) {
        if (rowId) {
          const res = await supabaseWeb
            .from('content_items')
            .update(payload)
            .eq('id', rowId)
            .select()
            .single();
          data = res.data;
          error = res.error;
        } else {
          const res = await supabaseWeb
            .from('content_items')
            .insert([payload])
            .select()
            .single();
          data = res.data;
          error = res.error;
        }
      }

      if (error) {
        setStatusNote({ type: 'error', text: `Error al guardar: ${error.message}` });
        return false;
      }

      if (data?.id) setRowId(data.id);
      setStatusNote({ type: 'success', text: successMsg });
      if (triggerToast) triggerToast(successMsg);
      return true;
    } catch (err) {
      setStatusNote({ type: 'error', text: err?.message || 'Error inesperado al guardar.' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleMasterToggle = async () => {
    const next = { ...form, enabled: !form.enabled };
    setForm(next);
    await persistConfig(
      next,
      next.enabled
        ? '✅ Emergente inicial ACTIVADA en la Web y Visor.'
        : '⏸️ Emergente inicial DESACTIVADA.'
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await persistConfig(form, '✨ Cambios de Emergente inicial guardados.');
  };

  const handleResetDefault = () => {
    setForm({ ...DEFAULT_FORM, enabled: form.enabled, showWeb: form.showWeb, showVisor: form.showVisor });
    setStatusNote({
      type: 'info',
      text: 'Textos restablecidos al saludo de Navidad y Año Nuevo. Pulsa "Guardar cambios" para aplicar.',
    });
  };

  const inputStyle = {
    width: '100%',
    padding: '0.72rem 0.9rem',
    borderRadius: '10px',
    background: 'rgba(15, 23, 42, 0.72)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    color: '#f8fafc',
    fontSize: '0.92rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.78rem',
    fontWeight: 700,
    color: '#cbd5e1',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '6px',
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', padding: '4rem', color: '#cbd5e1' }}>
        <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
        <span>Cargando configuración de Emergente inicial...</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
      {/* Encabezado con Switch Maestro arriba a la derecha */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          padding: '1.25rem 1.5rem',
          borderRadius: '16px',
          background: 'rgba(30, 41, 59, 0.65)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={22} color="#facc15" />
            Emergente inicial
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: '#94a3b8' }}>
            Configura el saludo que aparece al abrir la Web y/o el Visor de Cartas (una vez por apertura, no reaparece al cambiar de pestaña).
          </p>
        </div>

        {/* Switch Maestro arriba a la derecha */}
        <button
          type="button"
          onClick={handleMasterToggle}
          disabled={saving}
          aria-pressed={form.enabled}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 14px',
            borderRadius: '999px',
            border: form.enabled ? '1px solid rgba(34, 197, 94, 0.55)' : '1px solid rgba(148, 163, 184, 0.3)',
            background: form.enabled ? 'rgba(34, 197, 94, 0.14)' : 'rgba(15, 23, 42, 0.6)',
            color: form.enabled ? '#86efac' : '#cbd5e1',
            fontWeight: 700,
            fontSize: '0.86rem',
            cursor: saving ? 'wait' : 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <span>{form.enabled ? 'Emergente ACTIVA' : 'Emergente DESACTIVADA'}</span>
          <span
            style={{
              position: 'relative',
              width: '44px',
              height: '24px',
              borderRadius: '999px',
              background: form.enabled ? '#22c55e' : '#475569',
              transition: 'background 0.2s ease',
              display: 'inline-block',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: '3px',
                left: form.enabled ? '23px' : '3px',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: '#fff',
                transition: 'left 0.2s ease',
                boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
              }}
            />
          </span>
        </button>
      </div>

      {statusNote && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '12px',
            fontSize: '0.88rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background:
              statusNote.type === 'success'
                ? 'rgba(34, 197, 94, 0.14)'
                : statusNote.type === 'error'
                ? 'rgba(239, 68, 68, 0.15)'
                : 'rgba(56, 189, 248, 0.14)',
            border:
              statusNote.type === 'success'
                ? '1px solid rgba(34, 197, 94, 0.4)'
                : statusNote.type === 'error'
                ? '1px solid rgba(239, 68, 68, 0.4)'
                : '1px solid rgba(56, 189, 248, 0.4)',
            color:
              statusNote.type === 'success'
                ? '#86efac'
                : statusNote.type === 'error'
                ? '#fca5a5'
                : '#7dd3fc',
          }}
        >
          {statusNote.type === 'success' && <CheckCircle2 size={16} />}
          <span>{statusNote.text}</span>
        </div>
      )}

      {/* Grid: Formulario (izq) + Vista Previa (der) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Formulario */}
        <form
          onSubmit={handleSave}
          style={{
            padding: '1.5rem',
            borderRadius: '16px',
            background: 'rgba(30, 41, 59, 0.55)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          {/* Dónde mostrar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 12px',
                borderRadius: '10px',
                cursor: 'pointer',
                background: form.showWeb ? 'rgba(250, 204, 21, 0.14)' : 'rgba(15, 23, 42, 0.5)',
                border: form.showWeb ? '1px solid rgba(250, 204, 21, 0.45)' : '1px solid rgba(255,255,255,0.1)',
                color: form.showWeb ? '#fde047' : '#94a3b8',
                fontSize: '0.84rem',
                fontWeight: 700,
              }}
            >
              <input
                type="checkbox"
                checked={form.showWeb}
                onChange={(e) => setForm((p) => ({ ...p, showWeb: e.target.checked }))}
              />
              <Globe size={14} /> Mostrar en la Web
            </label>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 12px',
                borderRadius: '10px',
                cursor: 'pointer',
                background: form.showVisor ? 'rgba(236, 72, 153, 0.16)' : 'rgba(15, 23, 42, 0.5)',
                border: form.showVisor ? '1px solid rgba(236, 72, 153, 0.45)' : '1px solid rgba(255,255,255,0.1)',
                color: form.showVisor ? '#f9a8d4' : '#94a3b8',
                fontSize: '0.84rem',
                fontWeight: 700,
              }}
            >
              <input
                type="checkbox"
                checked={form.showVisor}
                onChange={(e) => setForm((p) => ({ ...p, showVisor: e.target.checked }))}
              />
              <Layers size={14} /> Mostrar en el Visor de Cartas
            </label>
          </div>

          <div>
            <label style={labelStyle}>Etiqueta superior (Badge)</label>
            <input
              type="text"
              maxLength={80}
              value={form.badge}
              onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
              placeholder="Ej: 🎄✨ ESPECIAL DE FIN DE AÑO"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Título principal</label>
            <input
              type="text"
              maxLength={220}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Ej: Tokkithon de Verano"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Subtítulo</label>
            <input
              type="text"
              maxLength={300}
              value={form.subtitle}
              onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
              placeholder="Ej: Un abrazo gigante para toda la comunidad"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Mensaje principal</label>
            <textarea
              rows={7}
              maxLength={5000}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Escribe tu mensaje aquí..."
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.55, fontFamily: 'inherit' }}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Texto del botón</label>
              <input
                type="text"
                maxLength={80}
                value={form.buttonText}
                onChange={(e) => setForm((p) => ({ ...p, buttonText: e.target.value }))}
                placeholder="Ir al canal de Twitch"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Enlace del botón (opcional)</label>
              <input
                type="url"
                value={form.buttonUrl}
                onChange={(e) => setForm((p) => ({ ...p, buttonUrl: e.target.value }))}
                placeholder="https://www.twitch.tv/eviltokkii"
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Firma / cierre (opcional)</label>
            <input
              type="text"
              maxLength={180}
              value={form.signature}
              onChange={(e) => setForm((p) => ({ ...p, signature: e.target.value }))}
              placeholder="Opcional"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ImageIcon size={13} /> Imagen opcional (URL)
            </label>
            <input
              type="url"
              value={form.imageUrl}
              onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
              placeholder="https://... (dejar vacío si no quieres imagen)"
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '0.5rem' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1,
                minWidth: '180px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '0.82rem 1.25rem',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, #facc15 0%, #f59e0b 100%)',
                color: '#111827',
                fontWeight: 800,
                fontSize: '0.94rem',
                cursor: saving ? 'wait' : 'pointer',
              }}
            >
              {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
              <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetDefault}
              disabled={saving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '0.82rem 1rem',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.16)',
                background: 'rgba(15, 23, 42, 0.5)',
                color: '#cbd5e1',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={15} /> Restablecer texto
            </button>
          </div>
        </form>

        {/* Vista Previa en Vivo */}
        <div
          style={{
            padding: '1.25rem',
            borderRadius: '16px',
            background: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 800, color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              <Eye size={15} color="#38bdf8" /> Vista previa
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setPreviewMode('web')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: previewMode === 'web' ? '1px solid #facc15' : '1px solid rgba(255,255,255,0.12)',
                  background: previewMode === 'web' ? 'rgba(250, 204, 21, 0.18)' : 'rgba(255,255,255,0.04)',
                  color: previewMode === 'web' ? '#fde047' : '#94a3b8',
                }}
              >
                Estilo Web
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('visor')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: previewMode === 'visor' ? '1px solid #f472b6' : '1px solid rgba(255,255,255,0.12)',
                  background: previewMode === 'visor' ? 'rgba(244, 114, 182, 0.2)' : 'rgba(255,255,255,0.04)',
                  color: previewMode === 'visor' ? '#f9a8d4' : '#94a3b8',
                }}
              >
                Estilo Visor TCG
              </button>
            </div>
          </div>

          {previewMode === 'web' ? (
            <div
              style={{
                position: 'relative',
                borderRadius: '24px',
                background: 'linear-gradient(160deg, #2b1452 0%, #180d2f 65%, #120826 100%)',
                border: '3.5px solid #000000',
                boxShadow: '8px 8px 0 #000000',
                padding: '1.85rem 1.5rem 1.5rem',
                color: '#fff',
                overflow: 'hidden',
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '6px', background: 'linear-gradient(90deg, #ffdd00, #ff2e93, #00e5ff, #ffdd00)' }} />
              <div style={{ position: 'absolute', top: '12px', right: '12px', width: '32px', height: '32px', borderRadius: '10px', background: '#180d2f', border: '2px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={15} />
              </div>
              {form.badge && (
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
                  <span style={{ padding: '5px 12px', borderRadius: '999px', background: '#ffdd00', color: '#120826', fontSize: '0.68rem', fontWeight: 900, border: '2px solid #000', boxShadow: '2px 2px 0 #000' }}>
                    {form.badge}
                  </span>
                </div>
              )}
              {form.imageUrl && (
                <img src={form.imageUrl} alt="preview" style={{ width: '100%', maxHeight: '140px', objectFit: 'cover', borderRadius: '12px', border: '2.5px solid #000', marginBottom: '0.85rem' }} />
              )}
              <h3 style={{ margin: 0, textAlign: 'center', color: '#ffdd00', fontSize: '1.25rem', fontWeight: 900, textShadow: '2px 2px 0 #000' }}>
                {form.title || 'Título'}
              </h3>
              {form.subtitle && (
                <p style={{ margin: '0.45rem 0 0.9rem', textAlign: 'center', fontSize: '0.85rem', fontWeight: 700, color: '#00e5ff' }}>
                  {form.subtitle}
                </p>
              )}
              <div style={{ background: 'rgba(12, 6, 26, 0.72)', border: '2px solid #000', borderRadius: '14px', padding: '0.9rem 1rem', fontSize: '0.85rem', lineHeight: 1.55, whiteSpace: 'pre-line', textAlign: 'center' }}>
                {form.message || 'Mensaje...'}
              </div>
              {form.signature && (
                <p style={{ margin: '0.85rem 0 1rem', textAlign: 'center', fontSize: '0.82rem', fontWeight: 800, color: '#fbcfe8' }}>
                  {form.signature}
                </p>
              )}
              <div style={{ width: '100%', padding: '0.75rem', borderRadius: '14px', border: '2.5px solid #000', boxShadow: '3px 3px 0 #000', background: 'linear-gradient(135deg, #ffdd00 0%, #ff9900 100%)', color: '#160a2b', fontWeight: 900, fontSize: '0.88rem', textAlign: 'center' }}>
                {form.buttonText || '¡Feliz Año Nuevo!'}
              </div>
            </div>
          ) : (
            <div
              style={{
                position: 'relative',
                borderRadius: '24px',
                background: 'linear-gradient(180deg, #3b1548 0%, #290A30 55%, #1d0622 100%)',
                border: '1px solid rgba(245, 11, 140, 0.45)',
                boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
                padding: '1.85rem 1.5rem 1.5rem',
                color: '#F9F1F9',
                overflow: 'hidden',
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #F50B8C, #FFD700, #F50B8C)' }} />
              <div style={{ position: 'absolute', top: '12px', right: '12px', width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={15} />
              </div>
              {form.badge && (
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
                  <span style={{ padding: '4px 12px', borderRadius: '999px', background: 'rgba(255, 215, 0, 0.16)', border: '1px solid rgba(255, 215, 0, 0.45)', color: '#FFE57F', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.06em' }}>
                    {form.badge}
                  </span>
                </div>
              )}
              {form.imageUrl && (
                <img src={form.imageUrl} alt="preview" style={{ width: '100%', maxHeight: '140px', objectFit: 'cover', borderRadius: '14px', border: '1px solid rgba(245,11,140,0.35)', marginBottom: '0.85rem' }} />
              )}
              <h3 style={{ margin: 0, textAlign: 'center', fontSize: '1.28rem', fontWeight: 900, background: 'linear-gradient(90deg, #FFE57F, #FFFFFF, #FF8AD4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {form.title || 'Título'}
              </h3>
              {form.subtitle && (
                <p style={{ margin: '0.45rem 0 0.9rem', textAlign: 'center', fontSize: '0.84rem', color: '#f9a8d4', fontWeight: 600 }}>
                  {form.subtitle}
                </p>
              )}
              <div style={{ background: 'rgba(0, 0, 0, 0.26)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', padding: '0.9rem 1rem', fontSize: '0.85rem', lineHeight: 1.55, whiteSpace: 'pre-line', textAlign: 'center' }}>
                {form.message || 'Mensaje...'}
              </div>
              {form.signature && (
                <p style={{ margin: '0.85rem 0 1rem', textAlign: 'center', fontSize: '0.82rem', fontWeight: 700, color: '#FFE57F' }}>
                  {form.signature}
                </p>
              )}
              <div style={{ width: '100%', padding: '0.78rem', borderRadius: '16px', background: 'linear-gradient(90deg, #F50B8C, #d946ef, #F59E0B)', color: '#fff', fontWeight: 800, fontSize: '0.88rem', textAlign: 'center' }}>
                {form.buttonText || '¡Feliz Año Nuevo!'}
              </div>
            </div>
          )}

          {!form.enabled && (
            <div style={{ textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8', fontStyle: 'italic' }}>
              Nota: actualmente la ventana emergente está <strong>desactivada</strong>. Activa el switch de arriba a la derecha para mostrarla.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
