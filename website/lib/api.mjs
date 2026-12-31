/**
 * Reads the declarations the packages publish (dist/*.d.ts) into the tables of the API reference: the options of every
 * chart, and the functions and types of the feature modules. The comments in the declarations are the descriptions, so
 * the reference says what an editor says.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';
import { repoRoot } from './repo.mjs';

const dist = path.join(repoRoot, 'packages/axylo/dist');
/** Longer types than this are named, not spelled out, in a table. */
const INLINE = 90;

const modules = new Map();

/** The declarations, imports and re-exports of one .d.ts file. */
function load(file) {
  if (modules.has(file)) return modules.get(file);
  const source = fs.readFileSync(file, 'utf8');
  const { program } = parse(source, { sourceType: 'module', plugins: [['typescript', { dts: true }]] });
  const module = { file, source, locals: new Map(), imports: new Map(), exports: new Map(), stars: [] };
  modules.set(file, module);
  const target = from => from.startsWith('.') ? path.resolve(path.dirname(file), from.replace(/\.js$/, '.d.ts')) : null;
  const declare = (node, comments, exported) => {
    const add = (name, declaration) => {
      const known = module.locals.get(name);
      const entry = { name, module, node: declaration, doc: docOf(comments), overloads: [] };
      if (known) known.overloads.push(entry);
      else module.locals.set(name, entry);
      if (exported) module.exports.set(name, { name, file });
    };
    if (node.type === 'VariableDeclaration') for (const d of node.declarations) add(d.id.name, d);
    else if (node.id) add(node.id.name, node);
  };
  for (const node of program.body) {
    if (node.type === 'ImportDeclaration') {
      const from = target(node.source.value);
      if (from) for (const s of node.specifiers) if (s.type === 'ImportSpecifier') module.imports.set(s.local.name, { name: s.imported.name, file: from });
    } else if (node.type === 'ExportAllDeclaration') {
      const from = target(node.source.value);
      if (from) module.stars.push(from);
    } else if (node.type === 'ExportNamedDeclaration' && !node.declaration) {
      const from = node.source && target(node.source.value);
      for (const s of node.specifiers) {
        module.exports.set(s.exported.name, from ? { name: s.local.name, file: from } : module.imports.get(s.local.name) ?? { name: s.local.name, file });
      }
    } else if (node.type === 'ExportNamedDeclaration') declare(node.declaration, node.leadingComments, true);
    else declare(node, node.leadingComments, false);
  }
  return module;
}

/** The declaration a name leads to, through imports and re-exports, or null for a name of the platform. */
function resolve(name, module) {
  if (module.locals.has(name)) return module.locals.get(name);
  const at = module.imports.get(name) ?? module.exports.get(name);
  if (at && !(at.file === module.file && at.name === name)) return resolve(at.name, load(at.file));
  for (const star of module.stars) {
    const found = resolve(name, load(star));
    if (found) return found;
  }
  return null;
}

/** The text of the last JSDoc comment, as one line of Markdown. */
function docOf(comments) {
  const comment = comments?.findLast(c => c.type === 'CommentBlock' && c.value.startsWith('*'));
  if (!comment) return '';
  return comment.value.replace(/^\*/, '').split('\n').map(line => line.replace(/^\s*\* ?/, '').trim()).join(' ')
    .replace(/\{@link\s+([^}]+)\}/g, '`$1`').replace(/\s+/g, ' ').trim();
}

const keyOf = node => node.key.name ?? node.key.value;
const refName = node => {
  const id = node.typeName ?? node.expression;
  return id?.type === 'Identifier' ? id.name : null;
};
const typeArguments = node => (node.typeParameters ?? node.typeArguments)?.params ?? [];
const literalKeys = node => node.type === 'TSUnionType' ? node.types.flatMap(literalKeys) : node.type === 'TSLiteralType' ? [node.literal.value] : [];

/**
 * The properties of an object type, inherited ones last, or null when the type is not an object. A property of only some
 * members of a union has `variant: true`.
 */
