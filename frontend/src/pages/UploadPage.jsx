import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { uploadImage, uploadVideo } from '../api/client';
import { playSafetyAlertSound } from '../utils/soundAlert';

const MODELS = [
  { value: 'yolov8s', label: 'YOLOv8s (Standard)' },
  { value: 'yolov8m', label: 'YOLOv8m (High Accuracy)' },
  { value: 'yolov8n', label: 'YOLOv8n (Fast)' },
];

const CLASSES = ['Personnel', 'PPE (Hardhat/Vest)', 'Vehicles', 'Restricted Zones'];

/* ── Image Lightbox Modal ────────────────────────────────── */
const ImageModal = ({ imageUrl, fileName, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!imageUrl) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.85)', backdropFilter: 'blur(6px)' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-5xl w-full max-h-[90vh] rounded-lg overflow-hidden flex flex-col animate-scale-in"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-outline-variant)' }}
      >
        {/* Header */}
        <div
          className="flex justify-between items-center px-4 py-3 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--color-outline-variant)', background: 'var(--color-surface-container)' }}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sg-primary" style={{ fontSize: '20px' }}>image</span>
            <span className="font-data-value truncate max-w-md" style={{ color: 'var(--color-on-surface)', fontSize: '13px' }}>
              {fileName || 'Detected Image Preview'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 transition-colors flex items-center justify-center"
            style={{ color: 'var(--color-on-surface-variant)' }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>close</span>
          </button>
        </div>

        {/* Image Content */}
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-black min-h-[300px]">
          <img
            src={imageUrl}
            alt={fileName || 'Detected preview'}
            className="max-h-[75vh] w-auto object-contain rounded"
          />
        </div>
      </div>
    </div>
  );
};

