export interface View {
  el: HTMLElement;
  /** Called when shared state (releases, installs, running tools, settings) changed */
  update?(): void;
  destroy?(): void;
}

export type ViewFactory = (params: string[]) => View;

export function navigate(path: string) {
  if (location.hash !== `#/${path}`) location.hash = `#/${path}`;
}