function members(node, module) {
  switch (node.type) {
    case 'TSParenthesizedType': return members(node.typeAnnotation, module);
    case 'TSTypeOperator': return node.operator === 'readonly' ? null : null;
    case 'TSTypeLiteral': return ownMembers(node.members, module);
    case 'TSInterfaceDeclaration': {
      const own = ownMembers(node.body.body, module);
      return merge([own, ...(node.extends ?? []).map(parent => reference(parent, module) ?? [])]);
    }
    case 'TSTypeAliasDeclaration': return members(node.typeAnnotation, module);
    case 'TSIntersectionType': {
      const parts = node.types.map(type => members(type, module));
      return parts.some(Boolean) ? merge(parts.filter(Boolean)) : null;
    }
    case 'TSUnionType': {
      const parts = node.types.map(type => members(type, module));
      if (!parts.every(Boolean)) return null;
      const real = parts.map(part => part.filter(m => m.type !== 'never' && m.type !== 'undefined'));
      return merge(real).map(member => {
        const all = real.map(part => part.find(m => m.name === member.name));
        const types = [...new Set(all.filter(Boolean).map(m => m.type))];
        const variant = !all.every(Boolean);
        return { ...member, type: types.join(' | '), doc: all.find(m => m?.doc)?.doc ?? '', optional: variant || all.some(m => m.optional), variant: variant || all.some(m => m?.variant) };
      });
    }
    case 'TSTypeReference': case 'TSExpressionWithTypeArguments': case 'TSInterfaceHeritage': case 'TSClassImplements': return reference(node, module);
    default: return null;
  }
}

function reference(node, module) {
  const name = refName(node);
  const [first, second] = typeArguments(node);
  if (name === 'Pick' || name === 'Omit') {
    const keys = new Set(literalKeys(second));
    return members(first, module)?.filter(m => keys.has(m.name) === (name === 'Pick')) ?? null;
  }
  if (name === 'Readonly' || name === 'NoInfer') return members(first, module);
  if (name === 'Partial') return members(first, module)?.map(m => ({ ...m, optional: true })) ?? null;
  const found = name && resolve(name, module);
  return found ? members(found.node, found.module) : null;
}

function merge(parts) {
  const byName = new Map();
  for (const part of parts) for (const member of part) {
    const known = byName.get(member.name);
    if (!known) byName.set(member.name, member);
    else if (!known.doc && member.doc) byName.set(member.name, { ...known, doc: member.doc });
  }
  return [...byName.values()];
}

function ownMembers(nodes, module) {
  return nodes.filter(n => (n.type === 'TSPropertySignature' || n.type === 'TSMethodSignature') && !n.computed).map(node => {
    const method = node.type === 'TSMethodSignature';
    const annotation = node.typeAnnotation?.typeAnnotation;
    return {
      name: keyOf(node), optional: !!node.optional, doc: docOf(node.leadingComments), module, method,
      node: annotation, type: method ? signature(node, module) : print(annotation, module),
    };
  });
}

const text = (node, module) => module.source.slice(node.start, node.end).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();

function signature(node, module) {
  const parameters = (node.parameters ?? node.params).map(p => text(p, module)).join(', ');
  const result = (node.typeAnnotation ?? node.returnType)?.typeAnnotation;
  return `(${parameters})${result ? ` => ${print(result, module)}` : ''}`;
}

/** The type as a reader writes it: without `readonly`, and with short private aliases such as `Domain` spelled out. */
function print(node, module) {
  let out = text(node, module);
  visit(node, reference => {
    const name = refName(reference);
    if (!name || typeArguments(reference).length) return;
    const found = resolve(name, module);
    if (found?.node.type !== 'TSTypeAliasDeclaration' || found.node.typeParameters || members(found.node, found.module)) return;
    const alias = print(found.node.typeAnnotation, found.module);
    if (alias.length <= INLINE) out = out.replace(new RegExp(`\\b${name}\\b`, 'g'), () => alias);
  });
  return out.replace(/\breadonly /g, '').replace(/import\([^)]*\)\./g, '').replace(/'([^']*)'/g, '"$1"').replace(/; \}/g, ' }');
}

function visit(node, each) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const child of node) visit(child, each); return; }
  if (node.type === 'TSTypeReference') each(node);
  for (const [key, value] of Object.entries(node)) if (value && typeof value === 'object' && !/comments$/i.test(key) && key !== 'loc') visit(value, each);
}

