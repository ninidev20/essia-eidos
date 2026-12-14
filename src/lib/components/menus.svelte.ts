/** Solo un menú flotante abierto a la vez. */
export const menus = $state<{ current: symbol | null }>({ current: null });

export function closeMenus() {
	menus.current = null;
}
