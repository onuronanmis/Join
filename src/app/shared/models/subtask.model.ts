/** A small step of a task that can be checked off. */
export interface Subtask {
  /** The id in the database. Missing until the subtask is saved. */
  id?: number;
  title: string;
  isDone: boolean;
}
