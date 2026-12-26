import React, { useEffect, useState } from 'react';
import {
  X,
  BookOpen,
  Gamepad2,
  Sparkles,
  Tv,
  Trophy,
  ChevronLeft,
  ChevronRight,
  ScrollText,
  Calculator,
  HelpCircle,
  CheckCircle2,
  Star,
  Gavel,
  Rocket,
  Music,
  Users
} from 'lucide-react';
import { MUSIC_SHOWS } from '../utils/draftLogic';
import { MusicShowLogo } from './MusicShowStage';

const TUTORIAL_STEPS = [
  {
    step: 1,
    badge: 'STEP 1 · START & SETUP',
    title: '모드 선택 & 나만의 구단 세팅',
    accent: 'from-cyan-400 to-sky-500',
    icon: Gamepad2,
    summary:
      '혼자 즐기는 로컬/AI 대전부터 친구들과 함께하는 온라인 실시간 멀티플레이까지 3단계로 간편하게 시작하세요.',
    highlights: [
      {
        label: '로컬/AI vs 온라인 멀티',
        desc: '로컬은 AI 구단과 즉시 대결하며, 온라인은 6자리 방 코드를 친구에게 공유해 최대 8개 구단이 실시간으로 드래프트합니다.'
      },
      {
        label: '4가지 드래프트 방식',
        desc: '스네이크 · 3R 리버스 스네이크 · 포인트 경매(공개/비밀 입찰 · 직접 호명) · 매 라운드 랜덤 순번 중 원하는 룰을 고를 수 있습니다.'
      },
      {
        label: '4인조 ~ 9인조 & 세대 필터',
        desc: '최종 데뷔 인원(4·5·6·7·9인조), 포함 세대(2~5세대), 동일 그룹 중복 제한, 1R 추첨 룰렛 ON/OFF를 자유롭게 설정하세요.'
      }
    ],
    proTip:
      '입문자라면 [로컬/AI 대전 · 스네이크 · 5인조 · 4구단] 조합으로 시작하면 가장 쾌적하게 한 판을 즐길 수 있어요!'
  },
  {
    step: 2,
    badge: 'STEP 2 · LIVE DRAFT ARENA',
    title: '전략적 지명 · 위시리스트 · 실시간 시너지',
    accent: 'from-pink-500 to-rose-500',
    icon: Star,
    summary:
      '206명의 2~5세대 걸그룹 멤버 중 5대 스탯과 팀 시너지를 고려해 드림 로스터를 완성하세요.',
    highlights: [
      {
        label: '🔍 돋보기 & 필터 검색',
        desc: '카드 좌상단 돋보기로 보컬·댄스·비주얼·퍼포먼스·예능 5대 능력치와 OVR을 확인하고, 세대·소속사·그룹·미지명 그룹 필터로 빠르게 찾으세요.'
      },
      {
        label: '⭐ 위시리스트 예약 큐',
        desc: '노리는 멤버의 별(★)을 눌러 두면 내 턴에 시간이 초과되어도 위시리스트 1순위 멤버가 자동으로 지명됩니다.'
      },
      {
        label: '⚡ AI 턴 바로 진행 & 경매 전략',
        desc: 'AI 턴 동안 여유롭게 다음 픽을 고민하다가 결정을 마쳤다면 [다 골랐어요 · AI 바로 진행] 버튼으로 즉시 넘길 수 있습니다.'
      }
    ],
    proTip:
      '우측 상단 [내 구단 실시간 전력] 패널에서 부족한 스탯과 발동 직전 시너지(예: 소속사 1명 더 영입 시 케미 발동!)를 꼭 확인하세요.'
  },
  {
    step: 3,
    badge: 'STEP 3 · TEAM DEBUT & BRANDING',
    title: '데뷔 그룹명 · 콘셉트 · 도트 라인업 & 포스터',
    accent: 'from-violet-500 to-fuchsia-500',
    icon: Rocket,
    summary:
      '드래프트가 끝나면 내가 만든 구단의 데뷔 그룹명과 콘셉트를 정해 공식 시즌을 개막합니다.',
    highlights: [
      {
        label: '내 팀 전용 브랜딩 (타 구단 열람 잠금)',
        desc: '내가 만든 구단만 그룹명·콘셉트·포스터 테마(네온/매거진/골드)를 편집할 수 있으며, 타 구단은 읽기 전용으로 안전하게 보호됩니다.'
      },
      {
        label: '도트 캐릭터 & 고유 데뷔곡 미리듣기',
        desc: '4대 콘셉트(청량 하이틴 · 걸크러시 · 보컬 디바 · 키치 팝)를 바꿀 때마다 16비트 도트 의상과 16종 고유 데뷔곡이 실시간으로 바뀝니다.'
      },
      {
        label: '고화질 PNG 저장 & 시즌 개막',
        desc: '로스터 포스터를 PNG 1장으로 저장하거나 텍스트로 복사한 뒤, [🎉 팀 데뷔 확정 & 시즌 개막!] 버튼을 누르면 음방 배틀과 시상식이 해금됩니다.'
      }
    ],
    proTip:
      '그룹명에 콘셉트와 어울리는 키워드(예: 걸크러시 + NOVA/CROWN, 청량 + BLOOM/SKY)를 넣으면 브랜딩 케미(+최대 2.0)가 올라 음방 점수에 큰 도움이 됩니다!'
  },
  {
    step: 4,
    badge: 'STEP 4 · 4 MAJOR MUSIC SHOWS',
    title: '4대 음악방송 도트 라이브 배틀 & 5대 집계',
    accent: 'from-sky-400 to-emerald-400',
    icon: Tv,
    summary:
      'KBS 뮤직뱅크 · MBC 쇼! 음악중심 · SBS 인기가요 · Mnet 엠카운트다운 4개 무대에서 실제 방송처럼 1위를 겨룹니다.',
    highlights: [
      {
        label: '그룹별 고유 데뷔곡 & 도트 콘서트 무대',
        desc: '각 팀은 자신만의 콘셉트 LED 무대와 고유 BPM 데뷔곡에 맞춰 인트로 칼군무 → 대형 전환 → 엔딩 요정 클로즈업까지 라이브 공연을 펼칩니다.'
      },
      {
        label: '랜덤 없는 100% 실력·브랜딩 집계',
        desc: '음원 · 음반 · 동영상/SNS · 방송 · 투표(사전/실시간) 5대 점수는 무작위 운이 아니라 멤버 스탯·밸런스·시너지·그룹명·컨셉×방송 궁합·투표로 계산됩니다.'
      },
      {
        label: '4대 음방 관왕 누적 & 대상 연동',
        desc: '4개 방송을 모두 치르며 1위 트로피(관왕)를 쌓아 보세요. 음방 1위 횟수와 총점은 최종 공식 시상식 대상(DAESANG) 점수에도 반영됩니다!'
      }
    ],
    proTip:
      '무대 감상 중 결과가 궁금하다면 우상단 [무대 스킵 · 바로 집계표 보기] 버튼으로 즉시 5대 부문 집계표를 확인할 수 있습니다.'
  },
  {
    step: 5,
    badge: 'STEP 5 · GRAND AWARDS & TRADE',
    title: '공식 시상식 · 우승 투표 · 레이더 비교 & 트레이드',
    accent: 'from-amber-400 to-pink-500',
    icon: Trophy,
    summary:
      '시즌의 대미를 장식하는 MAMA 스타일 도트 시상식과 사후 전력 비교·트레이드까지 모두 즐겨보세요.',
    highlights: [
      {
        label: '사회자(MC) 트로피 수여 도트 시상식',
        desc: '개인상 4부문(비주얼·보컬·예능·가성비) → 팀상 2부문(퍼포먼스·밸런스) → 올해의 걸그룹 대상(DAESANG)까지 레드카펫 입장 및 MC 수여 연출이 펼쳐집니다.'
      },
      {
        label: '참가자 우승 투표 & 5각 레이더 차트',
        desc: '시상식 탭 하단에서 최고의 데뷔 팀에 투표(음방 투표 점수에 실시간 반영!)하고, 레이더 차트로 구단 간 5대 스탯을 정밀 비교할 수 있습니다.'
      },
      {
        label: '사후 1:1 트레이드 (AI 심사 · 거절)',
        desc: '트레이드 제안 시 상대 AI 구단이 OVR·시너지·취약 포지션·에이스 가치를 분석해 손해라면 거절합니다! 온라인 멀티에서는 상대 플레이어가 직접 수락·거절할 수 있습니다.'
      }
    ],
    proTip:
      '상단 헤더의 [📖 게임 가이드]와 [걸그룹 도감] 버튼은 게임 중 언제든지 눌러 다시 확인할 수 있습니다.'
  }
];

