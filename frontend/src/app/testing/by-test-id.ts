/**
 * Finds an element on the page by its data-test-id, so that the tests don't depend on tags, classes or texts.
 * Angular removes the page of each test before the next one.
 */
export function byTestId(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-test-id="${id}"]`);
}

/** Finds all the elements that share a data-test-id, such as the quotes of a list, in the order of the page. */
export function allByTestId(id: string): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-test-id="${id}"]`));
}
