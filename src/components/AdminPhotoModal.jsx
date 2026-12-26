import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Upload,
  Download,
  CloudUpload,
  Copy,
  Check,
  Youtube,
  AlertTriangle,
  Search,
  Sparkles,
  Trash2,
  ClipboardPaste
} from 'lucide-react';
import { IDOLS, GEN_LABELS } from '../data/idols';
import PhotoCard, { extractYoutubeId, resolvePhotoSource } from './PhotoCard';

const TEXT_THEME_OPTIONS = [
  { id: 'auto', label: '자동' },
  { id: 'dark', label: '어두운·무대' },
  { id: 'light', label: '밝은·흰배경' },
  { id: 'gen', label: '세대 톤' }
];

const PRINTED_NAME_CHANNELS = [
  'm2',
  'sbskpop',
  '스브스케이팝',
  'kbs kpop',
  'mbckpop',
  'studio choom',
  'inkigayo',
  'musicbank'
];

/**
 * Resize and compress uploaded/pasted image to 16:9 JPEG data URL
 * so multiple custom photos fit safely within Firestore's 1MB document limit.
 */
function compressImageFile(file, maxWidth = 420, quality = 0.74) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const targetW = Math.min(maxWidth, img.width || maxWidth);
        const targetH = Math.round((targetW * 9) / 16);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));

        // Center-crop to 16:9
        const srcRatio = img.width / img.height;
        const dstRatio = 16 / 9;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('이미지 로드 실패'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('파일 읽기 실패'));
    reader.readAsDataURL(file);
  });
}

/**
 * Admin-Only Photo Management, YouTube API v3 Batch Collector & Live Cloud Publisher
 */
