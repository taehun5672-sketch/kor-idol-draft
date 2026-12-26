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
    title: '모드 · AI 난이도 · 소속사 자본 & 비밀 미션 세팅',
    accent: 'from-cyan-400 to-sky-500',
    icon: Gamepad2,
    summary:
      '로컬/AI 대전과 온라인 실시간 멀티를 지원하며, AI 지능 난이도와 경매 소속사 자본을 별도로 조합해 나만의 난이도를 설계할 수 있습니다.',
    highlights: [
      {
        label: '4가지 드래프트 & 미스터리 경매',
        desc: '스네이크 · 3R 리버스 · 포인트 경매(직접 호명/랜덤 · ❓아이돌 블라인드 단서 경매 · 🕵️비밀 입찰) · 매 라운드 랜덤 순번을 선택하세요.'
      },
      {
        label: '🤖 AI 난이도 & 🏢 경매 자본 분리 설정',
        desc: '전 모드 공통 AI 난이도(🐣쉬움/⚖️보통/🔥어려움)와 별개로, 경매에서는 내 소속사·상대 AI 자본을 🌱중소(800P)/🏢중견(1,000P)/👑대기업(1,300P)/🎲혼합으로 자유 조합합니다.'
      },
      {
        label: '4~9인조 · 세대 필터 · 🎯 비밀 미션 ON/OFF',
        desc: '데뷔 인원(4·5·6·7·9인조), 세대(2~5세대), 동일 그룹 중복 제한, 1R 추첨 룰렛, 구단별 히든 미션 카드 ON/OFF까지 세밀하게 설정하세요.'
      }
    ],
    proTip:
      '짜릿한 언더독 도전을 원한다면 [포인트 경매 · 🔥 AI 어려움 · 내 구단 🌱중소(800P) vs AI 👑대기업(1,300P)] 조합을 추천합니다!'
  },
  {
    step: 2,
    badge: 'STEP 2 · LIVE DRAFT ARENA',
    title: '전략 지명 · 미스터리 추리 · 소속사 신뢰도 관리',
    accent: 'from-pink-500 to-rose-500',
    icon: Star,
    summary:
      '206명의 2~5세대 걸그룹 중 5대 스탯, 팀 시너지, 전설의 히든 케미 17종, 그리고 경매 소속사 신뢰도까지 챙겨 드림 로스터를 완성하세요.',
    highlights: [
      {
        label: '🔍 돋보기 · ⭐ 위시리스트 예약 큐',
        desc: '돋보기로 실제 기반 5대 스탯과 OVR을 확인하고, 별(★)로 찜해 두면 시간 만료 시 1순위 후보가 자동 지명됩니다. AI 턴은 [바로 진행]으로 즉시 넘길 수 있어요.'
      },
      {
        label: '❓ 아이돌 블라인드(미스터리) 경매',
        desc: '사진·이름·그룹·OVR이 모두 가려진 채 실제 정보 기반 모호한 단서 3개(활동 계보·무대 성향·배경 힌트)만 보고 추리 입찰! 낙찰 순간 정체가 공개됩니다.'
      },
      {
        label: '💖 경매 소속사 신뢰도 & 데뷔 무산',
        desc: '매물을 계속 패스하면 아이돌들의 소속사 선호도·신뢰도가 하락합니다! 타 구단 완료 후 단독으로 남으면 최대 2회 기회만 주어지며, 신뢰도가 바닥나면 보이콧으로 데뷔가 무산됩니다.'
      }
    ],
    proTip:
      '🔥 AI 어려움 난이도에서는 AI가 유저의 히든 케미·약점 포지션을 먼저 끊는 견제 픽(Deny)과 경매 호가 압박을 구사하므로 위시리스트 플랜B를 준비해 두세요!'
  },
  {
    step: 3,
    badge: 'STEP 3 · TEAM DEBUT STUDIO (3-STEP)',
    title: '타이틀곡(Inst) · 4대 파트 배분 · 앵콜 공약 & 매거진 포스터',
    accent: 'from-violet-500 to-fuchsia-500',
    icon: Rocket,
    summary:
      '3단계 데뷔 스튜디오에서 그룹명·콘셉트·실제 K-POP Inst 타이틀곡·파트 배분·1위 앵콜 공약을 완성하고 공식 포스터를 저장하세요.',
    highlights: [
      {
        label: '1️⃣ 콘셉트 & 실제 K-POP Inst 타이틀곡',
        desc: '내 구단만 편집 가능(타 구단 잠금)! 여돌·남돌 실제 K-POP Inst 27곡 중 콘셉트 맞춤 3곡 추천 + 🎲 리롤과 1탭 미리듣기를 지원합니다.'
      },
      {
        label: '2️⃣ 4대 파트 배분 & 1위 앵콜 공약',
        desc: '킬링파트·메인 고음·댄스 브레이크·엔딩요정을 멤버별로 배정해 S등급 보너스 확률을 높이고, 음방 1위 시 펼칠 앵콜 공약(큰절·파트 체인지·생목 라이브)을 고르세요.'
      },
      {
        label: '3️⃣ 매거진 포스터 & 아이폰 사진첩 저장',
        desc: '센터 대형 히어로 배너 + 5대 스탯 통합 바가 담긴 매거진 포스터(네온/화이트/골드)를 PNG 저장(아이폰 공유/길게 눌러 사진첩 저장 지원) 후 시즌을 개막하세요!'
      }
    ],
    proTip:
      '상단 헤더의 🔊 볼륨 믹서에서 [🎵 배경 Inst]와 [🔔 효과음] 음량을 각각 독립적으로 조절할 수 있습니다.'
  },
  {
    step: 4,
    badge: 'STEP 4 · PROMO · 4 MAJOR SHOWS · SEASON 2',
    title: '프로모션 스케줄 · 4대 음방 배틀 · 앵콜 & 2집 컴백',
    accent: 'from-sky-400 to-emerald-400',
    icon: Tv,
    summary:
      '뮤직뱅크·음악중심·인기가요·엠카 4대 음방에서 8프레임 안무와 실제 K-POP Inst, 뽕맛 무대 보너스, 1위 앵콜 무대까지 즐겨보세요.',
    highlights: [
      {
        label: '📅 스페셜 프로모션 스케줄 (활동당 2회)',
        desc: '음방 출격 전 인기 예능·숏폼 챌린지·해외 페스티벌·라디오 라이브 중 2개를 돌려 방송·SNS·음반·음원 부문 버프를 쌓으세요!'
      },
      {
        label: '⚡ 5단계 라이브 무대 · 랜덤 보너스 · 1위 앵콜',
        desc: '1x/2x 배속·스킵 지원! 무대 중 파트 배분·시너지에 따라 화면 반짝임 + 띠링! 보너스 점수 팝업이 터지며, 1위 확정 직후 공약 앵콜 무대가 연출됩니다.'
      },
      {
        label: '🔥 시즌 2 컴백 (1집 → 2집) & 실시간 연예 속보',
        desc: '1집 활동 후 새 콘셉트·신곡으로 2집 컴백이 가능하며, 1·2집 누적 관왕이 연말 대상에 합산됩니다. 주요 이벤트마다 연예 속보와 팬덤 댓글이 실시간 업데이트됩니다.'
      }
    ],
    proTip:
      '비밀 미션을 ON으로 켰다면 달성 시 음방 집계표에 +300~380점의 미션 보너스가 추가되어 승부를 뒤집을 수 있습니다!'
  },
  {
    step: 5,
    badge: 'STEP 5 · GRAND AWARDS · HALL OF FAME · TRADE',
    title: '공식 시상식(하이라이트 직캠) · 명예의 전당 · 트레이드',
    accent: 'from-amber-400 to-pink-500',
    icon: Trophy,
    summary:
      'MAMA 스타일 도트 시상식과 수상자 직캠 자동 감상, 역대 걸그룹 왕중왕전, 사후 1:1 트레이드까지 끝없이 즐길 수 있습니다.',
    highlights: [
      {
        label: '🏆 시상식 & 수상자 하이라이트 직캠 (O/X)',
        desc: '개인상 4부문 → 팀상 2부문 → 올해의 대상까지 사회자(MC) 트로피 수여 연출! 직캠 O 설정 시 수상자 발표 직후 앱 내에서 15초 하이라이트 직캠이 자동 재생(시청 중 시상식 일시정지)됩니다.'
      },
      {
        label: '👑 명예의 전당 & 역대 걸그룹 왕중왕전',
        desc: '완성한 내 데뷔 걸그룹을 명예의 전당에 영구 저장하고, 역대 저장 팀들을 불러와 올스타 왕중왕전 음방·시상식을 다시 개최할 수 있습니다.'
      },
      {
        label: '🤝 5각 레이더 & 난이도 연동 1:1 트레이드',
        desc: '우승 투표(음방 점수 반영)와 레이더 비교는 물론, AI 난이도에 따라 협상 기준이 달라지는 1:1 트레이드(손해 제안 시 AI 거절)를 즐겨보세요.'
      }
    ],
    proTip:
      '상단 헤더의 [📖 가이드], [📚 도감], [👑 명예의 전당], [🔊 볼륨 믹서]는 게임 중 언제든지 바로 열 수 있습니다.'
  }
];

