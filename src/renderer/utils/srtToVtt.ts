interface SubtitleCue {
  startSeconds: number;
  startText: string;
  endText: string;
  text: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseAssTimestamp(raw: string): { seconds: number; vtt: string } | null {
  const match = /^(\d{1,2}):(\d{2}):(\d{2})[.,](\d{1,3})$/.exec(raw.trim());
  if (!match) return null;

  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const seconds = parseInt(match[3], 10);
  const fracRaw = match[4];
  // ASS uses centiseconds (2 digits); pad right to 3 digits for milliseconds.
  const millis = parseInt(fracRaw.padEnd(3, '0').slice(0, 3), 10);

  const totalSeconds = hours * 3600 + minutes * 60 + seconds + millis / 1000;
  const vtt = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.${String(millis).padStart(3, '0')}`;
  return { seconds: totalSeconds, vtt };
}

function cleanAssDialogueText(raw: string): string | null {
  // Skip ASS vector drawing commands (e.g. {\p1}m 0 0 l 100 100) so raw coordinates aren't rendered as captions.
  if (/\{[^}]*\\p[1-9][^}]*\}/i.test(raw)) {
    return null;
  }

  const cleaned = raw
    // Strip ASS override tag blocks like {\an8}, {\i1}, {\pos(x,y)}
    .replace(/\{[^}]*\}/g, '')
    // Convert ASS line breaks and hard spaces
    .replace(/\\[Nn]/g, '\n')
    .replace(/\\h/g, '\u00A0')
    // Clean up extra whitespace around line breaks
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n')
    .trim();

  return cleaned.length > 0 ? cleaned : null;
}

function convertAssToVtt(content: string): string {
  const lines = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  let inEvents = false;
  let sawEventsHeader = false;
  let startIdx = 1;
  let endIdx = 2;
  let textIdx = 9;

  const cues: SubtitleCue[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      const section = trimmed.toLowerCase();
      inEvents = section === '[events]';
      if (inEvents) sawEventsHeader = true;
      continue;
    }

    if (sawEventsHeader && !inEvents) continue;

    if (/^Format\s*:/i.test(trimmed)) {
      const fields = trimmed
        .slice(trimmed.indexOf(':') + 1)
        .split(',')
        .map((f) => f.trim().toLowerCase());
      const s = fields.indexOf('start');
      const e = fields.indexOf('end');
      const t = fields.indexOf('text');
      if (s !== -1) startIdx = s;
      if (e !== -1) endIdx = e;
      if (t !== -1) textIdx = t;
      continue;
    }

    if (!/^Dialogue\s*:/i.test(trimmed)) continue;

    const payload = trimmed.slice(trimmed.indexOf(':') + 1);
    const parts: string[] = [];
    let cursor = 0;

    // Split only up to textIdx commas so commas inside the dialogue text remain intact.
    for (let i = 0; i < textIdx; i++) {
      const comma = payload.indexOf(',', cursor);
      if (comma === -1) break;
      parts.push(payload.slice(cursor, comma));
      cursor = comma + 1;
    }
    parts.push(payload.slice(cursor));

    const startRaw = parts[startIdx];
    const endRaw = parts[endIdx];
    const textRaw = parts[textIdx];
    if (!startRaw || !endRaw || textRaw === undefined) continue;

    const start = parseAssTimestamp(startRaw);
    const end = parseAssTimestamp(endRaw);
    if (!start || !end) continue;

    const text = cleanAssDialogueText(textRaw);
    if (!text) continue;

    cues.push({
      startSeconds: start.seconds,
      startText: start.vtt,
      endText: end.vtt,
      text,
    });
  }

  cues.sort((a, b) => a.startSeconds - b.startSeconds);

  if (cues.length === 0) {
    return 'WEBVTT\n\n';
  }

  const body = cues.map((cue) => `${cue.startText} --> ${cue.endText}\n${cue.text}`).join('\n\n');
  return `WEBVTT\n\n${body}\n`;
}

function convertSrtToVtt(content: string): string {
  const normalized = content
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/(\d{1,2}):(\d{2}:\d{2}),(\d{3})/g, (_m, h: string, rest: string, ms: string) => {
      return `${h.padStart(2, '0')}:${rest}.${ms}`;
    });
  return `WEBVTT\n\n${normalized}`;
}

export function convertSubtitleToVttText(content: string, fileName: string): string {
  const lower = fileName.toLowerCase();
  const trimmed = content.replace(/^\uFEFF/, '').trim();

  if (lower.endsWith('.vtt') || trimmed.startsWith('WEBVTT')) {
    return trimmed.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  }

  if (
    lower.endsWith('.ass') ||
    lower.endsWith('.ssa') ||
    /^\[Script Info\]/im.test(trimmed) ||
    /^Dialogue\s*:/im.test(trimmed)
  ) {
    return convertAssToVtt(content);
  }

  return convertSrtToVtt(content);
}

export function convertSubtitleToVttUrl(content: string, fileName: string): string {
  const vttText = convertSubtitleToVttText(content, fileName);
  const blob = new Blob([vttText], { type: 'text/vtt' });
  return URL.createObjectURL(blob);
}
