export function convertSubtitleToVttUrl(content: string, fileName: string): string {
  const isVtt = fileName.toLowerCase().endsWith('.vtt') || content.trim().startsWith('WEBVTT');
  let vttText = content;

  if (!isVtt) {
    // Convert SRT timestamps (00:01:23,456 -> 00:01:23.456) and prepend WEBVTT header
    const normalized = content
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
    vttText = `WEBVTT\n\n${normalized}`;
  }

  const blob = new Blob([vttText], { type: 'text/vtt' });
  return URL.createObjectURL(blob);
}
