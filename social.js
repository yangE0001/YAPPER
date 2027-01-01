'use strict';
// Profile actions and notifications are confined to the current Yapper chat.
function socialIcon(kind) {
  const paths = {
    check: 'M4.5 12l5 5L20 6.5',
    trend: 'M2 18l7-7 4 4 9-10m-7 0h7v7',
    sliders: 'M3 7h4m4 0h10M3 17h10m4 0h4M9 4v6m6 4v6',
    clear: 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M9 9l6 6m0-6-6 6',
    subscribe: 'M19 13v1l2 4H3l2-4V9a7 7 0 0 1 8-7M10 21q2 2 4 0M18 3v8m-4-4h8',
    subscribed: 'M19 13v1l2 4H3l2-4V9a7 7 0 0 1 8-7M10 21q2 2 4 0M14 7l3 3 5-7',
    unfollow: 'M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 21q0-7 7-7t7 7ZM16 10h7',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[kind]}"/></svg>`;
}
function followButton(i) {
  if (me === i || !can(me, i)) return '';
  const on = has(A[me].following, i);
  return `<button type="button" class="followBtn ${on ? 'following' : ''}" aria-pressed="${on}" onclick="follow(${i})">${on ? socialIcon('check') + '팔로잉' : '팔로우'}</button>`;
}
function follow(i, u = me, silent = false, confirmed = false) {
  if (u === i || !can(u, i)) return;
  const on = has(A[u].following, i);
  if (on && !silent && !confirmed) {
    sheet(
      header('팔로우 취소', 'sheet') +
        '<div class="confirmFollow">' +
        av(i, 52) +
        '<h3>@' +
        x(A[i].handle) +
        ' 님을 언팔로우할까?</h3><p class=muted>팔로잉 타임라인과 새 게시물 알림에서 제외돼.</p>' +
        btn('follow(' + i + ',me,false,true)', '언팔로우', 'followBtn') +
        btn("dismiss('sheet')", '취소', 'pill') +
        '</div>',
    );
    return;
  }
  flip(A[u].following, i);
  if (on) unsubscribe(u, i);
  else notify(i, u, '팔로우했어');
  save();
  if (!silent) {
    dismissAll();
    draw();
    tell(
      '@' + A[i].handle + (on ? ' 님을 언팔로우했어.' : ' 님을 팔로우했어.'),
    );
  }
}
function unsubscribe(u, i) {
  if (A[u].bells) A[u].bells = A[u].bells.filter((id) => id !== i);
}
function postBell(i) {
  if (!can(me, i) || !has(A[me].following, i)) return '';
  const on = A[me].bells?.includes(i) || false;
  return `<button class="circleAction ${on ? 'on' : ''}" aria-pressed="${on}" aria-label="게시물 알림" onclick="bellMenu(${i})">${socialIcon(on ? 'subscribed' : 'subscribe')}</button>`;
}
function bellMenu(i) {
  const on = A[me].bells?.includes(i);
  sheet(
    header('게시물 알림', 'sheet') +
      '<div class="bellIntro">' +
      av(i, 40) +
      '<div><b>' +
      x(A[i].name) +
      '</b><br><small>@' +
      x(A[i].handle) +
      '</small></div></div>' +
      [true, false]
        .map((value) =>
          btn(
            'setBell(' + i + ',' + value + ')',
            ic(value ? 2 : 17) +
              '<span>' +
              (value ? '모든 새 게시물' : '끄기') +
              '</span>' +
              (!!on === value ? socialIcon('check') : ''),
            'option bellOption',
          ),
        )
        .join('') +
      '<div class="pad muted">새 글과 인용이 올라오면 야퍼 알림 탭에 표시돼.</div>',
  );
}
function setBell(i, on) {
  dismissAll();
  if (!can(me, i) || !has(A[me].following, i)) return;
  unsubscribe(me, i);
  if (on) (A[me].bells ??= []).push(i);
  save();
  draw();
  tell('@' + A[i].handle + ' 새 게시물 알림을 ' + (on ? '켰어.' : '껐어.'));
}
function profileMenu(i) {
  sheet(
    header('@' + x(A[i].handle), 'sheet') +
      option(
        'block(' + i + ')',
        17,
        has(A[me].blocked, i) ? '차단 해제' : '차단',
      ) +
      option("dismiss('sheet')", 21, '취소'),
  );
}
function followersOf(i) {
  return A.flatMap((a, j) => (a.following.includes(i) ? [j] : []));
}
function counts(i) {
  return (
    '<div class=counts>' +
    btn(
      "go('connections'," + i + ',0)',
      '<b>' + A[i].following.length + '</b> 팔로우 중',
    ) +
    btn(
      "go('connections'," + i + ',1)',
      '<b>' + followersOf(i).length + '</b> 팔로워',
    ) +
    '</div>'
  );
}
function directoryBadge(art) {
  if (![0, 5, 10, 11, 12].includes(art)) return '';
  return '<svg class="directoryBadge" role="img" aria-label="야퍼 공식 가상 계정" viewBox="0 0 24 24"><path fill="currentColor" d="M12 0l3 2.3 3.8.1 1.3 3.5L23 8l-.8 4 .8 4-2.9 2.1-1.3 3.5-3.8.1L12 24l-3-2.3-3.8-.1-1.3-3.5L1 16l.8-4L1 8l2.9-2.1 1.3-3.5L9 2.3Z"/><path stroke="#fff" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="m7 12 3.2 3.3L17 8.5"/></svg>';
}
function profileHeader(i) {
  const u = A[i],
    actions =
      me === i
        ? btn('choose(false)', '계정 변경', 'pill')
        : btn('profileMenu(' + i + ')', ic(20), 'circleAction', '프로필 메뉴') +
          (can(me, i)
            ? btn("go('dm'," + i + ')', ic(3), 'circleAction', '쪽지 보내기') +
              postBell(i) +
              followButton(i)
            : u.blocked.includes(me) && !A[me].blocked.includes(i)
              ? '<small>차단됨</small>'
              : btn('block(' + i + ')', '차단 해제', 'pill'));
  return (
    '<div class=banner></div><div class=profileHead><div class=profileActions>' +
    av(i, 74) +
    '<div>' +
    actions +
    '</div></div>' +
    '<div class=profileTitle>' +
    x(u.name) +
    directoryBadge(u.portrait) +
    '</div><span class=handle>@' +
    x(u.handle) +
    '</span>' +
    (u.following.includes(me)
      ? '<small class=followsYou>나를 팔로우합니다</small>'
      : '') +
    (u.bio ? '<div class=bio>' + x(u.bio) + '</div>' : '') +
    counts(i) +
    '</div>' +
    tabs(['게시물', '답글', '미디어', '마음'])
  );
}
function profileRow(i, compact = false) {
  return personRow(
    A[i],
    av(i, 42),
    mode === 'search' ? 'openSaved(' + i + ')' : "go('profile'," + i + ')',
    compact ? '' : followButton(i),
    compact,
  );
}
function personRow(u, avatar, action, followAction, compact = false) {
  return (
    '<div class="personRow ' +
    (compact ? 'compact' : '') +
    '">' +
    btn(
      action,
      avatar +
        '<span class=personText><b>' +
        x(u.name) +
        directoryBadge(u.portrait) +
        '</b><small>@' +
        x(u.handle) +
        '</small></span>',
      'personLink',
    ) +
    followAction +
    (!compact && u.bio ? '<div class=personBio>' + x(u.bio) + '</div>' : '') +
    '</div>'
  );
}
function alertRow(n) {
  const follows = n.id < 0,
    icon = follows
      ? 4
      : n.text.includes('마음')
        ? 7
        : n.text.includes('재게시')
          ? 6
          : n.text.includes('새 게시물')
            ? 2
            : 5;
  const p = find(n.id);
  return btn(
    follows ? "go('profile'," + n.by + ')' : "go('thread'," + n.id + ')',
    '<span class="noteIcon ' +
      (icon === 7 ? 'liked' : icon === 6 ? 'reshare' : 'blue') +
      '">' +
      ic(icon, [4, 7, 2].includes(icon)) +
      '</span>' +
      '<div class=content>' +
      av(n.by, 34) +
      '<div><b>' +
      x(A[n.by].name) +
      '</b> 님이 ' +
      x(n.text) +
      ' <small>· ' +
      time(n.time) +
      '</small></div>' +
      (viewable(p) ? '<div class=notePreview>' + x(p.t) + '</div>' : '') +
      '</div>',
    'acct noteRow',
  );
}

