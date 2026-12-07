#!/usr/bin/env node
/**
 * easycom.json 校验脚本（加密组件属性提示）
 *
 * 校验口径（独立于生成器，直接从 types / .uvue 取权威清单）：
 *   R1 文件存在、JSON 合法、顶层字段完整
 *   R2 name 与目录名一致
 *   R3 属性名为 kebab-case、唯一；事件为 [event]xxx 且统一置尾
 *   R4 覆盖完整：types 的 Props 字段与 defineEmits 事件均已收录
 *   R5 无幽灵条目：attributes 里不得有 Props/emits 之外的名字
 *   R6 描述无占位符；tutorial 必须是当前仓域的绝对地址且文档页存在
 *   R7 文件编码约定：CRLF + 末尾换行
 *
 * 用法：
 *   node scripts/verify-easycom-json.mjs --prefix https://x.uviewpro.cn --only ux-tag,ux-text
 *   node scripts/verify-easycom-json.mjs --prefix https://x.uviewpro.cn --all
 */
import fs from 'node:fs';
import path from 'node:path';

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

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const norm = (s) => s.replace(/-/g, '').toLowerCase();
const readText = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const PLACEHOLDER = ['（待补充描述）', 'TODO', 'undefined'];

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
    return { components: path.join(libDir, 'components'), slugs, typesExt: isUts ? '.uts' : '.ts' };
}

/** 从权威源取期望清单 */
function expected(dir, typesExt) {
    const uvueFile = fs.readdirSync(dir).find((f) => f.endsWith('.uvue'));
    const src = readText(path.join(dir, uvueFile));
    const typesPath = path.join(dir, 'types' + typesExt);
    const typesSrc = fs.existsSync(typesPath) ? readText(typesPath) : '';
    const block = typesSrc.match(/export type\s+\w+Props\s*=\s*\{([\s\S]*?)\n\}\s*;?/);
    const props = block ? [...block[1].matchAll(/^ {4}(\w+)\??:/gm)].map((m) => m[1]) : [];
    const emits = [...src.matchAll(/\(e:\s*'([^']+)'/g)].map((m) => m[1]);
    return { props, emits };
}

function verify(name, dir, ctx) {
    const errors = [];
    const file = path.join(dir, `${name}.easycom.json`);
    if (!fs.existsSync(file)) return [`缺少 ${name}.easycom.json`];
    const raw = fs.readFileSync(file, 'utf8');

    let json;
    try {
        json = JSON.parse(raw);
    } catch (e) {
        return [`JSON 解析失败：${e.message}`];
    }

    if (json.name !== name) errors.push(`name「${json.name}」与目录名不一致`);
    if (!json.description || json.description.kind !== 'markdown' || !String(json.description.value || '').trim())
        errors.push('description 缺失或非 markdown');
    if (!Array.isArray(json.attributes) || !json.attributes.length) errors.push('attributes 缺失或为空');

    const attrs = Array.isArray(json.attributes) ? json.attributes : [];
    const seen = new Set();
    let eventStarted = false;
    const attrNames = [];
    const eventNames = [];

    for (const a of attrs) {
        const n = String(a.name || '');
        if (!n) {
            errors.push('存在无名 attribute');
            continue;
        }
        if (seen.has(n)) errors.push(`attribute「${n}」重复`);
        seen.add(n);
        if (!String(a.type || '').trim()) errors.push(`attribute「${n}」缺 type`);
        const desc = String(a.description || '').trim();
        if (!desc) errors.push(`attribute「${n}」缺 description`);
        else if (PLACEHOLDER.some((p) => desc.includes(p))) errors.push(`attribute「${n}」描述含占位符：${desc}`);
        if (a.values !== undefined) {
            if (!Array.isArray(a.values) || !a.values.length) errors.push(`attribute「${n}」values 为空`);
            else {
                const vs = a.values.map((v) => String(v.name || ''));
                if (vs.some((v) => !v)) errors.push(`attribute「${n}」values 存在空值`);
                if (new Set(vs).size !== vs.length) errors.push(`attribute「${n}」values 重复`);
            }
        }
        if (n.startsWith('[event]')) {
            eventStarted = true;
            const e = n.slice('[event]'.length);
            /** 事件名沿用库既有口径：字母开头，允许 camelCase 或 kebab（如 getMore、content-click）；v-model 事件固定为 update:xxx */
            if (!/^[a-zA-Z][a-zA-Z0-9-]*(?::[A-Za-z][A-Za-z0-9]*)?$/.test(e))
                errors.push(`事件名「${n}」不合法（字母开头，可含数字与连字符；v-model 事件为 update:xxx）`);
            eventNames.push(e);
        } else {
            if (eventStarted) errors.push(`属性「${n}」排在事件之后`);
            if (n !== n.toLowerCase()) errors.push(`属性名「${n}」不是 kebab-case`);
            attrNames.push(n);
        }
    }

    const exp = expected(dir, ctx.typesExt);
    const expProps = exp.props.map(kebab);
    const attrSet = new Set(attrNames.map(norm));
    for (const p of expProps) if (!attrSet.has(norm(p))) errors.push(`缺属性「${p}」`);
    const known = new Set(expProps.map(norm));
    for (const n of attrNames) if (!known.has(norm(n))) errors.push(`幽灵属性「${n}」（types 中不存在）`);
    for (const e of exp.emits) if (!eventNames.includes(e)) errors.push(`缺事件「${e}」`);
    for (const e of eventNames) if (!exp.emits.includes(e)) errors.push(`幽灵事件「${e}」（defineEmits 中不存在）`);

    if (json.tutorial) {
        if (!/^https:\/\//.test(json.tutorial)) errors.push(`tutorial 非绝对地址：${json.tutorial}`);
        if (PREFIX && !json.tutorial.startsWith(PREFIX + '/')) errors.push(`tutorial 域名与当前仓不一致：${json.tutorial}`);
        const slug = json.tutorial.replace(/^.*\/zh\/components\//, '').replace(/\.html$/, '');
        if (ctx.slugs.size && !ctx.slugs.has(slug)) errors.push(`tutorial 指向不存在的文档页：${slug}`);
    }
    if (json.example !== undefined && !String(json.example).trim()) errors.push('example 为空');

    if (!raw.includes('\r\n')) errors.push('换行不是 CRLF');
    else if (raw.replace(/\r\n/g, '').includes('\n')) errors.push('存在裸 LF');
    if (!raw.endsWith('\r\n')) errors.push('缺末尾换行');

    return errors;
}

function main() {
    const ctx = locate(REPO);
    const names = ALL
        ? fs
              .readdirSync(ctx.components)
              .filter((d) => fs.statSync(path.join(ctx.components, d)).isDirectory())
              .sort()
        : ONLY;
    if (!names.length) throw new Error('请传 --only 或 --all');

    let bad = 0;
    for (const name of names) {
        const dir = path.join(ctx.components, name);
        if (!fs.existsSync(dir)) {
            console.log(`跳过 ${name}（目录不存在）`);
            continue;
        }
        const errors = verify(name, dir, ctx);
        if (errors.length) {
            bad++;
            console.log(`FAIL ${name}`);
            for (const e of errors) console.log('  - ' + e);
        } else {
            const json = JSON.parse(fs.readFileSync(path.join(dir, `${name}.easycom.json`), 'utf8'));
            console.log(`OK   ${name}（${json.attributes.length} attrs）`);
        }
    }
    console.log(`\n组件 ${names.length} 个：通过 ${names.length - bad}，失败 ${bad}`);
    if (bad) process.exitCode = 1;
}

main();
