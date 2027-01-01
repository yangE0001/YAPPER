// SillyTavern extension entry. All UI lives in a separate, same-origin document.
const ctx = () => window.SillyTavern.getContext();
const url = new URL('./feed.html', import.meta.url);
let frame,
  openPending = false;
const stModule = (name) => import('/scripts/' + name + '.js').catch(() => ({}));
const modules = Promise.all(['personas', 'world-info', 'user'].map(stModule));
const current = (c) => c.chatId ?? c.getCurrentChatId?.();
function chat(c) {
  return JSON.stringify([
    c.groupId ?? null,
    c.groupId ? null : c.characters[c.characterId]?.avatar,
    current(c),
  ]);
}
function close() {
  frame?.remove();
  frame = null;
}
function notice(t) {
  if (window.toastr) window.toastr.info(t, 'Yapper');
  else alert(t);
}
async function open() {
  if (frame || openPending) return;
  openPending = true;
  try {
    const [persona, wi, user] = await modules,
      c = ctx();
    if (!current(c)) return notice('먼저 캐릭터나 그룹 채팅을 열어 줘.');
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
      profile(
        'avatar',
        ch.avatar,
        ch.name,
        [
          ch.personality || ch.data?.personality,
          ch.description || ch.data?.description,
        ]
          .filter(Boolean)
          .join('\n'),
      );
      if (i == c.characterId || group?.members?.includes(ch.avatar))
        cast.push(profiles.at(-1).key);
    }
    const f = document.createElement('iframe');
    frame = f;
    const valid = () => f === frame && identity === chat(ctx());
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
    f.yapper = {
      handle,
      id: JSON.stringify([handle, identity]),
      profiles,
      cast,
      close,
      valid,
      books: bookNames,
      model:
        c.extensionSettings?.sd?.google_api === 'vertexai'
          ? c.extensionSettings.sd.model
          : '',
      async context(useChat, useBooks, query) {
        check();
        let now = ctx();
        const lines = useChat
          ? now.chat
              .filter((x) => !x.is_system && x.mes)
              .slice(-14)
              .map(
                (m) =>
                  String(m.name).slice(0, 50) +
                  ': ' +
                  String(m.mes)
                    .replace(/<[^>]+>/g, '')
                    .slice(-340),
              )
          : [];
        const corpus = (query + ' ' + lines.join(' ')).toLowerCase(),
          entries = [];
        if (useBooks)
          for (const title of bookNames()) {
            check();
            const book = await now.loadWorldInfo(title);
            for (const e of Object.values(book?.entries || {})) {
              if (
                !e ||
                e.disable ||
                e.disabled ||
                !e.content ||
                e.characterFilter?.names?.length ||
                e.characterFilter?.tags?.length
              )
                continue;
              const keys = Array.isArray(e.key) ? e.key : [];
              const score =
                (e.constant ? 2 : 0) +
                keys.filter(
                  (k) =>
                    typeof k === 'string' &&
                    k.length > 1 &&
                    corpus.includes(k.toLowerCase()),
                ).length *
                  4;
              entries.push({ score, content: String(e.content).slice(0, 480) });
            }
          }
        check();
        return {
          recent: lines,
          lore: entries
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((x) => x.content),
        };
      },
      async generate(systemPrompt, prompt, length) {
        check();
        const now = ctx();
        if (typeof now.generateRaw !== 'function')
          throw Error('실리태번의 generateRaw가 필요해.');
        if (typeof now.isGenerating === 'function' && now.isGenerating())
          throw Error('본채팅 생성이 끝난 뒤 시도해 줘.');
        const result = await now.generateRaw({
          prompt,
          systemPrompt,
          responseLength: length,
          trimNames: false,
        });
        check();
        return result;
      },
      async photo(prompt, model) {
        check();
        const now = ctx(),
          s = now.chatCompletionSettings || {};
        const result = await fetch('/api/google/generate-image', {
          method: 'POST',
          headers: now.getRequestHeaders(),
          body: JSON.stringify({
            api: 'vertexai',
            prompt,
            model,
            aspect_ratio: '1:1',
            vertexai_auth_mode: s.vertexai_auth_mode,
            vertexai_region: s.vertexai_region,
            vertexai_express_project_id: s.vertexai_express_project_id,
          }),
        });
        check();
        if (!result.ok)
          throw Error(
            'Vertex 이미지 요청 실패 (' +
              result.status +
              '). 인증·모델·리전을 확인해 줘.',
          );
        const data = await result.json();
        if (typeof data.image !== 'string' || !data.image)
          throw Error('이미지를 받지 못했어.');
        return data.image;
      },
    };
    f.title = 'Yapper';
    f.src = url.href;
    f.style.cssText =
      'position:fixed;inset:0;width:100vw!important;height:100vh!important;height:100dvh!important;max-height:none!important;min-height:100dvh!important;border:none;z-index:2147483600;background:#fff;color-scheme:normal;display:block;';
    document.body.append(f);
    f.focus();
  } catch (e) {
    close();
    notice('열기 실패 · ' + e.message);
  } finally {
    openPending = false;
  }
}
function mount() {
  for (const [id, selector, title] of [
    ['yapper-wand', '#extensionsMenu', 'Yapper'],
    ['yapper-open', '#extensions_settings', 'Yapper 열기'],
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
    b.onclick = open;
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
  });
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
