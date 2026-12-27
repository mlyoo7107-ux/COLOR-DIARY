// 색 계산 · 색 의미 · 사진에서 색 뽑기
(() => {
  // 9가지 기본 문구는 마누스 버전에서 가져왔고, 무채색은 흰색·회색·검정으로, 갈색은 따로 나눔.
  // 문구를 바꾸고 싶으면 여기만 고치면 앱 전체에 반영됩니다.
  const MEANINGS = [
    { id: 'red', label: '빨강', swatch: '#D8322F', keywords: ['에너지', '용기', '생동감'],
      meaning: '움직이고 싶고, 존재감을 드러내고 싶을 때 눈에 들어오는 색으로 느껴질 수 있어요.',
      reflection: '지금 내 안에 움직이고 싶은 힘은 어디에 있나요?',
      use: '시작이 필요한 날, 립이나 양말처럼 작은 곳에 빨강 하나를 더해 보세요.' },
    { id: 'orange', label: '주황', swatch: '#EE7F2D', keywords: ['온기', '친밀감', '즐거움'],
      meaning: '사람과 연결되고 싶거나 일상의 온기를 발견하고 싶을 때 가까이 느껴질 수 있어요.',
      reflection: '오늘 나를 따뜻하게 만든 장면은 무엇이었나요?',
      use: '함께 먹는 식탁에 주황빛 과일이나 컵을 놓아 보세요.' },
    { id: 'yellow', label: '노랑', swatch: '#F4C92B', keywords: ['호기심', '낙관', '선명함'],
      meaning: '새로운 생각을 열고 주변의 작은 빛을 알아차리고 싶을 때 끌릴 수 있어요.',
      reflection: '오늘 새롭게 발견한 것은 무엇인가요?',
      use: '아이디어가 필요한 책상 위에 노란 메모지를 올려 두세요.' },
    { id: 'green', label: '초록', swatch: '#4E9B5B', keywords: ['회복', '균형', '자연'],
      meaning: '잠시 속도를 늦추고 몸과 마음의 균형을 되찾고 싶을 때 편안하게 느껴질 수 있어요.',
      reflection: '지금 내게 필요한 쉼은 어떤 모습인가요?',
      use: '창밖의 나무나 화분을 1분만 천천히 바라보세요.' },
    { id: 'teal', label: '청록', swatch: '#1F9A94', keywords: ['정돈', '호흡', '맑음'],
      meaning: '복잡한 감정을 정리하고 한 번 깊게 호흡하고 싶을 때 시선이 머물 수 있어요.',
      reflection: '내 마음을 맑게 해 주는 한 가지는 무엇인가요?',
      use: '욕실 타월이나 컵처럼 물과 만나는 자리에 청록을 두어 보세요.' },
    { id: 'blue', label: '파랑', swatch: '#2F6FC0', keywords: ['신뢰', '고요', '집중'],
      meaning: '생각을 가라앉히고 나만의 속도로 집중하고 싶을 때 안정적으로 느껴질 수 있어요.',
      reflection: '오늘 조용히 지키고 싶은 것은 무엇인가요?',
      use: '집중할 일을 앞두고 휴대폰 배경을 파랑으로 바꿔 보세요.' },
    { id: 'violet', label: '보라', swatch: '#7E55A8', keywords: ['상상', '깊이', '직관'],
      meaning: '말로 설명하기 전의 감각과 상상에 머물고 싶을 때 특별하게 다가올 수 있어요.',
      reflection: '아직 말이 되지 않은 내 감각은 무엇을 말하나요?',
      use: '혼자 있는 저녁, 보라색 펜으로 떠오르는 단어를 적어 보세요.' },
    { id: 'pink', label: '분홍', swatch: '#F0709F', keywords: ['다정함', '돌봄', '부드러움'],
      meaning: '나와 타인을 조금 더 다정하게 바라보고 싶을 때 따뜻하게 느껴질 수 있어요.',
      reflection: '오늘 나에게 건네고 싶은 다정한 말은 무엇인가요?',
      use: '손이 자주 가는 물건 하나를 분홍으로 골라 보세요.' },
    { id: 'brown', label: '갈색 · 베이지', swatch: '#A57C55', keywords: ['안정', '편안함', '뿌리'],
      meaning: '익숙한 자리에 머물며 든든함을 느끼고 싶을 때 편안하게 다가올 수 있어요.',
      reflection: '나를 든든하게 받쳐 주는 것은 무엇인가요?',
      use: '나무나 흙의 질감이 있는 물건을 손으로 천천히 만져 보세요.' },
    { id: 'white', label: '흰색', swatch: '#F7F6F2', keywords: ['여백', '시작', '비움'],
      meaning: '새로 시작하거나 마음에 여백을 만들고 싶을 때 시선이 머물 수 있어요.',
      reflection: '지금 비워 두고 싶은 자리는 어디인가요?',
      use: '책상 한 칸을 비우고 하얀 여백으로 남겨 두세요.' },
    { id: 'gray', label: '회색', swatch: '#8E8F92', keywords: ['정리', '거리', '차분함'],
      meaning: '자극을 덜어 내고 필요한 것과 아닌 것을 차분히 구분하고 싶을 때 편안할 수 있어요.',
      reflection: '지금 덜어 내고 싶은 자극은 무엇인가요?',
      use: '알림을 잠시 끄고 차분한 회색 옷으로 하루를 단순하게 보내 보세요.' },
    { id: 'black', label: '검정', swatch: '#1F1E1D', keywords: ['경계', '집중', '단단함'],
      meaning: '나를 지키고 싶거나 하나에 깊이 몰두하고 싶을 때 끌릴 수 있어요.',
      reflection: '지금 단단하게 지키고 싶은 경계는 무엇인가요?',
      use: '중요한 일을 앞둔 날, 검정으로 나만의 중심을 잡아 보세요.' },
  ];
  const BY_ID = Object.fromEntries(MEANINGS.map(m => [m.id, m]));

  const isHex = v => typeof v === 'string' && /^#[0-9A-F]{6}$/i.test(v);
  const toRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const gam = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055);

  // OKLab: 사람 눈에 보이는 색 차이와 비슷하게 거리를 재는 색공간
  function rgbToLab([r, g, b]) {
    r = lin(r); g = lin(g); b = lin(b);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function labToRgb([L, a, b]) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam);
  }
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  // 추출용 거리: 명암 차이(그림자)보다 색감 차이를 더 크게 봄
  const hueDist = (p, q) => Math.hypot((p[0] - q[0]) * 0.45, (p[1] - q[1]) * 1.6, (p[2] - q[2]) * 1.6);
  const chroma = lab => Math.hypot(lab[1], lab[2]);
  function lch(hex) {
    const lab = rgbToLab(toRgb(hex));
    return { L: lab[0], C: chroma(lab), h: (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360 };
  }

  function familyOf(hex) {
    const { L, C, h } = lch(hex);
    if (L < 0.27 && C < 0.05) return 'black';
    if (C < 0.028 || (L > 0.93 && C < 0.04)) return L < 0.34 ? 'black' : L > 0.89 ? 'white' : 'gray';
    if (h >= 25 && h < 100 && (C < 0.075 || (h >= 36 && L < 0.56))) return 'brown';
    if (h < 12 || h >= 324) return 'pink';
    if (h < 38) return L > 0.7 ? 'pink' : 'red';
    if (h < 75) return 'orange';
    if (h < 115) return 'yellow';
    if (h < 168) return 'green';
    if (h < 215) return 'teal';
    if (h < 284) return 'blue';
    return 'violet';
  }

  // 컬러 에너지 0~100: 따뜻할수록 · 선명할수록 · 밝을수록 높음 (자기 관찰용 지표)
  function energyOf(hex) {
    const { L, C, h } = lch(hex);
    const c = Math.min(C / 0.2, 1);
    return Math.round(Math.max(5, Math.min(95, 50 + c * 33 * Math.cos((h - 50) * Math.PI / 180) + c * 8 + (L - 0.6) * 15)));
  }
  const phaseOf = e => e >= 62 ? 'up' : e >= 42 ? 'mid' : 'down';

  // 사진 픽셀 → 대표색 6개. [0]주조색 [1]보조색 [2]강조색 [3][4][5]함께 보이는 색
  function labsOf({ data: d }) {
    const px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) px.push(rgbToLab([d[i], d[i + 1], d[i + 2]]));
    return px;
  }
  function extract(imageData) {
    const px = labsOf(imageData);
    if (!px.length) px.push([1, 0, 0]);

    // 서로 가장 먼 색부터 씨앗으로 잡아, 작은 포인트 컬러도 놓치지 않게 함
    const mean = [0, 1, 2].map(k => px.reduce((s, p) => s + p[k], 0) / px.length);
    let seeds = [px.reduce((b, p) => dist(p, mean) < dist(b, mean) ? p : b)];
    const near = px.map(p => hueDist(p, seeds[0]));
    while (seeds.length < 24) {
      let far = 0;
      for (let i = 1; i < px.length; i++) if (near[i] > near[far]) far = i;
      if (near[far] < 0.03) break;
      const s = px[far]; seeds.push(s);
      for (let i = 0; i < px.length; i++) near[i] = Math.min(near[i], hueDist(px[i], s));
    }
    let groups = [];
    for (let round = 0; round < 12; round++) {
      groups = seeds.map(() => ({ n: 0, sum: [0, 0, 0] }));
      for (const p of px) {
        let best = 0, bd = Infinity;
        for (let k = 0; k < seeds.length; k++) { const q = hueDist(p, seeds[k]); if (q < bd) { bd = q; best = k; } }
        const g = groups[best]; g.n++; g.sum[0] += p[0]; g.sum[1] += p[1]; g.sum[2] += p[2];
      }
      seeds = groups.map((g, k) => g.n ? g.sum.map(v => v / g.n) : seeds[k]);
    }
    // 묶음의 평균색은 탁해지기 쉬워, 묶음 안에서 선명한 절반의 평균을 대표색으로 씀
    const members = seeds.map(() => []);
    for (const p of px) {
      let best = 0, bd = Infinity;
      for (let k = 0; k < seeds.length; k++) { const q = hueDist(p, seeds[k]); if (q < bd) { bd = q; best = k; } }
      members[best].push(p);
    }
    let list = members.map(m => {
      const top = m.sort((a, b) => chroma(b) - chroma(a)).slice(0, Math.ceil(m.length / 2));
      return { lab: [0, 1, 2].map(k => top.reduce((s, p) => s + p[k], 0) / top.length), n: m.length / px.length };
    }).filter(c => c.n > 0.005);
    // 눈으로 구분하기 어려운 색은 하나로 합침
    for (let merged = true; merged;) {
      merged = false;
      outer: for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (dist(a.lab, b.lab) < 0.065) {
          const n = a.n + b.n;
          list[i] = { n, lab: a.lab.map((v, k) => (v * a.n + b.lab[k] * b.n) / n) };
          list.splice(j, 1); merged = true; break outer;
        }
      }
    }
    list.sort((a, b) => b.n - a.n);
    const main = list.shift();
    const picked = [main];
    if (list.length) picked.push(list.shift());
    if (list.length) {
      // 강조색과 나머지는 '선명하면서 이미 뽑힌 색과 다른 색'부터
      const score = c => chroma(c.lab) + 2 * Math.min(...picked.map(p => hueDist(p.lab, c.lab))) + Math.min(c.n, 0.15) * 0.6;
      while (list.length && picked.length < 6) {
        const next = list.reduce((b, c) => score(c) > score(b) ? c : b);
        list.splice(list.indexOf(next), 1);
        picked.push(next);
      }
    }
    // 강조색은 사진 전체의 평균색에서 가장 튀는 색. 어두운 색은 뒤로 물러나 보이므로 밝거나 선명한 색을 앞세움
    const pop = ({ lab: p }) => Math.hypot((p[0] - mean[0]) * (p[0] < mean[0] ? 0.5 : 1), 2.5 * (p[1] - mean[1]), 2.5 * (p[2] - mean[2]));
    if (picked.length > 3) {
      const star = picked.slice(2).reduce((b, c) => pop(c) > pop(b) ? c : b), at = picked.indexOf(star);
      [picked[2], picked[at]] = [star, picked[2]];
    }
    // '함께' 색은 사진에서 넓은 순서로
    picked.push(...picked.splice(3).sort((a, b) => b.n - a.n));
    // 색이 아주 적은 사진은 같은 색의 밝기 변화로 여섯 칸을 채움
    const colors = picked.map(c => toHex(labToRgb(c.lab)));
    for (let step = 1; colors.length < 6; step++) {
      const [L, a, b] = main.lab;
      const shift = Math.ceil(step / 2) * 0.12 * (step % 2 ? 1 : -1) * (L > 0.75 ? -1 : 1);
      const hex = toHex(labToRgb([Math.max(0.12, Math.min(0.97, L + shift)), a, b]));
      if (!colors.includes(hex) || step > 12) colors.push(hex);
    }
    // 처음 제안하는 '끌림 컬러': 넓이보다 눈에 띄는 정도를 우선
    let pick = 0, top = -1;
    picked.forEach((c, i) => { const s = chroma(c.lab) * (0.35 + Math.sqrt(c.n)); if (s > top) { top = s; pick = i; } });
    return { colors, pick };
  }

  // 컬러칩에 쓰는 짧은 색 이름. 같은 계열은 밝기로 구별
  function nameOf(hex) {
    const f = familyOf(hex), { L, C, h } = lch(hex);
    if (f === 'white' || f === 'black') return BY_ID[f].label;
    if (L > 0.86 && C > 0.012 && C < 0.08 && h > 55 && h < 115) return '크림색';
    if (f === 'yellow' && L < 0.68) return '올리브색';
    if (f === 'blue' && L < 0.4) return '남색';
    if (f === 'brown' || (f === 'gray' && C > 0.012 && h > 20 && h < 95 && L < 0.8)) return L > 0.74 ? '베이지' : L > 0.6 ? '연한 갈색' : L < 0.47 ? '어두운 갈색' : '갈색';
    const [light, dark] = f === 'gray' ? [0.78, 0.5] : f === 'yellow' ? [0.93, 0.72] : f === 'pink' ? [0.84, 0.6] : [0.78, 0.48];
    return `${L > light ? '연한 ' : L < dark ? '어두운 ' : ''}${BY_ID[f].label}`;
  }
  const inkOn = hex => lch(hex).L > 0.68 ? '#171512' : '#FFFFFF';
  window.Colors = { MEANINGS, BY_ID, isHex, toHex, familyOf, energyOf, phaseOf, extract, inkOn, nameOf };
})();
