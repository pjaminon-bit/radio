'use strict';
// Reproducible RadioDirect assets; only Node built-ins, no remote fonts/assets.
// Source geometry: RadioDirect designhandbook v0.1, B03/B04/B08.
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const navy=[11,31,59], blue=[0,180,255];
const bars=[[2,14,4,12],[10,9,4,22],[18,4,4,32],[26,9,4,22],[34,14,4,12]];
const out=path.resolve(process.argv[2]||'assets/radio/radiodirect-v1');
fs.mkdirSync(out,{recursive:true});
const rects=bars.map(([x,y,w,h])=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2"/>').join('');
const svg=(body,viewBox='0 0 40 40')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'"><title>RadioDirect</title>'+body+'</svg>\n';
function write(name,data){fs.writeFileSync(path.join(out,name),data);}
write('mark.svg',svg('<g fill="#0069B5">'+rects+'</g>'));
write('mark-dark.svg',svg('<g fill="#00B4FF">'+rects+'</g>'));
write('mark-mono.svg',svg('<g fill="currentColor">'+rects+'</g>'));
write('favicon.svg',svg('<rect width="40" height="40" fill="#0B1F3B"/><g fill="#00B4FF" transform="translate(4 4) scale(.8)">'+rects+'</g>'));
// Fixed wordmark outlines: Inter Display ExtraBold 4.001 (9221beed3),
// Copyright 2016 The Inter Project Authors; SIL OFL 1.1.
// The two paths are logo artwork, not a distributed font. 27-unit em,
// baseline 29.3, tracking -0.6 units, origin x=44, same 40-unit mark grid.
// No font dependency, text element or external resource at runtime.
const radioOutline="M45.27 29.3H50.01V22.77H53.07L56.27 29.3H61.28L57.51 21.81C59.57 20.74 60.77 18.82 60.77 16.3C60.77 12.23 57.91 9.66 53.36 9.66H45.27ZM50.01 19.04V13.55H53.03C54.94 13.55 56.13 14.63 56.13 16.3C56.13 17.96 54.94 19.04 53.04 19.04ZM66.68 29.54C68.65 29.54 69.9 28.85 70.73 27.35H70.78V29.3H75.21V19.93C75.21 16.85 72.98 15.07 68.94 15.07C64.9 15.07 62.62 16.87 62.42 19.89H66.64C66.73 18.94 67.51 18.33 68.78 18.33C69.98 18.33 70.72 18.9 70.72 19.73V19.79C70.72 20.63 69.81 20.82 67.32 21.03C64.35 21.27 61.91 22.29 61.91 25.41C61.91 28.18 63.9 29.54 66.68 29.54ZM68.07 26.57C66.96 26.57 66.21 26.06 66.21 25.2C66.21 24.29 67.08 23.79 68.29 23.6C69.41 23.42 70.27 23.25 70.76 23.02V24.29C70.76 25.66 69.58 26.57 68.07 26.57ZM82.59 29.6C84.42 29.6 85.87 28.77 86.6 27.15H86.61V29.3H91.1V9.66H86.56V17.25H86.54C85.66 15.77 84.35 15.07 82.55 15.07C79.02 15.07 76.56 18.05 76.56 22.31C76.56 26.72 78.94 29.6 82.59 29.6ZM83.85 25.98C82.19 25.98 81.16 24.61 81.16 22.31C81.16 20.05 82.19 18.69 83.85 18.69C85.57 18.69 86.74 20.11 86.74 22.31C86.74 24.54 85.57 25.98 83.85 25.98ZM93.04 29.3H97.57V15.38H93.04ZM95.29 14.02C96.75 14.02 97.8 13.06 97.8 11.73C97.8 10.39 96.75 9.45 95.29 9.45C93.84 9.45 92.8 10.39 92.8 11.73C92.8 13.06 93.84 14.02 95.29 14.02ZM106.25 29.62C110.62 29.62 113.57 26.76 113.57 22.34C113.57 17.95 110.62 15.06 106.25 15.06C101.89 15.06 98.92 17.95 98.92 22.34C98.92 26.76 101.89 29.62 106.25 29.62ZM106.25 26C104.66 26 103.52 24.7 103.52 22.34C103.52 19.99 104.67 18.67 106.25 18.67C107.83 18.67 108.98 19.99 108.98 22.34C108.98 24.7 107.83 26 106.25 26Z";
const directOutline="M122.21 29.3C128.25 29.3 132.02 25.48 132.02 19.48C132.02 13.48 128.2 9.66 122.21 9.66H114.92V29.3ZM119.67 25.34V13.61H121.92C125.53 13.61 127.25 15.6 127.25 19.48C127.25 23.34 125.57 25.34 121.97 25.34ZM133.37 29.3H137.91V15.38H133.37ZM135.63 14.02C137.09 14.02 138.13 13.06 138.13 11.73C138.13 10.39 137.09 9.45 135.63 9.45C134.17 9.45 133.13 10.39 133.13 11.73C133.13 13.06 134.17 14.02 135.63 14.02ZM139.84 29.3H144.37V22.17C144.37 20.19 145.49 19.06 147.11 19.06C147.77 19.06 148.58 19.08 148.91 19.1V15.35C148.54 15.34 148.16 15.33 147.67 15.33C145.81 15.33 144.77 16.06 144.27 17.83H144.23V15.38H139.84ZM156.45 29.62C159.97 29.62 162.78 27.65 163.3 24.84H159.22C158.89 25.77 157.94 26.35 156.61 26.35C154.82 26.35 153.77 25.23 153.71 23.46H163.4V22.23C163.4 18.01 160.52 15.06 156.34 15.06C152.21 15.06 149.28 18.09 149.28 22.34C149.28 26.58 152.18 29.62 156.45 29.62ZM153.74 20.74C153.94 19.28 154.93 18.41 156.45 18.41C157.97 18.41 158.97 19.28 159.17 20.74ZM171.32 29.62C175.26 29.62 178.06 27.19 178.15 23.79H173.76C173.59 25.15 172.76 26.02 171.41 26.02C169.72 26.02 168.72 24.62 168.72 22.34C168.72 20.06 169.71 18.66 171.41 18.66C172.76 18.66 173.63 19.52 173.77 20.85H178.15C177.95 17.43 175.2 15.06 171.32 15.06C167.01 15.06 164.12 18.01 164.12 22.34C164.12 26.68 167.01 29.62 171.32 29.62ZM188.21 15.38H185.35V11.58H180.8V15.38H178.43V18.88H180.8V25.38C180.8 28.09 182.31 29.3 185.64 29.3H188.21V25.79H186.65C185.63 25.79 185.35 25.52 185.35 24.62V18.88H188.21Z";
function wordmark(ink,accent){
  return '<svg xmlns="http://www.w3.org/2000/svg" width="190" height="40" viewBox="0 0 190 40"><title>RadioDirect</title><g fill="'+accent+'">'+rects+'</g><path fill="'+ink+'" d="'+radioOutline+'"/><path fill="'+accent+'" d="'+directOutline+'"/></svg>\n';
}
write('wordmark-light.svg',wordmark('#0B1F3B','#0069B5'));
write('wordmark-dark.svg',wordmark('#F3F6FB','#00B4FF'));
function crc32(buf){
  let crc=0xffffffff;
  for(const byte of buf){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
function chunk(type,data){
  const name=Buffer.from(type), len=Buffer.alloc(4), crc=Buffer.alloc(4);
  len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));
  return Buffer.concat([len,name,data,crc]);
}
function roundedHit(x,y,[bx,by,w,h]){
  // Signed distance to the five rounded bars in the 40-unit master.
  const dx=Math.abs(x-bx-w/2)-(w/2-2),dy=Math.abs(y-by-h/2)-(h/2-2);
  return Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)<=2;
}
function png(width,height,extent){
  const stride=1+3*width, raw=Buffer.alloc(stride*height);
  const x0=(width-extent)/2, y0=(height-extent)/2, scale=40/extent;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let coverage=0;
    // Skip supersampling far from the centered mark.
    if(x>=x0-1&&x<=x0+extent&&y>=y0-1&&y<=y0+extent){
      for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){
        const px=(x+(sx+.5)/4-x0)*scale,py=(y+(sy+.5)/4-y0)*scale;
        if(bars.some(bar=>roundedHit(px,py,bar))) coverage++;
      }
    }
    const off=y*stride+1+3*x;
    for(let i=0;i<3;i++) raw[off+i]=Math.round(navy[i]+(blue[i]-navy[i])*coverage/16);
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
for(const size of [180,192,512,1024])write('icon-'+size+'.png',png(size,size,size*2/3));
for(const size of [192,512])write('maskable-'+size+'.png',png(size,size,size*2/3));
write('social-1200x630.png',png(1200,630,420));
const sizes=[16,32,48], icoHeader=Buffer.alloc(6+16*sizes.length);
icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(sizes.length,4);
let offset=icoHeader.length;
const images=sizes.map((size,i)=>{
  const data=png(size,size,size*.8),entry=6+i*16;
  icoHeader[entry]=icoHeader[entry+1]=size;icoHeader.writeUInt16LE(1,entry+4);
  icoHeader.writeUInt16LE(24,entry+6);icoHeader.writeUInt32LE(data.length,entry+8);icoHeader.writeUInt32LE(offset,entry+12);
  offset+=data.length;return data;
});
write('favicon.ico',Buffer.concat([icoHeader,...images]));
console.log('RadioDirect assets generated:',out);
