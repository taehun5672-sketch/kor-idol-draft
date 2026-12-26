/**
 * IDOL DRAFT ARENA (KOR 2026) — 2nd~5th Gen K-POP Girl Group Database (206 Members)
 * Individually Researched K-POP Stat Ratings (57 ~ 99):
 * - Every member's [vocal, dance, visual, perf, variety] is individually assigned based on
 *   real-world K-POP official positions, live vocal/dance skill, visual/center stature,
 *   stage charisma/rap impact, and variety show track record.
 */

const makeIdol = (
  id,
  name,
  group,
  gen,
  song,
  agency,
  [vocal, dance, visual, perf, variety],
  defaultYoutubeId = '',
  hasPrintedName = true,
  songBottom = 42,
  fullBottom = 0,
  photoPos = ''
) => {
  const ovr = Math.round((vocal + dance + visual + perf + variety) / 5);
  return {
    id,
    name,
    group,
    gen,
    song,
    agency,
    stats: { vocal, dance, visual, perf, variety },
    ovr,
    defaultYoutubeId,
    hasPrintedName,
    songBottom,
    fullBottom,
    photoPos
  };
};

export const IDOLS = [
  // =========================================================================
  // 2세대 (2nd Gen) — 36명
  // =========================================================================
  // 소녀시대 (SM)
  makeIdol('g2_taeyeon', '태연', '소녀시대', 2, '다시 만난 세계', 'SM', [99, 75, 94, 92, 92], '7cyAd8NNYpE', true, 47),
  makeIdol('g2_yoona', '윤아', '소녀시대', 2, 'Gee', 'SM', [73, 87, 99, 87, 94], 'HRJaLCmHY_w', true, 47),
  makeIdol('g2_seohyun', '서현', '소녀시대', 2, '소원을 말해봐', 'SM', [91, 82, 92, 85, 80], '3fq-U98PMpw', true, 47),
  makeIdol('g2_tiffany', '티파니', '소녀시대', 2, 'Lion Heart', 'SM', [90, 77, 91, 89, 90], 'dJGUgbSlONg', true, 47),
  makeIdol('g2_hyoyeon', '효연', '소녀시대', 2, 'I GOT A BOY', 'SM', [64, 99, 79, 94, 93], 'SDU_ZcTG2z8', true, 35),
  makeIdol('g2_yuri', '유리', '소녀시대', 2, 'Oh!', 'SM', [74, 92, 91, 89, 93], 'jRBMimcYnWY', true, 35),
  makeIdol('g2_sooyoung', '수영', '소녀시대', 2, 'FOREVER 1', 'SM', [74, 88, 90, 88, 95], 'XIHVv2ZQpPA', true, 47),
  makeIdol('g2_sunny', '써니', '소녀시대', 2, 'Party', 'SM', [84, 75, 84, 82, 96], 'ai6CIZEcHZE', true, 35),

  // 카라 (RBW / DSP 계열)
  makeIdol('g2_gyuri', '박규리', '카라', 2, '미스터', 'RBW', [86, 76, 94, 83, 93], 'NQQzbBsBypw', true, 44),
  makeIdol('g2_seungyeon', '한승연', '카라', 2, 'STEP', 'RBW', [91, 79, 91, 84, 89], 'e_Bs06E74d0', true, 35),
  makeIdol('g2_nicole', '니콜', '카라', 2, '루팡', 'RBW', [74, 95, 83, 92, 88], 'S45Z16P8yIU', true, 47),
  makeIdol('g2_jiyoung', '강지영', '카라', 2, 'WHEN I MOVE', 'RBW', [76, 83, 92, 84, 85], '9uW-WKy0zoE', true, 47),
  makeIdol('g2_youngji', '허영지', '카라', 2, '맘마미아', 'RBW', [72, 80, 84, 79, 93], 'NPQDayFJ-5s', true, 45),

  // 원더걸스 (JYP)
  makeIdol('g2_sunmi', '선미', '원더걸스', 2, 'Tell Me', 'JYP', [82, 89, 94, 97, 89], '8fr72fBe_1k', true, 51),
  makeIdol('g2_yeeun', '예은', '원더걸스', 2, 'Nobody', 'JYP', [92, 72, 78, 86, 76], '0a7ST9WroJ4', false, 42),
  makeIdol('g2_yubin', '유빈', '원더걸스', 2, 'Why So Lonely', 'JYP', [68, 81, 84, 93, 83], 'XpaJ6ulnISQ', true, 48),
  makeIdol('g2_sohee', '소희', '원더걸스', 2, 'So Hot', 'JYP', [61, 76, 97, 88, 82], 'https://upload.wikimedia.org/wikipedia/commons/8/8f/20220519%E2%80%94Ahn_So-hee%2C_Interview%2C_Marie_Claire_Korea_%2800m32s%29.jpg', false, 42),

  // 2NE1 (YG)
  makeIdol('g2_cl', 'CL', '2NE1', 2, '내가 제일 잘 나가', 'YG', [86, 90, 82, 99, 86], 'eECzbkaH_Is', true, 45),
  makeIdol('g2_parkbom', '박봄', '2NE1', 2, 'Fire', 'YG', [96, 61, 80, 85, 88], 'N3KuIePLyys', true, 45),
  makeIdol('g2_dara', '산다라박', '2NE1', 2, 'I Don\'t Care', 'YG', [66, 73, 96, 82, 93], 'MSSNJFESc4Q', true, 45),
  makeIdol('g2_minzy', '공민지', '2NE1', 2, 'Come Back Home', 'YG', [82, 98, 76, 95, 79], 'Z5mJwn1avg0', true, 45),

  // 에이핑크 (IST)
  makeIdol('g2_eunji', '정은지', '에이핑크', 2, 'Mr. Chu', 'IST', [97, 73, 83, 89, 95], 'j98K3t9RA10', true, 47),
  makeIdol('g2_bomi', '윤보미', '에이핑크', 2, 'NoNoNo', 'IST', [80, 89, 85, 85, 96], 'e8y7EK_JlnE', true, 47),
  makeIdol('g2_chorong', '박초롱', '에이핑크', 2, 'LUV', 'IST', [71, 77, 87, 76, 79], 'leqfcEpIXwQ', true, 45),
  makeIdol('g2_namjoo', '김남주', '에이핑크', 2, '1도 없어', 'IST', [86, 85, 81, 84, 87], 'qEVacjXJtXs', true, 47),
  makeIdol('g2_hayoung', '오하영', '에이핑크', 2, '덤더럼', 'IST', [73, 76, 90, 77, 86], 'eJwSum9IMTY', true, 30),

  // 걸스데이 (드림티)
  makeIdol('g2_hyeri', '혜리', '걸스데이', 2, 'Something', '드림티', [64, 80, 92, 84, 98], 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Hyeri_in_July_2025.png', false, 42),
  makeIdol('g2_minah', '민아', '걸스데이', 2, '기대해', '드림티', [94, 75, 84, 85, 87], '6lLjqql7mAM', false, 42),
  makeIdol('g2_yura', '유라', '걸스데이', 2, 'Darling', '드림티', [65, 75, 94, 80, 91], 'https://upload.wikimedia.org/wikipedia/commons/a/a7/Yura_in_April_2024.png', false, 42),
  makeIdol('g2_sojin', '소진', '걸스데이', 2, '여자 대통령', '드림티', [86, 74, 85, 80, 83], '/photos/g2_sojin.jpg?v=2', false, 42, 0, '50% 12%'),

  // EXID (바나나컬쳐)
  makeIdol('g2_hani', '하니', 'EXID', 2, '위아래', '바나나컬쳐', [80, 82, 94, 94, 94], 'QcjgUQil0Bg', true, 47),
  makeIdol('g2_solji', '솔지', 'EXID', 2, '아예', '바나나컬쳐', [97, 69, 78, 86, 82], 'YpS1u8a8v94', true, 47),
  makeIdol('g2_le', 'LE', 'EXID', 2, '덜덜덜', '바나나컬쳐', [68, 75, 74, 95, 75], 'RQhJzBszm2k', true, 46),

  // AOA (FNC) & 티아라 & f(x) & 씨스타
  makeIdol('g2_seolhyun', '설현', 'AOA', 2, '심쿵해', 'FNC', [65, 81, 98, 88, 84], '4h_iPTAZH_8', true, 40),
  makeIdol('g2_choa', '초아', 'AOA', 2, '짧은 치마', 'FNC', [95, 75, 88, 87, 89], '/photos/g2_choa.jpg', false, 42, 0, '50% 22%'),
  makeIdol('g2_jiyeon', '지연', '티아라', 2, 'Roly-Poly', '어센드', [73, 92, 98, 92, 78], 'https://upload.wikimedia.org/wikipedia/commons/b/bf/170614_T-ARA_Park_Ji-yeon_at_What%27s_My_Name_Showcase.jpg', false, 42),
  makeIdol('g2_eunjung', '은정', '티아라', 2, 'Bo Peep Bo Peep', '어센드', [84, 81, 87, 84, 85], 'https://upload.wikimedia.org/wikipedia/commons/5/5f/Hahm_Eun-jung_in_December_2025.png', false, 42),
  makeIdol('g2_krystal', '크리스탈', 'f(x)', 2, '첫 사랑니', 'SM', [79, 84, 98, 89, 72], '/photos/g2_krystal.webp', false, 42, 0, 'contain-blur'),
  makeIdol('g2_luna', '루나', 'f(x)', 2, 'Electric Shock', 'SM', [97, 91, 79, 91, 83], '/photos/g2_luna.webp', false, 42, 0, 'contain-blur'),
  makeIdol('g2_victoria', '빅토리아', 'f(x)', 2, 'NU ABO', 'SM', [67, 97, 89, 90, 85], '/photos/g2_victoria.webp', false, 42, 0, '50% 12%'),
  makeIdol('g2_hyolyn', '효린', '씨스타', 2, 'Touch My Body', '스타쉽', [99, 92, 82, 98, 87], 'g4re5mBdDL8', true, 35),
  makeIdol('g2_bora_sistar', '보라', '씨스타', 2, 'Alone', '스타쉽', [68, 89, 88, 90, 91], '5Wmg9H6GX0Y', true, 47),
  makeIdol('g2_soyou', '소유', '씨스타', 2, 'Loving U', '스타쉽', [94, 76, 85, 84, 89], 'H4tTSjkRKrc', true, 47),

  // =========================================================================
  // 3세대 (3rd Gen) — 42명
  // =========================================================================
  // 트와이스 (JYP)
  makeIdol('g3_nayeon', '나연', '트와이스', 3, 'CHEER UP', 'JYP', [91, 88, 94, 93, 95], '1_xh5k-pwfQ', true, 48),
  makeIdol('g3_jihyo', '지효', '트와이스', 3, 'FANCY', 'JYP', [95, 93, 90, 96, 89], 'WI1QjAAgpN0', true, 30),
  makeIdol('g3_sana', '사나', '트와이스', 3, 'What is Love?', 'JYP', [78, 88, 98, 94, 95], 'Cs-_VYR749g', true, 48),
  makeIdol('g3_momo', '모모', '트와이스', 3, 'Feel Special', 'JYP', [63, 99, 88, 94, 85], 'vAG0F5_gp7I', true, 30),
  makeIdol('g3_mina', '미나', '트와이스', 3, 'I CAN\'T STOP ME', 'JYP', [78, 92, 96, 86, 71], 'Zs7TNKT_khs', true, 30),
  makeIdol('g3_tzuyu', '쯔위', '트와이스', 3, 'TT', 'JYP', [71, 80, 99, 81, 73], '5s5hCbrInBI', true, 48),
  makeIdol('g3_jeongyeon', '정연', '트와이스', 3, 'LIKEY', 'JYP', [87, 79, 86, 82, 89], 'eaV5iZ8Fwz4', true, 30),
  makeIdol('g3_dahyun', '다현', '트와이스', 3, 'Talk that Talk', 'JYP', [70, 81, 88, 84, 96], 'OpuEvquJ_DU', true, 35),
  makeIdol('g3_chaeyoung', '채영', '트와이스', 3, 'YES or YES', 'JYP', [74, 80, 88, 90, 81], 'xnBjlOo-P7Y', false, 42, 34),

  // 블랙핑크 (YG)
  makeIdol('g3_jennie', '제니', '블랙핑크', 3, '뚜두뚜두', 'YG', [88, 89, 98, 99, 95], 'ikyLYiJyJpE', true, 47),
  makeIdol('g3_rose', '로제', '블랙핑크', 3, 'Kill This Love', '더블랙', [97, 81, 94, 93, 88], 'whE7IZyrDlY', true, 47),
  makeIdol('g3_lisa', '리사', '블랙핑크', 3, 'How You Like That', 'YG', [73, 99, 94, 99, 90], 'ZvTnk1_Hvz4', true, 47),
  makeIdol('g3_jisoo', '지수', '블랙핑크', 3, '마지막처럼', 'YG', [80, 74, 99, 85, 92], 'VysCULEzWuA', true, 47),

  // 레드벨벳 (SM)
  makeIdol('g3_irene', '아이린', '레드벨벳', 3, '빨간 맛', 'SM', [74, 87, 99, 89, 78], 'jV1GNl_B_7Y', true, 47),
  makeIdol('g3_seulgi', '슬기', '레드벨벳', 3, 'Psycho', 'SM', [91, 98, 91, 96, 87], 'ijBjDtuIrVU', true, 47),
  makeIdol('g3_wendy', '웬디', '레드벨벳', 3, 'Feel My Rhythm', 'SM', [98, 78, 86, 89, 92], 'aPqRQAhoFRM', true, 47),
  makeIdol('g3_joy', '조이', '레드벨벳', 3, 'Peek-A-Boo', 'SM', [86, 79, 94, 88, 95], 'BHCouOjFLkQ', true, 47),
  makeIdol('g3_yeri', '예리', '레드벨벳', 3, 'Bad Boy', 'SM', [74, 78, 88, 81, 90], 'YeZ_4pnh9yY', true, 47),

  // 마마무 (RBW)
  makeIdol('g3_solar', '솔라', '마마무', 3, '데칼코마니', 'RBW', [97, 80, 86, 92, 95], 'i0V3RcZcMAQ', true, 47),
  makeIdol('g3_wheein', '휘인', '마마무', 3, 'HIP', 'RBW', [97, 90, 84, 91, 85], 'WsEcUppGnjg', true, 47),
  makeIdol('g3_hwasa', '화사', '마마무', 3, '별이 빛나는 밤', 'RBW', [94, 85, 83, 98, 96], 'w16widDpDJc', true, 46),
  makeIdol('g3_moonbyul', '문별', '마마무', 3, '넌 is 뭔들', 'RBW', [81, 87, 86, 96, 90], 'FIf9hnpdZFo', true, 47),

  // 여자친구 (쏘스뮤직)
  makeIdol('g3_yuju', '유주', '여자친구', 3, '시간을 달려서', '쏘스뮤직', [97, 81, 82, 88, 81], 'ENSm4qgWcqE', true, 47),
  makeIdol('g3_eunha', '은하', '여자친구', 3, '오늘부터 우리는', '쏘스뮤직', [90, 80, 92, 86, 86], 'Gn8eN1OEh74', true, 47),
  makeIdol('g3_sinb', '신비', '여자친구', 3, '너 그리고 나', '쏘스뮤직', [76, 97, 89, 94, 89], 'gTxa2NK5l8g', true, 47),
  makeIdol('g3_yerin', '예린', '여자친구', 3, '밤', '쏘스뮤직', [76, 85, 88, 86, 92], 'MSVntS_Sc7c', true, 47),
  makeIdol('g3_sowon', '소원', '여자친구', 3, 'MAGO', '쏘스뮤직', [66, 79, 91, 77, 77], '1RsXQ3s8kaQ', true, 47),
  makeIdol('g3_umji', '엄지', '여자친구', 3, '열대야', '쏘스뮤직', [80, 81, 87, 82, 85], 'OhA8FSmB-60', true, 30),

  // 오마이걸 (WM)
  makeIdol('g3_arin', '아린', '오마이걸', 3, '살짝 설렜어', 'WM', [75, 79, 96, 83, 86], '7jtmz1xmsXo', true, 30),
  makeIdol('g3_yooa', '유아', '오마이걸', 3, 'Dolphin', 'WM', [84, 97, 92, 94, 84], 'Z5DpH0yevsE', true, 47),
  makeIdol('g3_seunghee', '승희', '오마이걸', 3, '비밀정원', 'WM', [95, 76, 77, 87, 97], 'pONq7dy5S70', true, 47),
  makeIdol('g3_hyojung', '효정', '오마이걸', 3, 'Dun Dun Dance', 'WM', [93, 79, 86, 85, 95], 'XVIhZrS-o4c', true, 44),
  makeIdol('g3_mimi', '미미', '오마이걸', 3, '불꽃놀이', 'WM', [72, 89, 82, 92, 98], 'F88mUpm3_tU', true, 30),
  makeIdol('g3_yubin_omg', '유빈', '오마이걸', 3, '비밀정원', 'WM', [82, 82, 90, 82, 83], 'OsZ-I0h5ulw', true, 47),

  // 러블리즈 (울림)
  makeIdol('g3_kei', '케이', '러블리즈', 3, 'Ah-Choo', '울림', [95, 71, 84, 81, 81], 'WzXn_Q4H8SE', true, 35),
  makeIdol('g3_mijoo', '이미주', '러블리즈', 3, 'Destiny', '울림', [65, 84, 85, 82, 98], 'Uccpgp4n0wo', true, 47),
  makeIdol('g3_sujeong', '류수정', '러블리즈', 3, '종소리', '울림', [88, 72, 81, 78, 78], 'K9refvSbNPw', true, 30),
  makeIdol('g3_yein', '정예인', '러블리즈', 3, '지금, 우리', '울림', [74, 91, 89, 85, 81], 'HgtQffYWS5s', true, 47),

  // 우주소녀 (스타쉽)
  makeIdol('g3_bona', '보나', '우주소녀', 3, '이루리', '스타쉽', [74, 86, 96, 86, 83], 'u7zUplg2ezw', true, 47),
  makeIdol('g3_seola', '설아', '우주소녀', 3, '부탁해', '스타쉽', [87, 84, 93, 89, 81], 'HlpF0-kH7fw', true, 47),
  makeIdol('g3_yeonjung', '유연정', '우주소녀', 3, '비밀이야', '스타쉽', [96, 70, 77, 84, 80], '17zGRyPv_D4', true, 47),
  makeIdol('g3_exy', '엑시', '우주소녀', 3, 'UNNATURAL', '스타쉽', [74, 81, 82, 94, 86], 'PK7kh2Om4F0', true, 46),
  makeIdol('g3_dayoung', '다영', '우주소녀', 3, 'Last Sequence', '스타쉽', [80, 78, 82, 81, 95], 'ZbJuiDSR5Kw', true, 44),
  makeIdol('g3_luda', '루다', '우주소녀', 3, '이루리', '스타쉽', [69, 75, 91, 76, 84], 'MhrFDYQK-c8', true, 47),

  // =========================================================================
  // 4세대 (4th Gen) — 60명
  // =========================================================================
  // 아이브 (스타쉽)
  makeIdol('g4_wonyoung', '장원영', '아이브', 4, 'LOVE DIVE', '스타쉽', [78, 86, 99, 95, 95], 'DqvMi7J_juM', true, 44),
  makeIdol('g4_yujin', '안유진', '아이브', 4, 'I AM', '스타쉽', [92, 92, 96, 95, 98], 'g9AmSLZdVk8', true, 44),
  makeIdol('g4_liz', '리즈', '아이브', 4, 'ELEVEN', '스타쉽', [94, 73, 92, 84, 88], 'mpNEPmG0_ws', true, 47),
  makeIdol('g4_rei', '레이', '아이브', 4, 'After LIKE', '스타쉽', [79, 80, 89, 89, 94], 'Y_UoRKW6P8M', true, 44),
  makeIdol('g4_gaeul', '가을', '아이브', 4, 'Kitsch', '스타쉽', [73, 90, 89, 88, 81], 'TKAeRB4k20Y', true, 44),
  makeIdol('g4_leeseo', '이서', '아이브', 4, '해야 (HEYA)', '스타쉽', [77, 83, 91, 85, 84], 'PdFzKqEiRSA', true, 35),

  // 에스파 (SM)
  makeIdol('g4_karina', '카리나', '에스파', 4, 'Supernova', 'SM', [88, 95, 99, 97, 94], '1U2vTeZklbw', true, 44),
  makeIdol('g4_winter', '윈터', '에스파', 4, 'Next Level', 'SM', [95, 91, 98, 94, 91], 'vCt27aLzLXU', true, 44),
  makeIdol('g4_ningning', '닝닝', '에스파', 4, 'Drama', 'SM', [96, 86, 91, 94, 88], 'rGZoN9467z8', true, 47),
  makeIdol('g4_giselle', '지젤', '에스파', 4, 'Whiplash', 'SM', [80, 81, 88, 91, 88], 'OWrfhWAf09M', true, 44),

  // 르세라핌 (쏘스뮤직)
  makeIdol('g4_chaewon', '김채원', '르세라핌', 4, 'ANTIFRAGILE', '쏘스뮤직', [89, 94, 94, 95, 91], 'yLupcG_eFag', true, 44),
  makeIdol('g4_sakura', '사쿠라', '르세라핌', 4, 'FEARLESS', '쏘스뮤직', [69, 83, 96, 89, 94], '5Sm68912ANE', true, 44),
  makeIdol('g4_yunjin', '허윤진', '르세라핌', 4, 'UNFORGIVEN', '쏘스뮤직', [94, 88, 91, 93, 89], 'uOzzwLuqCGs', true, 44),
  makeIdol('g4_kazuha', '카즈하', '르세라핌', 4, 'EASY', '쏘스뮤직', [69, 95, 96, 88, 82], 'RYYd-psnxzA', true, 44),
  makeIdol('g4_eunchae', '홍은채', '르세라핌', 4, 'CRAZY', '쏘스뮤직', [73, 86, 87, 85, 94], 'duTfKaiIh6M', true, 35),

  // 뉴진스 (어도어)
  makeIdol('g4_minji', '민지', '뉴진스', 4, 'Hype Boy', '어도어', [79, 86, 99, 88, 87], '9uV6GrQMVFg', true, 44),
  makeIdol('g4_hanni', '하니', '뉴진스', 4, 'Ditto', '어도어', [92, 95, 93, 95, 94], 'ek05M8eCk7M', true, 47),
  makeIdol('g4_haerin', '해린', '뉴진스', 4, 'OMG', '어도어', [81, 95, 98, 93, 82], 'J8_56-8eSDU', true, 47),
  makeIdol('g4_danielle', '다니엘', '뉴진스', 4, 'Super Shy', '어도어', [89, 87, 95, 89, 90], 'SiDYYqj9Knk', true, 47),
  makeIdol('g4_hyein', '혜인', '뉴진스', 4, 'Attention', '어도어', [87, 88, 91, 90, 84], '-23Ord9C8N0', true, 44),

  // (여자)아이들 (큐브)
  makeIdol('g4_soyeon', '전소연', '(여자)아이들', 4, 'TOMBOY', '큐브', [84, 87, 81, 99, 90], '-3HFq5YqGsw', true, 47),
  makeIdol('g4_miyeon', '미연', '(여자)아이들', 4, '퀸카 (Queencard)', '큐브', [91, 71, 99, 83, 94], 'qHz15yRbqdw', true, 44),
  makeIdol('g4_minnie', '민니', '(여자)아이들', 4, 'Nxde', '큐브', [95, 80, 90, 91, 88], 'GKeqWZHacFw', true, 47),
  makeIdol('g4_yuqi', '우기', '(여자)아이들', 4, '나는 아픈 건 딱 질색이니까', '큐브', [89, 87, 89, 92, 96], 'VuQe65jscWU', true, 44),
  makeIdol('g4_shuhua', '슈화', '(여자)아이들', 4, 'Super Lady', '큐브', [66, 73, 95, 81, 94], 'YD0aFgtyqWo', true, 44),

  // 있지 (JYP)
  makeIdol('g4_yeji', '예지', '있지', 4, 'WANNABE', 'JYP', [87, 97, 91, 97, 82], 'Rtm3nDy7BC8', true, 30),
  makeIdol('g4_ryujin', '류진', '있지', 4, '달라달라', 'JYP', [76, 96, 92, 96, 89], 'EA5gg86vQcM', false, 42, 44),
  makeIdol('g4_yuna', '유나', '있지', 4, 'ICY', 'JYP', [73, 88, 99, 90, 92], '8pCRjfUIF5A', false, 42, 44),
  makeIdol('g4_chaeryeong', '채령', '있지', 4, 'LOCO', 'JYP', [75, 98, 85, 92, 96], 'Oxl_RhC3t4E', true, 47),
  makeIdol('g4_lia', '리아', '있지', 4, 'SNEAKERS', 'JYP', [90, 72, 90, 80, 85], 'AI_JjK708l4', true, 44),

  // 엔믹스 (JYP)
  makeIdol('g4_haewon', '해원', '엔믹스', 4, 'DASH', 'JYP', [96, 88, 90, 91, 98], 'jVl9Z40NQTg', true, 44),
  makeIdol('g4_sullyoon', '설윤', '엔믹스', 4, 'Love Me Like This', 'JYP', [91, 82, 99, 86, 81], 'UYEQZoLufl4', true, 44),
  makeIdol('g4_lily', '릴리', '엔믹스', 4, 'DICE', 'JYP', [98, 74, 80, 88, 89], 'asQztR9x-Wg', true, 44),
  makeIdol('g4_kyujin', '규진', '엔믹스', 4, '별별별', 'JYP', [88, 97, 86, 95, 85], '6ZrkOC3xks8', true, 47),
  makeIdol('g4_bae', '배이', '엔믹스', 4, 'O.O', 'JYP', [87, 84, 88, 86, 95], 'o93dclPJKQU', true, 44),
  makeIdol('g4_jiwoo', '지우', '엔믹스', 4, 'KNOW ABOUT ME', 'JYP', [84, 94, 86, 91, 86], '7at0mAWGP6k', true, 47),

  // 스테이씨 (하이업)
  makeIdol('g4_yoon', '윤', '스테이씨', 4, 'ASAP', '하이업', [87, 80, 93, 84, 93], 'y-KSS3MrRcw', true, 47),
  makeIdol('g4_isa', '아이사', '스테이씨', 4, '색안경', '하이업', [88, 83, 93, 87, 81], 'AOgbZjs0GqA', true, 47),
  makeIdol('g4_sieun', '시은', '스테이씨', 4, 'RUN2U', '하이업', [94, 81, 87, 86, 87], 'Wd1o3yDaNQ4', true, 47),
  makeIdol('g4_seeun', '세은', '스테이씨', 4, 'Teddy Bear', '하이업', [80, 77, 93, 79, 83], '1Vk-fkDtv1o', true, 44),
  makeIdol('g4_sumin', '수민', '스테이씨', 4, 'Bubble', '하이업', [78, 80, 87, 82, 85], 'zhEU5Wj6fbI', true, 44),
  makeIdol('g4_j', '재이', '스테이씨', 4, 'Cheeky Icy Thang', '하이업', [83, 79, 89, 83, 82], 'bSdhMmRMRTs', true, 35),

  // 프로미스나인 (어센드)
  makeIdol('g4_hayoung', '송하영', '프로미스나인', 4, 'DM', '어센드', [95, 94, 87, 90, 86], 'yfqksC0MOtI', true, 47),
  makeIdol('g4_jiwon', '박지원', '프로미스나인', 4, 'Supersonic', '어센드', [95, 78, 85, 86, 95], 'GXL2RIHwpcw', true, 44),
  makeIdol('g4_nagyung', '이나경', '프로미스나인', 4, 'WE GO', '어센드', [79, 82, 96, 84, 82], 'F_UWiRY3Zbc', true, 44),
  makeIdol('g4_chaeyoung', '이채영', '프로미스나인', 4, 'Stay This Way', '어센드', [77, 91, 89, 89, 93], 'YHU9vVqC_Bo', true, 44),
  makeIdol('g4_jiheon', '백지헌', '프로미스나인', 4, 'LOVE BOMB', '어센드', [78, 81, 94, 83, 89], 'UGFLtREVbMk', false, 43),

  // 케플러 (웨이크원)
  makeIdol('g4_xiaoting', '샤오팅', '케플러', 4, 'WA DA DA', '웨이크원', [68, 94, 95, 90, 75], 'YVMBKioSYg0', true, 44),
  makeIdol('g4_chaehyun', '김채현', '케플러', 4, 'Shooting Star', '웨이크원', [91, 77, 88, 83, 83], 'tz9CyFBh7gA', true, 45),
  makeIdol('g4_dayeon', '김다연', '케플러', 4, 'TIPI-TAP', '웨이크원', [75, 94, 79, 90, 79], 'Pl7ckcX4NkQ', true, 45),
  makeIdol('g4_yujin_kep', '최유진', '케플러', 4, 'WA DA DA', '웨이크원', [79, 84, 87, 82, 80], '9Ly7ui-EPg4', true, 44),
  makeIdol('g4_bahiyyih', '휴닝바히에', '케플러', 4, 'Shooting Star', '웨이크원', [80, 81, 90, 81, 82], '4JJCDmKVVSs', true, 35),

  // 트리플에스 (모드하우스)
  makeIdol('g4_yooyeon', '김유연', '트리플에스', 4, 'Girls Never Die', '모드하우스', [62, 68, 96, 75, 86], 'eEWrbcm6rHI', true, 47),
  makeIdol('g4_nakyoung', '김나경', '트리플에스', 4, 'Generation', '모드하우스', [84, 91, 88, 91, 80], 'rTYxvNZ1rEY', true, 45),
  makeIdol('g4_seoyeon', '윤서연', '트리플에스', 4, 'Rising', '모드하우스', [77, 77, 85, 79, 85], 'Bh2T-E0oOsg', true, 44),
  makeIdol('g4_dahyun', '서다현', '트리플에스', 4, 'Hit the Floor', '모드하우스', [94, 75, 82, 82, 77], 'S87JESypPTE', true, 45),
  makeIdol('g4_chaeyeon_ts', '김채연', '트리플에스', 4, 'Girls Never Die', '모드하우스', [81, 79, 89, 82, 94], 'DWb_2Ie4OvA', true, 45),
  makeIdol('g4_sohyun_ts', '박소현', '트리플에스', 4, 'Rising', '모드하우스', [82, 89, 87, 90, 78], 'M8KBTykMk7Y', true, 45),
  makeIdol('g4_hyerin_ts', '정혜린', '트리플에스', 4, 'Generation', '모드하우스', [74, 93, 82, 88, 78], 'K8HbZMnfqqA', true, 37),
  makeIdol('g4_xinyu_ts', '신위', '트리플에스', 4, 'Girls Never Die', '모드하우스', [68, 78, 95, 79, 75], '5hvZ_cSkS4U', true, 45),

  // 키스오브라이프 (S2)
  makeIdol('g4_natty', '나띠', '키스오브라이프', 4, 'Sticky', 'S2', [82, 96, 88, 97, 84], 'KbLzEYK-u1Y', true, 44),
  makeIdol('g4_julie', '쥴리', '키스오브라이프', 4, 'Midas Touch', 'S2', [78, 92, 87, 96, 83], '9XLXhi43AZo', true, 44),
  makeIdol('g4_belle', '벨', '키스오브라이프', 4, 'Igloo', 'S2', [96, 73, 84, 87, 84], 'CG_G_uihCfE', true, 35),
  makeIdol('g4_haneul', '하늘', '키스오브라이프', 4, 'Shhh', 'S2', [85, 83, 85, 84, 81], 'gEGnFLvxFC8', true, 44),

  // 피프티피프티 (어트랙트)
  makeIdol('g4_chanelle', '문샤넬', '피프티피프티', 4, 'SOS', '어트랙트', [93, 78, 89, 84, 80], 'UYwsviXffIo', true, 44),
  makeIdol('g4_keena', '키나', '피프티피프티', 4, 'Cupid', '어트랙트', [82, 78, 84, 86, 80], 'tVOLDnATZnQ', true, 37),
  makeIdol('g4_athena', '아테나', '피프티피프티', 4, 'SOS', '어트랙트', [78, 75, 94, 78, 77], 'y0p1dBGgR3Q', true, 44),
  makeIdol('g4_hana_ff', '하나', '피프티피프티', 4, 'Gravity', '어트랙트', [90, 74, 84, 79, 76], 'XdquzfKDOK4', true, 36),
  makeIdol('g4_yewon_ff', '예원', '피프티피프티', 4, 'SOS', '어트랙트', [81, 76, 87, 78, 79], 'Nn5hkQbtVSI', true, 44),

  // =========================================================================
  // 5세대 (5th Gen) — 49명 (아일릿, 베이비몬스터, 미야오, 하츠투하츠, 키키, QWER, 리센느, 이즈나, A2O LITE)
  // =========================================================================
  // 아일릿 (빌리프랩)
  makeIdol('g5_wonhee', '원희', '아일릿', 5, 'Magnetic', '빌리프랩', [77, 72, 95, 81, 89], 'cnhel_I3UcI', true, 44),
  makeIdol('g5_minju', '민주', '아일릿', 5, 'Cherish (My Love)', '빌리프랩', [89, 79, 93, 84, 79], 'BPgwsgcl1rU', true, 44),
  makeIdol('g5_moka', '모카', '아일릿', 5, 'Tick-Tack', '빌리프랩', [72, 89, 91, 92, 81], 'PXmq8GoZqvQ', true, 47),
  makeIdol('g5_yunah', '윤아', '아일릿', 5, 'Lucky Girl Syndrome', '빌리프랩', [82, 85, 85, 85, 86], 'oOpttr-w_FQ', true, 35),
  makeIdol('g5_iroha', '이로하', '아일릿', 5, 'Magnetic', '빌리프랩', [68, 94, 84, 89, 75], 'y17AH2S3eCE', true, 44),

  // 베이비몬스터 (YG)
  makeIdol('g5_ahyeon', '아현', '베이비몬스터', 5, 'SHEESH', 'YG', [94, 91, 90, 96, 83], 'GU2bGnBp27c', true, 44),
  makeIdol('g5_rami', '라미', '베이비몬스터', 5, 'DRIP', 'YG', [97, 76, 81, 88, 77], '3xDav6sdTzE', true, 47),
  makeIdol('g5_asa', '아사', '베이비몬스터', 5, 'CLIK CLAK', 'YG', [79, 91, 88, 97, 81], 'VzGt75o36nU', true, 44),
  makeIdol('g5_chiquita', '치키타', '베이비몬스터', 5, 'FOREVER', 'YG', [86, 89, 89, 91, 85], 'lcqMii4I8t4', true, 44),
  makeIdol('g5_pharita', '파리타', '베이비몬스터', 5, 'BATTER UP', 'YG', [89, 76, 92, 82, 74], 'VC0RzUC1ItY', true, 44),
  makeIdol('g5_ruka', '루카', '베이비몬스터', 5, 'SHEESH', 'YG', [71, 94, 85, 94, 82], 'Ew3dOHEh10U', true, 44),
  makeIdol('g5_rora', '로라', '베이비몬스터', 5, 'LIKE THAT', 'YG', [90, 77, 89, 84, 82], 'Qga9YB168gQ', true, 44),

  // 미야오 (더블랙)
  makeIdol('g5_anna', '안나', '미야오', 5, 'MEOW', '더블랙', [73, 79, 95, 81, 71], '_MuYhoiAMMg', true, 47),
  makeIdol('g5_ella', '엘라', '미야오', 5, 'HANDS UP', '더블랙', [75, 80, 95, 85, 76], '8NpnWUBb-kQ', true, 47),
  makeIdol('g5_gawon', '가원', '미야오', 5, 'TOXIC', '더블랙', [85, 83, 90, 86, 75], 'grYORTkfuPI', true, 45),
  makeIdol('g5_sooin', '수인', '미야오', 5, 'MEOW', '더블랙', [75, 93, 82, 89, 74], 'lC0elwHYE7I', true, 44),
  makeIdol('g5_narin', '나린', '미야오', 5, 'BODY', '더블랙', [85, 83, 81, 90, 78], '_6rlWnGuQwk', true, 35),

  // 하츠투하츠 (SM)
  makeIdol('g5_ian', '이안', '하츠투하츠', 5, 'The Chase', 'SM', [71, 86, 94, 84, 83], 'EiarumROf0k', true, 44),
  makeIdol('g5_jiwoo_h2h', '지우', '하츠투하츠', 5, 'The Chase', 'SM', [74, 88, 88, 82, 80], 'IxP_BUoHNgg', true, 44),
  makeIdol('g5_carmen', '카르멘', '하츠투하츠', 5, 'The Chase', 'SM', [90, 71, 87, 77, 80], 'Q71YV6Vnw7M', true, 44),
  makeIdol('g5_yuha', '유하', '하츠투하츠', 5, 'The Chase', 'SM', [87, 86, 85, 83, 76], 'MKIC74fP1cI', true, 44),
  makeIdol('g5_stella', '스텔라', '하츠투하츠', 5, 'The Chase', 'SM', [83, 72, 84, 75, 77], '4Ak8fanF-S4', true, 47),
  makeIdol('g5_juun', '주은', '하츠투하츠', 5, 'The Chase', 'SM', [70, 93, 78, 89, 74], '92CSltXb2b4', true, 44),
  makeIdol('g5_ana', '에이나', '하츠투하츠', 5, 'The Chase', 'SM', [70, 78, 91, 80, 83], 'TZwtvzNjnyI', true, 44),
  makeIdol('g5_yeon', '예온', '하츠투하츠', 5, 'The Chase', 'SM', [84, 71, 82, 74, 76], '2nIgOIc7i-Q', true, 44),

  // 키키 (스타쉽)
  makeIdol('g5_jiyu', '지유', '키키', 5, 'I DO ME', '스타쉽', [80, 85, 84, 83, 84], '2Ry5dT1bsSI', true, 44),
  makeIdol('g5_leesol', '이솔', '키키', 5, 'I DO ME', '스타쉽', [80, 77, 82, 87, 81], 'hIwVLv0qXnc', true, 44),
  makeIdol('g5_sui', '수이', '키키', 5, 'I DO ME', '스타쉽', [84, 75, 92, 79, 82], 'racVBZAVZoA', true, 44),
  makeIdol('g5_haeum', '하음', '키키', 5, 'I DO ME', '스타쉽', [77, 87, 84, 83, 79], 'q7Jjzg6uCc0', true, 44),
  makeIdol('g5_kiya', '키야', '키키', 5, 'I DO ME', '스타쉽', [86, 76, 80, 81, 83], 'sbVQ3iEalbU', true, 44),

  // QWER (타마고)
  makeIdol('g5_chodan', '쵸단', 'QWER', 5, '고민중독', '타마고', [76, 58, 89, 91, 94], 'NYf_tzgZ7JE', false, 42),
  makeIdol('g5_magenta', '마젠타', 'QWER', 5, '내 이름 맑음', '타마고', [69, 57, 91, 86, 95], 'N-k_4cJlKk0', true, 44),
  makeIdol('g5_hina', '히나', 'QWER', 5, 'T.B.H', '타마고', [71, 60, 92, 89, 87], 'uTcvIUm2n2w', true, 44),
  makeIdol('g5_siyeon', '시연', 'QWER', 5, 'Discord', '타마고', [92, 61, 86, 90, 89], 'h6uKq25d4Y0', true, 44),

  // 리센느 (더뮤즈)
  makeIdol('g5_woni', '원이', '리센느', 5, 'LOVE ATTACK', '더뮤즈', [76, 73, 92, 77, 76], 'VINDNiicjb4', true, 44),
  makeIdol('g5_liv', '리브', '리센느', 5, 'UhUh', '더뮤즈', [88, 76, 79, 77, 72], '9XW3CBZqfME', true, 44),
  makeIdol('g5_minami', '미나미', '리센느', 5, 'LOVE ATTACK', '더뮤즈', [86, 84, 82, 80, 88], 'hxijMy2tXGE', true, 44),
  makeIdol('g5_may', '메이', '리센느', 5, 'Pinball', '더뮤즈', [76, 73, 86, 75, 72], 'F9ZKVxJ6pAs', true, 44),
  makeIdol('g5_zena', '제나', '리센느', 5, 'LOVE ATTACK', '더뮤즈', [74, 85, 92, 81, 74], 'Af4OJgJ55z8', true, 44),

  // 이즈나 (웨이크원)
  makeIdol('g5_jimin_izna', '방지민', '이즈나', 5, 'SIGN', '웨이크원', [78, 87, 94, 89, 79], 'YpEAJCyNtak', true, 44),
  makeIdol('g5_jungeun', '최정은', '이즈나', 5, 'IZNA', '웨이크원', [91, 88, 80, 89, 76], 'pS2mX9TEb0E', true, 44),
  makeIdol('g5_koko', '코코', '이즈나', 5, 'SIGN', '웨이크원', [68, 94, 83, 91, 75], 'l0oKtdabK5E', true, 44),
  makeIdol('g5_mai', '마이', '이즈나', 5, 'IZNA', '웨이크원', [68, 78, 92, 79, 73], '3p7McUpVkEU', true, 44),
  makeIdol('g5_sarang', '유사랑', '이즈나', 5, 'SIGN', '웨이크원', [84, 84, 82, 84, 78], '0uEgV9DPbhs', true, 44),
  makeIdol('g5_saebi', '정세비', '이즈나', 5, 'SIGN', '웨이크원', [74, 81, 91, 83, 81], 'a90mxA9lf2s', true, 44),

  // A2O LITE (A2O) — 대표 5인 수록 (오아, 아이찡, 보라, 시리, 아윤)
  makeIdol('g5_a2o_oa', '오아', 'A2O LITE', 5, 'NEON', 'A2O', [69, 82, 91, 79, 73], 'A5eovaMnmdg', true, 44),
  makeIdol('g5_a2o_aijing', '아이찡', 'A2O LITE', 5, 'NEON', 'A2O', [70, 89, 85, 86, 82], 'g-CHsL9Lhmc', true, 44),
  makeIdol('g5_a2o_bora', '보라', 'A2O LITE', 5, 'NEON', 'A2O', [83, 82, 81, 79, 73], 'TXLFNbbxEKA', true, 44),
  makeIdol('g5_a2o_xili', '시리', 'A2O LITE', 5, 'NEON', 'A2O', [67, 89, 81, 86, 70], '-NeU8k0eukk', true, 44),
  makeIdol('g5_a2o_ayun', '아윤', 'A2O LITE', 5, 'NEON', 'A2O', [76, 76, 87, 75, 78], 'md0-F2g9SvQ', true, 44)
];

export const IDOL_MAP = IDOLS.reduce((acc, idol) => {
  acc[idol.id] = idol;
  return acc;
}, {});

export const SHOWCASE_IDS = ['g2_taeyeon', 'g3_jennie', 'g4_karina', 'g5_wonhee'];

export const GEN_LABELS = {
  2: '2nd Gen.',
  3: '3rd Gen.',
  4: '4th Gen.',
  5: '5th Gen.'
};

export const STAT_META = [
  { key: 'vocal', label: '보컬', short: 'VOC', color: '#38bdf8' },
  { key: 'dance', label: '댄스', short: 'DNC', color: '#a78bfa' },
  { key: 'visual', label: '비주얼', short: 'VIS', color: '#f472b6' },
  { key: 'perf', label: '퍼포먼스/랩', short: 'PRF', color: '#fb923c' },
  { key: 'variety', label: '예능/매력', short: 'VAR', color: '#34d399' }
];