// Discovery stays local. Suggestions are previews until the visitor opens one.
const storySeeds = [
  [
    '산책길',
    'trail',
    '산길에서 주워 온 계절을 기록해요.',
    '올해 첫 새잎을 찾은 날. 어제랑 똑같은 길인데도 걷다가 한참 서 있었다. #산책',
  ],
  [
    '빵 굽는 아침',
    'toast',
    '따뜻한 빵이랑 느린 아침',
    '빵이 식기 전에 버터를 올리는 일에는 누구보다 진심이다. #아침밥',
  ],
  [
    '고양이 관찰일지',
    'paw',
    '시큼한 얘기를 가끔 합니다.',
    '나만 고양이가 두 마리면 두 배로 귀여울 줄 알았나. 네 배임. #고양이',
  ],
  [
    '바다 조각',
    'tide',
    '파도랑 햇빛이 만나는 곳',
    '오늘 바다 색을 몇 번이나 설명해 보려고 했는데 그냥 같이 보러 가는 게 빠르겠다. #오늘의바다',
  ],
  [
    '책갈피',
    'leaf',
    '읽은 책보다 읽을 책이 더 많음',
    '이번에는 진짜 한 장만 더 보고 자야지. 라고 한 지 세 시간. #밤독서',
  ],
  [
    '낙서장',
    'ink',
    '작은 그림을 그립니다.',
    '친구 얼굴 그려줬는데 친구보다 뒤에 있는 나무가 더 닮았대',
  ],
  [
    '골목 여행',
    'lane',
    '내일은 또 다른 골목',
    '길 잃고 우연히 들어간 식당이 제일 맛있으면 그다음엔 어떻게 찾아가야 하냐고',
  ],
  [
    '새벽 우체국',
    'dawn',
    '답장 느림. 편지는 길게.',
    '일찍 자겠다는 다짐은 이상하게 꼭 새벽에만 하게 돼. #잠이안와',
  ],
  [
    '마루의 식탁',
    'table',
    '제철 재료와 한 끼',
    '남은 빵에 잘 익은 토마토 얹고 소금 한 꼬집. #오늘의한끼',
  ],
  [
    '하루 한 줄',
    'paper',
    '생각이 흩어지기 전에 씁니다.',
    '창문 열고 비 냄새 맡고 있다가 이불 널어 둔 거 생각남. #비오는날',
  ],
  [
    '파도 소식',
    'wave',
    '동네 곳곳의 작은 뉴스',
    '[소식] 오늘 밤 구름이 걷히면 동쪽 하늘에서 별똥별을 볼 수 있을 전망입니다. #별똥별',
  ],
  [
    '휘슬',
    'whistle',
    '경기장에서 전하는 스포츠 소식',
    '결승전 마지막 한 발로 순위가 뒤집혔다. 관중석이 아직도 술렁인다. #결승전',
  ],
  [
    '동네 소식지',
    'town',
    '시장과 거리에서 들려오는 소식',
    '[뉴스] 이번 주말 시장 입구에서 장터가 열립니다. 해가 지면 등불을 밝힐 예정입니다. #주말장터',
  ],
  [
    '달리기 모임',
    'run',
    '기록보다 완주',
    '긴 오르막에선 보폭을 줄이면 한결 낫습니다. 오늘도 마지막 주자까지 같이 뛰었어요. #아침달리기',
  ],
  [
    '낮잠 연구소',
    'nap',
    '가장 편한 자리를 찾아서',
    '잠깐 눈 감았다 떴는데 왜 저녁이지. #낮잠',
  ],
  [
    '노을 수집가',
    'sunset',
    '붉은 하늘을 좋아합니다.',
    '오늘 서쪽 하늘 본 사람? 한참 불을 켜 놓은 것 같았어. #저녁노을',
  ],
];

