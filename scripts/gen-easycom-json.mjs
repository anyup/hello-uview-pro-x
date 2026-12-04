#!/usr/bin/env node
/**
 * easycom.json 生成脚本（加密组件属性提示）
 *
 * 数据来源：
 *   - 属性清单：组件 types.ts / types.uts 的 XxxProps
 *   - 属性描述：types 字段注释，缺失时回退 .uvue 的 @property
 *   - 默认值  ：.uvue 的 withDefaults 字面量
 *   - 枚举值  ：types 文件与 types/global 里的字符串字面量联合
 *   - 事件    ：.uvue 的 defineEmits
 *   - 组件描述：.uvue 的 @description + @slot
 *   - 示例/链接：.uvue 的 @example / @tutorial
 *
 * 用法：
 *   node scripts/gen-easycom-json.mjs --prefix https://x.uviewpro.cn --only ux-tag
 *   node scripts/gen-easycom-json.mjs --prefix https://x.uviewpro.cn --all --dry-run
 *   node scripts/gen-easycom-json.mjs --prefix https://x.uviewpro.cn --all --check
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, fallback = '') => {
    const i = args.indexOf('--' + name);
    return i === -1 ? fallback : args[i + 1];
};
const REPO = path.resolve(opt('repo', process.cwd()));
const PREFIX = opt('prefix', '').replace(/\/$/, '');
const ONLY = opt('only')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const ALL = args.includes('--all');
const DRY = args.includes('--dry-run');
const CHECK = args.includes('--check');

const GENERIC_DESC = {
    customStyle: '自定义根节点样式，对象形式',
    customClass: '自定义根节点样式类',
};

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const norm = (s) => s.replace(/-/g, '').toLowerCase();
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 仓库统一 CRLF，解析前先归一 */
const readText = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

/** 定位组件库、文档页与全局类型文件 */
function locate(repo) {
    const uni = path.join(repo, 'uni_modules');
    const libDir = fs
        .readdirSync(uni)
        .map((d) => path.join(uni, d))
        .find((d) => fs.existsSync(path.join(d, 'components')));
    if (!libDir) throw new Error('uni_modules 下未找到含 components 的库');
    const docDir = fs
        .readdirSync(repo)
        .map((d) => path.join(repo, d, 'docs', 'zh', 'components'))
        .find((d) => fs.existsSync(d));
    const slugs = new Set(
        docDir ? fs.readdirSync(docDir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')) : [],
    );
    const isUts = fs.existsSync(path.join(libDir, 'types', 'global.uts'));
    const globalFile = path.join(libDir, 'types', isUts ? 'global.uts' : 'global.ts');
    const typesExt = isUts ? '.uts' : '.ts';
    return { libDir, components: path.join(libDir, 'components'), slugs, globalFile, typesExt, isUts };
}

/** 解析字符串字面量联合 */
function parseAliases(src) {
    const map = new Map();
    for (const m of src.matchAll(/export type\s+(\w+)\s*=\s*([\s\S]*?);\s*(?:\n|$)/g)) {
        const body = m[2].trim();
        const parts = body.split('|').map((s) => s.trim());
        if (parts.every((p) => /^'[^']*'$/.test(p) || /^"[^"]*"$/.test(p))) {
            map.set(m[1], parts.map((p) => p.slice(1, -1)));
        }
    }
    return map;
}

/** 解析组件级 JSDoc 块 */
function readDoc(src) {
    const start = src.indexOf('/**', src.indexOf('<script'));
    if (start === -1) return { description: '', tutorial: '', example: '', slots: [], props: [], events: [] };
    const block = src.slice(start, src.indexOf('*/', start));
    const lines = block.split('\n').map((l) => l.replace(/^\s*\*?\s?/, '').replace(/\s*$/, ''));
    const tags = { description: [], example: [], slots: [], props: [], events: [], tutorial: '' };
    let current = null;
    for (const line of lines.slice(1)) {
        const m = line.match(/^@(\w+)\s*(.*)$/);
        if (m) {
            current = m[1];
            if (current === 'tutorial') tags.tutorial = m[2].trim();
            else if (current === 'description') tags.description.push(m[2]);
            else if (current === 'example') tags.example.push(m[2]);
            else if (current === 'slot') tags.slots.push(m[2]);
            else if (current === 'property') {
                const pm = m[2].match(/^\{([^}]+)\}\s+(\S+)\s*([\s\S]*)$/);
                if (pm) tags.props.push({ type: pm[1], name: pm[2], desc: flat(pm[3]) });
            } else if (current === 'event') {
                const em = m[2].match(/^\{([^}]+)\}\s+(\S+)\s*([\s\S]*)$/);
                if (em) tags.events.push({ name: em[2], desc: flat(em[3]) });
            }
        } else if (current === 'description' || current === 'example') {
            if (line.trim()) tags[current].push(line.trim());
        }
    }
    return {
        description: flat(tags.description.join(' ')),
        example: tags.example.join('\n').trim(),
        tutorial: tags.tutorial,
        slots: tags.slots,
        props: tags.props,
        events: tags.events,
    };
}

