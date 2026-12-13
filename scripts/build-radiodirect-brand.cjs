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