// No platform lookup or user identifiers. Only fictional pen names and
// handles for the theme previews are stored, separately for each chat.
let directory = [];
function initDirectory() {
  const ids = (S.directoryAliases ??= []);
  const stems = shuffle([
    'mint',
    'fog',
    'cider',
    'dot',
    'moss',
    'sea',
    'cloud',
    'fox',
    'ash',
    'mocha',
    'salt',
    'moon',
    'snow',
    'lime',
    'alto',
    'star',
  ]);
  const penNames = shuffle([...aliases]);
  directory = storySeeds.map(([topic, root, bio, post], idx) => {
    if (!ids[idx]) {
      const name =
        idx >= 10 && idx <= 13 ? topic : penNames[idx] + '의 ' + topic;
      let handle = stems[idx] + '_' + root;
      for (
        let n = 1;
        handleId(handle) >= 0 || ids.some((d) => d?.handle === handle);
        n++
      )
        handle = stems[idx] + '_' + root + n;
      ids[idx] = { name, handle };
    }
    return [ids[idx].name, ids[idx].handle, bio, post];
  });
}
const canon = (t) =>
  String(t || '')
    .normalize('NFKC')
    .trim()
    .toLowerCase();
const handleId = (h) => A.findIndex((a) => canon(a.handle) === canon(h));
const colorSets = [
  ['#77abc4', '#244561', '#ffd993'],
  ['#febea3', '#8c4254', '#ffedb5'],
  ['#88b29a', '#254a43', '#f5d478'],
  ['#536491', '#191936', '#e0e8ff'],
  ['#af9bd5', '#4c2d63', '#fee3ed'],
  ['#8ac9dc', '#155b87', '#f2f5e7'],
];
function portrait(index, size) {
  const [sky, base, sun] =
    colorSets[(index + Math.floor(index / 6)) % colorSets.length];
  const scene =
    index > 16 && index % 5 === 0
      ? '<path fill="' +
        base +
        '" d="M0 46Q12 27 30 40T64 31V64H0Z"/><path fill="' +
        sun +
        '" d="M39 9a16 16 0 1 0 14 21A17 17 0 0 1 39 9ZM14 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>'
      : [
          '<circle cx="44" cy="19" r="10" fill="' +
            sun +
            '"/><path d="M0 43L17 19 43 53 64 24V64H0Z" fill="' +
            base +
            '"/><path d="M0 46Q27 35 64 55V64H0Z" fill="#fff" opacity=".32"/>',
          '<path fill="' +
            base +
            '" d="M5 66V13L21 24Q31 20 43 24L58 13V66"/><g fill="' +
            sun +
            '"><circle cx="21" cy="38" r="3"/><circle cx="43" cy="38" r="3"/></g><path d="M29 45h6l-3 3" fill="#f8b6ab"/>',
          '<g fill="' +
            sun +
            '">' +
            [0, 60, 120, 180, 240, 300]
              .map(
                (r) =>
                  '<ellipse transform="rotate(' +
                  r +
                  ' 32 32)" cx="32" cy="17" rx="8" ry="13"/>',
              )
              .join('') +
            '</g><circle cx="32" cy="32" r="9" fill="' +
            base +
            '"/>',
          '<circle cx="30" cy="26" r="14" fill="' +
            sun +
            '"/><path d="M0 38q12-8 32 0t32 0v26H0Z" fill="' +
            base +
            '"/><path d="M0 47q12-6 32 0t32 0" fill="none" stroke="#fff" opacity=".7" stroke-width="2"/>',
        ][index % 4];
  return `<span class="avatar portrait" style="--size:${size}px;--tone:${sky}"><svg aria-hidden="true" viewBox="0 0 64 64">${scene}</svg></span>`;
}
let candidates = [],
  searchFollowed = false,
  searchY = 0;
const isLooking = () =>
  document.querySelector('main').classList.contains('looking');
