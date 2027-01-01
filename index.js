import {
  imageModels,
  validImageModel,
  vertexInfo,
  requestPhoto,
} from './vertex.js?v=0.1.0-beta.10';
// SillyTavern extension entry. All UI lives in a separate, same-origin document.
const ctx = () => window.SillyTavern.getContext();
const url = new URL('./feed.html', import.meta.url);
url.searchParams.set('v', '0.1.0-beta.10');
let frame,
  openPending = false;
const stModule = (name) => import('/scripts/' + name + '.js').catch(() => ({}));
const modules = Promise.all(
  ['personas', 'world-info', 'user', 'secrets'].map(stModule),
);
const current = (c) => c.chatId ?? c.getCurrentChatId?.();
function chat(c) {
  return JSON.stringify([
    c.groupId ?? null,
    c.groupId ? null : c.characters[c.characterId]?.avatar,
    current(c),
  ]);
}
let panel;
function unmountPanel() {
  panel?.yapper?.cancelPhoto();
  panel?.remove();
  panel = null;
}
function close() {
  frame?.yapper?.cancelPhoto();
  frame?.remove();
  frame = null;
  if (document.getElementById('yapper-settings')?.open) open(true);
}
function notice(t) {
  if (window.toastr) window.toastr.info(t, 'Yapper');
  else alert(t);
}
function apiProfiles(c) {
  try {
    return (
      c.ConnectionManagerRequestService?.getSupportedProfiles?.() || []
    ).map((p) => ({
      id: p.id,
      label: [p.name, p.api, p.model].filter(Boolean).join(' · '),
    }));
  } catch {
    return [];
  }
}
function mainLabel(c) {
  const source =
    c.mainApi === 'openai'
      ? c.chatCompletionSettings?.chat_completion_source
      : c.mainApi;
  let model = '';
  try {
    if (c.mainApi === 'openai') model = c.getChatCompletionModel?.();
  } catch {}
  return [source, model].filter(Boolean).join(' · ') || '실리태번 기본 연결';
}
async function open(inline = false) {
  if (frame || openPending || (inline && panel)) return;
  openPending = true;
  try {
    const [persona, wi, user, secrets] = await modules,
      c = ctx();
    if (!inline && !current(c))
      return notice('먼저 캐릭터나 그룹 채팅을 열어 줘.');
    if (!inline) unmountPanel();
    const identity = chat(c),
      handle = user.getCurrentUserHandle?.() || 'local',
      p = c.powerUserSettings || {};
    const active =
      persona.user_avatar ||
      Object.keys(p.personas || {}).find((k) => p.personas[k] === c.name1) ||
      '';
    const profiles = [];
    function profile(type, key, name, desc) {
      if (!name) return;
      const src = key && key !== 'none' ? c.getThumbnailUrl?.(type, key) : '';
      profiles.push({
        key: type + '_' + (key || name),
        type,
        name: String(name),
        desc: String(desc || ''),
        src: src || '',
      });
    }
    profile(
      'persona',
      active,
      c.name1 || '나',
      p.persona_description || p.persona_descriptions?.[active]?.description,
    );
    for (const [k, n] of Object.entries(p.personas || {}))
      if (k !== active)
        profile('persona', k, n, p.persona_descriptions?.[k]?.description);
    const group = c.groups?.find((g) => g.id == c.groupId);
    const cast = [];
    for (const [i, ch] of c.characters.entries()) {
      if (!ch?.name) continue;
      profile('avatar', ch.avatar, ch.name, '');
      if (i == c.characterId || group?.members?.includes(ch.avatar))
        cast.push(profiles.at(-1).key);
    }
    const f = document.createElement('iframe');
    if (inline) panel = f;
    else frame = f;
    const valid = () =>
      f === (inline ? panel : frame) && identity === chat(ctx());
    const check = () => {
      if (!valid()) throw Error('채팅이 변경됐어. 다시 열어 줘.');
    };
    const bookNames = () => {
      let now = ctx(),
        ch = now.characters[now.characterId];
      const extras =
        wi.world_info?.charLore?.find(
          (x) => x.name === ch?.avatar?.replace(/\.[^.]+$/, ''),
        )?.extraBooks || [];
      return [
        ...new Set(
          [
            now.chatMetadata?.world_info,
            now.powerUserSettings?.persona_description_lorebook,
            ch?.data?.extensions?.world,
            ...extras,
            ...(wi.selected_world_info || []),
            ...(group?.members || []).map(
              (m) =>
                now.characters.find((ch) => ch?.avatar === m)?.data?.extensions
                  ?.world,
            ),
          ].filter(Boolean),
        ),
      ];
    };
    let photoController;
    const sd = c.extensionSettings?.sd;
    f.yapper = {
      inline,
      defaultMode: !current(c),
      title: current(c)
        ? String(c.name2 || group?.name || '현재 채팅') + ' · ' + current(c)
        : '공통 설정 · 모든 채팅에 저장',
      connections: () => ({
        main: mainLabel(ctx()),
        profiles: apiProfiles(ctx()),
      }),
      allBooks: () => [
        ...new Set([...bookNames(), ...(ctx().getWorldInfoNames?.() || [])]),
      ],
      handle,
      id: JSON.stringify([handle, identity]),
      profiles,
      cast,
      close,
      valid,
      books: bookNames,
      imageModels,
      validImageModel,
      model:
        sd?.google_api === 'vertexai' && validImageModel(sd.model)
          ? sd.model
          : imageModels[0][0],
      vertexInfo: (model) => vertexInfo(ctx(), secrets, model),
      cancelPhoto: () => photoController?.abort(),
      // ST can keep non-current characters as name-only records.
      // Fetch only the cards actually writing in this request.
      async character(key) {
        check();
        const findId = () =>
          ctx().characters.findIndex(
            (ch) => ch && 'avatar_' + (ch.avatar || ch.name) === key,
          );
        const id = findId();
        if (id < 0) throw Error('작성자 카드가 바뀌었어. 야퍼를 다시 열어 줘.');
        if (ctx().characters[id].shallow) {
          await ctx().unshallowCharacter?.(id);
          check();
        }
        const ch = ctx().characters[findId()];
        if (!ch || ch.shallow)
          throw Error(
            '작성자 카드를 읽지 못했어. 실리태번에서 카드를 확인해 줘.',
          );
        return {
          personality: ch.personality || ch.data?.personality,
          description: ch.description || ch.data?.description,
          examples: ch.mes_example || ch.data?.mes_example,
        };
      },
      async context(useChat, useBooks, query, config = {}) {
        check();
        const now = ctx();
        const rows = useChat
          ? now.chat
              .filter(
                (m) =>
                  !m.is_system && typeof m.mes === 'string' && m.mes.trim(),
              )
              .slice(-(config.depth ?? 14))
          : [];
        const lines = [];
        let remaining = config.budget ?? 8000;
        for (const m of rows.reverse()) {
          const prefix = String(m.name || '').slice(0, 50) + ': ';
          if (remaining <= prefix.length) break;
          const message = m.mes
            .replace(/<[^>]+>/g, '')
            .slice(
              -Math.min(config.perMessage ?? 340, remaining - prefix.length),
            );
          if (!message.trim()) continue;
          lines.unshift(prefix + message);
          remaining -= lines[0].length;
        }
        const corpus = (query + ' ' + lines.join(' ')).toLowerCase();
        const entries = [],
          titles = useBooks
            ? config.bookMode === 'pick'
              ? f.yapper.allBooks().filter((n) => config.picked?.includes(n))
              : bookNames()
            : [];
        for (const title of titles) {
          check();
          const book = await now.loadWorldInfo(title);
          if (!book?.entries)
            throw Error('로어북을 읽지 못했어. 선택한 책을 확인해 줘.');
          for (const e of Object.values(book.entries)) {
            if (
              !e ||
              e.disable ||
              e.disabled ||
              !e.content ||
              e.characterFilter?.names?.length ||
              e.characterFilter?.tags?.length
            )
              continue;
            const hits = (Array.isArray(e.key) ? e.key : []).filter(
              (k) =>
                typeof k === 'string' &&
                k.trim() &&
                corpus.includes(k.toLowerCase()),
            ).length;
            if (config.match === 'strict' && !e.constant && !hits) continue;
            entries.push({
              score: (e.constant ? 2 : 0) + hits * 4,
              content: String(e.content).slice(0, config.perEntry ?? 480),
            });
          }
        }
        check();
        const lore = [];
        for (const e of entries.sort((a, b) => b.score - a.score)) {
          if (lore.length >= (config.entryCount ?? 5) || !remaining) break;
          const text = e.content.slice(0, remaining);
          lore.push(text);
          remaining -= text.length;
        }
        return { recent: lines, lore };
      },
      async generate(systemPrompt, prompt, length, profile = '') {
        check();
        const now = ctx();
        if (typeof now.isGenerating === 'function' && now.isGenerating())
          throw Error('본채팅 생성이 끝난 뒤 시도해 줘.');
        if (profile) {
          if (!apiProfiles(now).some((p) => p.id === profile))
            throw Error(
              '저장한 API 프로필을 찾을 수 없어. 야퍼 설정에서 다시 선택해 줘.',
            );
          const service = now.ConnectionManagerRequestService;
          const messages = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ];
          const input = service.constructPrompt
            ? service.constructPrompt(messages, profile)
            : messages;
          const out = await service.sendRequest(profile, input, length, {
            stream: false,
            extractData: true,
          });
          check();
          return typeof out === 'string' ? out : out?.content;
        }
        if (typeof now.generateRaw !== 'function')
          throw Error('실리태번의 generateRaw가 필요해.');
        const result = await now.generateRaw({
          prompt,
          systemPrompt,
          responseLength: length,
          trimNames: false,
        });
        check();
        return result;
      },
      async photo(prompt, model, onSend) {
        check();
        if (photoController) throw Error('이미지 생성이 진행 중이야.');
        const controller = (photoController = new AbortController());
        const timeout = setTimeout(() => controller.abort(), 120000);
        try {
          const blob = await requestPhoto(
            ctx(),
            secrets,
            prompt,
            model,
            onSend,
            controller.signal,
          );
          check();
          return blob;
        } finally {
          clearTimeout(timeout);
          photoController = null;
        }
      },
    };
    if (inline) {
      const parent = document.getElementById('yapper-controls');
      if (!parent || !parent.parentElement.open) {
        unmountPanel();
        return;
      }
      f.title = 'Yapper 설정';
      f.style.cssText =
        'display:block!important;width:100%!important;height:clamp(330px,66dvh,740px)!important;max-height:none!important;border:none;border-radius:10px;margin:5px 0;';
      f.src = url.href;
      parent.replaceChildren(f);
      return;
    }
    f.title = 'Yapper';
    f.src = url.href;
    f.style.cssText =
      'position:fixed;inset:0;width:100vw!important;height:100vh!important;height:100dvh!important;max-height:none!important;min-height:100dvh!important;border:none;z-index:2147483600;background:#fff;color-scheme:normal;display:block;';
    document.body.append(f);
    f.focus();
  } catch (e) {
    if (inline) unmountPanel();
    else frame?.remove();
    frame = null;
    notice('열기 실패 · ' + e.message);
  } finally {
    openPending = false;
  }
}
function mount() {
  const el =
    document.querySelector('#extensions_settings') ||
    document.querySelector('#extensions_settings2');
  if (el && !document.getElementById('yapper-settings')) {
    const d = document.createElement('details');
    d.id = 'yapper-settings';
    d.innerHTML =
      '<summary style="font-weight:600;cursor:pointer;padding:8px 4px"><i class="fa-solid fa-paw" style="color:#1da1f2"></i> Yapper 설정</summary><div id="yapper-controls"></div><button id="yapper-open" type="button" class="menu_button" style="width:100%;margin:6px 0">Yapper 열기</button>';
    d.ontoggle = () => {
      if (d.open) open(true);
      else unmountPanel();
    };
    d.querySelector('button').onclick = () => open();
    el.append(d);
  }

  for (const [id, selector, title] of [
    ['yapper-wand', '#extensionsMenu', 'Yapper'],
  ]) {
    const el = document.querySelector(selector);
    if (!el || document.getElementById(id)) continue;
    const b = document.createElement('div');
    b.id = id;
    b.className =
      id === 'yapper-wand'
        ? 'list-group-item flex-container flexGap5'
        : 'menu_button menu_button_icon';
    b.innerHTML =
      '<i class="fa-solid fa-paw" style="color:#1da1f2"></i><span>' +
      title +
      '</span>';
    b.tabIndex = 0;
    b.setAttribute('role', 'button');
    b.onclick = () => open();
    b.onkeydown = (e) => {
      if (e.key === 'Enter') open();
    };
    el.append(b);
  }
}
function init() {
  const c = ctx();
  mount();
  if (c.eventTypes.APP_READY) c.eventSource.on(c.eventTypes.APP_READY, mount);
  c.eventSource.on(c.eventTypes.CHAT_CHANGED, () => {
    if (frame && !frame.yapper.valid()) close();
    if (panel && !panel.yapper.valid()) {
      unmountPanel();
      if (document.getElementById('yapper-settings')?.open) open(true);
    }
  });
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