/** 解析 types 里的 XxxProps 字段（名字、类型、注释） */
function readProps(typesSrc) {
    const m = typesSrc.match(/export type\s+\w+Props\s*=\s*\{([\s\S]*?)\n\}\s*;?/);
    if (!m) return [];
    const lines = m[1].split('\n');
    const props = [];
    let comment = '';
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const open = line.match(/^\s*\/\*\*(.*)$/);
        if (open) {
            const parts = [];
            let rest = open[1];
            const pushPart = (text) => {
                const t = text.replace(/^\s*\*?\s?/, '').trim();
                if (!t) return;
                const tag = t.match(/^@description\s*(.*)$/);
                if (tag) {
                    if (tag[1].trim()) parts.push(tag[1].trim());
                    return;
                }
                if (/^@\w+/.test(t)) return;
                parts.push(t);
            };
            while (rest.indexOf('*/') === -1 && i + 1 < lines.length) {
                pushPart(rest);
                rest = lines[++i];
            }
            pushPart(rest.split('*/')[0]);
            comment = flat(parts.join(' '));
            continue;
        }
        const f = line.match(/^ {4}(\w+)\??:\s*(.*)$/);
        if (f) {
            let type = f[2];
            /** 兼容不写分号的字段：下一行已是新字段或注释时即结束，不跨字段拼接 */
            while (!/;\s*$/.test(type) && i + 1 < lines.length) {
                const next = lines[i + 1];
                if (/^ {4}\w+\??:/.test(next) || /^\s*\/\*/.test(next) || !next.trim()) break;
                type += ' ' + lines[++i].trim();
            }
            props.push({ name: f[1], type: flat(type.replace(/;\s*$/, '')), comment });
            comment = '';
        }
    }
    return props;
}

/** 收集文件内的 UPPER_CASE 字面量常量，用于解析默认值里的常量引用 */
function readConsts(src) {
    const map = new Map();
    for (const m of src.matchAll(/^const\s+([A-Z][A-Z0-9_]*)\s*=\s*('([^']*)'|"([^"]*)"|(-?\d+(?:\.\d+)?)|(true|false));/gm)) {
        const quoted = m[3] !== undefined ? "'" + m[3] + "'" : m[4] !== undefined ? "'" + m[4] + "'" : null;
        map.set(m[1], quoted || m[5] || m[6]);
    }
    return map;
}