/* ── Detection result card ───────────────────────────────── */
const DetectionCard = ({ result, model, onEnlarge }) => {
  if (!result) return null;

  const violations = result.violations ?? [];
  const stats = result.stats ?? {};
  const persons = stats.total_persons ?? violations.length;
  const violating = stats.violations ?? violations.filter((v) => v.status === 'VIOLATION').length;
  const compliant = Math.max(0, persons - violating);
  const imageUrl = result.annotated_image_url;

  return (
    <div
      className="rounded p-4 flex flex-col gap-4 animate-slide-up"
      style={{ background: 'var(--color-surface)', border: '1px solid var(--color-outline-variant)' }}
    >
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-sg-primary" style={{ fontSize: '18px' }}>
            analytics
          </span>
          <h3 className="font-headline-sm" style={{ color: 'var(--color-on-surface)', fontSize: '15px' }}>
            Detection Results {result.fileName ? `— ${result.fileName}` : ''}
          </h3>
        </div>
        <span
          className="font-data-label px-2 py-0.5 rounded"
          style={{ background: '#FF6B00', color: '#000', fontSize: '10px', fontWeight: 700 }}
        >
          {model || 'YOLOv8s'}
        </span>
      </div>

      {/* Annotated Picture Preview (Click to Enlarge) */}
      {imageUrl && (
        <div
          onClick={() => onEnlarge(imageUrl, result.fileName)}
          className="relative rounded overflow-hidden group cursor-pointer flex items-center justify-center"
          style={{ background: '#000', border: '1px solid var(--color-outline-variant)', maxHeight: '380px' }}
        >
          <img
            src={imageUrl}
            alt="Annotated detection preview"
            className="w-full h-auto max-h-[380px] object-contain transition-transform duration-200 group-hover:scale-[1.01]"
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-white" style={{ fontSize: '24px' }}>zoom_in</span>
            <span className="font-data-label text-white uppercase" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>
              Click to Enlarge Full Picture
            </span>
          </div>
          <div
            className="absolute top-2 right-2 px-2 py-1 rounded font-data-label flex items-center gap-1.5"
            style={{
              background: violating > 0 ? 'rgba(255, 45, 85, 0.85)' : 'rgba(16, 185, 129, 0.85)',
              color: '#fff',
              fontSize: '10px',
              fontWeight: 700,
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>
              {violating > 0 ? 'warning' : 'check_circle'}
            </span>
            {violating > 0 ? `${violating} VIOLATIONS` : 'COMPLIANT'}
          </div>
        </div>
      )}

      {/* Stats Counter Grid */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'PERSONS', value: persons, color: 'var(--color-data-blue)' },
          { label: 'VIOLATIONS', value: violating, color: violating > 0 ? '#FF2D55' : '#10B981' },
          { label: 'COMPLIANT', value: compliant, color: '#10B981' },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="rounded p-3 text-center"
            style={{ background: 'var(--color-surface-container)', border: '1px solid var(--color-outline-variant)' }}
          >
            <div className="font-data-label mb-1" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>
              {label}
            </div>
            <div className="font-data-value" style={{ color, fontSize: '18px' }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Violation Details List */}
      {violations.length > 0 && (
        <div className="flex flex-col gap-2">
          {violations.map((v, i) => {
            const isViolation = v.status === 'VIOLATION';
            const missing = v.missing_ppe || [];
            const hasPpe = v.has_ppe || [];

            return (
              <div
                key={i}
                className="flex flex-col gap-1.5 px-3 py-2 rounded"
                style={{
                  background: isViolation ? 'rgba(255,45,85,0.08)' : 'rgba(16,185,129,0.08)',
                  border: isViolation ? '1px solid rgba(255,45,85,0.2)' : '1px solid rgba(16,185,129,0.2)',
                }}
              >
                <div className="flex justify-between items-center">
                  <span
                    className="font-data-label font-bold"
                    style={{ color: isViolation ? '#FF2D55' : '#10B981', fontSize: '11px' }}
                  >
                    Person #{i + 1}: {isViolation ? `Missing: ${missing.join(', ') || 'PPE'}` : 'COMPLIANT'}
                  </span>
                  <span className="font-data-value" style={{ color: '#FF6B00', fontSize: '11px' }}>
                    {v.confidence != null ? `${Math.round(v.confidence * 100)}% Conf` : '—'}
                  </span>
                </div>

                {hasPpe.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-data-label" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>
                      Detected:
                    </span>
                    {hasPpe.map((item, ppeIdx) => (
                      <span
                        key={ppeIdx}
                        className="px-1.5 py-0.5 rounded font-data-label"
                        style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', fontSize: '10px' }}
                      >
                        ✓ {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Link to Violations Archive */}
      {violating > 0 && (
        <div className="flex justify-end pt-1">
          <Link
            to="/violations"
            className="flex items-center gap-1 font-data-label uppercase tracking-wider transition-colors hover:underline"
            style={{ color: '#FF6B00', fontSize: '11px' }}
          >
            <span>View in Violations Archive</span>
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>arrow_forward</span>
          </Link>
        </div>
      )}
    </div>
  );
};

/* ── Queue Item ──────────────────────────────────────────── */
const QueueItem = ({ item, isSelected, onSelect, onPreview }) => {
  const { file, status, result } = item;
  const isDone = status === 'done';
  const hasViolations = result?.stats?.violations > 0;
  const previewImg = result?.annotated_image_url || item.localPreview;

  return (
    <div
      onClick={onSelect}
      className="flex items-center gap-3 px-3 py-2 rounded transition-all cursor-pointer group"
      style={{
        background: isSelected ? 'rgba(255,107,0,0.08)' : 'var(--color-surface)',
        border: `1px solid ${isSelected ? '#FF6B00' : 'var(--color-outline-variant)'}`,
      }}
    >
      {/* Thumbnail or Icon */}
      {previewImg ? (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onPreview(previewImg, file.name);
          }}
          className="w-9 h-9 rounded overflow-hidden flex-shrink-0 bg-black relative group/thumb border border-outline-variant"
          title="Click to view picture"
        >
          <img src={previewImg} alt={file.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity">
            <span className="material-symbols-outlined text-white" style={{ fontSize: '14px' }}>visibility</span>
          </div>
        </div>
      ) : (
        <span
          className="material-symbols-outlined flex-shrink-0"
          style={{ fontSize: '20px', color: 'var(--color-on-surface-variant)' }}
        >
          {file.type?.startsWith('video') ? 'videocam' : 'image'}
        </span>
      )}

      {/* File Info */}
      <div className="flex-1 min-w-0">
        <p className="font-data-value truncate group-hover:text-primary transition-colors" style={{ color: 'var(--color-on-surface)', fontSize: '12px' }}>
          {file.name}
        </p>
        <p className="font-data-label" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>
          {(file.size / 1024 / 1024).toFixed(1)} MB
          {isDone && result?.stats?.violations != null && (
            <span style={{ color: hasViolations ? '#FF2D55' : '#10B981', marginLeft: '6px' }}>
              • {hasViolations ? `${result.stats.violations} Violations` : 'Compliant'}
            </span>
          )}
        </p>
      </div>

      {/* Action / Status */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {isDone && previewImg && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPreview(previewImg, file.name);
            }}
            title="View picture"
            className="p-1.5 rounded hover:bg-white/10 transition-colors flex items-center justify-center"
            style={{ color: '#FF6B00' }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>visibility</span>
          </button>
        )}

        <span
          className="font-data-label px-2 py-0.5 rounded"
          style={{
            fontSize: '10px',
            background: isDone ? 'rgba(16,185,129,0.15)' : status === 'error' ? 'rgba(255,45,85,0.15)' : 'rgba(255,107,0,0.15)',
            color: isDone ? '#10B981' : status === 'error' ? '#FF2D55' : '#FF6B00',
            border: isDone ? '1px solid rgba(16,185,129,0.3)' : status === 'error' ? '1px solid rgba(255,45,85,0.3)' : '1px solid rgba(255,107,0,0.3)',
          }}
        >
          {isDone ? '✓ Done' : status === 'error' ? '✗ Error' : 'Processing…'}
        </span>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════ */
const UploadPage = () => {
  const [activeTab, setActiveTab]         = useState('image');
  const [isDragging, setIsDragging]       = useState(false);
  const [queue, setQueue]                 = useState([]);     // [{ id, file, status, result, localPreview }]
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [result, setResult]               = useState(null);
  const [modalImage, setModalImage]       = useState(null);   // { url, fileName }
  const [isProcessing, setIsProcessing]   = useState(false);
  const [model, setModel]                 = useState('yolov8s');
  const [confidence, setConfidence]       = useState(40);
  const [classes, setClasses]             = useState({ Personnel: true, 'PPE (Hardhat/Vest)': true, Vehicles: true, 'Restricted Zones': false });
  const fileInputRef                      = useRef(null);

  /* ── file handling ──────────────────── */
  const handleFiles = async (files) => {
    const fileArr = Array.from(files);
    const accepted = fileArr.filter((f) => {
      if (activeTab === 'image') return f.type.startsWith('image/');
      return f.type.startsWith('video/');
    });
    if (!accepted.length) return;

    const newItems = accepted.map((f) => ({
      id: Math.random().toString(36).substring(2, 9),
      file: f,
      status: 'pending',
      localPreview: f.type.startsWith('image/') ? URL.createObjectURL(f) : null,
      result: null,
    }));

    setQueue((q) => [...q, ...newItems]);
    setIsProcessing(true);

    for (const item of newItems) {
      try {
        const res = activeTab === 'image'
          ? await uploadImage(item.file)
          : await uploadVideo(item.file);

        const finalResult = {
          ...res.data,
          fileName: item.file.name,
          fileSize: item.file.size,
          localPreview: item.localPreview,
        };

        setResult(finalResult);
        setSelectedQueueId(item.id);
        if (finalResult.stats?.violations > 0) {
          const firstMiss = finalResult.violations?.find(v => v.status === 'VIOLATION')?.missing_ppe?.join(', ') || '';
          playSafetyAlertSound(firstMiss);
        }

        setQueue((q) => q.map((qItem) =>
          qItem.id === item.id ? { ...qItem, status: 'done', result: finalResult } : qItem
        ));
      } catch {
        setQueue((q) => q.map((qItem) =>
          qItem.id === item.id ? { ...qItem, status: 'error' } : qItem
        ));
      }
    }
    setIsProcessing(false);
  };

  const onDrop = (e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); };
  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);
  const onFileSelect = (e) => { handleFiles(e.target.files); e.target.value = ''; };

  const toggleClass = (cls) => setClasses((c) => ({ ...c, [cls]: !c[cls] }));

  const handleSelectQueueItem = (item) => {
    setSelectedQueueId(item.id);
    if (item.result) {
      setResult(item.result);
    }
  };

  const handleOpenModal = (url, fileName) => {
    setModalImage({ url, fileName });
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Lightbox Modal */}
      {modalImage && (
        <ImageModal
          imageUrl={modalImage.url}
          fileName={modalImage.fileName}
          onClose={() => setModalImage(null)}
        />
      )}

      {/* Page Header */}
      <div
        className="px-6 py-4 flex items-center justify-between flex-shrink-0 sticky top-0 z-10"
        style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-outline-variant)', backdropFilter: 'blur(8px)' }}
      >
        <div>
          <h1 style={{ fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: '28px', color: 'var(--color-on-surface)', letterSpacing: '-0.02em' }}>
            Upload &amp; Detect
          </h1>
          <p className="font-data-value mt-0.5" style={{ color: 'var(--color-on-surface-variant)', fontSize: '12px' }}>
            Process static media through selected inference models.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded" style={{ background: 'var(--color-surface-container)', border: '1px solid var(--color-outline-variant)' }}>
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#FF6B00' }} />
          <span className="font-data-value" style={{ color: 'var(--color-on-surface)', fontSize: '12px' }}>YOLOv8s Active</span>
        </div>
      </div>

      {/* Content Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">

          {/* Left: Upload Area (2/3) */}
          <div className="lg:col-span-2 flex flex-col gap-4">

            {/* Tabs */}
            <div className="flex items-center" style={{ borderBottom: '1px solid var(--color-outline-variant)' }}>
              {[
                { id: 'image', label: 'Image Upload', icon: 'image' },
                { id: 'video', label: 'Video Upload', icon: 'videocam' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="flex items-center gap-2 px-6 py-3 font-data-label uppercase tracking-wider transition-colors hover:text-on-surface"
                  style={{
                    fontSize: '11px',
                    color: activeTab === tab.id ? '#FF6B00' : 'var(--color-on-surface-variant)',
                    borderBottom: activeTab === tab.id ? '2px solid #FF6B00' : '2px solid transparent',
                    background: activeTab === tab.id ? 'var(--color-primary-container)' : 'transparent',
                    fontWeight: activeTab === tab.id ? 700 : 500,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Drop Zone */}
            <div
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className="relative rounded-lg flex flex-col items-center justify-center p-10 cursor-pointer group transition-all duration-200"
              style={{
                minHeight: '260px',
                border: `2px dashed ${isDragging ? '#FF6B00' : 'var(--color-outline)'}`,
                background: isDragging ? 'var(--color-primary-container)' : 'var(--color-surface-container-low)',
              }}
            >
              {/* Corner accents */}
              {(['top-0 left-0 border-t-2 border-l-2', 'top-0 right-0 border-t-2 border-r-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2']).map((cls, i) => (
                <div key={i} className={`absolute w-4 h-4 transition-opacity duration-200 ${cls} ${isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} style={{ borderColor: '#FF6B00' }} />
              ))}

              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-4 transition-colors"
                style={{ background: isDragging ? 'rgba(255,107,0,0.2)' : 'var(--color-surface-container-high)' }}
              >
                <span className="material-symbols-outlined transition-colors" style={{ fontSize: '28px', color: isDragging ? '#FF6B00' : 'var(--color-on-surface-variant)' }}>
                  {isProcessing ? 'hourglass_top' : 'upload'}
                </span>
              </div>

              <h3 style={{ fontFamily: 'Geist, sans-serif', fontWeight: 700, fontSize: '18px', color: 'var(--color-on-surface)', marginBottom: '6px' }}>
                {isProcessing ? 'Processing…' : 'Drag & Drop media here'}
              </h3>
              <p className="font-data-value mb-6" style={{ color: 'var(--color-on-surface-variant)', fontSize: '12px' }}>
                Supported: {activeTab === 'image' ? 'JPG, PNG, WEBP' : 'MP4, AVI, MOV'} (Max 50MB)
              </p>
              <button
                type="button"
                className="px-6 py-2.5 rounded font-data-label uppercase tracking-wider transition-colors"
                style={{
                  background: '#FF6B00',
                  color: '#000',
                  fontSize: '11px',
                  fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(255,107,0,0.2)',
                }}
              >
                Select File
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept={activeTab === 'image' ? 'image/*' : 'video/*'}
                onChange={onFileSelect}
                multiple
                className="hidden"
              />
            </div>

            {/* Detection Result Card with Annotated Image */}
            {result && (
              <DetectionCard
                result={result}
                model={model}
                onEnlarge={(url, name) => handleOpenModal(url, name)}
              />
            )}
          </div>

          {/* Right: Config + Queue (1/3) */}
          <div className="flex flex-col gap-4">

            {/* Processing Configuration */}
            <div className="rounded p-5" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-outline-variant)' }}>
              <h3 className="font-data-label uppercase tracking-widest mb-4 pb-2" style={{ color: '#FF6B00', fontSize: '11px', borderBottom: '1px solid var(--color-outline-variant)' }}>
                Processing Configuration
              </h3>
              <div className="flex flex-col gap-5">

                {/* Model */}
                <div>
                  <label className="block font-data-label uppercase mb-2" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>Inference Model</label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full rounded px-2 py-2 font-data-value outline-none"
                    style={{ background: 'var(--color-surface-container-lowest)', border: '1px solid var(--color-outline)', color: 'var(--color-on-surface)', fontSize: '12px' }}
                  >
                    {MODELS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>

                {/* Confidence Slider */}
                <div>
                  <label className="block font-data-label uppercase mb-2" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>Confidence Threshold</label>
                  <div className="flex items-center gap-4">
                    <input
                      type="range" min={0} max={100} value={confidence}
                      onChange={(e) => setConfidence(Number(e.target.value))}
                      className="flex-1" style={{ accentColor: '#FF6B00' }}
                    />
                    <span className="font-data-value" style={{ color: 'var(--color-on-surface)', fontSize: '13px', minWidth: '36px' }}>{confidence}%</span>
                  </div>
                </div>

                {/* Detection Classes */}
                <div>
                  <label className="block font-data-label uppercase mb-2" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>Detection Classes</label>
                  <div className="flex flex-col gap-2">
                    {CLASSES.map((cls) => (
                      <label key={cls} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={classes[cls] ?? false}
                          onChange={() => toggleClass(cls)}
                          className="rounded"
                          style={{ accentColor: '#FF6B00' }}
                        />
                        <span className="font-data-value" style={{ color: 'var(--color-on-surface)', fontSize: '13px' }}>{cls}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Batch Queue */}
            <div className="rounded p-5 flex-1 flex flex-col" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-outline-variant)' }}>
              <div className="flex justify-between items-center mb-4 pb-2" style={{ borderBottom: '1px solid var(--color-outline-variant)' }}>
                <h3 className="font-data-label uppercase tracking-widest" style={{ color: 'var(--color-on-surface-variant)', fontSize: '11px' }}>
                  Batch Queue {queue.length > 0 ? `(${queue.length})` : ''}
                </h3>
                {queue.length > 0 && (
                  <span className="font-data-label" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>
                    Click item to view
                  </span>
                )}
              </div>

              {queue.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 opacity-50">
                  <span className="material-symbols-outlined mb-2" style={{ fontSize: '32px', color: 'var(--color-surface-container-highest)' }}>folder_open</span>
                  <span className="font-data-label uppercase" style={{ color: 'var(--color-on-surface-variant)', fontSize: '10px' }}>Queue Empty</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {queue.map((item) => (
                    <QueueItem
                      key={item.id}
                      item={item}
                      isSelected={selectedQueueId === item.id}
                      onSelect={() => handleSelectQueueItem(item)}
                      onPreview={(url, name) => handleOpenModal(url, name)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadPage;