function savedMatches(term, followedOnly = searchFollowed) {
  const s = canon(term).replace(/^@/, '');
  return people()
    .filter((i) => can(me, i) && (!followedOnly || A[me].following.includes(i)))
    .map((i) => {
      const a = A[i],
        h = canon(a.handle),
        n = canon(a.name);
      const rank = !s
        ? 0
        : h === s
          ? 0
          : n === s
            ? 1
            : h.startsWith(s)
              ? 2
              : n.startsWith(s)
                ? 3
                : h.includes(s)
                  ? 4
                  : n.includes(s)
                    ? 5
                    : 9;
      return { i, rank };
    })
    .filter((r) => r.rank < 9)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Number(A[me].following.includes(b.i)) -
          Number(A[me].following.includes(a.i)),
    )
    .map((r) => r.i);
}
function openSaved(i) {
  if (!can(me, i)) return;
  rememberSearch('@' + A[i].handle);
  go('profile', i);
}
function searchBar() {
  return (
    btn(
      q ? 'back()' : 'drawerOpen()',
      q ? ic(21) : av(me, 32),
      'searchBack',
      q ? '뒤로' : '계정 메뉴',
    ) +
    `<form role="search" class="searchField" onsubmit="event.preventDefault();searchFor($('term').value)">
 ${ic(1)}<input id="term" maxlength="100" placeholder="야퍼 검색" type="search" aria-label="야퍼 검색" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" value="${x(q)}" onfocus="startSearch()" oninput="suggest()">
 ${btn('clearTerm()', socialIcon('clear'), 'clearSearch', '검색어 지우기')}</form>` +
    btn(
      'filterMenu()',
      socialIcon('sliders'),
      'searchFilter' + (searchFollowed ? ' on' : ''),
      '검색 필터',
    ) +
    btn('cancelSearch()', '취소', 'cancelSearch') +
    btn('exit()', ic(17), 'searchExit', '야퍼 닫기')
  );
}
function startSearch() {
  if (isLooking()) return;
  $('toast').hidden = true;
  searchY = scrollY;
  document.querySelector('main').classList.add('looking');
  scrollTo(0, 0);
  suggest();
}
function leaveSearch() {
  document.querySelector('main').classList.remove('looking');
  $('matches').replaceChildren();
}
function cancelSearch() {
  $('term')?.blur();
  leaveSearch();
  draw();
  scrollTo(0, searchY);
}
function clearTerm() {
  $('term').value = '';
  $('term').focus();
  suggest();
}
function filterMenu() {
  sheet(
    header('검색 필터', 'sheet') +
      ['모든 사용자', '내가 팔로우하는 사용자']
        .map((name, i) =>
          btn(
            'setSearchFilter(' + i + ')',
            ic(4) +
              '<span>' +
              name +
              '</span>' +
              (searchFollowed === !!i ? socialIcon('check') : ''),
            'option bellOption',
          ),
        )
        .join(''),
  );
}
function setSearchFilter(i) {
  searchFollowed = !!i;
  dismissAll();
  if (isLooking()) {
    $('term').focus();
    $('topbar')
      .querySelector('.searchFilter')
      .classList.toggle('on', searchFollowed);
    suggest();
  } else draw();
}
// Randomized locally once per search. A handle remains stable between typing,
// pressing Enter, visiting its profile and returning to the results.
const searches = new Map();
const aliases = [
  '달빛',
  '여름',
  '조이',
  '하루',
  '서리',
  '나루',
  '보리',
  '나나',
  '안개',
  '루나',
  '단비',
  '유리',
  '해온',
  '도토리',
  '하늬',
  '라임',
  'Mina',
  'Jin',
  'Ellie',
  'Robin',
];
const nickEnd = [
  '',
  '의 기록',
  ' / slow',
  ' 🍀',
  '의 일기',
  ' ☾',
  ' · 산책 중',
  '의 하루',
  ' ✶',
  ' ☕',
];
const aside = [
  '좋은 아침!',
  '오늘의 기록.',
  '갑자기 든 생각인데',
  '이건 진짜 나만 알기 아깝다.',
  '친구한테 말했다가 또 웃음만 샀다.',
  '기억해 두려고 적어 둠.',
  '오늘도 평화롭다.',
  '소소한 행복.',
];
function searchPool(h) {
  if (!searches.has(h)) {
    if (searches.size >= 32) searches.delete(searches.keys().next().value);
    const indices = shuffle(directory.map((_, i) => i));
    searches.set(
      h,
      indices.map((index, j) => ({
        index,
        name: pick(aliases) + pick(nickEnd),
        aside: pick(aside),
        suffix:
          pick(['_', '__', '']) +
          storySeeds[index][1] +
          (j % 2 ? '' : Math.floor(Math.random() * 99)),
      })),
    );
  }
  return searches.get(h);
}
function previewRows(term, count) {
  candidates = [];
  if (searchFollowed) return '';
  const s = canon(term),
    h = s.replace(/^@/, '');
  const couldCreate = /^@[\p{L}\p{N}_]{1,22}$/u.test(s);
  const seen = new Set(A.map((a) => canon(a.handle)));
  if (couldCreate && !seen.has(h)) count = Math.max(count, 1);
  if (count <= 0) return '';
  const names = new Set(A.map((a) => canon(a.name)));
  function addPreview(index, handle, random) {
    if (candidates.length >= count || seen.has(canon(handle))) return;
    const [original, , bio, line] = directory[index];
    let name = random?.name || original;
    if (names.has(canon(name))) {
      name += ' · ' + handle;
    }
    const post =
      random && P.some((p) => p.t.includes(line))
        ? random.aside + ' ' + line
        : line;
    seen.add(canon(handle));
    names.add(canon(name));
    const art = random ? index + 17 : index;
    candidates.push({ index, handle, name, bio, post, art });
  }
  const pool = searchPool(h);
  if (couldCreate) {
    const index = directory.findIndex((d) => d[1] === h);
    const handle = term.normalize('NFKC').trim().slice(1);
    if (index < 0) addPreview(pool[0].index, handle, pool[0]);
    else addPreview(index, handle);
  }
  for (const [i, [name, handle]] of directory.entries()) {
    if (!couldCreate && (!h || handle.includes(h) || canon(name).includes(h)))
      addPreview(i, handle);
  }
  if (couldCreate) {
    for (const r of pool.slice(1)) {
      if (candidates.some((c) => c.index === r.index)) continue;
      const alias = (h + r.suffix).slice(0, 22);
      if (alias.length > h.length && !alias.endsWith('_'))
        addPreview(r.index, alias, r);
    }
  }
  return candidates
    .map(({ art, handle, name }, j) =>
      btn(
        'openCandidate(' + j + ')',
        portrait(art, 42) +
          '<span class=personText><b>' +
          x(name) +
          directoryBadge(art) +
          '</b><small>@' +
          x(handle) +
          '</small></span>',
        'personLink suggested',
      ),
    )
    .join('');
}
function openCandidate(j) {
  const i = resolveCandidate(candidates[j]);
  if (!can(me, i)) return;
  rememberSearch('@' + A[i].handle);
  go('profile', i);
}
function resolveCandidate(item) {
  if (!item) return -1;
  const { index, handle, name, bio, post } = item;
  let i = handleId(handle);
  if (i < 0) {
    i = allocate('npc_' + handle, 'npc', name, handle, bio);
    A[i].portrait = item.art ?? index;
    add(
      i,
      post,
      0,
      -1,
      [],
      true,
      Date.now() - (15 + index * 11) * 60000,
      '',
      true,
    );
  }
  return i;
}
function rememberSearch(t) {
  if (!t) return;
  A[me].searches = [
    t,
    ...(A[me].searches || []).filter((v) => canon(v) !== canon(t)),
  ].slice(0, 10);
  save();
}
function forgetSearch(j) {
  if (j < 0) A[me].searches = [];
  else A[me].searches.splice(j, 1);
  save();
  suggest();
}
function suggest() {
  const t = $('term').value.trim(),
    recent = A[me].searches || [];
  $('topbar').querySelector('.clearSearch').hidden = !$('term').value;
  const ids = savedMatches(t).slice(0, 10);
  let html = '';
  if (!t && recent.length) {
    html =
      '<div class="recentHead row"><b>최근 검색</b>' +
      btn('forgetSearch(-1)', '모두 지우기', 'blue') +
      '</div>' +
      recent
        .map(
          (r, i) =>
            '<div class="recentItem row">' +
            btn('searchFor(A[me].searches[' + i + '])', ic(1) + x(r)) +
            btn('forgetSearch(' + i + ')', ic(17), '', '검색 기록 삭제') +
            '</div>',
        )
        .join('');
  }
  if (!t) html += '<div class=recentHead><b>추천 사용자</b></div>';
  html += ids.map((i) => profileRow(i, true)).join('');
  html += previewRows(t, Math.max(0, 8 - ids.length));
  if (t)
    html += btn(
      "searchFor($('term').value)",
      ic(1) + '‘' + x(t) + '’ 검색',
      'searchSubmit',
    );
  $('matches').innerHTML = html || empty('일치하는 계정이 없어.');
}
function searchFor(t) {
  const value = t.normalize('NFKC').trim().slice(0, 100);
  rememberSearch(value);
  go('search', value, value.startsWith('@') ? 2 : 0);
}
function openTag(t) {
  const id = t.startsWith('@') ? handleId(t.slice(1)) : -1;
  if (id >= 0 && can(me, id)) go('profile', id);
  else searchFor(t);
}
const newsPattern = /소식|뉴스|속보|보도|일보|기자|발표|취재|news|report/i;
const sportPattern =
  /스포츠|경기|축구|야구|선수|대회|달리기|결승|우승|승부|농구|sports?|championship/i;
