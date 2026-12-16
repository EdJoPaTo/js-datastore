import { existsSync, readFileSync, unlinkSync } from "node:fs";

import { writeJsonFile } from "../write.ts";
import type { ExtendedStore } from "./type.ts";

export class KeyValueInMemoryFile<K extends string, V> implements ExtendedStore<K, V> {
	get ttlSupport(): boolean {
		return false;
	}

	readonly #filepath: string;

	readonly #inMemoryStorage = new Map<K, V>();

	constructor(filepath: string) {
		this.#filepath = filepath;
		if (existsSync(filepath)) {
			const raw = readFileSync(filepath, "utf8");
			const json = JSON.parse(raw) as V[];
			for (const [key, value] of Object.entries(json)) {
				this.#inMemoryStorage.set(key as K, value);
			}
		}
	}

	keys(): readonly K[] {
		return [...this.#inMemoryStorage.keys()];
	}

	get(key: K): V | undefined {
		return this.#inMemoryStorage.get(key);
	}

	async set(key: K, value: V): Promise<void> {
		this.#inMemoryStorage.set(key, value);
		await writeJsonFile(this.#filepath, this.#createFileContent());
	}

	async delete(key: K): Promise<boolean> {
		const wasRemoved = this.#inMemoryStorage.delete(key);
		if (this.#inMemoryStorage.size > 0) {
			await writeJsonFile(this.#filepath, this.#createFileContent());
		} else if (existsSync(this.#filepath)) {
			unlinkSync(this.#filepath);
		}

		return wasRemoved;
	}

	clear(): void {
		this.#inMemoryStorage.clear();
		if (existsSync(this.#filepath)) {
			unlinkSync(this.#filepath);
		}
	}

	#createFileContent(): Record<string, unknown> {
		return Object.fromEntries(this.#inMemoryStorage);
	}
}