export default function AdminPhotoModal({
  open,
  onClose,
  liveMaster,
  onUpdateLiveMaster,
  syncStatus
}) {
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState('all'); // 'all' | 'missing' | 2 | 3 | 4 | 5
  const [selectedIdolId, setSelectedIdolId] = useState(IDOLS[0]?.id || '');
  const [ytInputs, setYtInputs] = useState({});
  const [ytApiKey, setYtApiKey] = useState(() => {
    try {
      return localStorage.getItem('kor_yt_api_key') || '';
    } catch {
      return '';
    }
  });
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchLog, setBatchLog] = useState('');
  const [copiedPlayLink, setCopiedPlayLink] = useState(false);
  const [toast, setToast] = useState('');
  const fileInputRef = useRef(null);
  const jsonInputRef = useRef(null);
  const uploadTargetIdRef = useRef(null);
  const abortBatchRef = useRef(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  // Compute missing photos across ALL generations immediately
  const missingIdols = useMemo(
    () =>
      IDOLS.filter((idol) => {
        const src = resolvePhotoSource(idol, liveMaster);
        return src.kind === 'none';
      }),
    [liveMaster]
  );

  const filteredIdols = useMemo(() => {
    const q = search.trim().toLowerCase();
    return IDOLS.filter((idol) => {
      if (genFilter === 'missing') {
        if (resolvePhotoSource(idol, liveMaster).kind !== 'none') return false;
      } else if (genFilter !== 'all' && idol.gen !== Number(genFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        idol.name.toLowerCase().includes(q) ||
        idol.group.toLowerCase().includes(q) ||
        idol.song.toLowerCase().includes(q) ||
        idol.agency.toLowerCase().includes(q)
      );
    });
  }, [search, genFilter, liveMaster]);

  // Global Ctrl+V clipboard image paste into currently selected idol card
  useEffect(() => {
    if (!open) return undefined;
    const handlePaste = async (e) => {
      const items = e.clipboardData?.items;
      if (!items || !selectedIdolId) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) return;
          try {
            const dataUrl = await compressImageFile(file);
            applyCardChange(selectedIdolId, {
              photo: dataUrl,
              textMode: 'full'
            });
            const target = IDOLS.find((i) => i.id === selectedIdolId);
            showToast(`📋 ${target?.name || ''} 카드에 클립보드 이미지를 붙여넣고 실시간 배포했습니다.`);
          } catch (err) {
            showToast(`이미지 처리 오류: ${err.message}`);
          }
          return;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [open, selectedIdolId, liveMaster]);

  if (!open) return null;

  const applyCardChange = (
    idolId,
    { photo, textMode, textTheme, songBottom, photoPos, removePhoto = false }
  ) => {
    const nextPhotos = { ...(liveMaster?.photos || {}) };
    const nextModes = { ...(liveMaster?.textModes || {}) };
    const nextThemes = { ...(liveMaster?.textThemes || {}) };
    const nextBottoms = { ...(liveMaster?.songBottoms || {}) };
    const nextPositions = { ...(liveMaster?.photoPositions || {}) };

    if (removePhoto) {
      delete nextPhotos[idolId];
    } else if (photo !== undefined) {
      nextPhotos[idolId] = photo;
    }
    if (textMode !== undefined) {
      nextModes[idolId] = textMode;
    }
    if (textTheme !== undefined) {
      nextThemes[idolId] = textTheme;
    }
    if (songBottom !== undefined) {
      nextBottoms[idolId] = songBottom;
    }
    if (photoPos !== undefined) {
      if (photoPos === '') {
        delete nextPositions[idolId];
      } else {
        nextPositions[idolId] = photoPos;
      }
    }

    onUpdateLiveMaster({
      photos: nextPhotos,
      textModes: nextModes,
      textThemes: nextThemes,
      songBottoms: nextBottoms,
      photoPositions: nextPositions
    });
  };

  const handleApplyYoutubeUrl = (idol) => {
    const raw = (ytInputs[idol.id] || '').trim();
    if (!raw) return;
    const ytId = extractYoutubeId(raw);
    if (ytId) {
      applyCardChange(idol.id, { photo: `yt:${ytId}` });
      setYtInputs((prev) => ({ ...prev, [idol.id]: '' }));
      showToast(`✅ ${idol.name} 유튜브 썸네일 적용 및 실시간 배포 완료`);
    } else if (/^https?:\/\//i.test(raw)) {
      applyCardChange(idol.id, { photo: raw });
      setYtInputs((prev) => ({ ...prev, [idol.id]: '' }));
      showToast(`✅ ${idol.name} 이미지 URL 적용 및 실시간 배포 완료`);
    } else {
      showToast('유효한 YouTube URL/ID 또는 이미지 URL을 입력해 주세요.');
    }
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetIdRef.current;
    e.target.value = '';
    if (!file || !targetId) return;
    try {
      const dataUrl = await compressImageFile(file);
      applyCardChange(targetId, { photo: dataUrl, textMode: 'full' });
      const idol = IDOLS.find((i) => i.id === targetId);
      showToast(`🖼️ ${idol?.name || ''} 사진 업로드 및 실시간 배포 완료`);
    } catch (err) {
      showToast(`업로드 실패: ${err.message}`);
    }
  };

  const handleDropOnCard = async (e, idol) => {
    e.preventDefault();
    setSelectedIdolId(idol.id);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      try {
        const dataUrl = await compressImageFile(file);
        applyCardChange(idol.id, { photo: dataUrl, textMode: 'full' });
        showToast(`📥 ${idol.name} 드래그&드롭 사진 등록 완료`);
      } catch (err) {
        showToast(`드롭 오류: ${err.message}`);
      }
      return;
    }
    const droppedText = e.dataTransfer?.getData('text/plain');
    if (droppedText) {
      const ytId = extractYoutubeId(droppedText);
      if (ytId) {
        applyCardChange(idol.id, { photo: `yt:${ytId}` });
        showToast(`🎬 ${idol.name} 유튜브 링크 드롭 등록 완료`);
      }
    }
  };

  // YouTube Data API v3 Batch Collector
  const handleBatchYoutubeCollect = async () => {
    const key = ytApiKey.trim();
    if (!key) {
      showToast('YouTube Data API v3 키를 먼저 입력해 주세요.');
      return;
    }
    try {
      localStorage.setItem('kor_yt_api_key', key);
    } catch {
      // ignore
    }

    const targets = missingIdols.slice(0, 30); // Batch up to 30 missing per click to protect API quota
    if (!targets.length) {
      showToast('모든 멤버의 사진이 이미 등록되어 있습니다!');
      return;
    }

    setBatchRunning(true);
    abortBatchRef.current = false;
    setBatchLog(`0/${targets.length} 수집 시작...`);

    const nextPhotos = { ...(liveMaster?.photos || {}) };
    const nextModes = { ...(liveMaster?.textModes || {}) };
    const nextThemes = { ...(liveMaster?.textThemes || {}) };
    let successCount = 0;

    for (let i = 0; i < targets.length; i += 1) {
      if (abortBatchRef.current) break;
      const idol = targets[i];
      setBatchLog(`[${i + 1}/${targets.length}] ${idol.group} ${idol.name} 직캠 검색 중...`);
      try {
        const query = encodeURIComponent(`${idol.group} ${idol.name} ${idol.song} 입덕직캠`);
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=3&q=${query}&key=${encodeURIComponent(
          key
        )}`;
        const res = await fetch(url);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `HTTP ${res.status}`);
        }
        const json = await res.json();
        const item = json.items?.[0];
        if (item?.id?.videoId) {
          nextPhotos[idol.id] = `yt:${item.id.videoId}`;
          const ch = (item.snippet?.channelTitle || '').toLowerCase();
          const year = new Date(item.snippet?.publishedAt || '2019-01-01').getFullYear();
          const isOfficialFancam =
            year >= 2020 && PRINTED_NAME_CHANNELS.some((kw) => ch.includes(kw));
          nextModes[idol.id] = isOfficialFancam ? 'songOnly' : 'full';
          successCount += 1;
        }
      } catch (err) {
        setBatchLog(`중단됨 (${err.message}). 수집된 ${successCount}건 반영 중...`);
        break;
      }
    }

    onUpdateLiveMaster({
      photos: nextPhotos,
      textModes: nextModes,
      textThemes: nextThemes,
      songBottoms: liveMaster?.songBottoms || {},
      photoPositions: liveMaster?.photoPositions || {}
    });

    setBatchRunning(false);
    setBatchLog(`완료: ${successCount}명 자동 수집 및 클라우드 배포 완료`);
    showToast(`🎬 YouTube 일괄 수집 완료 (${successCount}명)`);
  };

  // Export JSON backup
  const handleExportJson = () => {
    const payload = {
      app: 'IDOL DRAFT ARENA (KOR 2026)',
      exportedAt: new Date().toISOString(),
      photos: liveMaster?.photos || {},
      textModes: liveMaster?.textModes || {},
      textThemes: liveMaster?.textThemes || {},
      songBottoms: liveMaster?.songBottoms || {},
      photoPositions: liveMaster?.photoPositions || {}
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KOR_2026_LIVE_MASTER_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 JSON 백업 파일을 다운로드했습니다.');
  };

  // Import JSON backup
  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        onUpdateLiveMaster({
          photos: parsed.photos || {},
          textModes: parsed.textModes || {},
          textThemes: parsed.textThemes || {},
          songBottoms: parsed.songBottoms || {},
          photoPositions: parsed.photoPositions || {}
        });
        showToast('📂 JSON 백업을 불러와 클라우드에 실시간 배포했습니다.');
      } catch {
        showToast('올바른 JSON 백업 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
  };

  // Copy clean player link (default URL is now 100% locked for all non-admin visitors!)
  const handleCopyPlayLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    url.searchParams.delete('play');
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedPlayLink(true);
      showToast('🔗 안전한 플레이어 공유 링크를 복사했습니다! (기본 주소 자동 잠금)');
      setTimeout(() => setCopiedPlayLink(false), 2200);
    } catch {
      showToast(`복사 실패 — 직접 복사: ${url.toString()}`);
    }
  };

  const registeredCount = IDOLS.length - missingIdols.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-cyan-500/40 bg-[#101524] shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hidden File Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelected}
        />
        <input
          ref={jsonInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={handleImportJson}
        />

        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/80 bg-[#171f35] px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[11px] font-black text-cyan-300">
                KOR ADMIN STUDIO
              </span>
              <h2 className="text-base font-black text-white sm:text-lg">
                📸 사진 관리 · YouTube 수집 · 실시간 클라우드 배포
              </h2>
            </div>
            <p className="mt-0.5 text-xs font-medium text-slate-400">
              등록 현황: <strong className="text-cyan-300">{registeredCount}</strong> / {IDOLS.length}명
              {' · '}
              동기화 상태:{' '}
              <span
                className={
                  syncStatus === 'synced'
                    ? 'font-bold text-emerald-400'
                    : syncStatus === 'saving'
                      ? 'font-bold text-amber-300'
                      : 'font-bold text-slate-300'
                }
              >
                {syncStatus === 'synced'
                  ? '● 클라우드 실시간 배포됨 (kor_live_master/main)'
                  : syncStatus === 'saving'
                    ? '● 클라우드 배포 중...'
                    : '● 대기 중'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPlayLink}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-3 py-2 text-xs font-black text-emerald-200 transition hover:bg-emerald-500/30"
            >
              {copiedPlayLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>플레이어 공유 링크 복사</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateLiveMaster(liveMaster)}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-3 py-2 text-xs font-black text-cyan-200 transition hover:bg-cyan-500/30"
            >
              <CloudUpload className="h-4 w-4" />
              <span>즉시 클라우드 배포</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-1 rounded-xl border border-slate-600 bg-slate-800 px-2.5 py-2 text-xs font-bold text-slate-200 hover:border-slate-400"
            >
              <Download className="h-3.5 w-3.5" />
              <span>JSON 백업</span>
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="flex items-center gap-1 rounded-xl border border-slate-600 bg-slate-800 px-2.5 py-2 text-xs font-bold text-slate-200 hover:border-slate-400"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>JSON 불러오기</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-600 bg-slate-800 p-2 text-slate-300 hover:border-rose-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Toast Banner */}
        {toast && (
          <div className="bg-cyan-500/20 px-5 py-2 text-center text-xs font-bold text-cyan-200 border-b border-cyan-400/30">
            {toast}
          </div>
        )}

        {/* Section 1: Missing Photos Alert Bar Across All Generations */}
        <div className="border-b border-slate-800 bg-[#141b2e] px-5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-black text-amber-300">
                전 세대 사진 미등록 멤버 ({missingIdols.length}명)
              </span>
              {missingIdols.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGenFilter('missing')}
                  className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/35"
                >
                  미등록만 모아보기
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <ClipboardPaste className="h-3.5 w-3.5 text-cyan-400" />
              <span>카드 선택 후 Ctrl+V 이미지 붙여넣기 · 드래그&드롭 지원</span>
            </div>
          </div>

          {missingIdols.length > 0 ? (
            <div className="mt-2 flex max-h-16 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {missingIdols.slice(0, 45).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedIdolId(m.id);
                    setSearch(m.name);
                    setGenFilter('all');
                  }}
                  className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold text-amber-100 hover:border-amber-300 hover:bg-amber-500/25"
                >
                  {m.gen}G · {m.group} {m.name}
                </button>
              ))}
              {missingIdols.length > 45 && (
                <span className="px-2 py-0.5 text-[11px] font-bold text-slate-400">
                  +{missingIdols.length - 45}명 더 있음
                </span>
              )}
            </div>
          ) : (
            <div className="mt-1 text-xs font-bold text-emerald-400">
              🎉 전 세대 {IDOLS.length}명 모두 사진 등록 완료!
            </div>
          )}
        </div>

        {/* Section 2: YouTube Data API v3 Batch Collector + Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#121829] px-5 py-3">
          {/* YouTube Batch Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/30 px-2.5 py-1.5">
              <Youtube className="h-4 w-4 text-rose-400" />
              <input
                type="password"
                value={ytApiKey}
                onChange={(e) => setYtApiKey(e.target.value)}
                placeholder="YouTube Data API v3 키 입력"
                className="w-48 bg-transparent text-xs font-medium text-white placeholder-slate-400 outline-none sm:w-56"
              />
            </div>
            {!batchRunning ? (
              <button
                type="button"
                onClick={handleBatchYoutubeCollect}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 px-3 py-1.5 text-xs font-black text-white shadow hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>미등록 30명 YouTube 일괄 수집</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  abortBatchRef.current = true;
                }}
                className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-black text-white"
              >
                수집 중지
              </button>
            )}
            {batchLog && <span className="text-xs font-semibold text-cyan-300">{batchLog}</span>}
          </div>

          {/* Search & Gen Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="이름·그룹·노래 검색..."
                className="w-36 bg-transparent text-xs text-white placeholder-slate-500 outline-none sm:w-44"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1">
              {[
                { id: 'all', label: '전체' },
                { id: 'missing', label: '미등록' },
                { id: 2, label: '2세대' },
                { id: 3, label: '3세대' },
                { id: 4, label: '4세대' },
                { id: 5, label: '5세대' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGenFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                    genFilter === tab.id
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Section 3: Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredIdols.map((idol) => {
              const isSelected = selectedIdolId === idol.id;
              const currentSrc = resolvePhotoSource(idol, liveMaster);
              const explicitMode = liveMaster?.textModes?.[idol.id];
              const isSongOnly =
                explicitMode === 'songOnly' ||
                (explicitMode !== 'full' && currentSrc.kind === 'youtube' && idol.hasPrintedName);
              const currentTheme = liveMaster?.textThemes?.[idol.id] || 'auto';
              const currentBottom = liveMaster?.songBottoms?.[idol.id] ?? idol.songBottom ?? 42;
              const currentPos = liveMaster?.photoPositions?.[idol.id] ?? idol.photoPos ?? '';

              return (
                <div
                  key={idol.id}
                  onClick={() => setSelectedIdolId(idol.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDropOnCard(e, idol)}
                  className={`flex flex-col gap-2.5 rounded-2xl border p-3 transition ${
                    isSelected
                      ? 'border-cyan-400 bg-[#1a2440] shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                      : 'border-slate-700/80 bg-[#151c30] hover:border-slate-500'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <span className="font-black text-white">{idol.name}</span>
                      <span className="ml-1.5 font-semibold text-slate-400">
                        {idol.group} · {GEN_LABELS[idol.gen]}
                      </span>
                    </div>
                    {currentSrc.kind !== 'none' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          applyCardChange(idol.id, { removePhoto: true });
                        }}
                        title="등록된 사진 제거"
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                        미등록
                      </span>
                    )}
                  </div>

                  {/* Live Preview PhotoCard */}
                  <PhotoCard idol={idol} liveMaster={liveMaster} compact />

                  {/* Fast YouTube URL / File Upload Controls */}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={ytInputs[idol.id] || ''}
                      onChange={(e) =>
                        setYtInputs((prev) => ({ ...prev, [idol.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyYoutubeUrl(idol);
                      }}
                      placeholder="YouTube URL/ID 붙여넣기"
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApplyYoutubeUrl(idol);
                      }}
                      className="rounded-lg bg-cyan-500 px-2.5 py-1.5 text-[11px] font-black text-slate-950 hover:bg-cyan-400"
                    >
                      적용
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        uploadTargetIdRef.current = idol.id;
                        fileInputRef.current?.click();
                      }}
                      title="파일 업로드"
                      className="rounded-lg border border-slate-600 bg-slate-800 p-1.5 text-slate-200 hover:border-cyan-400"
                    >
                      <Upload className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* 1-Click SongOnly / Full Toggle + Contrast Theme Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        applyCardChange(idol.id, {
                          textMode: isSongOnly ? 'full' : 'songOnly'
                        });
                      }}
                      className={`whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-black transition ${
                        isSongOnly
                          ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                          : 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                      }`}
                    >
                      {isSongOnly ? '🎵 노래만' : '📝 전체글'}
                    </button>

                    <div className="flex flex-wrap items-center gap-0.5">
                      {TEXT_THEME_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            applyCardChange(idol.id, { textTheme: opt.id });
                          }}
                          className={`whitespace-nowrap rounded px-1.5 py-1 text-[10px] font-bold transition ${
                            currentTheme === opt.id
                              ? 'bg-white text-slate-950'
                              : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4-1: Fine-tune Song Height (songBottom) & Portrait Face Position */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-700/60 pt-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-400">↕높이</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          applyCardChange(idol.id, {
                            songBottom: Math.max(15, currentBottom - 2)
                          });
                        }}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-black text-slate-200 hover:bg-slate-700"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-mono text-[10px] font-black text-cyan-300">
                        {currentBottom}%
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          applyCardChange(idol.id, {
                            songBottom: Math.min(72, currentBottom + 2)
                          });
                        }}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-black text-slate-200 hover:bg-slate-700"
                      >
                        +
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {[
                        { val: '', label: '기본' },
                        { val: '50% 15%', label: '얼굴상단' },
                        { val: 'contain-blur', label: '블러핏' }
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            applyCardChange(idol.id, { photoPos: p.val });
                          }}
                          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                            currentPos === p.val
                              ? 'bg-pink-400 text-slate-950'
                              : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