/** 解析 withDefaults 的默认值（只认字面量，含字面量常量） */
function readDefaults(src) {
    const block = src.match(/withDefaults\([\s\S]*?\n\}\)/);
    const map = new Map();
    if (!block) return map;
    const consts = readConsts(src);
    /** 先剥离块注释，否则切片会把下一个 key 上方的注释吞进值里 */
    const body = block[0].replace(/\/\*[\s\S]*?\*\//g, '');
    const keyLines = [...body.matchAll(/^ {4}(\w+):/gm)].map((m) => ({ name: m[1], index: m.index, len: m[0].length }));
    for (let i = 0; i < keyLines.length; i++) {
        const start = keyLines[i].index + keyLines[i].len;
        const end = i + 1 < keyLines.length ? keyLines[i + 1].index : body.length;
        const raw = flat(body.slice(start, end)).replace(/,?\s*\}\)?;?$/, '').replace(/,$/, '');
        let lit = null;
        const str = raw.match(/^'([^']*)'$/) || raw.match(/^"([^"]*)"$/);
        const arr = raw.match(/=>\s*(\[[^\]]*\])$/);
        if (str) lit = "'" + str[1] + "'";
        else if (/^(true|false|\d+(?:\.\d+)?)$/.test(raw)) lit = raw;
        else if (/^\[\]$/.test(raw)) lit = '[]';
        else if (arr) lit = arr[1];
        else if (/^\{\}$/.test(raw)) lit = '{}';
        else if (/=>\s*\(\{\}\)/.test(raw) || /=>\s*\{\s*$/.test(raw)) lit = '{}';
        else if (/=>\s*\(\{[^}]*\}\)/.test(raw)) lit = '{}';
        else if (/^[A-Z][A-Z0-9_]*$/.test(raw) && consts.has(raw)) lit = consts.get(raw);
        map.set(keyLines[i].name, lit);
    }
    return map;
}

