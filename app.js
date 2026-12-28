(() => {
  const { MEANINGS, BY_ID, isHex, toHex, familyOf, energyOf, phaseOf, extract, inkOn, nameOf } = window.Colors;
  const $ = s => document.querySelector(s);
  const view = $('#view'), sheet = $('#sheet'), viewer = $('#viewer');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ── COLOR.M 링크 (colorm.net에 연결된 주소와 동일) ──
  const L = {
    home: 'https://colorm.net', contact: 'https://colorm.net/#contact',
    blog: 'https://blog.naver.com/mlyoo71', insta: 'https://www.instagram.com/colorm_milan/',
    youtube: 'https://www.youtube.com/@컬러엠', place: 'https://naver.me/FXwWe5MG',
    selfcheck: 'https://mlyoo7107-ux.github.io/PERSONAL-COLOR-CHECK/',
  };
  const LINK_GROUPS = [
    ['나의 컬러 찾기', [
      ['퍼스널컬러 자가진단', '무료 · 4분', L.selfcheck],
      ['퍼스널컬러 진단 예약', '네이버 플레이스', L.place],
      ['상담하기', '컬러 · 디자인 · AI 교육', L.contact]]],
    ['COLOR.M AI Maker', [
      ['마음색 그림책 Maker', '', 'https://mlyoo7107-ux.github.io/PICTUREBOOK-MAKER/landing.html'],
      ['캐릭터디자인 Maker', '', 'https://mlyoo7107-ux.github.io/CHARACTER-DESIGN-MAKER/landing.html'],
      ['제품디자인 Maker', '', 'https://mlyoo7107-ux.github.io/PRODUCT-DESIGN-MAKER/pro-preview.html'],
      ['작품 갤러리', '', 'https://mlyoo7107-ux.github.io/PRODUCT-DESIGN-MAKER/gallery/index.html']]],
    ['책과 강의', [
      ['균형 속의 컬러디자인', '저서', 'https://globalace.or.kr/product/zerobin_018'],
      ['캔바AI로 만드는 나만의 그림책', '온라인 강의', 'https://www.onclassone.com/classes/325586'],
      ['AI그림책 출판 로드맵', '온라인 강의', 'https://www.onclassone.com/classes/312319']]],
    ['채널', [
      ['홈페이지', 'colorm.net', L.home], ['네이버 블로그', '', L.blog], ['인스타그램', '', L.insta], ['유튜브', '', L.youtube]]],
  ];

  // ── 날짜 ──
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const monday = d => addDays(d, -((d.getDay() + 6) % 7));
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const today = () => ymd(new Date());
  const nice = s => { const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일`; };

  const icon = {
    camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    album: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  };

  // ── 상태 ──
  let entries = [];
  let draft = null;           // 작성 중인 기록 (저장 전에는 다른 화면에 다녀와도 유지)
  let picking = null;         // 다이어리에서 삭제할 기록을 고르는 중이면 고른 id 모음
  let rhythmAt = new Date();
  let photoToken = 0;
  const blank = () => ({ id: null, date: today(), colors: null, auto: null, pick: 0, title: '', memo: '', photo: null, thumb: null });
  const keyOf = e => e.colors[e.pick];
  const onDay = date => entries.filter(e => e.date === date);
  // 그날의 대표 기록: 직접 고른 것(lead가 가장 나중), 없으면 가장 최근에 쓴 것
  const dayEntry = date => onDay(date).reduce((a, b) => !a || (b.lead || 0) > (a.lead || 0) ? b : a, undefined);
  const dayRest = date => { const top = dayEntry(date); return onDay(date).filter(e => e !== top); };
  // 하루 칸 칠하기: 위쪽은 대표 색, 아래쪽은 그날의 다른 색들
  const paint = date => {
    const hex = keyOf(dayEntry(date)), rest = dayRest(date).slice(0, 5).map(keyOf), w = 100 / rest.length;
    return rest.length ? `background:linear-gradient(90deg,${rest.map((c, i) => `${c} ${i * w}% ${(i + 1) * w}%`).join(',')}) bottom/100% 36% no-repeat border-box,${hex}` : `background:${hex}`;
  };
  const sortEntries = () => entries.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg;
    // 시트가 열려 있으면 시트 위에 보이도록 옮김
    (viewer.open ? viewer : sheet.open ? sheet : document.body).append(t);
    t.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ── 조각 ──
  // 저장은 [주조, 보조, 강조, 함께, 함께], 보여 줄 때는 주조 → 강조 → 보조 순서
  // 예전 기록은 색이 5개, 지금은 6개
  const order = c => [0, 2, 1, 3, 4, 5].slice(0, c.length);
  // '노랑이 가진 의미', '보라가 가진 의미': 키워드가 제목이나 그날 기분으로 읽히지 않게 색 설명임을 밝힘
  const meaningOf = m => `${m.label}${(m.label.charCodeAt(m.label.length - 1) - 0xAC00) % 28 ? '이' : '가'} 가진 의미`;
  const chips = (e, edit) => `<div class="chips">${order(e.colors).map(i => {
    const c = e.colors[i];
    const inner = `<i style="background:${c}"></i><span><b>${nameOf(c)}</b><em>${c}</em></span>`;
    const label = `${nameOf(c)} ${c}${i === e.pick ? ', 오늘의 끌림 컬러' : ''}`;
    return edit ? `<button class="chip ${i === e.pick ? 'on' : ''}" data-act="chip" data-i="${i}" aria-label="${label}, 수정하기">${inner}</button>`
      : `<div class="chip ${i === e.pick ? 'on' : ''}" aria-label="${label}">${inner}</div>`;
  }).join('')}</div>`;
  function meaningCard(hex, title) {
    const m = BY_ID[familyOf(hex)];
    return `<section class="card stack"><div class="mean"><i style="background:${hex}"></i><div>
      <p class="fine">${title}</p><h2>${m.label}</h2><div class="tags">${m.keywords.map(k => `<span>${k}</span>`).join('')}</div></div></div>
      <p>${m.meaning}</p><p class="ask"><small>나에게 묻기</small>${m.reflection}</p>
      <a class="link" href="#/therapy/${m.id}">${m.label} 더 알아보기</a></section>`;
  }
  const sourceButtons = `<div class="btns"><button class="btn main" data-act="camera">${icon.camera}사진 촬영</button><button class="btn" data-act="album">${icon.album}사진첩</button></div><p class="fine pc">사진 파일을 이 화면으로 끌어다 놓아도 돼요.</p>`;
  const livePhoto = (src, alt, id) => `<div class="photo live"><div class="stage"><img ${id ? 'id="full"' : ''} src="${src}" alt="${alt}" draggable="false"></div>
    <div class="ctl"><button data-z="0.8" aria-label="작게">−</button><button data-z="1.25" aria-label="크게">+</button><button data-act="zoom" ${id ? `data-id="${id}"` : ''}>크게 보기</button></div></div>`;
  const linkRow = ([name, note, href]) => `<a href="${href}" target="_blank" rel="noopener"><span>${name}${note ? `<small>${note}</small>` : ''}</span>${icon.next}</a>`;
  const social = [
    [L.home, '홈페이지', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z"/></svg>'],
    [L.blog, '블로그', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-4.5L12 20.5 9.5 17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M9.7 7v6.5"/><circle cx="12" cy="11.3" r="2.3"/></svg>'],
    [L.insta, '인스타그램', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.7"/><path d="M16.6 7.4h.01" stroke-width="2.4"/></svg>'],
    [L.youtube, '유튜브', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.3 9.2v5.6l4.7-2.8z" fill="currentColor"/></svg>']
  ];
  const footer = () => `<footer><a href="${L.home}" target="_blank" rel="noopener"><img src="./colorm-logo.png" alt="COLOR·M 홈페이지"></a>
    <div class="social">${social.map(([url, name, art]) => `<a href="${url}" target="_blank" rel="noopener" aria-label="${name}" title="${name}">${art}</a>`).join('')}</div>
    <p class="fine">© COLOR.M · ${Sync.me() ? '기록은 연동한 내 기기에서 함께 볼 수 있어요.' : '기록과 사진은 이 기기에만 저장돼요.'}</p></footer>`;
  const DISCLAIMER = '색의 의미는 나를 돌아보기 위한 이야기예요. 심리검사나 의학적 진단·치료를 대신하지 않아요.';

  // ── 오늘 ──
  function pageToday() {
    const e = dayEntry(today()), now = ymd(monday(new Date()));
    // 기록이 있는 주와 이번 주를 오래된 순서로 이어 놓고 좌우로 넘겨 봄
    const starts = [...new Set([...entries.map(x => ymd(monday(parse(x.date)))), now])].filter(d => d <= now).sort();
    const weekOf = start => [...Array(7)].map((_, i) => {
      const date = ymd(addDays(parse(start), i)), x = dayEntry(date), t = date === today();
      const inner = `<i ${x ? `style="${paint(date)}"` : ''}></i><b>${DOW[(i + 1) % 7]}</b>`;
      return x ? `<a class="day has ${t ? 'today' : ''}" href="#/entry/${x.id}" aria-label="${nice(date)} 기록${onDay(date).length > 1 ? ` ${onDay(date).length}장` : ''} 보기">${inner}</a>` : `<div class="day ${t ? 'today' : ''}">${inner}</div>`;
    }).join('');
    const weeks = starts.map(d => `<div class="week" data-start="${d}">${weekOf(d)}</div>`).join(''), many = starts.length > 1;
    const move = (n, label) => many ? `<button class="turn" data-turn="${n}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${n < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>` : '';
    const ask = text => `<div><p class="sub">${nice(today())}</p><h2>${text}</h2></div>`;
    const hero = e ? `<section class="card stack">${ask('오늘의 색을 남겼어요')}<button class="photo" data-act="open" data-id="${e.id}"><img src="${e.thumb}" alt="오늘 기록한 사진"></button>
        <div><h2>${esc(e.title) || '제목 없는 하루'}</h2><p class="sub">${BY_ID[familyOf(keyOf(e))].label}에 끌린 날</p></div>
        <div class="btns"><a class="btn main" href="#/entry/${e.id}">오늘 기록 보기</a><button class="btn" data-act="fresh">한 장 더 기록</button></div></section>`
      : `<section class="card stack">${ask('오늘은 어떤 색에 끌렸나요?')}<div class="empty-photo"><div class="fan" aria-hidden="true">${['#FF2D86', '#EE7F2D', '#F4C92B', '#4E9B5B', '#2F6FC0', '#7E55A8'].map(c => `<i style="background:${c}"></i>`).join('')}</div>
        <p class="sub">마음이 머문 색을 찍어 올리면<br>컬러칩 여섯 개가 만들어져요.</p></div>${sourceButtons}</section>`;
    return `<div class="head"><h1>끌리는 색 다이어리<b>.</b></h1><p class="sub">오늘 끌린 색으로 나를 기록해요</p></div>${hero}
      <section class="card stack"><div class="row"><h2 id="weekName">이번 주 나의 색</h2><a class="link" href="#/rhythm">리듬 보기</a></div>
        <div class="weekbar">${move(-1, '이전 기록 보기')}<p class="sub" id="weekRange" aria-live="polite"></p>${move(1, '다음 기록 보기')}</div>
        <div class="weeks" tabindex="${many ? 0 : -1}" role="group" aria-label="주마다 끌린 색">${weeks}</div>${many ? '<p class="sub center">좌우로 밀면 다른 주의 색도 볼 수 있어요.</p>' : ''}</section>${footer()}`;
  }

  // ── 기록하기 ──
  function pageNew() {
    draft ||= blank();
    const d = draft;
    const top = `<div class="head"><h1>${d.id ? '기록 고치기' : '오늘의 색을 담아요'}<b>.</b></h1></div>`;
    if (!d.photo) return `${top}<section class="card stack"><div class="empty-photo"><p class="sub">끌리는 색이 담긴 사진 한 장을 골라 주세요.</p></div>${sourceButtons}</section>`;
    return `${top}<section class="card stack">${livePhoto(d.photo, '고른 사진')}
        <div class="btns"><button class="btn quiet" data-act="camera">다시 촬영</button><button class="btn quiet" data-act="album">다른 사진</button></div></section>
      <section class="card stack"><div><h2>오늘의 컬러칩</h2><p class="sub">마음에 들지 않는 색은 눌러서 바꿔 보세요. 분홍 테두리가 오늘의 끌림 컬러예요.</p></div>${chips(d, true)}
        <button class="btn" data-act="chip" data-i="${d.pick}">색 수정하기</button><button class="btn quiet" data-act="palette">배색 이미지 만들기</button><button class="link" data-act="auto" ${JSON.stringify([d.colors, d.pick]) === JSON.stringify([d.auto.colors, d.auto.pick]) ? 'hidden' : ''}>처음 추출한 색으로 되돌리기</button></section>
      ${meaningCard(keyOf(d), '오늘의 끌림 컬러')}
      <section class="card stack"><label class="field">날짜<input type="date" id="fDate" value="${d.date}" max="${today()}"></label>
        <label class="field">제목<input type="text" id="fTitle" maxlength="40" placeholder="예: 비 온 뒤의 초록" value="${esc(d.title)}"></label>
        <label class="field">오늘의 일기<textarea id="fMemo" maxlength="1000" placeholder="이 색을 보며 어떤 마음이 들었나요?">${esc(d.memo)}</textarea><span class="count" id="count">${d.memo.length} / 1000</span></label>
        <div class="btns"><button class="btn main" data-act="save">저장하기</button><button class="btn quiet" data-act="discard">${d.id ? '고치기 취소' : '지우고 새로'}</button></div></section>`;
  }

  // ── 기록 한 장 ──
  // 같은 날 기록이 여러 장일 때: 서로 오가고 대표 색 고르기
  function dayCard(e) {
    const same = onDay(e.date), top = dayEntry(e.date); if (same.length < 2) return '';
    return `<section class="card stack"><div><h2>이날 담은 색 ${same.length}장</h2><p class="sub">대표 색이 컬러 바이오리듬의 선으로 이어져요.</p></div>
      <div class="sameday">${[top, ...same.filter(x => x !== top)].map(x => `<a href="#/entry/${x.id}" ${x === e ? 'aria-current="page"' : ''}><i style="background:${keyOf(x)}"></i><span><b>${esc(x.title) || '제목 없는 하루'}</b>${x === top ? '대표 색' : ''}</span></a>`).join('')}</div>
      ${e === top ? '<p class="fine">지금 보는 기록이 이날의 대표 색이에요.</p>' : `<button class="btn" data-act="lead" data-id="${e.id}">이 색을 대표 색으로</button>`}</section>`;
  }
  function pageEntry(id) {
    const e = entries.find(x => x.id === id);
    if (!e) return `<div class="head"><h1>기록을 찾을 수 없어요<b>.</b></h1></div><a class="btn" href="#/diary">다이어리로 가기</a>`;
    return `<div class="head"><p class="sub">${parse(e.date).getFullYear()}년 ${nice(e.date)}</p><h1>${esc(e.title) || '제목 없는 하루'}<b>.</b></h1></div>
      <section class="card stack">${livePhoto(e.thumb, '기록한 사진', e.id)}
      ${chips(e)}${e.memo ? `<p class="memo">${esc(e.memo)}</p>` : ''}
      <div class="btns"><button class="btn main" data-act="image" data-id="${e.id}">일기 이미지</button><button class="btn" data-act="palette" data-id="${e.id}">배색 이미지</button><button class="btn" data-act="edit" data-id="${e.id}">고치기</button><button class="btn quiet" data-act="remove" data-id="${e.id}">삭제</button></div></section>
      ${dayCard(e)}
      ${meaningCard(keyOf(e), '이날의 끌림 컬러')}<p class="fine">${DISCLAIMER}</p>`;
  }

  // ── 다이어리 목록 ──
  function pageDiary() {
    if (!entries.length) return `<div class="head"><h1>아직 기록이 없어요<b>.</b></h1><p class="sub">첫 사진을 남기면 여기에 한 장씩 쌓여요.</p></div><section class="card">${sourceButtons}</section>`;
    const groups = {};
    for (const e of entries) (groups[e.date.slice(0, 7)] ||= []).push(e);
    return `<div class="head"><h1>나의 다이어리<b>.</b></h1><div class="row"><p class="sub">${picking ? '삭제할 기록을 눌러 골라 주세요.' : `지금까지 ${entries.length}장의 색을 모았어요.`}</p>${picking ? '' : '<button class="link" data-act="pickstart">골라서 삭제</button>'}</div></div>` +
      Object.entries(groups).map(([k, list]) => `<h2 class="month">${+k.slice(0, 4)}년 ${+k.slice(5)}월</h2><div class="grid">${list.map(e =>
        {
        const inner = `<img src="${e.thumb}" alt="" loading="lazy"><div><time>${nice(e.date)}</time><strong>${esc(e.title) || '제목 없는 하루'}</strong></div>`;
        return picking ? `<button class="item choose" data-act="pick" data-id="${e.id}" aria-pressed="${picking.has(e.id)}">${inner}</button>` : `<a class="item" href="#/entry/${e.id}">${inner}</a>`;
      }).join('')}</div>`).join('') +
      (picking ? `<div class="pickbar"><button class="btn" data-act="pickstop">취소</button><button class="btn main" data-act="pickremove" ${picking.size ? '' : 'disabled'}>${picking.size ? `${picking.size}장 삭제` : '삭제'}</button></div>` : '');
  }

  // ── 리듬 ──
  const PHASE = {
    up: ['활력', '따뜻하고 선명한 색에 시선이 머물렀어요. 움직이고 표현하고 싶은 흐름일 수 있어요.'],
    mid: ['균형', '따뜻함과 차분함 사이를 고르게 오갔어요. 지금의 속도를 그대로 이어가도 좋아요.'],
    down: ['휴식', '차분하고 깊은 색에 시선이 머물렀어요. 잠시 쉬어 가고 싶은 흐름일 수 있어요.'],
  };
  function chart(points, days, labelOf) {
    const W = 360, H = 208, l = 40, r = 10, t = 10, b = 26, h = H - t - b;
    const x = i => l + 12 + (W - l - r - 24) * (days > 1 ? i / (days - 1) : 0.5), y = v => t + h * (1 - v / 100);
    const zone = (hi, lo, name, fill) => `<rect x="${l}" y="${y(hi)}" width="${W - l - r}" height="${y(lo) - y(hi)}" fill="${fill}" stroke="none"/><text x="4" y="${(y(hi) + y(lo)) / 2 + 4}">${name}</text>`;
    let path = '';
    points.forEach((p, i) => {
      if (!i) { path = `M${x(p.i)} ${y(p.v)}`; return; }
      const q = points[i - 1], mx = (x(q.i) + x(p.i)) / 2;
      path += `C${mx} ${y(q.v)} ${mx} ${y(p.v)} ${x(p.i)} ${y(p.v)}`;
    });
    const rad = days > 7 ? 6 : 11, small = days > 7 ? 3 : 5;
    // 같은 날의 다른 색: 제 높이에 두되, 겹치면 가까운 빈자리로 조금 비켜 놓음
    const dots = p => {
      const used = [[y(p.v), rad + 2]];
      return (p.rest || []).map(q => {
        const y0 = y(q.v); let at = y0;
        for (let k = 0; k < h; k++) {
          const free = [y0 + k, y0 - k].find(c => c >= t + small && c <= t + h - small && used.every(([u, ur]) => Math.abs(u - c) >= ur + small + 1));
          if (free !== undefined) { at = free; break; }
        }
        used.push([at, small]);
        return `<circle class="also" cx="${x(p.i)}" cy="${at}" r="${small}" fill="${q.hex}" stroke="#171512" stroke-width=".6"><title>${p.name} · ${q.hex}</title></circle>`;
      }).join('');
    };
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="컬러 바이오리듬: ${points.map(p => `${p.name} ${PHASE[phaseOf(p.v)][0]} ${p.v}${p.rest?.length ? ` 외 ${p.rest.length}색` : ''}`).join(', ')}">
      ${zone(100, 62, '활력', '#FFF1F6')}${zone(62, 42, '균형', '#F6F6F7')}${zone(42, 0, '휴식', '#EDF1F6')}
      <path d="${path}" stroke="#171512" stroke-width="2"/>
      ${points.map(p => `<circle cx="${x(p.i)}" cy="${y(p.v)}" r="${rad + 1.5}" fill="#fff" stroke="#171512" stroke-width="1"/><circle cx="${x(p.i)}" cy="${y(p.v)}" r="${rad - 0.5}" fill="${p.hex}" stroke="none"><title>${p.name} · ${p.hex}</title></circle>${dots(p)}`).join('')}
      ${[...Array(days)].map((_, i) => labelOf(i) ? `<text x="${x(i)}" y="${H - 7}" text-anchor="middle">${labelOf(i)}</text>` : '').join('')}</svg>`;
  }
  const inRange = (a, z) => entries.filter(e => e.date >= a && e.date <= z);
  const average = list => Math.round(list.reduce((s, v) => s + v, 0) / list.length);
  function pageRhythm(mode) {
    const month = mode === 'month', now = new Date();
    const start = month ? new Date(rhythmAt.getFullYear(), rhythmAt.getMonth(), 1) : monday(rhythmAt);
    const days = month ? new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate() : 7;
    const end = addDays(start, days - 1), a = ymd(start), z = ymd(end);
    const word = month ? '달' : '주', current = today() >= a && today() <= z;
    const name = current ? `이번 ${word}` : month ? `${start.getMonth() + 1}월` : '이 주';
    const range = month ? `${start.getFullYear()}년 ${start.getMonth() + 1}월` : `${start.getMonth() + 1}월 ${start.getDate()}일 – ${end.getMonth() + 1}월 ${end.getDate()}일`;
    const list = inRange(a, z);
    const dates = [...Array(days)].map((_, i) => ymd(addDays(start, i)));
    const points = dates.flatMap((d, i) => { const e = dayEntry(d); return e ? [{ i, v: energyOf(keyOf(e)), hex: keyOf(e), name: nice(d), rest: dayRest(d).map(x => ({ v: energyOf(keyOf(x)), hex: keyOf(x) })) }] : []; });

    const top = `<div class="head"><h1>컬러 바이오리듬<b>.</b></h1><p class="sub">날마다 끌린 색을 이어 마음의 흐름을 봐요.</p></div>
      <div class="seg"><a href="#/rhythm" ${month ? '' : 'aria-current="page"'}>일주일</a><a href="#/rhythm/month" ${month ? 'aria-current="page"' : ''}>한 달</a></div>
      <div class="pager"><button data-act="shift" data-n="-1" aria-label="이전 ${word}">${icon.prev}</button><h2>${range}</h2><button data-act="shift" data-n="1" aria-label="다음 ${word}" ${z >= today() ? 'disabled' : ''}>${icon.next}</button></div>`;

    const calendar = month ? `<section class="card stack"><h2>색으로 보는 달력</h2><div class="cal">${['월', '화', '수', '목', '금', '토', '일'].map(d => `<b>${d}</b>`).join('')}${'<i></i>'.repeat((start.getDay() + 6) % 7)}${dates.map((d, i) => {
      const e = dayEntry(d), n = onDay(d).length, c = `${d === today() ? 'now' : ''}${n > 1 ? ' many' : ''}`;
      return e ? `<a class="${c}" href="#/entry/${e.id}" style="${paint(d)};color:${inkOn(keyOf(e))}" aria-label="${nice(d)} ${BY_ID[familyOf(keyOf(e))].label}${n > 1 ? ` 외 ${n - 1}장` : ''}">${i + 1}</a>` : `<span class="${c}">${i + 1}</span>`;
    }).join('')}</div></section>` : '';

    if (!points.length) return `${top}${calendar}<section class="card stack"><h2>${name}의 기록이 아직 없어요</h2><p class="sub">사진을 하루 한 장씩 남기면 색의 흐름이 이곳에 그려져요.</p>${current ? sourceButtons : ''}</section>`;

    const avg = average(points.map(p => p.v)), ph = PHASE[phaseOf(avg)];
    // 색 계열별 횟수. 같은 횟수면 더 최근에 끌린 색을 앞에 둠 (list는 최신순)
    const count = new Map();
    for (const e of list) { const f = familyOf(keyOf(e)), g = count.get(f) || { f, n: 0, hex: keyOf(e) }; g.n++; count.set(f, g); }
    const fams = [...count.values()].sort((p, q) => q.n - p.n), best = fams[0];

    const prevStart = month ? new Date(start.getFullYear(), start.getMonth() - 1, 1) : addDays(start, -7);
    const prevPts = []; for (let d = prevStart; d < start; d = addDays(d, 1)) { const e = dayEntry(ymd(d)); if (e) prevPts.push(energyOf(keyOf(e))); }
    let compare = '';
    if (prevPts.length) {
      const diff = avg - average(prevPts), before = month ? '지난달' : '지난주';
      compare = ` ${current ? before : `그 전 ${word}`}보다 ${Math.abs(diff) < 6 ? '큰 변화 없이 비슷한 흐름이에요.' : diff > 0 ? '더 따뜻하고 활기찬 색으로 옮겨 갔어요.' : '더 차분한 색으로 옮겨 갔어요.'}`;
    }
    return `${top}<section class="card stack"><div class="row"><h2>${name}의 흐름은 ${ph[0]}</h2><span class="fine">${points.length}일 기록</span></div>
        ${chart(points, days, i => month ? (i === 0 || (i + 1) % 5 === 0 ? i + 1 : '') : DOW[(i + 1) % 7])}
        <p>${ph[1]}${compare}</p><p class="fine">색의 따뜻함·선명함·밝기로 계산해 기록한 날만 이었어요. ${points.some(p => p.rest.length) ? '하루에 여러 장이면 큰 점이 대표 색, 작은 점이 그날의 다른 색이에요. 대표 색은 기록을 열어 바꿀 수 있어요.' : ''}</p></section>
      ${calendar}
      ${meaningCard(best.hex, `${name} 가장 자주 끌린 색 · ${best.n}번`)}
      <section class="card stack"><h2>${name} 끌린 색 모음</h2><div class="bars">${fams.map(f => `<a class="bar" href="#/therapy/${f.f}"><span>${BY_ID[f.f].label}</span><i style="width:${Math.max(6, f.n / best.n * 100)}%;background:${f.hex}"></i><b>${f.n}번</b></a>`).join('')}</div></section>
      <p class="fine">${DISCLAIMER}</p>`;
  }

  // ── 컬러 의미 ──
  function pageTherapy(id) {
    const m = id && BY_ID[id];
    if (!m) return `<div class="head"><h1>색에 담긴 마음<b>.</b></h1><p class="sub">궁금한 색을 눌러 컬러테라피 이야기를 읽어 보세요.</p></div>
      <div class="palette">${MEANINGS.map(x => `<a class="pal" href="#/therapy/${x.id}"><i style="background:${x.swatch}"></i><span><b>${x.label}</b>${x.keywords[0]}</span></a>`).join('')}</div><p class="fine">${DISCLAIMER}</p>`;
    const mine = entries.filter(e => familyOf(keyOf(e)) === m.id);
    return `<div class="big" style="background:${m.swatch}"></div><div class="head"><h1>${m.label}<b>.</b></h1><div class="tags">${m.keywords.map(k => `<span style="background:#fff">${k}</span>`).join('')}</div></div>
      <section class="card stack"><p>${m.meaning}</p><p class="ask"><small>나에게 묻기</small>${m.reflection}</p><div><h2>생활 속에서 만나기</h2><p style="margin-top:6px">${m.use}</p></div></section>
      ${mine.length ? `<h2>${m.label}에 끌린 날 · ${mine.length}번</h2><div class="grid">${mine.slice(0, 6).map(e => `<a class="item" href="#/entry/${e.id}"><img src="${e.thumb}" alt="" loading="lazy"><div><time>${nice(e.date)}</time><strong>${esc(e.title) || '제목 없는 하루'}</strong></div></a>`).join('')}</div>` : ''}
      <a class="btn" href="#/therapy">다른 색 보기</a><p class="fine">${DISCLAIMER}</p>`;
  }

  // ── 화면 이동 ──
  let lastHash = null;
  // 첫 화면의 주간 색: 손가락은 기본 스크롤, 마우스는 끌기와 화살표로 넘김
  function weekSlider(box) {
    const pages = [...box.children], last = pages.length - 1, turns = [...view.querySelectorAll('.turn')];
    const step = () => last ? pages[1].offsetLeft - pages[0].offsetLeft : 1;
    const at = () => Math.max(0, Math.min(last, Math.round(box.scrollLeft / step())));
    const show = () => {
      if (!box.isConnected) return;
      const i = at(), a = parse(pages[i].dataset.start), z = addDays(a, 6), gap = Math.round((monday(new Date()) - a) / 864e5);
      $('#weekName').textContent = gap < 1 ? '이번 주 나의 색' : gap === 7 ? '지난주 나의 색' : '지난 기록의 색';
      $('#weekRange').textContent = `${a.getMonth() + 1}월 ${a.getDate()}일 – ${z.getMonth() + 1}월 ${z.getDate()}일`;
      turns.forEach(b => { b.disabled = +b.dataset.turn < 0 ? i === 0 : i === last; });
    };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const to = i => box.scrollTo({ left: Math.max(0, Math.min(last, i)) * step(), behavior: calm ? 'auto' : 'smooth' });
    box.scrollLeft = last * step(); show();
    box.addEventListener('scroll', show, { passive: true });
    turns.forEach(b => { b.onclick = () => to(at() + +b.dataset.turn); });
    let from = null, moved = false;
    box.addEventListener('dragstart', ev => ev.preventDefault());
    box.addEventListener('pointerdown', ev => { moved = false; if (ev.pointerType === 'mouse' && ev.button === 0 && last) from = { x: ev.clientX, left: box.scrollLeft, i: at() }; });
    box.addEventListener('pointermove', ev => {
      if (!from) return;
      const dx = ev.clientX - from.x;
      if (!moved && Math.abs(dx) > 5) { moved = true; box.classList.add('drag'); box.setPointerCapture(ev.pointerId); }
      if (moved) box.scrollLeft = from.left - dx;
    });
    const end = ev => {
      if (!from) return;
      const dx = ev.clientX - from.x, i = from.i; from = null;
      if (!moved) return;
      to(Math.abs(dx) > 40 && at() === i ? i - Math.sign(dx) : at());
      setTimeout(() => box.classList.remove('drag'), 450);
    };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    // 끌어 넘긴 뒤 손을 뗄 때 기록이 열리지 않게
    box.addEventListener('click', ev => { if (moved) { ev.preventDefault(); ev.stopPropagation(); moved = false; } }, true);
  }

  function render() {
    const [, page = 'today', arg] = location.hash.split('/');
    const pages = { today: pageToday, new: pageNew, diary: pageDiary, rhythm: pageRhythm, therapy: pageTherapy, entry: pageEntry };
    const name = pages[page] ? page : 'today';
    view.innerHTML = pages[name](arg);
    document.querySelectorAll('.tabs a').forEach(a => a.dataset.tab === (name === 'entry' ? 'diary' : name) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    view.querySelectorAll('.photo.live').forEach(p => {
      const zoom = zoomable(p.querySelector('.stage'), true);
      p.querySelector('.ctl').onclick = ev => { const z = ev.target.dataset.z; if (z) zoom(+z); };
    });
    const weeks = view.querySelector('.weeks'); if (weeks) weekSlider(weeks);
    if (lastHash !== location.hash) { scrollTo(0, 0); if (lastHash !== null) view.focus({ preventScroll: true }); lastHash = location.hash; }
    if (name === 'entry' && arg) Store.photo(arg).then(p => { const img = $('#full'); if (p && img && location.hash.endsWith(arg)) img.src = p; }).catch(() => {});
  }
  const go = h => location.hash === h ? render() : (location.hash = h);

  // ── 사진 읽기 ──
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function fit(img, max) {
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  async function usePhoto(file) {
    const token = ++photoToken, url = URL.createObjectURL(file);
    toast('사진에서 색을 찾고 있어요');
    try {
      const img = await loadImg(url), small = fit(img, 120);
      const found = extract(small.getContext('2d').getImageData(0, 0, small.width, small.height));
      const photo = fit(img, 1400).toDataURL('image/jpeg', 0.86), thumb = fit(img, 480).toDataURL('image/jpeg', 0.8);
      if (token !== photoToken) return;
      draft ||= blank();
      Object.assign(draft, { photo, thumb, colors: found.colors, pick: found.pick, auto: { colors: [...found.colors], pick: found.pick } });
      go('#/new'); $('#toast').classList.remove('show');
    } catch { toast('이 사진은 열 수 없어요. JPG나 PNG 사진으로 골라 주세요.'); }
    finally { URL.revokeObjectURL(url); }
  }

  // ── 시트 ──
  function openSheet(title, html) {
    if (sheet.contains($('#toast'))) document.body.append($('#toast')); // 알림이 시트 안에 떠 있으면 함께 지워지지 않게
    sheet.innerHTML = `<div><div class="row"><h2>${title}</h2><button class="x" data-act="close" aria-label="닫기">${icon.x}</button></div>${html}</div>`;
    sheet.setAttribute('aria-label', title);
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  function openMenu() {
    openSheet('COLOR.M', LINK_GROUPS.map(([t, ls]) => `<section class="group"><h3>${t}</h3><div class="links">${ls.map(linkRow).join('')}</div></section>`).join('') +
      `<section class="group stack"><div><h3>내 기록 백업</h3><p class="fine">${Sync.me() ? '연동과 따로 파일로도 가끔 보관해 두면 더 안심이에요.' : '기록은 이 기기의 브라우저에만 있어요. 휴대폰을 바꾸거나 방문 기록을 지우기 전에 파일로 보관해 주세요.'}</p></div>
      <div class="btns"><button class="btn" data-act="backup">백업 파일 저장</button><button class="btn" data-act="restore">백업 불러오기</button></div></section><button class="syncline" data-act="sync">${Sync.me() ? '내 기기 연동 중' : '운영자 전용 · 내 기기 연동'}</button>`);
  }

  // ── 내 기기 연동 (운영자 전용) ──
  let synced = null, syncError = '';
  const thumbOf = async src => fit(await loadImg(src), 480).toDataURL('image/jpeg', 0.8);
  const SYNC_ERR = { offline: '인터넷에 연결되면 이어서 맞출게요.', login: '로그인이 끝났어요. 다시 로그인해 주세요.', wrong: '이메일이나 비밀번호가 맞지 않아요.', stranger: '이 계정은 연동할 수 없어요. 앱은 로그인 없이 그대로 쓰시면 돼요.', server: '온라인 저장소에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.' };
  const syncWhy = e => SYNC_ERR[e.code] || SYNC_ERR.server;
  function syncState() {
    if (syncError) return syncError;
    if (!synced) return '기록을 맞추고 있어요.';
    const t = new Date(synced.at);
    return `${synced.failed ? `${synced.failed}장은 아직 맞추지 못했어요. 다시 맞추기를 눌러 주세요.` : '모두 맞췄어요.'} ${t.getHours()}시 ${String(t.getMinutes()).padStart(2, '0')}분`;
  }
  async function syncNow() {
    if (!Sync.me()) return;
    try {
      const r = await Sync.run({ clean, thumbOf }); if (!r) return;
      synced = r; syncError = '';
      if (r.got || r.removed) {
        entries = await Store.all(); sortEntries();
        if (!location.hash.startsWith('#/new')) render(); // 쓰는 중인 화면은 건드리지 않음
        if (r.got) toast(`다른 기기의 기록 ${r.got}장을 가져왔어요`);
      }
    } catch (e) { syncError = syncWhy(e); }
    const box = $('#syncState'); if (box && sheet.open) { if (Sync.me()) openSync(); else openSync(syncError); }
  }
  function openSync(note = '') {
    const m = Sync.me();
    openSheet('내 기기 연동', m ? `<p>${esc(m.email)}</p><p class="sub" id="syncState" aria-live="polite">${syncState()}</p>${synced ? `<p class="sub">온라인 보관 ${synced.count}장 · 사진 ${(synced.bytes / 1048576).toFixed(1)}MB</p>` : ''}
      <div class="btns"><button class="btn main" data-act="syncnow">다시 맞추기</button><button class="btn" data-act="logout">로그아웃</button></div><p class="fine">로그아웃해도 이 기기의 기록은 그대로 남아요. 한 기기에서 삭제한 기록은 연동한 다른 기기에서도 삭제돼요.</p>`
      : `<p class="sub">컬러엠 운영자의 PC와 휴대폰을 맞추는 기능이에요. 일반 사용자는 로그인 없이 앱을 그대로 쓰시면 돼요.</p>
      <form class="stack" id="loginForm"><label class="field">이메일<input type="email" name="email" autocomplete="username" required></label><label class="field">비밀번호<input type="password" name="password" autocomplete="current-password" required></label>
      <p class="err" role="alert">${note}</p><div class="btns"><button class="btn main">로그인하고 연동하기</button></div></form><p class="fine">로그인하면 이 기기의 사진과 일기가 본인만 볼 수 있는 온라인 저장소에 보관돼요. 다른 사람과 함께 쓰는 기기에서는 로그인하지 마세요.</p>`);
    const form = $('#loginForm'); if (!form) return;
    form.onsubmit = async ev => {
      ev.preventDefault(); const b = form.querySelector('.btn'), err = form.querySelector('.err');
      b.disabled = true; err.textContent = '';
      try { await Sync.login(form.email.value.trim(), form.password.value); } catch (e) { b.disabled = false; err.textContent = syncWhy(e); return; }
      synced = null; syncError = ''; if (!location.hash.startsWith('#/new')) render(); openSync(); syncNow();
    };
  }

  // ── 색 고치기 ──
  async function editChip(i) {
    let hex = draft.colors[i];
    openSheet('색 수정하기', `<div class="swaps" style="--n:${draft.colors.length}" role="group" aria-label="수정할 색 고르기">${order(draft.colors).map(k => [draft.colors[k], k]).map(([c, k]) => `<button data-k="${k}" ${k === i ? 'aria-current="true"' : ''} aria-label="${nameOf(c)} ${c}"><i style="background:${c}"></i></button>`).join('')}</div><div><p class="sub" style="margin-bottom:8px">사진에서 원하는 곳을 누르면 그 색을 가져와요.</p><div class="pick"><canvas></canvas><div class="loupe" hidden></div></div></div>
      <div class="edit"><input type="color" aria-label="색 직접 고르기" value="${hex}"><input type="text" aria-label="색상 코드" maxlength="7" spellcheck="false" value="${hex}"></div>
      <p id="editName" class="sub"></p>
      <div class="btns"><button class="btn main" id="useColor">수정 완료</button><button class="btn" id="setPick">오늘의 끌림 컬러로</button></div>
      ${i ? '<button class="link" id="setMain">이 색을 맨 앞으로 옮기기</button>' : ''}`);
    const [color, text] = sheet.querySelectorAll('.edit input'), box = sheet.querySelector('.pick'), cv = box.querySelector('canvas'), loupe = box.querySelector('.loupe');
    const now = sheet.querySelector('.swaps [aria-current] i');
    const set = (v, from) => {
      hex = v.toUpperCase(); if (from !== color) color.value = hex.toLowerCase(); if (from !== text) text.value = hex;
      now.style.background = hex; $('#editName').textContent = `${BY_ID[familyOf(hex)].label} 계열의 색이에요.`;
    };
    set(hex);
    color.oninput = () => set(color.value, color);
    text.oninput = () => { const v = text.value.trim().replace(/^#?/, '#'); if (isHex(v)) set(v, text); };
    // 다른 칸으로 옮겨 가면 지금 칸에서 고친 색은 그대로 적용
    sheet.querySelector('.swaps').onclick = ev => {
      const k = ev.target.closest('button')?.dataset.k; if (k === undefined || +k === i) return;
      draft.colors[i] = hex; render(); editChip(+k);
    };
    const commit = pick => { draft.colors[i] = hex; if (pick) draft.pick = i; sheet.close(); render(); };
    $('#useColor').onclick = () => commit(false);
    $('#setPick').onclick = () => { commit(true); toast('오늘의 끌림 컬러로 정했어요'); };
    if (i) $('#setMain').onclick = () => {
      draft.colors[i] = hex; [draft.colors[0], draft.colors[i]] = [draft.colors[i], draft.colors[0]];
      draft.pick = draft.pick === i ? 0 : draft.pick === 0 ? i : draft.pick; sheet.close(); render();
    };
    const img = await loadImg(draft.photo).catch(() => null);
    if (!img || !cv.isConnected) return;
    const src = fit(img, 900); cv.width = src.width; cv.height = src.height;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0);
    const take = ev => {
      const r = cv.getBoundingClientRect(), b = box.getBoundingClientRect();
      const px = Math.max(0, Math.min(r.width - 1, ev.clientX - r.left)), py = Math.max(0, Math.min(r.height - 1, ev.clientY - r.top));
      const x = Math.floor(px / r.width * cv.width), y = Math.floor(py / r.height * cv.height), x0 = Math.max(0, x - 2), y0 = Math.max(0, y - 2);
      const d = g.getImageData(x0, y0, Math.min(5, cv.width - x0), Math.min(5, cv.height - y0)).data, sum = [0, 0, 0];
      for (let k = 0; k < d.length; k += 4) for (let c = 0; c < 3; c++) sum[c] += d[k + c];
      set(toHex(sum.map(v => v / (d.length / 4))));
      loupe.hidden = false; loupe.style.cssText = `left:${px + r.left - b.left}px;top:${Math.max(84, py + r.top - b.top)}px;background:${hex}`;
    };
    cv.onpointerdown = ev => { cv.setPointerCapture(ev.pointerId); take(ev); };
    cv.onpointermove = ev => { if (cv.hasPointerCapture(ev.pointerId)) take(ev); };
  }

  // ── 사진 확대: 두 손가락 · 휠 · 두 번 누르기 · 버튼, 확대한 뒤에는 끌어서 이동 ──
  // inline: 화면 속 사진. 확대 전에는 한 손가락 동작과 휠을 화면 스크롤에 양보함
  function zoomable(stage, inline) {
    const img = stage.querySelector('img'), pts = new Map();
    let s = 1, x = 0, y = 0, lastTap = 0, moved = 0;
    const paint = () => {
      const mx = Math.max(0, (img.offsetWidth * s - stage.clientWidth) / 2), my = Math.max(0, (img.offsetHeight * s - stage.clientHeight) / 2);
      x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
      img.style.transform = `translate(${x}px,${y}px) scale(${s})`;
      stage.classList.toggle('zoomed', mx > 0.5 || my > 0.5); // 움직일 여유가 있을 때
    };
    // 화면 속 세로 사진은 전체가 보일 때까지 줄일 수 있음
    const least = () => inline && img.offsetHeight ? Math.min(1, stage.clientHeight / img.offsetHeight) : 1;
    // 손가락(커서)이 있는 지점을 기준으로 확대
    const zoom = (k, cx, cy) => {
      const b = stage.getBoundingClientRect(), mx = b.left + b.width / 2, my = b.top + b.height / 2;
      const n = Math.max(least(), Math.min(8, s * k)), f = n / s, dx = (cx ?? mx) - mx, dy = (cy ?? my) - my;
      x = dx - (dx - x) * f; y = dy - (dy - y) * f; s = Math.abs(n - 1) < 0.02 ? 1 : n; paint();
    };
    const info = () => { const [a, b] = [...pts.values()]; return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { x: a.x, y: a.y, d: 0 }; };
    stage.onpointerdown = e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = pts.size === 1 ? 0 : 99; };
    stage.onpointermove = e => {
      if (!pts.has(e.pointerId) || pts.size > 2) return;
      const a = info(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = info();
      moved += Math.hypot(b.x - a.x, b.y - a.y); x += b.x - a.x; y += b.y - a.y;
      if (a.d && b.d) return zoom(b.d / a.d, b.x, b.y);
      const want = y; paint();
      // 사진 끝까지 끌었으면 남은 만큼 화면을 스크롤
      if (inline && e.pointerType === 'touch' && want !== y) scrollBy(0, y - want);
    };
    stage.onpointerup = stage.onpointercancel = e => {
      pts.delete(e.pointerId);
      if (e.type === 'pointerup' && moved < 8) {
        if (e.timeStamp - lastTap < 320) { zoom(s > 1.05 ? 1 / s : 2.5 / s, e.clientX, e.clientY); lastTap = 0; } else lastTap = e.timeStamp;
      }
    };
    stage.addEventListener('wheel', e => {
      if (inline && s <= 1 && !e.ctrlKey) return;
      e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY);
    }, { passive: false });
    // 두 손가락이 닿으면 화면 스크롤로 넘어가지 않게 막음
    stage.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || s > 1)) e.preventDefault(); }, { passive: false });
    if (img.complete) paint(); img.addEventListener('load', paint);
    return zoom;
  }
  function openViewer(src) {
    viewer.innerHTML = `<div class="stage"><img src="${src}" alt="크게 본 사진" draggable="false"></div><div class="tools"><button data-z="0.8" aria-label="작게">−</button><button data-z="1.25" aria-label="크게">+</button><button data-z="0">원래대로</button><button data-z="x">닫기</button></div>`;
    const zoom = zoomable(viewer.querySelector('.stage'));
    viewer.querySelector('.tools').onclick = e => { const z = e.target.dataset.z; if (z === 'x') viewer.close(); else if (z !== undefined) zoom(+z); };
    viewer.showModal();
  }
  viewer.addEventListener('close', () => { viewer.innerHTML = ''; });

  // ── 이미지로 저장 ──
  function wrap(g, text, width, max) {
    const out = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const word of para.split(/(?<=\s)/)) {
        if (g.measureText(line + word.trimEnd()).width <= width) { line += word; continue; }
        if (line) { out.push(line.trimEnd()); line = ''; }
        for (const ch of word) { if (g.measureText(line + ch).width > width) { out.push(line); line = ''; } line += ch; }
      }
      out.push(line.trimEnd());
    }
    if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].slice(0, -1) + '…'; }
    return out;
  }
  async function makeCard(e, photo) {
    const HEAD = '"Gothic A1","Malgun Gothic",sans-serif', BODY = '"IBM Plex Sans KR","Malgun Gothic",sans-serif';
    const all = `${e.title}${e.memo}끌리는색다이어리오늘의끌림월일요년이가진의미${BY_ID[familyOf(keyOf(e))].label}${BY_ID[familyOf(keyOf(e))].keywords.join('')}${e.colors.map(nameOf).join('')}`;
    await Promise.race([Promise.all([document.fonts.load(`900 56px ${HEAD}`, all), document.fonts.load(`400 34px ${BODY}`, all), document.fonts.load(`700 26px ${BODY}`, all)]).catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
    const [img, logo] = await Promise.all([loadImg(photo), loadImg('./colorm-logo.png')]);
    const W = 1080, M = 72, IN = W - M * 2, c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = `900 56px ${HEAD}`; const title = wrap(g, e.title || '제목 없는 하루', IN, 2);
    g.font = `400 34px ${BODY}`; const memo = e.memo.trim() ? wrap(g, e.memo.trim(), IN, 14) : [];
    const ph = Math.round(Math.max(IN * 0.62, Math.min(IN * 1.15, IN * img.naturalHeight / img.naturalWidth)));
    const H = 150 + ph + 36 + 196 + 70 + title.length * 74 + (memo.length ? 26 + memo.length * 58 : 0) + 56 + 104 + 72;
    c.width = W; c.height = H;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic';
    const lh = 94, lw = lh * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, M - 11, 31, lw, lh);
    g.fillStyle = '#6B6660'; g.font = `500 28px ${BODY}`; g.textAlign = 'right'; g.fillText(`${e.date.slice(0, 4)}년 ${nice(e.date)}`, W - M, 90); g.textAlign = 'left';
    let y = 150;
    const box = (x, y0, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y0, w, h, r) : g.rect(x, y0, w, h); };
    g.save(); box(M, y, IN, ph, 28); g.clip();
    const k = Math.max(IN / img.naturalWidth, ph / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    g.drawImage(img, M + (IN - iw) / 2, y + (ph - ih) / 2, iw, ih); g.restore(); y += ph + 36;
    const n = e.colors.length, gap = 18, cw = (IN - gap * (n - 1)) / n;
    order(e.colors).forEach((i, at) => {
      const hex = e.colors[i], x = M + at * (cw + gap);
      g.save(); box(x, y, cw, 196, 18); g.clip(); g.fillStyle = '#fff'; g.fillRect(x, y, cw, 196); g.fillStyle = hex; g.fillRect(x, y, cw, 110); g.restore();
      g.strokeStyle = i === e.pick ? '#FF2D86' : '#E5E7EB'; g.lineWidth = i === e.pick ? 6 : 2; box(x, y, cw, 196, 18); g.stroke();
      g.fillStyle = '#171512'; g.font = `700 ${n > 5 ? 22 : 26}px ${BODY}`; g.fillText(nameOf(hex), x + 14, y + 147);
      g.fillStyle = '#6B6660'; g.font = `400 24px ${BODY}`; g.fillText(hex, x + 14, y + 178);
    });
    y += 196 + 70;
    g.fillStyle = '#171512'; g.font = `900 56px ${HEAD}`; title.forEach(t => { g.fillText(t, M, y + 40); y += 74; });
    if (memo.length) { y += 26; g.fillStyle = '#3b3833'; g.font = `400 34px ${BODY}`; memo.forEach(t => { g.fillText(t, M, y + 26); y += 58; }); }
    y += 56; const m = BY_ID[familyOf(keyOf(e))];
    g.fillStyle = '#F3F4F6'; box(M, y, IN, 104, 24); g.fill();
    g.fillStyle = keyOf(e); g.beginPath(); g.arc(M + 56, y + 52, 24, 0, 7); g.fill(); g.strokeStyle = 'rgba(23,21,18,.15)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#171512'; g.font = `700 30px ${BODY}`; g.fillText(meaningOf(m), M + 100, y + 63); const nw = g.measureText(meaningOf(m)).width;
    g.fillStyle = '#6B6660'; g.font = `400 28px ${BODY}`; g.fillText(m.keywords.join(' · '), M + 124 + nw, y + 62);
    g.textAlign = 'right'; g.fillText('colorm.net', W - M - 28, y + 62);
    return c;
  }
  // 배색 포스터: 사진 + 제목 + 컬러칩 한 장. style 'side' 사진 옆 색 블록(제목 없음) / 'full' 사진 가득 / 'page' 여백 있는 페이지
  // pos: 사진에서 칸 가운데에 올 지점(u, v 0~1)과 확대(z). live면 글꼴을 기다리지 않고 바로 그림
  async function makePalette(e, { img, logo }, title, style, pos, c, live) {
    const HEAD = '"Gothic A1","Malgun Gothic",sans-serif', BODY = '"IBM Plex Sans KR","Malgun Gothic",sans-serif';
    const m = BY_ID[familyOf(keyOf(e))], words = m.keywords.join(' · '), lead = meaningOf(m);
    if (!live) await Promise.race([Promise.all([document.fonts.load(`900 90px ${HEAD}`, title), document.fonts.load(`500 30px ${BODY}`, words + e.date), document.fonts.load(`700 26px ${BODY}`, lead), document.fonts.load(`600 24px ${BODY}`, '0123456789#ABCDEF')]).catch(() => {}), new Promise(ok => setTimeout(ok, 3000))]);
    const n = e.colors.length, W = 1080, g = c.getContext('2d');
    const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
    const cover = (x, y, w, h) => {
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * pos.z, iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const hold = (n, a) => Math.max(a, Math.min(1 - a, n)); // 사진 끝이 칸 안으로 들어오지 않게
      pos.u = hold(pos.u, w / 2 / iw); pos.v = hold(pos.v, h / 2 / ih); pos.iw = iw; pos.ih = ih; pos.cx = x + w / 2; pos.cy = y + h / 2;
      g.drawImage(img, x + w / 2 - pos.u * iw, y + h / 2 - pos.v * ih, iw, ih);
    };
    const drawLogo = (x, y, h) => g.drawImage(logo, 38, 66, 886, 214, x, y, h * 886 / 214, h); // 로고 둘레 여백은 잘라 냄
    // 로고를 흰색 또는 검정 한 가지 색으로 바꿈
    const monoLogo = white => {
      const l = document.createElement('canvas'), lg = l.getContext('2d'), ink = white ? [255, 255, 255] : [23, 21, 18];
      l.width = 886; l.height = 136; lg.fillStyle = '#fff'; lg.fillRect(0, 0, 886, 136); lg.drawImage(logo, 38, 66, 886, 136, 0, 0, 886, 136);
      const d = lg.getImageData(0, 0, 886, 136);
      for (let k = 0; k < d.data.length; k += 4) {
        const a = Math.min(255, (255 - Math.min(d.data[k], d.data[k + 1], d.data[k + 2])) * 1.25);
        d.data[k] = ink[0]; d.data[k + 1] = ink[1]; d.data[k + 2] = ink[2]; d.data[k + 3] = a;
      }
      lg.putImageData(d, 0, 0); return l;
    };
    let size; // 제목이 두 줄을 넘으면 자르지 않고 글자를 줄임
    const lines = (from, width) => {
      for (size = from; ; size -= 4) { g.font = `900 ${size}px ${HEAD}`; const out = wrap(g, title, width, 99); if (out.length <= 2 || size <= 44) return out.slice(0, 2); }
    };
    const date = e.date.replaceAll('-', '. ');
    // 끌림 컬러 동그라미 + '○○이 가진 의미' + 키워드. x가 없으면 가운데
    const meaning = (x, y, ink = '#171512', soft = '#6B6660', dot = true) => {
      const pad = dot ? 40 : 0;
      g.textAlign = 'left'; g.font = `700 26px ${BODY}`; const a = g.measureText(lead).width;
      g.font = `400 26px ${BODY}`; const b = g.measureText(words).width; x ??= (W - (pad + a + 18 + b)) / 2;
      if (dot) { g.fillStyle = keyOf(e); g.beginPath(); g.arc(x + 13, y - 9, 13, 0, 7); g.fill(); g.strokeStyle = 'rgba(23,21,18,.15)'; g.lineWidth = 2; g.stroke(); }
      g.fillStyle = soft; g.fillText(words, x + pad + a + 18, y);
      g.fillStyle = ink; g.font = `700 26px ${BODY}`; g.fillText(lead, x + pad, y);
    };
    const rule = (x, y, w) => { g.fillStyle = '#E5E7EB'; g.fillRect(x, y, w, 2); };

    if (style === 'side') {
      // 전체 3:4(1200×1600). 사진은 가운데를 기준으로 채움
      const P = 24, GAP = 24, H = 1600 - P * 2, cw = 230, pw = 1200 - P * 2 - GAP - cw, x = P + pw + GAP;
      c.width = 1200; c.height = 1600;
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.save(); g.beginPath(); g.rect(P, P, pw, H); g.clip(); cover(P, P, pw, H); g.restore();
      const ch = (H - GAP * (n - 1)) / n;
      order(e.colors).forEach((i, at) => { g.fillStyle = e.colors[i]; g.fillRect(x, P + at * (ch + GAP), cw, ch); });
      // 마지막 색 위에 한 가지 색으로 바꾼 로고
      const lw = 150, lh = Math.round(lw * 136 / 886);
      g.imageSmoothingQuality = 'high'; g.globalAlpha = 0.85;
      g.drawImage(monoLogo(inkOn(e.colors[n - 1]) === '#FFFFFF'), x + cw - lw - 20, P + H - lh - 20, lw, lh); g.globalAlpha = 1;
      return c;
    }
    if (style === 'full') {
      const H = c.height = 1620; c.width = W;
      cover(0, 0, W, H);
      const t = lines(96, W - 144), R = 46, cy = H - 264, base = cy - R - 58, top = base - t.length * 112 - 230;
      // 글자가 놓일 아래쪽 사진의 밝기를 재서 어두우면 흰 글자, 밝으면 검은 글자
      const s = document.createElement('canvas'), sg = s.getContext('2d'); s.width = s.height = 16;
      sg.imageSmoothingQuality = 'high'; sg.drawImage(c, 0, base - 100, W, H - base + 100, 0, 0, 16, 16);
      const px = sg.getImageData(0, 0, 16, 16).data; let sum = 0;
      for (let k = 0; k < px.length; k += 4) sum += px[k] * .299 + px[k + 1] * .587 + px[k + 2] * .114;
      const dark = sum / 256 < 165, ink = dark ? '#fff' : '#171512', tone = dark ? '23,21,18' : '255,255,255';
      const shade = g.createLinearGradient(0, top, 0, H);
      shade.addColorStop(0, `rgba(${tone},0)`); shade.addColorStop(0.45, `rgba(${tone},.5)`); shade.addColorStop(1, `rgba(${tone},.78)`);
      g.fillStyle = shade; g.fillRect(0, top, W, H - top);
      g.fillStyle = ink; g.font = `900 ${size}px ${HEAD}`; t.forEach((line, i) => g.fillText(line, 60, base - (t.length - 1 - i) * size * 1.17));
      g.textAlign = 'center';
      order(e.colors).map(k => e.colors[k]).forEach((hex, i) => {
        const x = 112 + 150 * i;
        g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 18; g.shadowOffsetY = 5;
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, cy, R + 5, 0, 7); g.fill(); g.restore();
        g.fillStyle = hex; g.beginPath(); g.arc(x, cy, R, 0, 7); g.fill();
        g.fillStyle = ink; g.font = `600 24px ${BODY}`; g.fillText(hex, x, cy + R + 42);
      });
      // 아래 두 줄은 제목과 같은 왼쪽 선에 맞춤 (색 동그라미 없이 글자부터)
      meaning(60, H - 118, ink, dark ? 'rgba(255,255,255,.86)' : '#4A4640', false);
      g.fillStyle = ink; g.font = `700 26px ${BODY}`; g.fillText('컬러엠 끌림 색 다이어리', 60, H - 62);
      g.textAlign = 'right'; g.fillStyle = ink; g.font = `400 23px ${BODY}`; g.fillText(date, W - 60, H - 62);
      return c;
    }
    c.width = W; g.font = '10px sans-serif';
    const M = 60, IN = W - M * 2, ph = Math.round(Math.max(680, Math.min(1130, IN * img.naturalHeight / img.naturalWidth)));
    const t = lines(84, IN - 40), R = n > 5 ? 70 : 84, cy = M + ph, H = cy + R + 60 + 90 + 104 + (t.length - 1) * size * 1.24 + 60 + 200;
    c.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.save(); box(M, M, IN, ph, 24); g.clip(); cover(M, M, IN, ph); g.restore();
    const step = (IN - 60) / n; g.textAlign = 'center';
    order(e.colors).map(k => e.colors[k]).forEach((hex, i) => {
      const x = M + 30 + step * (i + .5);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, cy, R + 9, 0, 7); g.fill();
      g.fillStyle = hex; g.beginPath(); g.arc(x, cy, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(23,21,18,.1)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#6B6660'; g.font = `600 24px ${BODY}`; g.fillText(hex, x, cy + R + 46);
    });
    let y = cy + R + 60 + 90 + 40;
    g.fillStyle = '#171512'; g.font = `900 ${size}px ${HEAD}`; t.forEach(line => { g.fillText(line, W / 2, y); y += size * 1.24; }); y -= size * 1.24;
    rule(M, y + 74, IN); meaning(null, y + 130); g.fillStyle = '#6B6660';
    drawLogo(M, H - 88, 38); g.textAlign = 'right'; g.font = `400 24px ${BODY}`; g.fillText(date, W - M, H - 58);
    return c;
  }
  // 만든 이미지를 보여 주고 저장·공유
  async function shareCanvas(make, heading, name) {
    toast('이미지를 만들고 있어요');
    try {
      const c = await make(), blob = await new Promise(ok => c.toBlob(ok, 'image/png')), url = URL.createObjectURL(blob);
      const file = new File([blob], name, { type: 'image/png' }), can = navigator.canShare?.({ files: [file] });
      openSheet(heading, `<div class="btns"><a class="btn main" href="${url}" download="${file.name}">이미지 저장</a>${can ? '<button class="btn" id="share">공유하기</button>' : ''}</div><img class="preview" src="${url}" alt="저장할 이미지"><p class="fine">아이폰에서는 공유하기를 누른 뒤 ‘이미지 저장’을 골라 주세요.</p>`);
      $('#toast').classList.remove('show');
      if (can) $('#share').onclick = () => navigator.share({ files: [file] }).catch(err => { if (err.name !== 'AbortError') toast('공유하지 못했어요. 이미지 저장을 눌러 주세요.'); });
      sheet.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(url), 60000), { once: true });
    } catch { toast('이미지를 만들지 못했어요. 다시 눌러 주세요.'); }
  }
  const byId = id => entries.find(e => e.id === id);
  const shareDiary = id => shareCanvas(async () => makeCard(byId(id), await Store.photo(id) || byId(id).thumb), '일기 이미지', `끌리는색다이어리_${byId(id).date}.png`);
  async function sharePalette(id) {
    const e = id ? byId(id) : { ...draft, date: draft.date || today() };
    toast('이미지를 만들고 있어요');
    try {
      const photo = id ? await Store.photo(id) || e.thumb : e.photo;
      const [img, logo] = await Promise.all([loadImg(photo), loadImg('./colorm-logo.png')]), art = { img, logo }, pos = { u: .5, v: .5, z: 1 }, canvas = document.createElement('canvas');
      let style = 'side', url, file, turn = 0, timer;
      const fallback = `${BY_ID[familyOf(keyOf(e))].label}에 끌린 날`;
      openSheet('배색 이미지', `<div class="seg three" role="group" aria-label="이미지 모양"><button data-s="side">색 블록</button><button data-s="full">사진 가득</button><button data-s="page">여백 페이지</button></div>
        <div class="fit"><img class="preview" alt="저장할 배색 이미지" draggable="false"><canvas class="preview" hidden></canvas></div>
        <div class="fit-bar"><span>사진을 끌어 옮기고, 막대나 두 손가락으로 확대해요.</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="사진 확대"></div><label class="field">이미지 제목<input type="text" maxlength="30" placeholder="${fallback}" value="${esc(e.title)}"></label>
        <div class="btns stick"><a class="btn main">이미지 저장</a><button class="btn" id="share" hidden>공유하기</button></div><p class="fine">아이폰에서는 공유하기를 누른 뒤 ‘이미지 저장’을 골라 주세요.</p>`);
      const pic = sheet.querySelector('.preview'), input = sheet.querySelector('.field input'), save = sheet.querySelector('.stick a'), share = $('#share');
      const fit = sheet.querySelector('.fit'), over = fit.querySelector('canvas'), stick = sheet.querySelector('.stick'), fingers = new Map();
      const text = () => input.value.trim() || fallback;
      const draw = async () => {
        const mine = ++turn; stick.classList.add('wait'); // 새 그림이 준비될 때까지 예전 그림이 저장되지 않게
        sheet.querySelectorAll('.seg button').forEach(b => b.dataset.s === style ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
        input.parentElement.hidden = style === 'side';
        const c = canvas; await makePalette(e, art, text(), style, pos, c);
        if (mine !== turn) return;
        const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.94));
        if (mine !== turn || !pic.isConnected) return; // 그 사이 모양이나 제목을 또 바꿨으면 버림
        const old = url; url = URL.createObjectURL(blob); if (old) setTimeout(() => URL.revokeObjectURL(old), 60000);
        file = new File([blob], `컬러배색_${e.date}.jpg`, { type: 'image/jpeg' });
        pic.src = save.href = url; save.download = file.name; share.hidden = !navigator.canShare?.({ files: [file] });
        await pic.decode().catch(() => {});
        if (mine === turn && !fingers.size) { over.hidden = true; stick.classList.remove('wait'); }
      };
      // 손가락을 움직이는 동안은 위에 겹친 캔버스에 바로 그리고, 떼면 저장할 이미지를 만듦
      let frame = 0, moved = false;
      const live = () => { frame ||= requestAnimationFrame(() => { frame = 0; if (over.isConnected && moved) { makePalette(e, art, text(), style, pos, over, true); over.hidden = false; } }); };
      const range = sheet.querySelector('.fit-bar input');
      const start = () => { if (!moved) { moved = true; turn++; stick.classList.add('wait'); } };
      // (x, y)에 있던 사진 부분이 그 자리에 머물도록 확대
      const zoom = (z, x = pos.cx, y = pos.cy) => {
        const was = pos.z; pos.z = Math.max(1, Math.min(4, z)); range.value = pos.z;
        const fx = (x - pos.cx) / pos.iw, fy = (y - pos.cy) / pos.ih, grow = pos.z / was;
        pos.u += fx - fx / grow; pos.v += fy - fy / grow; pos.iw *= grow; pos.ih *= grow;
      };
      const shape = () => { const p = [...fingers.values()]; return { x: p.reduce((n, q) => n + q[0], 0) / p.length, y: p.reduce((n, q) => n + q[1], 0) / p.length, d: p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0 }; };
      fit.onpointerdown = ev => { if (ev.button || fingers.size > 1) return; fingers.set(ev.pointerId, [ev.clientX, ev.clientY]); try { fit.setPointerCapture(ev.pointerId); } catch {} };
      fit.onpointermove = ev => {
        if (!fingers.has(ev.pointerId)) return;
        const a = shape(); fingers.set(ev.pointerId, [ev.clientX, ev.clientY]); const b = shape(), k = pic.naturalWidth / pic.clientWidth;
        start(); const at = pic.getBoundingClientRect();
        if (a.d && b.d) zoom(pos.z * b.d / a.d, (a.x - at.left) * k, (a.y - at.top) * k);
        pos.u -= (b.x - a.x) * k / pos.iw; pos.v -= (b.y - a.y) * k / pos.ih; live();
      };
      const lift = ev => { if (fingers.delete(ev.pointerId) && !fingers.size && moved) { moved = false; redraw(); } };
      fit.onpointerup = fit.onpointercancel = lift;
      range.oninput = () => { start(); zoom(+range.value); live(); };
      range.onchange = () => { moved = false; redraw(); };
      const redraw = () => draw().catch(() => toast('이미지를 만들지 못했어요. 다시 눌러 주세요.'));
      sheet.querySelector('.seg').onclick = ev => { if (ev.target.dataset.s) { style = ev.target.dataset.s; redraw(); } };
      input.oninput = () => { clearTimeout(timer); timer = setTimeout(redraw, 350); };
      share.onclick = () => navigator.share({ files: [file] }).catch(err => { if (err.name !== 'AbortError') toast('공유하지 못했어요. 이미지 저장을 눌러 주세요.'); });
      sheet.addEventListener('close', () => { turn++; clearTimeout(timer); if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); }, { once: true });
      await draw(); $('#toast').classList.remove('show');
    } catch { toast('이미지를 만들지 못했어요. 다시 눌러 주세요.'); }
  }

  // ── 백업 ──
  async function backup() {
    if (!entries.length) return toast('아직 백업할 기록이 없어요');
    const photos = Object.fromEntries((await Store.photos()).map(p => [p.id, p.data]));
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'colorm-color-diary', version: 1, items: entries.map(entry => ({ entry, photo: photos[entry.id] || entry.thumb })) })], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `끌리는색다이어리_백업_${today()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(`기록 ${entries.length}장을 백업했어요`);
  }
  // 백업 파일은 밖에서 들어온 값이므로 형식이 맞는 것만 받아들임
  const isPhoto = v => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
  function clean({ entry: e, photo } = {}) {
    if (!e || !/^[\w-]{1,64}$/.test(e.id) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || ymd(parse(e.date)) !== e.date) return null;
    if (!Array.isArray(e.colors) || ![5, 6].includes(e.colors.length) || !e.colors.every(isHex) || !isPhoto(photo) || !isPhoto(e.thumb)) return null;
    return { photo, entry: { id: e.id, date: e.date, colors: e.colors, pick: e.colors[e.pick] && Number.isInteger(e.pick) ? e.pick : 0, title: String(e.title || '').slice(0, 40), memo: String(e.memo || '').slice(0, 1000), thumb: e.thumb, createdAt: +e.createdAt || 0, ...(+e.updatedAt ? { updatedAt: +e.updatedAt } : {}), ...(+e.photoAt ? { photoAt: +e.photoAt } : {}), ...(+e.lead ? { lead: +e.lead } : {}) } };
  }
  async function restore(file) {
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'colorm-color-diary' || !Array.isArray(data.items)) throw 0;
      const good = data.items.map(clean).filter(Boolean), have = new Set(entries.map(e => e.id)), add = good.filter(g => !have.has(g.entry.id));
      for (const { entry } of add) if (Sync.wasRemoved(entry.id)) { entry.photoAt ||= entry.createdAt || 1; entry.updatedAt = Date.now(); Sync.back(entry.id); } // 지웠던 기록을 되살리면 다른 기기에도 되살림
      await Store.saveMany(add); entries = await Store.all(); sortEntries(); sheet.close(); go('#/diary'); syncNow();
      const bad = data.items.length - good.length;
      toast(`${add.length}장을 불러왔어요${good.length - add.length ? ` · 이미 있는 ${good.length - add.length}장은 그대로 뒀어요` : ''}${bad ? ` · ${bad}장은 읽지 못했어요` : ''}`);
    } catch { toast('이 앱의 백업 파일이 아니에요'); }
  }

  // ── 누르기 ──
  const acts = {
    menu: openMenu, sync: () => openSync(), syncnow: () => { synced = null; syncError = ''; openSync(); syncNow(); },
    logout: async () => { await Sync.logout(); synced = null; syncError = ''; if (!location.hash.startsWith('#/new')) render(); openSync(); toast('로그아웃했어요. 이 기기의 기록은 그대로예요.'); },
    close: () => sheet.close(), backup, restore: () => $('#restore').click(),
    camera: () => $('#camera').click(), album: () => $('#album').click(),
    open: b => go(`#/entry/${b.dataset.id}`),
    fresh: () => { if (draft?.id) draft = null; go('#/new'); },
    chip: b => editChip(+b.dataset.i),
    auto: () => { draft.colors = [...draft.auto.colors]; draft.pick = draft.auto.pick; render(); },
    zoom: async b => openViewer(b.dataset.id ? await Store.photo(b.dataset.id).catch(() => null) || entries.find(e => e.id === b.dataset.id).thumb : draft.photo),
    shift: b => { const n = +b.dataset.n; rhythmAt = location.hash.includes('month') ? new Date(rhythmAt.getFullYear(), rhythmAt.getMonth() + n, 1) : addDays(rhythmAt, 7 * n); render(); },
    image: b => shareDiary(b.dataset.id), palette: b => sharePalette(b.dataset.id),
    edit: async b => {
      const e = entries.find(x => x.id === b.dataset.id);
      if (draft && !draft.id && draft.photo && !confirm('작성 중인 새 기록이 있어요. 지우고 이 기록을 고칠까요?')) return;
      const photo = await Store.photo(e.id) || e.thumb;
      draft = { ...e, colors: [...e.colors], photo, auto: { colors: [...e.colors], pick: e.pick } }; go('#/new');
    },
    discard: () => { const id = draft.id; if (!confirm(id ? '고친 내용을 저장하지 않고 나갈까요?' : '작성 중인 내용을 지울까요?')) return; draft = null; photoToken++; go(id ? `#/entry/${id}` : '#/new'); },
    lead: async b => {
      const e = entries.find(x => x.id === b.dataset.id); if (!e) return;
      b.disabled = true; const now = Date.now(), next = { ...e, lead: now, updatedAt: now, photoAt: e.photoAt || e.createdAt || 1 };
      try { await Store.save(next, await Store.photo(e.id) || e.thumb); } catch { b.disabled = false; return toast('바꾸지 못했어요. 다시 눌러 주세요.'); }
      entries = entries.map(x => x.id === e.id ? next : x); render(); toast('이날의 대표 색으로 정했어요'); syncNow();
    },
    pickstart: () => { picking = new Set(); render(); },
    pickstop: () => { picking = null; render(); },
    pick: b => {
      const id = b.dataset.id; if (!picking.delete(id)) picking.add(id);
      b.setAttribute('aria-pressed', picking.has(id));
      const del = $('[data-act=pickremove]'); del.disabled = !picking.size; del.textContent = picking.size ? `${picking.size}장 삭제` : '삭제';
    },
    pickremove: async b => {
      const ids = [...picking].filter(id => entries.some(e => e.id === id)); if (!ids.length) return;
      if (!confirm(`고른 기록 ${ids.length}장을 삭제할까요?${Sync.me() ? ' 연동한 다른 기기에서도 삭제되고,' : ''} 되돌릴 수 없어요.`)) return;
      b.disabled = true; let done = 0;
      for (const id of ids) { try { await Store.remove(id); } catch { continue; } Sync.removed(id); entries = entries.filter(e => e.id !== id); if (draft?.id === id) draft = null; done++; }
      picking = null; render(); syncNow(); toast(done === ids.length ? `${done}장을 삭제했어요` : `${done}장을 삭제했어요. ${ids.length - done}장은 다시 해 주세요.`);
    },
    remove: async b => {
      if (!confirm(Sync.me() ? '이 기록을 삭제할까요? 연동한 다른 기기에서도 삭제되고, 되돌릴 수 없어요.' : '이 기록을 삭제할까요? 삭제하면 되돌릴 수 없어요.')) return;
      const id = b.dataset.id;
      try { await Store.remove(id); } catch { return toast('삭제하지 못했어요. 다시 눌러 주세요.'); }
      Sync.removed(id); syncNow();
      entries = entries.filter(e => e.id !== id); if (draft?.id === id) draft = null; go('#/diary'); toast('기록을 삭제했어요');
    },
    save: async b => {
      const d = draft; if (!d.date) return toast('날짜를 골라 주세요');
      b.disabled = true;
      const e = { id: d.id || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, date: d.date, colors: d.colors, pick: d.pick, title: d.title.trim(), memo: d.memo.trim(), thumb: d.thumb, createdAt: d.createdAt || Date.now(), updatedAt: Date.now() };
      const was = entries.find(x => x.id === d.id); if (was?.lead && was.date === e.date) e.lead = was.lead; // 날짜를 옮기면 대표 표시는 풀림
      const before = d.id && await Store.photo(d.id).catch(() => null);
      e.photoAt = before && before === d.photo ? d.photoAt || e.createdAt : e.updatedAt;
      try { await Store.save(e, d.photo); } catch { b.disabled = false; return toast('저장하지 못했어요. 기기의 저장 공간을 확인해 주세요.'); }
      navigator.storage?.persist?.().catch(() => {});
      entries = [e, ...entries.filter(x => x.id !== e.id)]; sortEntries(); draft = null; go(`#/entry/${e.id}`); toast('오늘의 색을 저장했어요'); Sync.back(e.id); syncNow();
    },
  };
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (b) acts[b.dataset.act](b); });
  sheet.addEventListener('click', ev => { if (ev.target === sheet) sheet.close(); });
  view.addEventListener('input', ev => {
    if (!draft) return; const { id, value } = ev.target;
    if (id === 'fTitle') draft.title = value; if (id === 'fDate') draft.date = value;
    if (id === 'fMemo') { draft.memo = value; $('#count').textContent = `${value.length} / 1000`; }
  });
  for (const id of ['camera', 'album']) $(`#${id}`).addEventListener('change', ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (f) addPhoto(f);
  });
  function addPhoto(f) {
    if (draft?.id && !location.hash.startsWith('#/new')) draft = null; // 다른 화면에서 고른 사진은 새 기록으로
    usePhoto(f);
  }
  // PC: 사진 파일을 화면 아무 데나 끌어다 놓기. 앱 안의 그림을 끄는 것과 구별하고, 창이 떠 있을 때는 받지 않음
  let inner = false;
  const drop = $('#drop'), hasFile = ev => !inner && [...(ev.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragstart', () => { inner = true; });
  addEventListener('dragend', () => { inner = false; });
  addEventListener('dragover', ev => {
    if (!hasFile(ev)) return;
    ev.preventDefault(); const ok = !sheet.open && !viewer.open;
    ev.dataTransfer.dropEffect = ok ? 'copy' : 'none'; drop.classList.toggle('show', ok);
  });
  addEventListener('dragleave', ev => { if (!ev.relatedTarget) drop.classList.remove('show'); });
  addEventListener('drop', ev => {
    if (!hasFile(ev)) return;
    ev.preventDefault(); drop.classList.remove('show'); if (sheet.open || viewer.open) return;
    const files = [...ev.dataTransfer.files], f = files.find(x => x.type.startsWith('image/')) || files[0];
    if (f) addPhoto(f);
  });
  $('#restore').addEventListener('change', ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) restore(f); });
  $('.tabs .add').addEventListener('click', () => { if (draft?.id && !location.hash.startsWith('#/new')) draft = null; });
  addEventListener('hashchange', () => { picking = null; if (sheet.open) sheet.close(); if (viewer.open) viewer.close(); render(); });
  addEventListener('beforeunload', ev => { if (draft?.photo) ev.preventDefault(); });

  Store.all().then(list => { entries = list; sortEntries(); }).catch(() => toast('이 브라우저에서는 기록을 저장할 수 없어요. 시크릿 모드를 꺼 주세요.')).finally(() => { render(); syncNow(); });
  addEventListener('online', syncNow);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - (synced?.at || 0) > 20000) syncNow(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