function topicCategory(text) {
  if (sportPattern.test(text)) return '스포츠';
  if (newsPattern.test(text)) return '뉴스';
  if (/고양이|강아지|반려|집사/.test(text)) return '반려동물';
  if (/먹|식사|요리|한끼|밥|빵|카페/.test(text)) return '음식';
  if (/산책|여행|바다|노을/.test(text)) return '여행';
  if (/노래|그림|공연|독서/.test(text)) return '문화';
  return '일상';
}
// Derive the same fictional audience for an old or new post on each device
// reload. No synthetic followers, notifications or post records are created.
function audienceRandom(key) {
  const text = host.id + '|' + key;
  let seed = 2166136261;
  for (let i = 0; i < text.length; i++)
    seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function postCounts(p, replies, quotes) {
  const random = audienceRandom('post|' + p.id + '|' + p.stamp);
  const roll = random();
  const [replyRange, spreadRange, likeRange] =
    roll < 0.03
      ? [
          [100, 2000],
          [500, 10000],
          [3000, 100000],
        ]
      : roll < 0.2
        ? [
            [10, 150],
            [50, 800],
            [300, 5000],
          ]
        : [
            [0, 5],
            [0, 12],
            [2, 80],
          ];
  const sample = ([min, max]) => min + Math.floor(random() * (max - min + 1));
  const spread = sample(spreadRange);
  const quoted = Math.round(spread * random() * 0.5);
  return {
    replies: replies + sample(replyRange),
    shares: p.shares.length + spread - quoted,
    quotes: quotes + quoted,
    likes: p.likes.length + sample(likeRange),
  };
}
function shortCount(n) {
  if (n < 1000) return String(n);
  const unit = n >= 10000 ? 10000 : 1000;
  return Math.floor((n * 10) / unit) / 10 + (unit === 10000 ? '만' : '천');
}
function countedIcon(icon, n) {
  return (
    icon +
    '<span class="audienceCount" title="' +
    n.toLocaleString('ko-KR') +
    '">' +
    shortCount(n) +
    '</span>'
  );
}
function trendVolume(key, count) {
  const random = audienceRandom('trend|' + key);
  // The first visible example can represent a much larger conversation.
  return (
    count +
    9 +
    Math.floor(6900 * random() ** 2) +
    (count - 1) * (50 + Math.floor(900 * random()))
  );
}

function trending(posts) {
  const map = new Map(),
    now = Date.now();
  const ignores = new Set(A[me].hiddenTopics || []);
  for (const p of posts.slice(0, 500)) {
    const words =
      p.t
        .replace(/https?:\/\/\S+|@[\p{L}\p{N}_]+/gu, '')
        .match(/#[\p{L}\p{N}_]+|[가-힣]{2,14}|[a-zA-Z]{3,20}/gu) || [];
    const seen = new Set();
    for (let word of words) {
      const tag = word.startsWith('#');
      if (!tag)
        word = word.replace(
          /(에서|으로|에게|까지|이라도|들이|하고|은|는|을|를|가|이|의|에|도|와|과)$/u,
          '',
        );
      const key = canon(word).replace(/^#/, '');
      if (
        !key ||
        (!tag &&
          (key.length < 2 ||
            /^(지금|오늘|어제|내일|이번|정말|그냥|지금|이제|나는|아니|다시|그런|조금|이거|진짜|너무|우리|여기|있다|없다|같은|the|and|this|that|for|you|are|with)$/i.test(
              key,
            )))
      )
        continue;
      if (ignores.has(key) || seen.has(key)) continue;
      seen.add(key);
      const t = map.get(key) || {
        key,
        word,
        category: topicCategory(p.t),
        score: 0,
        count: 0,
      };
      if (tag) {
        t.word = word;
        t.tag = true;
      }
      t.count++;
      t.score +=
        ((tag ? 5 : 1) *
          (1 + Math.min(5, p.shares.length + p.likes.length) * 0.22)) /
        (1 + Math.max(0, now - p.stamp) / 86400000);
      map.set(key, t);
    }
  }
  const rows = [...map.values()]
    .filter((t) => t.tag || t.count >= 2)
    .sort((a, b) => b.score - a.score);
  for (const row of rows) row.volume = trendVolume(row.key, row.count);
  // Directory-only topics use the existing live clock.
  // Keep it stable throughout a minute without creating posts or API calls.
  const minute = Math.floor(now / 60000);
  const background = [];
  for (const i of [2, 10, 3, 11, 4, 12, 8, 13, 0, 9, 7, 15, 14, 1]) {
    const d = directory[i],
      word = d[3].match(/#[\p{L}\p{N}_]+/u)?.[0];
    if (!word) continue;
    const key = canon(word.slice(1));
    if (
      rows.some((r) => r.key === key) ||
      ignores.has(key) ||
      handleId(d[1]) >= 0
    )
      continue;
    const hour = Math.floor(minute / 60);
    const volume = Math.floor(
      960 +
        8500 * (1 + Math.sin(hour * 0.42 + i * 3.8)) ** 2 +
        (minute % 60) * (2 + i),
    );
    background.push({
      key,
      word,
      category: topicCategory(d[3]),
      count: volume,
      virtual: true,
    });
  }
  return [...rows, ...background.sort((a, b) => b.count - a.count)];
}
let shownTrends = [];
function trendMenu(i) {
  const t = shownTrends[i];
  sheet(
    header(x(t.word), 'sheet') +
      (t.virtual
        ? '<div class=info>야퍼 가상 트렌드야. 게시물 수는 분위기를 위해 만든 가상 수치고, 대표 글을 검색할 수 있어.</div>'
        : '<div class=info>가상 집계를 포함한 수치야. 이 채팅에서 최근 게시물 최대 500개 중 ' +
          t.count.toLocaleString('ko-KR') +
          '개에 이 주제가 나왔어.</div>') +
      option('hideTrend(' + i + ')', 17, '이 트렌드에 관심 없음') +
      option("dismiss('sheet')", 21, '취소'),
  );
}
function hideTrend(i) {
  const t = shownTrends[i];
  (A[me].hiddenTopics ??= []).push(t.key);
  dismissAll();
  save();
  draw();
  tell('이 트렌드를 숨겼어.');
}
function trendList(posts) {
  shownTrends = trending(posts).slice(0, sub === 1 ? 20 : 6);
  const numbered = sub === 1;
  return (
    (numbered ? '<h2 class=trendHeading>오늘의 트렌드</h2>' : '') +
    shownTrends
      .map(
        (t, i) =>
          '<div class=trendRow>' +
          btn(
            'searchFor(shownTrends[' + i + "].word.replace(/^#/,''))",
            '<small>' +
              (numbered ? i + 1 + ' · ' : '') +
              x(t.category) +
              ' · 실시간 트렌드</small><b>' +
              x(numbered ? t.word.replace(/^#/, '') : t.word) +
              '</b>' +
              (t.count
                ? '<span>게시물 ' +
                  (t.volume ?? t.count).toLocaleString('ko-KR') +
                  '개 · 가상 집계' +
                  '</span>'
                : ''),
            'trendBody',
          ) +
          btn('trendMenu(' + i + ')', ic(20), 'trendMore', '트렌드 옵션') +
          '</div>',
      )
      .join('') +
    (A[me].hiddenTopics?.length
      ? btn(
          'A[me].hiddenTopics=[];save();draw()',
          '숨긴 트렌드 복원',
          'blue moreTrends',
        )
      : '')
  );
}
function editorial(match) {
  candidates = [];
  if (q && searchFollowed) return '';
  return directory
    .map(([name, handle, bio, post], index) => {
      if (!match(post, name, handle) || handleId(handle) >= 0) return '';
      const j = candidates.push({ index, handle, name, bio, post }) - 1;
      return btn(
        'openCandidate(' + j + ')',
        portrait(index, 42) +
          '<div class=content><b>' +
          x(name) +
          directoryBadge(index) +
          '</b> <small>@' +
          x(handle) +
          '</small><div class=text>' +
          x(post) +
          '</div></div>',
        'storyPreview',
      );
    })
    .join('');
}
// Hold the order for this visit so tapping Follow doesn't move the next row
// under the user's finger. Search autocomplete uses a separate candidate list.
let recommendations = null;
function buildRecommendations(posts) {
  const following = new Set(A[me].following);
  const authors = new Set(posts.map((p) => p.u));
  const known = people().filter(
    (i) => i !== me && can(me, i) && !following.has(i),
  );
  const items = known
    .filter((i) => authors.has(i) || A[i].bio)
    .map((i) => ({ i }));
  directory.forEach(([name, handle, bio, post], index) => {
    if (handleId(handle) < 0) items.push({ index, handle, name, bio, post });
  });
  for (const i of known) if (!authors.has(i) && !A[i].bio) items.push({ i });
  return { owner: me, limit: 3, items };
}
function selectRecommendation(j, subscribe = false) {
  if (
    recommendations?.owner !== me ||
    mode !== 'search' ||
    q ||
    sub ||
    isLooking()
  )
    return;
  const item = recommendations.items[j];
  if (!item) return;
  const isPreview = item.i == null;
  const i = (item.i ??= resolveCandidate(item));
  if (!can(me, i) || i === me) return;
  if (subscribe) {
    if (!A[me].following.includes(i)) follow(i);
  } else {
    if (isPreview) save();
    go('profile', i);
  }
}
function moreRecommendations() {
  recommendations.limit += 6;
  draw();
}
function followSuggestions(posts) {
  if (recommendations?.owner !== me)
    recommendations = buildRecommendations(posts);
  const { items, limit } = recommendations;
  const rows = [];
  for (const [j, item] of items.entries()) {
    const i = item.i ?? handleId(item.handle);
    if (i >= 0 && (!can(me, i) || !active(i) || me === i)) continue;
    if (rows.length === limit) {
      rows.push(btn('moreRecommendations()', '더 보기', 'blue moreTrends'));
      break;
    }
    const u = i >= 0 ? A[i] : { ...item, portrait: item.index };
    rows.push(
      personRow(
        u,
        i >= 0 ? av(i, 42) : portrait(item.index, 42),
        'selectRecommendation(' + j + ')',
        i >= 0
          ? followButton(i)
          : btn('selectRecommendation(' + j + ',true)', '팔로우', 'followBtn'),
      ),
    );
  }
  return rows.length
    ? '<section class="followSuggestions"><h2 class="exploreHeading">팔로우 추천</h2>' +
        rows.join('') +
        '</section>'
    : '';
}
function exploreFeed(posts) {
  return (
    trendList(posts) +
    followSuggestions(posts) +
    '<h2 class="exploreHeading">무슨 일이 일어나고 있나요?</h2>' +
    (posts.length ? '' : empty('아직 표시할 게시물이 없어.'))
  );
}
function renderSearch(posts) {
  const allowed = posts.filter(
    (p) => !searchFollowed || A[me].following.includes(p.u),
  );
  const panel =
    '<div class="discoveryTabs' +
    (q ? ' resultsTabs' : '') +
    '">' +
    (q
      ? tabs(['인기', '최신', '사용자', '미디어'])
      : tabs([
          '탐색',
          (sub === 1 ? socialIcon('trend') : '') + '실시간 트렌드',
          '뉴스',
          '스포츠',
        ])) +
    '</div>';
  if (!q) {
    if (sub < 2)
      return {
        panel,
        html: sub === 0 ? exploreFeed(posts) : trendList(posts),
        list: sub === 0 ? posts : [],
        useList: sub === 0,
      };
    const category = sub === 2 ? newsPattern : sportPattern;
    const matches = posts.filter((p) => category.test(p.t + ' ' + A[p.u].name));
    const cards = editorial((t, name) => category.test(t + ' ' + name));
    return { panel, html: cards, list: matches, useList: true };
  }
  const ids = savedMatches(q),
    term = canon(q).replace(/^[@#]/, '');
  if (sub === 2) {
    const existing = ids
      .slice(0, visible)
      .map((i) => profileRow(i))
      .join('');
    const extra = previewRows(q, Math.max(0, 8 - ids.length));
    return {
      panel,
      html:
        existing +
          (ids.length > visible
            ? btn('nextPage()', '더 보기', 'blue moreTrends')
            : '') +
          (extra
            ? '<div class=recentHead><b>새로운 계정</b></div>' + extra
            : '') || empty('일치하는 계정이 없어.'),
      list: [],
      useList: false,
    };
  }
  const match = (t, n, h) =>
    q.startsWith('#')
      ? canon(t).includes(canon(q))
      : canon(t + ' ' + n + ' ' + h).includes(term);
  const matches = allowed.filter(
    (p) =>
      match(p.t, A[p.u].name, A[p.u].handle) && (sub !== 3 || p.imgs.length),
  );
  if (!sub)
    matches.sort(
      (a, b) =>
        b.likes.length + b.shares.length - a.likes.length - a.shares.length,
    );
  const featured =
    !sub && ids.length && !q.startsWith('#')
      ? ids
          .slice(0, 2)
          .map((i) => profileRow(i))
          .join('')
      : '';
  const stories = sub === 3 ? '' : editorial(match);
  return { panel, list: matches, html: featured + stories, useList: true };
}

// Keep private drafts out of public posts and generation context.
const dmKey = () => me + ':' + arg;
function keepDM(field) {
  const drafts = (S.dmDrafts ??= {});
  if (field.value) drafts[dmKey()] = field.value;
  else delete drafts[dmKey()];
  $('dmSend').disabled = !field.value.trim();
  schedule();
}
function chooseRecipient() {
  sheet(
    header('새 쪽지', 'sheet') +
      '<div class=info><input type=search id=recipient placeholder="이름 또는 @아이디" aria-label="쪽지 받을 사람"></div><div id=recipients></div>',
  );
  const field = $('recipient');
  field.oninput = () => {
    $('recipients').innerHTML =
      savedMatches(field.value, false)
        .filter((i) => i !== me)
        .map((i) => account(i, "go('dm'," + i + ')'))
        .join('') || empty('일치하는 계정이 없어.');
  };
  field.oninput();
  field.focus();
}
function dmInbox() {
  const last = new Map(),
    unreadCounts = new Map();
  for (const d of S.dm) {
    if (d.u !== me && d.to !== me) continue;
    const other = d.u === me ? d.to : d.u;
    if (!last.has(other)) last.set(other, d);
    if (d.to === me && !d.read)
      unreadCounts.set(other, (unreadCounts.get(other) || 0) + 1);
  }
  const ids = [...new Set([...last.keys(), ...people()])].filter(
    (i) => i !== me && can(me, i),
  );
  return (
    ids
      .map((i) => {
        const d = last.get(i),
          u = A[i],
          draft = S.dmDrafts?.[me + ':' + i],
          n = unreadCounts.get(i);
        const summary = draft
          ? '임시 저장 · ' + draft
          : d
            ? (d.u === me ? '나: ' : '') + d.text
            : '@' + u.handle;
        return btn(
          "go('dm'," + i + ')',
          av(i, 46) +
            '<div class=content><div class=meta><b>' +
            x(u.name) +
            '</b>' +
            (d
              ? '<small>@' +
                x(u.handle) +
                '</small><small>· ' +
                time(d.time) +
                '</small>'
              : '') +
            '</div><div class=snippet>' +
            x(summary) +
            '</div></div>' +
            (n ? '<span class=badge>' + n + '</span>' : ''),
          'acct conversation' + (n ? ' unread' : ''),
        );
      })
      .join('') || empty('아직 쪽지를 보낼 계정이 없어.')
  );
}
const localTime = (stamp) =>
  new Date(stamp).toLocaleTimeString('ko-KR', {
    hour: 'numeric',
    minute: '2-digit',
  });
const localDate = (stamp) =>
  new Date(stamp).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
function dmConversation() {
  const messages = S.dm
    .filter((d) => (d.u === me && d.to === arg) || (d.u === arg && d.to === me))
    .reverse();
  const draft = S.dmDrafts?.[dmKey()] || '';
  let day = '';
  return (
    '<div class=dmLog id=dmLog>' +
    (messages
      .map((d) => {
        const stamp = localDate(d.time);
        const label =
          day !== stamp ? '<div class="center muted">' + stamp + '</div>' : '';
        day = stamp;
        return (
          label +
          '<div class="chatLine ' +
          (d.u === me ? 'outgoing' : '') +
          '"><div class="bubble ' +
          (d.u === me ? 'mine' : '') +
          '">' +
          x(d.text) +
          '</div><small>' +
          localTime(d.time) +
          '</small></div>'
        );
      })
      .join('') || empty('첫 쪽지를 보내 보세요.')) +
    '</div><form class="dmBar row" onsubmit="event.preventDefault();postDM()">' +
    '<input id=dmtext type=text autocomplete=off maxlength=800 placeholder="쪽지 보내기" aria-label="쪽지 입력" oninput="keepDM(this)" value="' +
    x(draft) +
    '">' +
    '<button id=dmSend class=primary ' +
    (draft.trim() ? '' : 'disabled') +
    '>보내기</button></form>'
  );
}
function postDetails(p, counts) {
  const stats = [
    [counts.shares, '재게시', 'peopleList(' + p.id + ')'],
    [counts.quotes, '인용', "go('quotes'," + p.id + ')'],
    [counts.likes, '마음', 'peopleList(' + p.id + ')'],
  ]
    .filter(([n]) => n)
    .map(([n, t, a]) => btn(a, '<b>' + n.toLocaleString('ko-KR') + '</b> ' + t))
    .join('');
  return (
    '<div class=postStamp>' +
    localTime(p.stamp) +
    ' · ' +
    localDate(p.stamp) +
    '</div>' +
    (stats ? '<div class=postStats>' + stats + '</div>' : '')
  );
}
function parentsOf(post) {
  const parents = [],
    seen = new Set([post.id]);
  while (post.k === 1 && !seen.has(post.ref)) {
    const prior = find(post.ref);
    if (!viewable(prior)) break;
    seen.add(prior.id);
    parents.unshift(prior);
    post = prior;
  }
  return parents;
}
function followedRepost(p) {
  let latest;
  for (const id of p.shares) {
    if (!can(me, id) || !A[me].following.includes(id)) continue;
    if (
      latest === undefined ||
      (p.resharedAt?.[id] || 0) > (p.resharedAt?.[latest] || 0)
    )
      latest = id;
  }
  return latest;
}
function repostLabel(p) {
  const i =
    mode === 'profile' && sub === 0 && p.shares.includes(arg)
      ? arg
      : mode === 'home'
        ? followedRepost(p)
        : undefined;
  if (i === undefined || i === p.u) return '';
  return btn(
    "go('profile'," + i + ')',
    ic(6) + x(A[i].name) + ' 님이 재게시함',
    'repostBy',
  );
}
function openPost(event, id) {
  if (
    event.target.closest('button, a, img, [role=button]') ||
    window.getSelection()?.toString()
  )
    return;
  if (mode !== 'thread' || id !== arg) go('thread', id);
}
function suggestMention() {
  const field = $('message'),
    box = $('mentionMatches');
  if (!field || !box) return;
  const m = field.value
    .slice(0, field.selectionStart)
    .match(/(?:^|\s)@([\p{L}\p{N}_]*)$/u);
  box.innerHTML = m
    ? people()
        .filter(
          (i) =>
            i !== author &&
            can(author, i) &&
            canon(A[i].handle + ' ' + A[i].name).includes(canon(m[1])),
        )
        .sort(
          (i, j) =>
            Number(A[author].following.includes(j)) -
            Number(A[author].following.includes(i)),
        )
        .slice(0, 5)
        .map((i) =>
          btn(
            'insertMention(' + i + ')',
            av(i, 32) +
              '<span class=personText><b>' +
              x(A[i].name) +
              '</b><small>@' +
              x(A[i].handle) +
              '</small></span>',
            'personLink',
          ),
        )
        .join('')
    : '';
}
function insertMention(i) {
  const field = $('message'),
    end = field.selectionStart,
    start = field.value.lastIndexOf('@', end - 1);
  const value = '@' + A[i].handle + ' ';
  if (start < 0 || field.value.length + value.length - end + start > 280)
    return tell('남은 글자 수가 부족해.');
  field.setRangeText(value, start, end, 'end');
  field.focus();
  field.dispatchEvent(new Event('input', { bubbles: true }));
}
