'use strict';
// Render real repository logos and the canonical outlined wordmark at build time.
// The SVG rasterizer is used only in the disposable build stage. No runtime
// fetching, fonts, external image service, or new catalogue fields.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const [out, logos] = process.argv.slice(2);
if (!out || !logos) throw new Error('Usage: build-radio-social.cjs <brand-output> <logo-directory>');
const uri = file => 'data:' + (file.endsWith('.svg') ? 'image/svg+xml' : 'image/png') + ';base64,' + fs.readFileSync(file).toString('base64');
const wordmark = uri(path.join(out,'wordmark-dark.svg'));
const image = (src,x,y,w,h) => '<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet" xlink:href="'+src+'"/>';
const canvas = content => '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0B1F3B"/>'+content+'</svg>';
function render(file,content) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const data = execFileSync('rsvg-convert',['--format=png'],{input:canvas(content),maxBuffer:8*1024*1024});
  if (data.subarray(0,8).toString('hex') !== '89504e470d0a1a0a' ||
      data.readUInt32BE(16) !== 1200 || data.readUInt32BE(20) !== 630) throw new Error('Invalid social PNG: '+file);
  fs.writeFileSync(file,data);
}
render(path.join(out,'social-wordmark-1200x630.png'),image(wordmark,315,255,570,120));
render(path.join(out,'social-carnival-1200x630.png'),image(wordmark,315,255,570,120)+
  '<g opacity=".85" stroke-linecap="round" fill="none" stroke-width="12"><path d="M75 100q75 65 0 125t0 125" stroke="#dc3745"/><path d="M1125 100q-75 65 0 125t0 125" stroke="#e9b528"/><path d="M180 460q65 50 130 0t130 0" stroke="#2d9d65"/><path d="M790 460q65 50 130 0t130 0" stroke="#dc3745"/></g><g fill="#e9b528"><circle cx="185" cy="145" r="13"/><circle cx="1010" cy="460" r="10"/></g><g fill="#2d9d65"><circle cx="1020" cy="145" r="13"/><circle cx="220" cy="500" r="10"/></g><g fill="#dc3745"><circle cx="1050" cy="260" r="9"/><circle cx="150" cy="310" r="9"/></g>');
// Restrained seasonal accent, within the central square crop used by messengers.
render(path.join(out,'social-christmas-1200x630.png'),
  '<path fill="#82C9A0" d="M600 90 704 227H659L738 330H462L541 227H496Z"/><rect x="583" y="330" width="34" height="38" rx="4" fill="#82C9A0"/>'+
  image(wordmark,390,435,420,89));
for (const group of ['', 'themes']) {
  for (const name of fs.readdirSync(path.join(logos,group)).sort()) {
    if (!/^[a-zA-Z0-9_-]+\.(png|svg)$/.test(name)) continue;
    const dest = name.replace(/\.(png|svg)$/,'-$1.png');
    render(path.join(out,'social-stations',group,dest),
      '<rect x="440" y="80" width="320" height="320" rx="38" fill="#FFFFFF"/>'+
      image(uri(path.join(logos,group,name)),470,110,260,260)+image(wordmark,465,455,270,57));
  }
}
console.log('Generated RadioDirect social previews from local brand and station assets.');
