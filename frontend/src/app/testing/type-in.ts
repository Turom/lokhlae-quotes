import { byTestId } from './by-test-id';

/** Types a text in a field, as a user does, instead of what it contains. */
export function typeIn(id: string, text: string): void {
  const field = byTestId(id) as HTMLInputElement | HTMLTextAreaElement;
  field.value = text;
  field.dispatchEvent(new Event('input'));
}
