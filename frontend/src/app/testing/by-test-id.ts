/**
 * Finds an element on the page by its data-test-id, so that the tests don't depend on tags, classes or texts.
 * Angular removes the page of each test before the next one.
 */
export function byTestId(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-test-id="${id}"]`);
}
