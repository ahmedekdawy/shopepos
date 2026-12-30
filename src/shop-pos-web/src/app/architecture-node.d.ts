/**
 * Minimal Node.js ambient declarations for architecture.spec.ts only, so the
 * architecture test can read the source tree without adding @types/node as a
 * dependency. Delete this file if @types/node is ever added to the project.
 */
declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string): string[];
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function statSync(path: string): { isDirectory(): boolean };
}

declare module 'node:path' {
  export function basename(path: string): string;
  export function dirname(path: string): string;
  export function join(...paths: string[]): string;
  export function relative(from: string, to: string): string;
}

declare const process: { cwd(): string };