const SYNERGY_GUIDE = [
  { icon: '🏢', name: '소속사 케미 / 패밀리십', cond: '동일 소속사 3명 이상 / 5명 이상', bonus: '+1.4 / +2.2' },
  { icon: '🌈', name: '올제너레이션', cond: '2·3·4·5세대 멤버 전원 1명 이상 보유', bonus: '+2.0' },
  { icon: '💞', name: '원조 그룹 찐케미', cond: '같은 원조 걸그룹 2명 / 3명 이상 동반 합류', bonus: '+1.0 / +1.6' },
  { icon: '🎤', name: '화음 폭격기', cond: '보컬 92 이상 에이스 2명 이상', bonus: '+1.2' },
  { icon: '⚡', name: '칼군무 어벤져스', cond: '댄스 92 이상 에이스 2명 이상', bonus: '+1.2' },
  { icon: '👑', name: '비주얼 쇼크', cond: '비주얼 95 이상 센터급 2명 이상', bonus: '+1.2' },
  { icon: '✨', name: '예능 치트키단', cond: '예능/매력 92 이상 멤버 2명 이상', bonus: '+1.0' }
];

const SHOW_AFFINITY_LABEL = {
  musicbank: '보컬 디바 · 청량 하이틴 유리',
  musiccore: '청량 하이틴 · 키치 팝 유리',
  inkigayo: '걸크러시 · 청량 하이틴 유리',
  mcountdown: '걸크러시 · 키치 팝 유리'
};

