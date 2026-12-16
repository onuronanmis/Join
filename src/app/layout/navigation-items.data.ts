/** A single entry of the main navigation. */
export interface NavigationItem {
  labelKey: string;
  path: string;
  icon: string;
}

export const NAVIGATION_ITEMS: NavigationItem[] = [
  { labelKey: 'navigation.summary', path: '/summary', icon: '/assets/icons/navbar_summary.svg' },
  { labelKey: 'navigation.addTask', path: '/add-task', icon: '/assets/icons/navbar_add_task.svg' },
  { labelKey: 'navigation.board', path: '/board', icon: '/assets/icons/navbar_board.svg' },
  { labelKey: 'navigation.contacts', path: '/contacts', icon: '/assets/icons/navbar_contacts.svg' },
];

export const LOG_IN_ITEM: NavigationItem = {
  labelKey: 'navigation.logIn',
  path: '/',
  icon: '/assets/icons/navbar_log_in.svg',
};
