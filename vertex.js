// Yapper uses SillyTavern's server-side credentials. Never forward Google's
// raw error messages, which can contain credentials or submitted content.
export const imageModels = [
  ['gemini-3.1-flash-image', 'Gemini 3.1 Flash Image · 추천'],
  ['gemini-3-pro-image', 'Gemini 3 Pro Image'],
];
const isGemini = (model) => imageModels.some(([id]) => id === model);
export const validImageModel = (model) =>
  isGemini(model) || /^imagen-[a-zA-Z0-9._-]+$/.test(model);

export function vertexInfo(ctx, secrets, model) {
  const settings = ctx.chatCompletionSettings || {};
  const mode = settings.vertexai_auth_mode || 'express';
  const full = mode === 'full';
  const key = full
    ? secrets.SECRET_KEYS?.VERTEXAI_SERVICE_ACCOUNT
    : secrets.SECRET_KEYS?.VERTEXAI;
  const entries = secrets.secret_state?.[key];
  const saved =
    key && secrets.secret_state
      ? Array.isArray(entries)
        ? entries.length > 0
        : !!entries
      : null;
  const region = isGemini(model)
    ? 'global'
    : settings.vertexai_region || 'us-central1';
  const auth = full ? '서비스 계정' : 'Express API 키';
  return { mode, auth, region, saved };
}

function failure(status, data, legacy) {
  const details = data?.error;
  const reason = String(details?.status || '');
  const code = Number(details?.code) || status;
  const msg = String(details?.message || data?.message || '');
  if (/blocked|safety|prohibited_content/i.test(msg))
    return 'Google이 이미지 요청을 차단했어. 사진 설명을 확인해 줘.';
  if (
    /api key|api_key_invalid/i.test(msg) ||
    code === 401 ||
    reason === 'UNAUTHENTICATED'
  )
    return 'Vertex 인증 실패 · 실리태번의 Vertex 인증 방식과 저장된 키를 확인해 줘.';
  if (/service account|service_account/i.test(msg))
    return 'Vertex 서비스 계정 인증 실패 · 실리태번에 저장한 JSON과 권한을 확인해 줘.';
  if (/billing/i.test(msg))
    return 'Vertex 결제 설정을 확인해 줘. 이 프로젝트에서 과금이 허용돼야 해.';
  if (code === 403 || reason === 'PERMISSION_DENIED')
    return '접근 거부(403) · 프로젝트의 Vertex AI API 활성화와 모델 권한을 확인해 줘.';
  if (code === 429 || reason === 'RESOURCE_EXHAUSTED')
    return 'Vertex 요청 한도 또는 서버 용량 초과(429) · 잠시 후 다시 시도해 줘.';
  if (code === 404 || reason === 'NOT_FOUND')
    return '경로 또는 모델을 찾지 못했어(404). 실리태번 버전과 Vertex 프로젝트, 모델 리전을 확인해 줘.';
  if (code === 400 || reason === 'INVALID_ARGUMENT')
    return '요청이 거부됐어(400). Vertex 프로젝트 ID와 선택한 모델을 확인해 줘.';
  if (legacy)
    return (
      'Imagen 생성 실패(' +
      status +
      ') · 지원 종료 모델일 수 있어. 야퍼 이미지 설정에서 Gemini를 선택해 봐.'
    );
  if (code === 503 || reason === 'UNAVAILABLE')
    return 'Vertex 서비스를 사용할 수 없어(503). 잠시 후 다시 시도해 줘.';
  if (status === 200)
    return '이미지 응답이 없어. 사진 설명과 모델 지원 여부를 확인해 줘.';
  return (
    '이미지 요청 실패(' +
    status +
    ') · 세부 원인이 전달되지 않았어. 실리태번 서버 로그를 확인해 줘.'
  );
}

async function decodePhoto(part) {
  const mime = part?.mimeType || part?.mime_type || 'image/png';
  if (!/^image\/(jpeg|png|webp)$/.test(mime) || typeof part?.data !== 'string')
    throw Error(
      '지원하는 이미지 데이터가 없어. 모델과 실리태번 버전을 확인해 줘.',
    );
  try {
    const raw = part.data.replace(/^data:image\/(png|jpeg|webp);base64,/, '');
    if (!raw || raw.length > 32 * 1024 * 1024) throw Error();
    const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: mime });
    // A malformed response must never replace an existing photo.
    const image = new Image();
    image.src = URL.createObjectURL(blob);
    try {
      await image.decode();
    } finally {
      URL.revokeObjectURL(image.src);
    }
    return blob;
  } catch {
    throw Error('사진 데이터를 읽을 수 없어. 기존 사진은 그대로 유지했어.');
  }
}

export async function requestPhoto(
  ctx,
  secrets,
  prompt,
  model,
  onSend,
  signal,
) {
  if (!validImageModel(model))
    throw Error('야퍼 설정에서 이미지 모델을 선택해 줘.');
  const { mode, region, saved, auth } = vertexInfo(ctx, secrets, model);
  if (!['express', 'full'].includes(mode))
    throw Error('Vertex 인증 방식을 확인해 줘.');
  if (saved === false)
    throw Error(
      '실리태번 API 연결에서 Vertex ' + auth + ' 인증 정보를 먼저 저장해 줘.',
    );
  const project =
    mode === 'express'
      ? ctx.chatCompletionSettings?.vertexai_express_project_id?.trim()
      : '';
  if (project && !/^[a-zA-Z0-9._:-]+$/.test(project))
    throw Error('Vertex 프로젝트 ID에 사용할 수 없는 문자가 있어.');
  const gemini = isGemini(model);
  const endpoint = gemini
    ? '/api/backends/chat-completions/generate'
    : '/api/google/generate-image';
  const body = {
    model,
    vertexai_auth_mode: mode,
    vertexai_region: region,
    vertexai_express_project_id: project || undefined,
    ...(gemini
      ? {
          chat_completion_source: 'vertexai',
          stream: false,
          request_images: true,
          request_image_aspect_ratio: '1:1',
          request_image_resolution: '1K',
          messages: [
            {
              role: 'user',
              content:
                'Generate one square photograph. Return the image. Scene: ' +
                prompt,
            },
          ],
        }
      : { api: 'vertexai', prompt, aspect_ratio: '1:1' }),
  };
  const headers = ctx.getRequestHeaders();
  onSend();
  let response, data;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    });
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  } catch {
    throw Error(
      signal.aborted
        ? '이미지 요청이 중단됐어. 이미 전송된 요청은 과금될 수 있어.'
        : '실리태번 서버 연결이 끊겼어. 연결 상태를 확인해 줘.',
    );
  }
  if (!response.ok || data?.error)
    throw Error(failure(response.status, data, !gemini));
  if (!gemini)
    return decodePhoto({ data: data?.image, mimeType: 'image/jpeg' });
  const parts =
    data?.responseContent?.parts ?? data?.candidates?.[0]?.content?.parts;
  const photo =
    Array.isArray(parts) &&
    parts
      .filter((p) => !p?.thought)
      .map((p) => p?.inlineData || p?.inline_data)
      .find(
        (p) =>
          p?.data && /^image\//.test(p.mimeType || p.mime_type || 'image/png'),
      );
  if (!photo)
    throw Error(
      'Gemini가 사진을 반환하지 않았어. 실리태번의 이미지 모델 지원 여부와 사진 설명을 확인해 줘.',
    );
  return decodePhoto(photo);
}
