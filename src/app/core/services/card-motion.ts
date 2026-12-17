import { ApplicationRef, DOCUMENT, Service, inject, signal } from '@angular/core';
import { Task } from '../../shared/models/task.model';

/** Animates cards on the board that change their column, with the View Transitions API. */
@Service()
export class CardMotionService {
  private readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly movedIds = signal<readonly number[]>([]);
  private activeTransition?: ViewTransition;

  /** The ids of the tasks whose cards are moving right now. */
  readonly movedTaskIds = this.movedIds.asReadonly();

  /**
   * Shows new tasks and lets the cards that changed their column glide to their new place.
   * @param current The tasks that are on the board now.
   * @param next The tasks to show.
   * @param render Puts the new tasks on the board.
   */
  moveCards(current: Task[], next: Task[], render: () => void): void {
    const movedIds = this.getMovedIds(current, next);
    if (!movedIds.length || !('startViewTransition' in this.document)) return render();

    this.movedIds.set(movedIds);
    this.appRef.tick();
    this.playTransition(render);
  }

  /**
   * Finds the tasks that changed their column.
   * @param current The tasks that are on the board now.
   * @param next The tasks to show.
   * @returns The ids of the moved tasks.
   */
  private getMovedIds(current: Task[], next: Task[]): number[] {
    const statuses = new Map(current.map(({ id, status }) => [id, status]));
    return next
      .filter(({ id, status }) => statuses.has(id) && statuses.get(id) !== status)
      .map(({ id }) => id);
  }

  /**
   * Puts the new tasks on the board inside a view transition.
   * @param render Puts the new tasks on the board.
   */
  private playTransition(render: () => void): void {
    const transition = this.document.startViewTransition(() => {
      render();
      this.appRef.tick();
    });
    this.activeTransition = transition;
    transition.ready.catch(() => undefined);
    void transition.finished.then(() => this.finishTransition(transition));
  }

  /**
   * Clears the moved tasks, unless a newer transition is already running.
   * @param transition The transition that has ended.
   */
  private finishTransition(transition: ViewTransition): void {
    if (transition === this.activeTransition) this.movedIds.set([]);
  }
}
