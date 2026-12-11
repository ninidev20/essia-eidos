/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { isRoomSecret } from './crypto.ts';

/** Clave del fragmento (#sala=…) donde va el secreto de la sala. */
export const HASH_KEY = 'sala';

/** Arma el link para compartir. El secreto va después del #. */
export function shareUrl(pageUrl: string, secret: string): string {
	const url = new URL(pageUrl);
	url.hash = `${HASH_KEY}=${secret}`;
	return url.toString();
}

/** Saca el secreto de un fragmento como «#sala=…»; null si no hay uno válido. */
export function secretFromHash(hash: string): string | null {
	const params = new URLSearchParams(hash.replace(/^#/, ''));
	const secret = params.get(HASH_KEY);
	return isRoomSecret(secret) ? secret : null;
}