/** Exported or not, the object types of Axylo a member refers to, which get a table of their own. */
function referred(member) {
  const found = [];
  if (member.node) visit(member.node, reference => {
    const name = refName(reference);
    const target = name && resolve(name, member.module);
    if (target && members(target.node, target.module)?.length) found.push(target);
  });
  return found;
}

/** One table row per property. The properties of an object written in place follow as `data.x`. */
function rows(list, prefix = '') {
  return list.flatMap(member => {
    const row = { name: prefix + member.name, type: member.type, optional: member.optional, variant: !!member.variant, method: member.method, doc: member.doc };
    const nested = member.node?.type === 'TSTypeLiteral' ? members(member.node, member.module) : null;
    if (!nested?.length) return [row];
    return [{ ...row, type: 'object' }, ...rows(nested, `${row.name}.`)];
  });
}

/** The table of a type, then those of the types it refers to, each once. */
function tables(entry, { skip = new Set() } = {}) {
  const out = [];
  const queue = [entry];
  const seen = new Set(skip);
  while (queue.length) {
    const next = queue.shift();
    if (seen.has(next.name)) continue;
    seen.add(next.name);
    const list = members(next.node, next.module);
    if (!list?.length) continue;
    out.push({ name: next.name, doc: next.doc, rows: rows(list) });
    const refer = each => { for (const m of each) { if (m.node?.type === 'TSTypeLiteral') refer(members(m.node, m.module)); queue.push(...referred(m)); } };
    refer(list);
  }
  return out;
}

const isFunction = node => node.type === 'TSDeclareFunction';
const file = specifier => path.join(dist, `${specifier.replace(/^axylo\/?/, '') || 'index'}.d.ts`);

/** What the calls of a chart accept: its functions with their descriptions, and its option tables. */
export function chartApi(name) {
  const module = load(file(`axylo/charts/${name}`));
  const functions = [...module.locals.values()].filter(e => isFunction(e.node) && module.exports.has(e.name) && e.node.params[0]?.name === 'element');
  if (!functions.length) throw new Error(`axylo/charts/${name} exports no chart function`);
  let options = refName(functions[0].node.params[1].typeAnnotation.typeAnnotation);
  // The root `line` reads more than the lean one: its table is that of the root.
  let owner = module;
  if (name === 'line') { options = 'EditorialLineOptions'; owner = load(file('axylo/charts/line-bridge')); }
  const root = load(file('axylo'));
  const described = functions.map(f => {
    const inRoot = root.locals.get(f.name);
    return { name: f.name, doc: inRoot?.doc || f.doc };
  });
  return { specifier: `axylo/charts/${name}`, functions: described, tables: tables(resolve(options, owner)) };
}

/** The public functions, constants and types of a module such as `axylo/stats`. */
export function moduleApi(specifier) {
  const module = load(file(specifier));
  const names = new Set(module.exports.keys());
  const collect = m => { for (const star of m.stars) { const s = load(star); for (const n of s.exports.keys()) names.add(n); collect(s); } };
  collect(module);
  const functions = [];
  const constants = [];
  const types = [];
  for (const name of names) {
    const entry = resolve(name, module);
    if (!entry) continue;
    const { node } = entry;
    if (isFunction(node)) {
      const all = [entry, ...entry.overloads];
      functions.push({ name, doc: all.find(e => e.doc)?.doc ?? '', signatures: all.map(e => `${name}${signature(e.node, e.module)}`) });
    } else if (node.type === 'VariableDeclarator') constants.push({ name, doc: entry.doc, type: print(node.id.typeAnnotation.typeAnnotation, entry.module) });
    else if (members(node, entry.module)?.length) types.push({ name, doc: entry.doc, rows: rows(members(node, entry.module)) });
    else if (node.type === 'TSTypeAliasDeclaration') constants.push({ name, doc: entry.doc, type: print(node.typeAnnotation, entry.module), alias: true });
  }
  return { specifier, functions, constants, types };
}

/** The table of one exported type of the package root, such as `MountOptions`. */
export function typeApi(name, specifier = 'axylo') {
  const entry = resolve(name, load(file(specifier)));
  if (!entry) throw new Error(`${specifier} exports no ${name}`);
  return { name, doc: entry.doc, rows: rows(members(entry.node, entry.module)) };
}
