import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';
import { getPosts, listPostFiles } from '../src/lib/content.mjs';
import { isPostPublic } from '../src/lib/publication.mjs';
import matter from 'gray-matter';
import site from '../config/site.json' with { type: 'json' };
const root=path.resolve('dist');
// Links editoriais podem apontar temporariamente para artigos reagendados;
// eles não podem impedir a retirada imediata desses artigos do deploy.
const hiddenSlugs=new Set(listPostFiles('content/posts').map(file=>matter(fs.readFileSync(file,'utf8')).data).filter(p=>!isPostPublic(p)).map(p=>p.slug));
const expected=['index.html','blog/index.html','estudar/index.html','cursos/index.html','ferramentas/index.html','sobre/index.html','contato/index.html','privacidade/index.html','cookies/index.html','termos/index.html','admin/index.html','404.html','robots.txt','sitemap-index.xml','feed.xml','CNAME'];
const errors=[];for(const f of expected)if(!fs.existsSync(path.join(root,f)))errors.push(`Ausente: ${f}`);
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(path.join(dir,f.name)):[path.join(dir,f.name)]);
const webPath=file=>'/'+path.relative(root,file).split(path.sep).join('/');
const html=walk(root).filter(file=>{
 const f=webPath(file);
 return f.endsWith('.html')&&!['/agendar/','/exercicio/','/estudos/'].some(n=>f.includes(n))&&!/\/(agenda|agendar|rifa|whatsapp)\.html$/.test(f);
});
for(const file of html){const {document}=parseHTML(fs.readFileSync(file,'utf8'));if(!document.querySelector('title')?.textContent)errors.push(`Sem título: ${file}`);if(!document.querySelector('h1'))errors.push(`Sem h1: ${file}`);if(!document.querySelector('meta[name="robots"]'))errors.push(`Sem robots: ${file}`);if(!webPath(file).startsWith('/admin/')){if(!document.querySelector('meta[name="description"]')?.getAttribute('content'))errors.push(`Sem resumo: ${file}`);if(!document.querySelector('link[rel="canonical"]'))errors.push(`Sem canonical: ${file}`);}
 for(const el of document.querySelectorAll('a[href],img[src],script[src],link[href]')){const ref=el.getAttribute('href')||el.getAttribute('src');if(!ref.startsWith('/')||ref.startsWith('//'))continue;const clean=decodeURI(ref.split(/[?#]/)[0]);const dest=path.join(root,clean);if(!fs.existsSync(dest)||fs.statSync(dest).isDirectory()&&!fs.existsSync(path.join(dest,'index.html'))){ const hiddenArticle=clean.startsWith('/blog/') && clean.endsWith('/') && hiddenSlugs.has(clean.split('/')[2]); if(!hiddenArticle)errors.push(`Link ausente ${ref} em ${path.relative(root,file)}`); }}
 const schemas=[];
 for(const script of document.querySelectorAll('script[type="application/ld+json"]')){try{schemas.push(JSON.parse(script.textContent));}catch{errors.push(`JSON-LD inválido: ${file}`);}}
 if(/^blog\/[^/]+\/index\.html$/.test(path.relative(root,file).split(path.sep).join('/'))){
   if(!schemas.some(schema=>schema['@type']==='BlogPosting'))errors.push(`Artigo sem BlogPosting: ${file}`);
   if(!schemas.some(schema=>schema['@type']==='BreadcrumbList'&&schema.itemListElement?.length===3))errors.push(`Artigo sem BreadcrumbList: ${file}`);
   if(document.querySelector('meta[name="keywords"]'))errors.push(`Meta keywords obsoleta: ${file}`);
 }
 if(document.querySelector('script[src*="pagead2"]'))errors.push('Publicidade não deve ser ativada nesta entrega.');
}
const sitemapEntries=fs.readdirSync(root)
 .filter(name=>/^sitemap-\d+\.xml$/.test(name))
 .flatMap(name=>fs.readFileSync(path.join(root,name),'utf8').match(/<url>[\s\S]*?<\/url>/g)||[]);
for(const post of getPosts()){
 const lastmod=post.updated&&post.updated>=post.date?post.updated:post.date;
 const loc=site.url+'/blog/'+post.slug+'/';
 const entry=sitemapEntries.find(item=>item.includes('<loc>'+loc+'</loc>'));
 if(!entry||!entry.includes('<lastmod>'+lastmod+'</lastmod>'))errors.push('Sitemap sem atualização editorial: '+post.slug);
}
// A coleção ENEM 2026 deve estar publicada e descoberta pelo sitemap.
const enem=JSON.parse(fs.readFileSync('src/data/enem2026.json','utf8'));
for(const uri of ['/enem2026/',...enem.map(q=>'/enem2026/'+q.slug+'/')]){
  const filepath=path.join(root,uri.slice(1),'index.html');
  const canonical=site.url+uri;
  if(!fs.existsSync(filepath)){errors.push('Página ENEM ausente: '+uri);continue;}
  const {document}=parseHTML(fs.readFileSync(filepath,'utf8'));
  if(document.querySelector('link[rel="canonical"]')?.getAttribute('href')!==canonical)errors.push('Canonical ENEM incorreta: '+uri);
  if(!sitemapEntries.some(entry=>entry.includes('<loc>'+canonical+'</loc>')))errors.push('URL ENEM ausente do sitemap: '+uri);
}
const robots=fs.readFileSync(path.join(root,'robots.txt'),'utf8');
if(!robots.includes('Sitemap: '+site.url+'/sitemap-index.xml'))errors.push('Sitemap não referenciado no robots.txt');
if(!robots.includes('Disallow: /admin/'))errors.push('Admin não protegida contra rastreamento');
for(const [oldRoute,targetRoute] of [
  ['blog/matematica/equacao-de-1-grau','/blog/equacao-primeiro-grau/'],
  ['os-3-canais','/sobre/']
]){
  const filepath=path.join(root,oldRoute,'index.html');
  if(!fs.existsSync(filepath)){errors.push('Rota legada ausente: '+oldRoute);continue;}
  const {document}=parseHTML(fs.readFileSync(filepath,'utf8'));
  const target=site.url+targetRoute;
  if(document.querySelector('meta[http-equiv="refresh"]')?.getAttribute('content')!=='0; url='+target)errors.push('Redirecionamento antigo inválido: '+oldRoute);
  if(document.querySelector('link[rel="canonical"]')?.getAttribute('href')!==target)errors.push('Canonical antiga incorreta: '+oldRoute);
  if(sitemapEntries.some(entry=>entry.includes('<loc>'+site.url+'/'+oldRoute+'/</loc>')))errors.push('Rota legada não deve constar no sitemap: '+oldRoute);
}

for(const directory of ['src','content','supabase','membros','node_modules','.git'])if(fs.existsSync(path.join(root,directory)))errors.push(`Código interno no pacote público: ${directory}`);
if(errors.length){console.error([...new Set(errors)].join('\n'));process.exit(1);}console.log(`${html.length} páginas verificadas: títulos, links locais, metadados e separação do código interno.`);
