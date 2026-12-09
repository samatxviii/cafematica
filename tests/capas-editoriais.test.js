import {describe,it,expect} from 'vitest';
import fs from 'node:fs';
import {inflateSync} from 'node:zlib';
import {getPosts} from '../src/lib/content.mjs';
import {safeCoverPath} from '../src/lib/cover.mjs';
const posts=getPosts();
describe('Capas editoriais do acervo',()=>{
 it('possui capas válidas e textos alternativos nos artigos com capas novas',()=>{
  const newPosts=posts.filter(p=>p.cover?.startsWith('/imagens/blog/capa-'));
  for(const p of newPosts){
   expect(p.coverAlt?.trim()).toBeTruthy();
   expect(safeCoverPath(p.cover)).toBe(p.cover);
   const bytes=fs.readFileSync('public'+p.cover);
   expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
   expect(bytes.readUInt32BE(16)).toBe(1600);
   expect(bytes.readUInt32BE(20)).toBe(1000);
   expect(bytes.length).toBeLessThan(100000);
   let at=8;const chunks=[];
   while(at+12<=bytes.length){const n=bytes.readUInt32BE(at);const tag=bytes.toString('ascii',at+4,at+8);if(tag==='IDAT')chunks.push(bytes.subarray(at+8,at+8+n));at+=12+n;}
   expect(inflateSync(Buffer.concat(chunks)).length).toBe(1601000);
  }
 });
});
