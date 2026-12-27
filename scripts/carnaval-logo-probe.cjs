'use strict';
const {chromium}=require('@playwright/test');
const {createHash}=require('node:crypto');
const sources={
 l11alaaf:'https://radiostations.nl/img/2026/09/l11-alaaf.jpg',
 vastelaovend:'https://radiostations.nl/img/2026/09/radio-vastelaovend.png',
 oilsjtmjoezik:'https://www.oilsjtmjoezik.be/img/oilsjtmjoezik/logo.png',
 enkaavee:'https://www-static.enkaavee.be/wp-content/uploads/2026/08/enkaavee-icon.png?media=1796470882',
 radiokamiel:'https://static2.mytuner.mobi/media/tvos_radios/M8CBGtJZQj.jpg',
 peejenland:'https://www.radiopeejenland.nl/wp-content/uploads/2023/02/SiteLogo-RadioPeejenland2023-V2.png',
 moesland:'https://deoptocht.nl/wp-content/uploads/2024/11/logo_deoptocht-150x114.webp'
};
async function main(){
 const b=await chromium.launch();
 try{
  for(const [id,url] of Object.entries(sources)){
   let page;
   try{
    const r=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:'follow',headers:{'User-Agent':'RadioDirect station logo verification'}});
    if(!r.ok||!r.url.startsWith('https://'))throw Error('HTTP '+r.status);
    const reader=r.body.getReader(), chunks=[];let size=0;
    for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1500000){await reader.cancel();throw Error('oversize');}chunks.push(value);}
    const bytes=Buffer.concat(chunks);
    let mime;
    if(bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a')mime='image/png';
    else if(bytes.subarray(0,3).toString('hex')==='ffd8ff')mime='image/jpeg';
    else if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')mime='image/webp';
    else throw Error('unsupported image');
    page=await b.newPage();
    const result=await page.evaluate(async ({base64,mime})=>{
     const image=new Image();image.src='data:'+mime+';base64,'+base64;await image.decode();
     if(!image.naturalWidth||!image.naturalHeight||Math.max(image.naturalWidth,image.naturalHeight)>4096)throw Error('invalid dimensions');
     const scale=Math.min(1,320/Math.max(image.naturalWidth,image.naturalHeight));
     const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
     canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/png').split(',')[1];
    },{base64:bytes.toString('base64'),mime});
    const png=Buffer.from(result,'base64');if(png.length>500000||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('invalid output');
    console.log('LOGO_INFO '+id+' '+png.readUInt32BE(16)+'x'+png.readUInt32BE(20)+' '+createHash('sha256').update(png).digest('hex')+' '+png.length);
    for(let i=0;i<result.length;i+=2000)console.log('LOGO_PART '+id+' '+(i/2000)+' '+result.slice(i,i+2000));
   }catch(e){console.log('LOGO_ERROR '+id+' '+e.message.slice(0,100));}finally{await page?.close();}
  }
 }finally{await b.close();}
}
main().catch(e=>{console.error(e.name);process.exitCode=1;});
