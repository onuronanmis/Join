import { ApplicationRef, DOCUMENT, Service, inject, signal } from '@angular/core';
import { Task } from '../../shared/models/task.model';

@Service()
export class CardMotionService {
  private readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly movedIds = signal<readonly number[]>([]);
  private activeTransition?: ViewTransition;

  readonly movedTaskIds = this.movedIds.asReadonly();

  moveCards(current: Task[], next: Task[], render: () => void): void {
    const movedIds = this.getMovedIds(current, next);
    if (!movedIds.length || !('startViewTransition' in this.document)) return render();

    this.movedIds.set(movedIds);
    this.appRef.tick();
    this.playTransition(render);
  }

  private getMovedIds(current: Task[], next: Task[]): number[] {
    const statuses = new Map(current.map(({ id, status }) => [id, status]));
    return next
      .filter(({ id, status }) => statuses.has(id) && statuses.get(id) !== status)
      .map(({ id }) => id);
  }

  private playTransition(render: () => void): void {
    const transition = this.document.startViewTransition(() => {
      render();
      this.appRef.tick();
    });
    this.activeTransition = transition;
    transition.ready.catch(() => undefined);
    void transition.finished.then(() => this.finishTransition(transition));
  }

  private finishTransition(transition: ViewTransition): void {
    if (transition === this.activeTransition) this.movedIds.set([]);
  }
}