export default function GuideModal({ open, onClose, initialTab = 'tutorial' }) {
  const [activeTab, setActiveTab] = useState(initialTab); // 'tutorial' | 'rules' | 'formula' | 'faq'
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab || 'tutorial');
      try {
        localStorage.setItem('kor_draft_guide_seen', 'true');
      } catch {
        // ignore
      }
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const currentStep = TUTORIAL_STEPS[stepIdx] || TUTORIAL_STEPS[0];
  const StepIcon = currentStep.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-cyan-400/50 bg-[#0f1526] shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2.5 border-b border-slate-700/80 bg-[#131b31] px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-pink-500 text-slate-950 shadow sm:h-10 sm:w-10 sm:rounded-2xl">
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[9px] font-black tracking-[0.16em] text-cyan-300 sm:text-[10px]">
                KOR 2026 · PLAYER GUIDE
              </div>
              <h2 className="truncate text-sm font-black text-white sm:text-xl">
                튜토리얼 & 공식 가이드
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="가이드 닫기"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-600 bg-slate-800/80 text-slate-300 transition hover:border-pink-400 hover:text-white sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        {/* Navigation Tabs — Single horizontal strip on mobile */}
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto border-b border-slate-800 bg-[#0d1221] px-3 py-2 sm:flex-wrap sm:gap-2 sm:px-5 sm:py-3">
          {[
            { id: 'tutorial', short: '🎮 튜토리얼', label: '🎮 5단계 튜토리얼' },
            { id: 'rules', short: '📜 룰북', label: '📜 드래프트 룰북' },
            { id: 'formula', short: '✨ 시너지·공식', label: '✨ 시너지 · 음방 공식' },
            { id: 'faq', short: '💡 FAQ', label: '💡 꿀팁 & FAQ' }
          ].map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`shrink-0 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11px] font-black transition sm:px-3.5 sm:py-2 sm:text-xs ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                    : 'border-slate-700/80 bg-[#151d33] text-slate-400 hover:border-slate-500 hover:text-slate-200'
                }`}
              >
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content Body */}
        <div className="mobile-scroll flex-1 overflow-y-auto px-3.5 py-4 sm:px-6 sm:py-5">
          {/* ===============================================================
              TAB 1: 5-STEP INTERACTIVE TUTORIAL WALKTHROUGH
             =============================================================== */}
          {activeTab === 'tutorial' && (
            <div className="space-y-4 sm:space-y-5">
              {/* Clickable Stepper Pills — Perfect fit on 375px+ mobile & desktop */}
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {TUTORIAL_STEPS.map((s, idx) => {
                  const isCurrent = idx === stepIdx;
                  const isVisited = idx < stepIdx;
                  const shortTitle =
                    s.step === 1
                      ? '세팅'
                      : s.step === 2
                        ? '드래프트'
                        : s.step === 3
                          ? '데뷔'
                          : s.step === 4
                            ? '음방'
                            : '시상식';
                  return (
                    <button
                      key={s.step}
                      type="button"
                      onClick={() => setStepIdx(idx)}
                      className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-center transition sm:gap-1 sm:px-2 sm:py-2 ${
                        isCurrent
                          ? 'border-cyan-400 bg-cyan-500/20 text-white shadow'
                          : isVisited
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400'
                            : 'border-slate-700/80 bg-[#151c30] text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      <span className="whitespace-nowrap text-[10px] font-black leading-none">
                        <span className="sm:hidden">{s.step}단계</span>
                        <span className="hidden sm:inline">STEP {s.step}</span>
                      </span>
                      <span className="whitespace-nowrap text-[9px] font-bold opacity-85 sm:text-[10px]">
                        {shortTitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Card */}
              <div className="rounded-3xl border border-slate-700/80 bg-gradient-to-br from-[#141c33] via-[#171d36] to-[#1d1530] p-5 shadow-xl sm:p-6">
                <div className="flex flex-wrap items-start gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${currentStep.accent} text-slate-950 shadow-lg`}
                  >
                    <StepIcon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-black tracking-[0.18em] text-cyan-300">
                      {currentStep.badge}
                    </div>
                    <h3 className="mt-0.5 text-xl font-black text-white sm:text-2xl">
                      {currentStep.title}
                    </h3>
                    <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-300 sm:text-sm">
                      {currentStep.summary}
                    </p>
                  </div>
                </div>

                {/* 3 Structured Highlights */}
                <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {currentStep.highlights.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-700/80 bg-slate-950/65 p-4"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                        <span>{item.label}</span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.desc}</p>
                    </div>
                  ))}
                </div>

                {/* Pro Tip Banner */}
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-100">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>
                    <strong className="text-amber-300">실전 꿀팁:</strong> {currentStep.proTip}
                  </span>
                </div>
              </div>

              {/* Prev / Next Navigation Footer — Zero wrapping! */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-slate-600 bg-[#151d33] px-3 py-2 text-xs font-black text-slate-200 transition hover:border-cyan-400 disabled:cursor-not-allowed disabled:opacity-40 sm:gap-1.5 sm:px-4 sm:py-2.5"
                >
                  <ChevronLeft className="h-4 w-4 shrink-0" />
                  <span>이전</span>
                </button>

                <span className="whitespace-nowrap text-xs font-black text-slate-400">
                  {stepIdx + 1} / {TUTORIAL_STEPS.length}
                </span>

                {stepIdx < TUTORIAL_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))}
                    className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 px-4 py-2 text-xs font-black text-slate-950 shadow hover:brightness-110 sm:gap-1.5 sm:px-5 sm:py-2.5"
                  >
                    <span>다음 단계</span>
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 px-4 py-2 text-xs font-black text-slate-950 shadow hover:brightness-110 sm:px-5 sm:py-2.5"
                  >
                    <span>완료 · 게임으로!</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 2: DRAFT RULEBOOK (4 MODES + AUCTION RULES)
             =============================================================== */}
          {activeTab === 'rules' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-cyan-500/40 bg-[#151d33] p-4">
                  <div className="text-sm font-black text-cyan-300">A. 스네이크 드래프트</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    홀수 라운드는 <strong className="text-white">1번 → N번</strong> 정순, 짝수
                    라운드는 <strong className="text-white">N번 → 1번</strong> 역순으로 지명하는
                    가장 공정하고 클래식한 드래프트 방식입니다.
                  </p>
                </div>

                <div className="rounded-2xl border border-pink-500/40 bg-[#151d33] p-4">
                  <div className="text-sm font-black text-pink-300">B. 3R 리버스 스네이크</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    1R 정순, 2R 역순에 이어 <strong className="text-white">3R도 역순</strong>으로
                    진행해 1라운드 후순위 구단의 불리함을 강력하게 보정하는 밸런스 특화 룰입니다.
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-500/40 bg-[#151d33] p-4">
                  <div className="flex items-center gap-1.5 text-sm font-black text-amber-300">
                    <Gavel className="h-4 w-4" />
                    <span>C. 포인트 경매 드래프트</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    각 구단에 <strong className="text-amber-200">1,000P</strong>가 지급됩니다.
                    매물을 <strong className="text-white">랜덤 등장</strong> 또는 구단 순번별{' '}
                    <strong className="text-white">직접 호명(시작가 10P)</strong>으로 올릴 수
                    있으며, <strong className="text-pink-300">비밀 입찰(블라인드)</strong> 옵션을
                    켜면 모든 구단이 동시에 비공개 금액을 제출해 최고가 구단이 낙찰받습니다!
                  </p>
                </div>

                <div className="rounded-2xl border border-violet-500/40 bg-[#151d33] p-4">
                  <div className="text-sm font-black text-violet-300">D. 매 라운드 랜덤 순번</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    매 라운드가 시작될 때마다 지명 순번이 새롭게 추첨됩니다. 예측 불가능한
                    긴장감과 변수를 즐길 수 있는 파티 모드입니다.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-700 bg-slate-950/75 p-4 text-xs leading-relaxed text-slate-300">
                <div className="font-black text-amber-300">📌 경매 최대 입찰가 & 핵심 규정</div>
                <ul className="mt-2 list-disc space-y-1.5 pl-4">
                  <li>
                    <strong className="text-white">최대 입찰 가능액 공식</strong>:{' '}
                    <code className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
                      잔여 포인트 - (남은 빈 슬롯 수 - 1) × 10P
                    </code>{' '}
                    (모든 구단이 로스터를 끝까지 채울 수 있도록 최소 10P씩 자동 유보됩니다.)
                  </li>
                  <li>
                    <strong className="text-white">동일 그룹 중복 제한</strong>: 3단계 설정에서
                    같은 원조 걸그룹 멤버를 최대 1~3명까지 제한하거나 무제한으로 둘 수 있습니다.
                  </li>
                  <li>
                    <strong className="text-white">직전 픽 취소(Undo)</strong>: 로컬 또는 온라인
                    방장만 실수한 직전 픽을 되돌릴 수 있습니다.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 3: SYNERGY & DETERMINISTIC MUSIC SHOW SCORING FORMULA
             =============================================================== */}
          {activeTab === 'formula' && (
            <div className="space-y-5">
              {/* 7 Synergies Table */}
              <div>
                <h3 className="mb-2.5 text-sm font-black text-cyan-300">
                  ✨ 7대 팀 시너지 발동 조건 (팀 OVR · 음방 음반/방송/투표 · 대상 반영)
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SYNERGY_GUIDE.map((syn) => (
                    <div
                      key={syn.name}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-[#151d33] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-black text-white">
                          {syn.icon} {syn.name}
                        </div>
                        <div className="text-[11px] text-slate-400">{syn.cond}</div>
                      </div>
                      <span className="shrink-0 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-black text-amber-200">
                        {syn.bonus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Music Shows Weight & Affinity Matrix */}
              <div>
                <h3 className="mb-2.5 text-sm font-black text-pink-300">
                  📺 4대 음악방송별 5대 항목 가중치 & 컨셉 궁합 (랜덤 0% · 100% 실력 집계)
                </h3>
                <div className="overflow-x-auto rounded-2xl border border-slate-700/80 bg-[#141b2e]">
                  <table className="w-full min-w-[580px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 bg-slate-950/70 text-[11px] text-slate-400">
                        <th className="px-3.5 py-2.5">음악방송</th>
                        <th className="px-2.5 py-2.5 text-center">음원</th>
                        <th className="px-2.5 py-2.5 text-center">음반</th>
                        <th className="px-2.5 py-2.5 text-center">동영상/SNS</th>
                        <th className="px-2.5 py-2.5 text-center">방송</th>
                        <th className="px-2.5 py-2.5 text-center">투표</th>
                        <th className="px-3.5 py-2.5">유리한 콘셉트</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {MUSIC_SHOWS.map((show) => (
                        <tr key={show.id} className="hover:bg-slate-800/30">
                          <td className="px-3.5 py-2.5">
                            <MusicShowLogo showId={show.id} size="sm" />
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-mono font-black text-sky-300">
                            {show.weights.digital}%
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-mono font-black text-slate-200">
                            {show.weights.album}%
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-mono font-black text-pink-300">
                            {show.weights.sns}%
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-mono font-black text-emerald-300">
                            {show.weights.broadcast}%
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-mono font-black text-amber-300">
                            {show.weights.vote}%
                          </td>
                          <td className="px-3.5 py-2.5 text-[11px] font-bold text-cyan-200">
                            {SHOW_AFFINITY_LABEL[show.id]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 text-[11px] text-slate-300 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                    <strong className="text-sky-300">음원 · 음반</strong>: 보컬·비주얼·OVR + 2~3세대
                    대중성 + 팀 시너지 + 데뷔 그룹명 완성도 반영
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                    <strong className="text-pink-300">SNS · 방송 · 투표</strong>: 댄스·퍼포먼스·예능
                    + 4~5세대 화제성 + 5대 스탯 밸런스 + 실제 참가자 우승 투표 반영
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 4: TIPS & FAQ
             =============================================================== */}
          {activeTab === 'faq' && (
            <div className="space-y-3">
              {[
                {
                  icon: Users,
                  q: '친구들과 온라인 멀티플레이는 어떻게 하나요?',
                  a: '[게임 시작] → [온라인 실시간 멀티] 선택 후 방을 만들면 6자리 방 코드가 발급됩니다. 친구들은 메인 화면의 [방 코드로 바로 참가]에 코드를 입력하면 실시간으로 함께 드래프트·채팅·우승 투표를 즐길 수 있습니다.'
                },
                {
                  icon: Music,
                  q: '그룹마다 음방 무대 노래와 도트 캐릭터가 다른가요?',
                  a: '네! 4대 콘셉트별로 4곡씩 총 16곡의 K-POP 데뷔곡이 준비되어 있어 같은 콘셉트를 골라도 팀마다 다른 노래와 BPM으로 무대를 펼칩니다. 도트 캐릭터도 아이돌별 헤어·앞머리·눈매·매력점·16종 트레이드마크(고양이귀·토끼귀·헤드폰·베레모·나비 등)가 반영됩니다.'
                },
                {
                  icon: Trophy,
                  q: '4대 음방 배틀과 공식 시상식 탭이 잠겨 있어요!',
                  a: '먼저 [🚀 팀 데뷔 (로스터 포스터)] 탭에서 내 구단의 데뷔 그룹명과 콘셉트를 정한 뒤 [🎉 팀 데뷔 확정 & 시즌 개막!] 버튼을 눌러야 음방 배틀과 공식 시상식이 열립니다.'
                },
                {
                  icon: Sparkles,
                  q: '플레이 전용 링크(?play=1)는 무엇인가요?',
                  a: 'URL 끝에 ?play=1을 붙여 공유하면 관리자 사진 편집 메뉴가 완전히 숨겨져 플레이어가 안전하게 게임과 도감, 가이드만 이용할 수 있습니다. 관리자가 사진을 수정하면 플레이어 화면에도 실시간 반영됩니다.'
                }
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-700/80 bg-[#151d33] p-4"
                  >
                    <div className="flex items-center gap-2 text-sm font-black text-cyan-200">
                      <Icon className="h-4 w-4 shrink-0 text-pink-400" />
                      <span>Q. {item.q}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.a}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
