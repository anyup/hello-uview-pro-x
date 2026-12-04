#!/usr/bin/env node
/**
 * 组件 JSDoc 体检脚本
 *
 * 用途：按批输出组件注释缺口，供「先修 JSDoc、再生成 easycom.json」流程使用。
 * 检查项：@tutorial 是否绝对地址且指向存在的文档页 / 缺失 @property / 缺失 @event /
 *        幽灵条目（注释里有、代码里没有）/ 缺失 @example。
 *
 * 用法：
 *   node scripts/check-jsdoc.mjs                       # 全量
 *   node scripts/check-jsdoc.mjs --only ux-tag,ux-text # 指定组件
 *   node scripts/check-jsdoc.mjs --repo <仓根> --json
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback = '') => {
    const i = args.indexOf('--' + name);
    return i === -1 ? fallback : args[i + 1];
};
const repo = path.resolve(opt('repo', process.cwd()));
const only = opt('only')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const asJson = args.includes('--json');

/** 通用 prop：描述固定，不计入逐组件缺口 */
const GENERIC_PROPS = ['customStyle', 'customClass'];

/** 定位组件库目录与文档目录 */
function locate() {
    const uni = path.join(repo, 'uni_modules');
    if (!fs.existsSync(uni)) throw new Error('未找到 ' + uni);
    const lib = fs
        .readdirSync(uni)
        .map((d) => path.join(uni, d))
        .find((d) => fs.existsSync(path.join(d, 'components')));
    if (!lib) throw new Error('uni_modules 下未找到含 components 的库');
    const docs = fs
        .readdirSync(repo)
        .map((d) => path.join(repo, d, 'docs', 'zh', 'components'))
        .find((d) => fs.existsSync(d));
    const slugs = docs ? fs.readdirSync(docs).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')) : [];
    return { lib: path.join(lib, 'components'), docs, slugs: new Set(slugs) };
}

const toKebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const norm = (s) => s.replace(/-/g, '').toLowerCase();

/** 取 script 之后第一个 /** 块（组件级 JSDoc） */
function readDocBlock(src) {
    const start = src.indexOf('/**', src.indexOf('<script'));
    if (start === -1) return '';
    const end = src.indexOf('*/', start);
    return src.slice(start, end === -1 ? undefined : end);
}

/**
 * 属性真身：types 的 XxxProps 字段。
 * withDefaults 只包含显式给了默认值的键，可作为清单会漏掉可继承/可选的 prop。
 */
function readPropKeys(dir) {
    const file = ['types.ts', 'types.uts'].map((n) => path.join(dir, n)).find((p) => fs.existsSync(p));
    if (!file) return [];
    const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const block = src.match(/export type\s+\w+Props\s*=\s*\{([\s\S]*?)\n\}\s*;?/);
    return block ? [...block[1].matchAll(/^ {4}(\w+)\??:/gm)].map((m) => m[1]) : [];
}

