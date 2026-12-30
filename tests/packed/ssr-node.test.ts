/** The packed @axylo/ssr runs in plain Node, from the tarballs npm installed into the npm fixture. */
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { fixture } from './paths';

describe('packed @axylo/ssr', () => {
  it('renders without DOM globals and without inline styles', () => {
    const script = `
      import { renderToString, renderCompactToString } from '@axylo/ssr';
      import { lineDriver } from 'axylo/charts/line';
      const lineOut = renderToString(lineDriver, { label: 'SSR Line', data: { x: [1, 2, 3], series: [{ name: 'S', values: [10, 20, 15] }] } }, { width: 400, height: 220, idPrefix: 'ssr1', includeTable: true });
      const compactHtml = renderCompactToString({ label: 'Spark', values: [1, 4, 2, 5], width: 120, height: 32 });
      console.log(JSON.stringify({
        hasGlobalDoc: typeof document !== 'undefined',
        lineHtml: lineOut.html,
        compactHtml,
        lineStyleAttr: /\\sstyle=/.test(lineOut.html),
        compactStyleAttr: /\\sstyle=/.test(compactHtml),
      }));
    `;
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: fixture('npm'),
      encoding: 'utf8',
    });
    const parsed = JSON.parse(out.trim()) as {
      hasGlobalDoc: boolean;
      lineHtml: string;
      compactHtml: string;
      lineStyleAttr: boolean;
      compactStyleAttr: boolean;
    };
    expect(parsed.hasGlobalDoc).toBe(false);
    expect(parsed.lineHtml).toContain('data-axylo-ssr="1"');
    expect(parsed.lineHtml).toContain('<svg');
    expect(parsed.lineHtml).toContain('<table');
    expect(parsed.compactHtml).toContain('axylo-compact');
    expect(parsed.lineStyleAttr).toBe(false);
    expect(parsed.compactStyleAttr).toBe(false);
  });
});
