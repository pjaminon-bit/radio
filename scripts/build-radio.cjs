'use strict';

// Assemble the original inline assets in their exact order. Keeping the shipped
// document self-contained preserves the CMS injection and PWA offline shell.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src', 'radio');
const output = path.join(root, 'radio.html');
const marker = /<!-- @radio:include ([a-z0-9/.-]+) -->/g;
const seen = new Set();

function listFragments(dir, prefix) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const relative = prefix + '/' + entry.name;
    if (entry.isDirectory()) return listFragments(path.join(dir, entry.name), relative);
    if (!entry.isFile() || !/\.(?:css|js)$/.test(entry.name)) {
      throw new Error('Unexpected radio source: ' + relative);
    }
    return [relative];
  });
}

function render() {
  const template = fs.readFileSync(path.join(source, 'template.html'), 'utf8');
  const html = template.replace(marker, (_, name) => {
    if (!/^(?:css\/[a-z0-9-]+\.css|js\/(?:core\/)?[a-z0-9-]+\.js)$/.test(name)) {
      throw new Error('Invalid radio include: ' + name);
    }
    if (seen.has(name)) throw new Error('Repeated radio include: ' + name);
    seen.add(name);
    return fs.readFileSync(path.join(source, name), 'utf8');
  });
  if (html.includes('@radio:include')) throw new Error('Unresolved radio include');
  for (const name of [
    ...listFragments(path.join(source, 'css'), 'css'),
    ...listFragments(path.join(source, 'js'), 'js')
  ]) {
    if (!seen.has(name)) throw new Error('Unreferenced radio source: ' + name);
  }
  // The core fragments form one classic script and must keep the original
  // shared lexical scope. Parse every assembled inline script, not fragments.
  let scriptCount = 0;
  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    new vm.Script(match[1], { filename: 'radio.html:inline-' + ++scriptCount + '.js' });
  }
  if (!scriptCount) throw new Error('No inline radio scripts found');
  return Buffer.from(html, 'utf8');
}

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
  throw new Error('Usage: node scripts/build-radio.cjs [--check]');
}
const generated = render();
if (args[0] === '--check') {
  if (!fs.existsSync(output) || !fs.readFileSync(output).equals(generated)) {
    console.error('radio.html differs from src/radio. Run npm run build:radio and commit the result.');
    process.exitCode = 1;
  } else {
    console.log('radio.html is byte-identical to assembled sources; inline JavaScript parses.');
  }
} else {
  fs.writeFileSync(output, generated);
  console.log('Generated radio.html (' + generated.length + ' bytes).');
}
