export abstract class UnsavedChanges {
  /**
   * Checks whether the form has changes that are not saved yet.
   * @returns `true` if there are unsaved changes.
   */
  abstract hasUnsavedChanges(): boolean;
}
