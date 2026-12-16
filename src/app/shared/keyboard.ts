const TYPING_FIELDS = 'input, textarea, select';

export function getShortcut(event: KeyboardEvent): string {
  if (!event.key || event.repeat || event.altKey) return '';
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) return event.shiftKey ? '' : `ctrl+${key}`;
  return isTyping(event.target) ? '' : key;
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.matches(TYPING_FIELDS);
}