/** 解析 defineEmits 事件名 */
function readEmits(src) {
    const names = [];
    for (const m of src.matchAll(/\(e:\s*'([^']+)'/g)) if (!names.includes(m[1])) names.push(m[1]);
    return names;
}

/** 由别名或字面量联合得到 values */
function resolveValues(typeText, aliases) {
    const direct = typeText.split('|').map((s) => s.trim());
    if (direct.length && direct.every((p) => /^'[^']*'$/.test(p))) {
        return direct.map((p) => ({ name: p.slice(1, -1) }));
    }
    const alias = typeText.match(/^(\w+)$/);
    if (alias && aliases.has(alias[1])) return aliases.get(alias[1]).map((v) => ({ name: v }));
    const union = typeText.split('|').map((s) => s.trim());
    const lits = union.filter((p) => /^'[^']*'$/.test(p));
    if (lits.length && lits.length === union.filter((p) => !/^(null|undefined)$/.test(p)).length) {
        return lits.map((p) => ({ name: p.slice(1, -1) }));
    }
    return null;
}

/** 由组件名推断文档 slug（含子组件映射） */
const SLUG_ALIAS = {
    'ux-cell-group': 'cell',
    'ux-cell-item': 'cell',
    'ux-checkbox-group': 'checkbox',
    'ux-collapse-item': 'collapse',
    'ux-form-item': 'form',
    'ux-grid-item': 'grid',
    'ux-radio-group': 'radio',
    'ux-step': 'steps',
};

function resolveTutorial(name, rawTutorial, slugs) {
    const toSlug = (u) => u.replace(/^.*\/zh\/components\//, '').replace(/\.html$/, '');
    if (rawTutorial) {
        const slug = toSlug(rawTutorial);
        const url = /^https?:\/\//.test(rawTutorial) ? rawTutorial : PREFIX + rawTutorial;
        return slugs.has(slug) || !slugs.size ? url : null;
    }
    const candidate = SLUG_ALIAS[name] || name.replace(/^ux-/, '');
    if (slugs.has(candidate)) return `${PREFIX}/zh/components/${candidate}.html`;
    return null;
}

export function buildComponent({ name, ctx }) {
    const dir = path.join(ctx.components, name);
    const uvueFile = fs.readdirSync(dir).find((f) => f.endsWith('.uvue'));
    const src = readText(path.join(dir, uvueFile));
    const typesPath = path.join(dir, 'types' + ctx.typesExt);
    const typesSrc = fs.existsSync(typesPath) ? readText(typesPath) : '';

    const doc = readDoc(src);
    const props = readProps(typesSrc);
    const defaults = readDefaults(src);
    const emits = readEmits(src);
    const aliases = parseAliases(typesSrc + '\n' + (fs.existsSync(ctx.globalFile) ? readText(ctx.globalFile) : ''));

    const docPropMap = new Map(doc.props.map((p) => [norm(p.name), p]));
    const docEventMap = new Map(doc.events.map((e) => [norm(e.name), e]));
    const fixType = (t) => (ctx.isUts ? t.replace(/\bJsonObject\b/g, 'UTSJSONObject') : t);

    const attributes = [];
    const warnings = [];

    for (const p of props) {
        const docProp = docPropMap.get(norm(p.name));
        let desc = p.comment || (docProp ? docProp.desc : '') || GENERIC_DESC[p.name] || '';
        if (!desc) warnings.push(`${name}: 属性 ${p.name} 无描述`);
        const def = defaults.get(p.name);
        if (def !== null && def !== undefined) {
            /** 描述里已写过该默认值就不再追加，避免「（默认500），默认 500」这类重复 */
            const litText = def.replace(/^'|'$/g, '');
            const written = litText
                ? new RegExp('默认\\s*[（(]?' + escapeRe(litText)).test(desc)
                : /默认\s*['"]{2}/.test(desc);
            if (!written) desc = (desc ? desc + '，' : '') + '默认 ' + def;
        }
        const attr = { name: kebab(p.name), type: fixType(p.type), description: desc || '（待补充描述）' };
        const values = resolveValues(p.type, aliases);
        if (values) attr.values = values;
        attributes.push(attr);
    }

    for (const e of emits) {
        const docEvent = docEventMap.get(norm(e));
        const attr = { name: `[event]${e}`, type: '(event: UniEvent) => void' };
        if (docEvent && docEvent.desc) attr.description = docEvent.desc;
        else warnings.push(`${name}: 事件 ${e} 无描述`);
        attributes.push(attr);
    }

    let desc = doc.description || '';
    if (doc.slots.length) {
        const rows = doc.slots.map((s) => {
            const m = s.match(/^([A-Za-z][\w-]*)\s+([\s\S]*)$/);
            return m ? `| ${m[1]} | ${flat(m[2])} |` : `| default | ${flat(s)} |`;
        });
        desc = (desc ? desc + '\n\n' : '') + '**插槽**\n\n| 插槽 | 说明 |\n| --- | --- |\n' + rows.join('\n');
    }

    const json = {
        name,
        description: { kind: 'markdown', value: desc || name },
        attributes,
    };
    if (doc.example) json.example = doc.example;
    const tutorial = resolveTutorial(name, doc.tutorial, ctx.slugs);
    if (tutorial) json.tutorial = tutorial;

    return { json, warnings, file: path.join(dir, `${name}.easycom.json`), text: JSON.stringify(json, null, 2).split('\n').join('\r\n') + '\r\n' };
}

function main() {
    const ctx = locate(REPO);
    const names = ALL
        ? fs.readdirSync(ctx.components).filter((d) => fs.statSync(path.join(ctx.components, d)).isDirectory()).sort()
        : ONLY;
    if (!names.length) throw new Error('请传 --only 或 --all');

    let changed = 0;
    let drift = 0;
    const warnings = [];
    for (const name of names) {
        if (!fs.existsSync(path.join(ctx.components, name))) {
            console.log(`跳过 ${name}（目录不存在）`);
            continue;
        }
        const { text, file, warnings: w } = buildComponent({ name, ctx });
        warnings.push(...w);
        const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
        if (old === text) continue;
        if (CHECK) {
            drift++;
            console.log(`漂移 ${name}`);
            continue;
        }
        changed++;
        if (DRY) {
            console.log(`将写入 ${path.relative(REPO, file)}（${text.split('\n').length} 行）`);
        } else {
            fs.writeFileSync(file, text, 'utf8');
            console.log(`写入 ${path.relative(REPO, file)}`);
        }
    }
    console.log(`\n组件 ${names.length} 个：${CHECK ? `漂移 ${drift}` : `写入 ${changed}`}，警告 ${warnings.length}`);
    for (const w of warnings) console.log('- ' + w);
    if (CHECK && drift) process.exitCode = 1;
}

/** 供 verify 复用 */
export { locate };

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) main();