const SYNERGY_GUIDE = [
  { icon: '🏢', name: '소속사 케미 / 패밀리십', cond: '동일 소속사 3명 이상 / 5명 이상', bonus: '+1.4 / +2.2' },
  { icon: '🌈', name: '올제너레이션', cond: '2·3·4·5세대 멤버 전원 1명 이상 보유', bonus: '+2.0' },
  { icon: '💞', name: '원조 그룹 찐케미', cond: '같은 원조 걸그룹 2명 / 3명 이상 동반 합류', bonus: '+1.0 / +1.6' },
  { icon: '🌟', name: '전설의 히든 케미 (17종)', cond: '안녕즈·지민정·연습생/보컬/비주얼 레전드 듀오·트리오 조합', bonus: '+1.2 ~ +2.0' },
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
                    소속사 규모별 자본(<strong className="text-emerald-300">중소 800P</strong> ·{' '}
                    <strong className="text-cyan-300">중견 1,000P</strong> ·{' '}
                    <strong className="text-amber-300">대기업 1,300P</strong>)으로 경쟁합니다.{' '}
                    <strong className="text-white">직접 호명 / 랜덤 등장</strong>은 물론,{' '}
                    <strong className="text-fuchsia-300">❓ 아이돌 블라인드(미스터리)</strong> 및{' '}
                    <strong className="text-violet-300">🕵️ 비밀 입찰(금액 비공개)</strong> 옵션을
                    자유롭게 조합할 수 있습니다!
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

              {/* AI Difficulty & Agency Budget Independence Rule Card */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-rose-500/40 bg-[#17182c] p-4 text-xs leading-relaxed text-slate-300">
                  <div className="font-black text-rose-300">🤖 AI 난이도 3단계 (전 모드 공통 · 예산 별개)</div>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    <li>
                      <strong className="text-emerald-300">🐣 쉬움</strong>: 느슨한 스카우팅 · 보수적 입찰 · 관대한 트레이드
                    </li>
                    <li>
                      <strong className="text-cyan-300">⚖️ 보통</strong>: OVR · 취약 포지션 · 시너지를 균형 있게 고려
                    </li>
                    <li>
                      <strong className="text-rose-200">🔥 어려움</strong>: S급 선점 · 유저 히든 케미/약점{' '}
                      <strong className="text-white">견제 픽(Deny)</strong> · 경매 미끼 호명/호가 압박 · 깐깐한 트레이드
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-fuchsia-500/40 bg-[#1b142d] p-4 text-xs leading-relaxed text-slate-300">
                  <div className="font-black text-fuchsia-300">❓ 아이돌 블라인드 경매 (미스터리 단서)</div>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    <li>
                      사진·이름·그룹명·활동곡·정확한 OVR과 5대 스탯이 모두 <strong className="text-white">비공개(??)</strong>됩니다.
                    </li>
                    <li>
                      실제 정보 기반의 모호한 <strong className="text-fuchsia-200">3가지 단서</strong>(세대 계보·그룹 규모 / 포지션·성향 / 기획사 계열·활동명 글자수)만 보고 &ldquo;얜가? 아닌가?&rdquo; 추리 입찰합니다.
                    </li>
                    <li>
                      낙찰 순간 <strong className="text-amber-300">🎭 정체 공개!</strong> 연출이 뜨며 AI도 노이즈가 섞인 추정가로 입찰합니다.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-700 bg-slate-950/75 p-4 text-xs leading-relaxed text-slate-300">
                <div className="font-black text-amber-300">📌 경매 소속사 신뢰도 · 최대 입찰가 & 핵심 규정</div>
                <ul className="mt-2 list-disc space-y-1.5 pl-4">
                  <li>
                    <strong className="text-pink-300">💖 소속사 신뢰도 & 단계별 아이돌 선호도 페널티</strong>:
                    경매에서 패스를 누적할수록 아이돌들이 타 소속사를 선호하게 되어 <strong className="text-white">체감 입찰가 페널티</strong>가 점점 커집니다!
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                      <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-2 py-1 text-[10.5px]">
                        <div className="font-black text-emerald-300">패스 0회</div>
                        <div>공정 경쟁 (0P)</div>
                      </div>
                      <div className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2 py-1 text-[10.5px]">
                        <div className="font-black text-cyan-300">패스 1회</div>
                        <div>동점 시 타사 우선</div>
                      </div>
                      <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2 py-1 text-[10.5px]">
                        <div className="font-black text-amber-300">패스 2회</div>
                        <div>20P 근소 차 타사행</div>
                      </div>
                      <div className="rounded-lg border border-orange-400/40 bg-orange-500/10 px-2 py-1 text-[10.5px]">
                        <div className="font-black text-orange-300">패스 3회</div>
                        <div>40P 차이까지 타사행</div>
                      </div>
                      <div className="col-span-2 rounded-lg border border-rose-400/50 bg-rose-500/15 px-2 py-1 text-[10.5px] sm:col-span-1">
                        <div className="font-black text-rose-200">패스 4회+</div>
                        <div>70P 차이까지 타사행!</div>
                      </div>
                    </div>
                  </li>
                  <li>
                    <strong className="text-rose-300">🚨 단독 잔여 마감 & 데뷔 무산</strong>: 타 구단이
                    모두 결성된 뒤 혼자만 남으면 <strong className="text-white">최대 2회</strong>만 추가
                    패스 가능하며, 신뢰도 0% 상태에서 영입을 못 하면{' '}
                    <strong className="text-rose-200">💔 아이돌 보이콧으로 데뷔 무산(DEBUT FAILED)</strong>됩니다!
                  </li>
                  <li>
                    <strong className="text-white">최대 입찰 가능액 공식</strong>:{' '}
                    <code className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
                      잔여 포인트 - (남은 빈 슬롯 수 - 1) × 10P
                    </code>{' '}
                    (모든 구단이 로스터를 끝까지 채울 수 있도록 최소 10P씩 자동 유보됩니다.)
                  </li>
                  <li>
                    <strong className="text-white">동일 그룹 중복 제한 & Undo</strong>: 3단계에서
                    동일 그룹 최대 1~3명 제한을 설정할 수 있으며, 방장만 실수한 직전 픽을 취소(Undo)할 수 있습니다.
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
              {/* 8 Synergies Table */}
              <div>
                <h3 className="mb-2.5 text-sm font-black text-cyan-300">
                  ✨ 7대 기본 시너지 + 🌟 전설의 히든 케미 17종 (OVR · 음방 · 대상 반영)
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
                  📺 4대 음악방송별 5대 항목 가중치 + 무대 보너스 · 프로모션 · 비밀 미션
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
                    <strong className="text-sky-300">5대 부문 기본 점수</strong>: 실제 기반 5대 스탯 ·
                    팀 시너지/히든 케미 · 그룹명·콘셉트 궁합 · 📅 스페셜 프로모션 스케줄 버프 · 참가자 투표가 정밀 반영됩니다.
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                    <strong className="text-amber-300">⚡ 무대 보너스 & 🎯 미션 · 🔥 2집 컴백</strong>:
                    4대 파트 배분(S등급)과 시너지로 무대 보너스 확률이 높아지며, 비밀 미션 달성(+300~380점)과 1집+2집 누적 관왕이 연말 대상에 합산됩니다!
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
                  q: '데뷔 타이틀곡과 음방 무대 음악은 어떻게 나오나요?',
                  a: '여돌·남돌 실제 K-POP 공식 Inst 27곡이 수록되어 있어 콘셉트별 추천 3곡 + 🎲 리롤로 선택할 수 있으며, 1탭 미리듣기와 1x/2x 배속·스킵을 지원합니다. 상단 🔊 볼륨 믹서에서 배경 Inst와 효과음 볼륨을 따로 조절하세요.'
                },
                {
                  icon: Trophy,
                  q: '아이폰에서 데뷔 포스터 사진 저장과 시상식 직캠은 어떻게 이용하나요?',
                  a: '팀 데뷔 [3️⃣ 포스터]에서 PNG 저장을 누르면 미리보기 모달이 열립니다. [사진첩 저장 · 공유]를 눌러 [이미지 저장]을 선택하거나, 포스터 이미지를 길게 눌러 [사진에 저장]할 수 있습니다. 시상식 수상자 직캠은 상단 [직캠 O/X] 버튼으로 각자 켜고 끌 수 있습니다.'
                },
                {
                  icon: Gavel,
                  q: '경매에서 계속 패스하면 어떤 불이익이 생기나요?',
                  a: '패스가 쌓일수록 아이돌들의 소속사 선호도가 떨어져 [동점 시 타사 우선(1회) → 20P 근소 차 타사행(2회) → 40P(3회) → 70P(4회+)]까지 체감 입찰가 페널티가 커집니다! 공개 경매와 비밀 입찰 모두 적용되며, 단독 잔여 시 최대 2회 안에 영입하지 못하면 아이돌 보이콧으로 데뷔가 무산됩니다.'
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
