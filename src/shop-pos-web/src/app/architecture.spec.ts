import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';

/**
 * Architecture rules (constitution v1.3.0, Ahmed 2026-12-30):
 * - Every component lives in its own folder named after it, split into
 *   <name>.component.ts + <name>.component.html + <name>.component.scss
 *   (plus <name>.component.spec.ts in the same folder where a test exists).
 * - No inline `template:` or `styles:` in any component.
 * - Reactive Forms only: no `ngModel`, no `FormsModule` anywhere in src/app.
 */

function findAppDir(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    const candidate = join(dir, 'src', 'app');
    if (existsSync(join(candidate, 'app.routes.ts'))) return candidate;
    const nested = join(dir, 'src', 'shop-pos-web', 'src', 'app');
    if (existsSync(join(nested, 'app.routes.ts'))) return nested;
    dir = dirname(dir);
  }
  throw new Error(`Could not locate src/app from ${process.cwd()}`);
}

const appDir = findAppDir();

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const allFiles = walk(appDir).filter((f) => basename(f) !== 'architecture.spec.ts');
const tsFiles = allFiles.filter((f) => f.endsWith('.ts'));
const componentFiles = tsFiles.filter((f) =>
  readFileSync(f, 'utf8').includes('@Component('),
);
const rel = (f: string) => relative(appDir, f);

describe('frontend architecture', () => {
  it('finds components to check', () => {
    expect(componentFiles.length).toBeGreaterThan(0);
  });

  it('every component is <name>.component.ts in its own folder with matching .html and .scss', () => {
    const violations: string[] = [];
    for (const file of componentFiles) {
      const name = basename(file);
      if (!name.endsWith('.component.ts')) {
        violations.push(`${rel(file)}: component file must be named <name>.component.ts`);
        continue;
      }
      const stem = name.slice(0, -'.component.ts'.length);
      if (basename(dirname(file)) !== stem) {
        violations.push(`${rel(file)}: must sit in its own folder named "${stem}"`);
      }
      for (const ext of ['html', 'scss']) {
        if (!existsSync(join(dirname(file), `${stem}.component.${ext}`))) {
          violations.push(`${rel(file)}: missing sibling ${stem}.component.${ext}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('no component uses an inline template or inline styles', () => {
    const violations: string[] = [];
    for (const file of componentFiles) {
      const source = readFileSync(file, 'utf8');
      if (/(^|[\s{,])template\s*:/.test(source)) {
        violations.push(`${rel(file)}: inline template: — use templateUrl`);
      }
      if (/(^|[\s{,])styles\s*:/.test(source)) {
        violations.push(`${rel(file)}: inline styles: — use styleUrl`);
      }
      const stem = basename(file).slice(0, -'.component.ts'.length);
      if (!source.includes(`templateUrl: './${stem}.component.html'`)) {
        violations.push(`${rel(file)}: must use templateUrl: './${stem}.component.html'`);
      }
      if (!source.includes(`styleUrl: './${stem}.component.scss'`)) {
        violations.push(`${rel(file)}: must use styleUrl: './${stem}.component.scss'`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('Reactive Forms only: no ngModel and no FormsModule anywhere', () => {
    const violations: string[] = [];
    for (const file of allFiles.filter((f) => f.endsWith('.ts') || f.endsWith('.html'))) {
      const source = readFileSync(file, 'utf8');
      if (source.includes('ngModel')) violations.push(`${rel(file)}: uses ngModel`);
      if (/\bFormsModule\b/.test(source) && !source.includes('ReactiveFormsModule')) {
        violations.push(`${rel(file)}: uses FormsModule`);
      } else if (/(?<![A-Za-z])FormsModule(?![A-Za-z])/.test(source.replaceAll('ReactiveFormsModule', ''))) {
        violations.push(`${rel(file)}: uses FormsModule`);
      }
    }
    expect(violations).toEqual([]);
  });
});
