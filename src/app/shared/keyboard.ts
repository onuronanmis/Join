const TYPING_FIELDS = 'input, textarea, select';

/**
 * Turns a key press into a shortcut like `n` or `ctrl+k`. Single keys are ignored while typing.
 * @param event The keydown event.
 * @returns The shortcut in lowercase, or an empty string if the key press does not count.
 */
export function getShortcut(event: KeyboardEvent): string {
  if (!event.key || event.repeat || event.altKey) return '';
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) return event.shiftKey ? '' : `ctrl+${key}`;
  return isTyping(event.target) ? '' : key;
}

/**
 * Checks whether a key press comes from a form field.
 * @param target The target of the event.
 * @returns `true` if the target is an input, textarea or select.
 */
function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.matches(TYPING_FIELDS);
}