/** defineEmits 里的事件名 */
function readEmits(src) {
    return [...src.matchAll(/\(e:\s*'([^']+)'/g)].map((m) => m[1]);
}

const { lib, docs, slugs } = locate();
const components = fs
    .readdirSync(lib)
    .filter((d) => fs.statSync(path.join(lib, d)).isDirectory())
    .filter((d) => !only.length || only.includes(d))
    .sort();

const report = [];
for (const name of components) {
    const dir = path.join(lib, name);
    const uvue = fs.readdirSync(dir).find((f) => f.endsWith('.uvue'));
    if (!uvue) continue;
    const src = fs.readFileSync(path.join(dir, uvue), 'utf8');
    const doc = readDocBlock(src);

    const docProps = [...doc.matchAll(/@property\s+\{([^}]+)\}\s+(\S+)/g)].map((m) => ({ type: m[1], name: m[2] }));
    const docEvents = [...doc.matchAll(/@event\s+\{([^}]+)\}\s+(\S+)/g)].map((m) => ({ type: m[1], name: m[2] }));
    const docSlots = [...doc.matchAll(/@slot\s+(\S+)/g)].map((m) => m[1]);
    const tutorial = doc.match(/@tutorial\s+(\S+)/)?.[1] || '';
    const hasExample = /@example\s+/.test(doc);

    const codeProps = readPropKeys(dir);
    const codeEvents = readEmits(src);

    const docPropSet = new Set(docProps.map((p) => norm(p.name)));
    const docEventSet = new Set(docEvents.map((e) => norm(e.name)));

    const missingProps = codeProps.filter((k) => !docPropSet.has(norm(k)) && !GENERIC_PROPS.includes(k));
    const missingGeneric = codeProps.filter((k) => !docPropSet.has(norm(k)) && GENERIC_PROPS.includes(k));
    const missingEvents = codeEvents.filter((e) => !docEventSet.has(norm(e)));
    const ghostProps = docProps.filter((p) => !codeProps.some((k) => norm(k) === norm(p.name))).map((p) => p.name);
    const ghostEvents = docEvents.filter((e) => !codeEvents.some((k) => norm(k) === norm(e.name))).map((e) => e.name);

    const slug = tutorial.replace(/^.*\/zh\/components\//, '').replace(/\.html$/, '');
    const tutorialState = !tutorial
        ? slugs.has(name.replace(/^ux-/, '')) || [...slugs].some((s) => name.replace(/^ux-/, '').startsWith(s))
            ? 'missing-but-has-page'
            : 'missing'
        : /^https?:\/\//.test(tutorial)
          ? slugs.has(slug) ? 'absolute' : 'absolute-dead'
          : slugs.has(slug) ? 'relative' : 'relative-dead';

    report.push({ name, tutorial, tutorialState, missingProps, missingGeneric, missingEvents, ghostProps, ghostEvents, docSlots, hasExample });
}

const problems = report.filter(
    (r) =>
        r.missingProps.length ||
        r.missingEvents.length ||
        r.ghostProps.length ||
        r.ghostEvents.length ||
        !r.hasExample ||
        r.tutorialState === 'relative' ||
        r.tutorialState === 'relative-dead' ||
        r.tutorialState === 'absolute-dead' ||
        r.tutorialState === 'missing-but-has-page'
);

if (asJson) {
    console.log(JSON.stringify({ total: report.length, problems: problems.length, report }, null, 2));
} else {
    console.log(`组件 ${report.length} 个，待处理 ${problems.length} 个`);
    console.log('统计：tutorial 相对 ' + report.filter((r) => r.tutorialState.startsWith('relative')).length +
        ' / 死链 ' + report.filter((r) => r.tutorialState.endsWith('dead')).length +
        ' / 可回填 ' + report.filter((r) => r.tutorialState === 'missing-but-has-page').length +
        ' / 无文档页 ' + report.filter((r) => r.tutorialState === 'missing').length);
    console.log('缺口：属性注释 ' + report.reduce((n, r) => n + r.missingProps.length, 0) +
        ' / 事件注释 ' + report.reduce((n, r) => n + r.missingEvents.length, 0) +
        ' / 幽灵属性 ' + report.reduce((n, r) => n + r.ghostProps.length, 0) +
        ' / 幽灵事件 ' + report.reduce((n, r) => n + r.ghostEvents.length, 0) +
        ' / 通用 prop 未注释 ' + report.reduce((n, r) => n + r.missingGeneric.length, 0));
    for (const r of problems) {
        const parts = [];
        if (r.tutorialState !== 'absolute') parts.push('tutorial=' + r.tutorialState + (r.tutorial ? ' (' + r.tutorial + ')' : ''));
        if (r.missingProps.length) parts.push('缺属性注释: ' + r.missingProps.join(','));
        if (r.missingEvents.length) parts.push('缺事件注释: ' + r.missingEvents.join(','));
        if (r.ghostProps.length) parts.push('幽灵属性: ' + r.ghostProps.join(','));
        if (r.ghostEvents.length) parts.push('幽灵事件: ' + r.ghostEvents.join(','));
        if (!r.hasExample) parts.push('缺 @example');
        console.log('- ' + r.name + ' | ' + parts.join(' | '));
    }
}
