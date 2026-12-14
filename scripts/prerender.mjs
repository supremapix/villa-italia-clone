import fs from 'node:fs';
import path from 'node:path';
import {render,routes} from '../dist-ssr/entry-server.js';
const template=fs.readFileSync('dist/index.html','utf8');
for(const route of [...routes,'/404']){
 const {html,head}=render(route);
 const file=path.join('dist',route==='/'?'index.html':route.slice(1)+'.html');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,template.replace('<!--app-head-->',head).replace('<!--app-html-->',html));
}
// Paginas estaticas da rotina SEO em public/blog/<slug>/index.html entram no sitemap
const extra=[];
try{for(const d of fs.readdirSync('public/blog')){if(fs.existsSync(path.join('public/blog',d,'index.html'))){const r='/blog/'+d;if(!routes.includes(r))extra.push(r);}}}catch(e){}
const all=[...routes,...extra];
// REGRA OMAR 12/12/2026: pagina gerada IDENTICA a index. As paginas estaticas do
// blog recebem, a cada build, o MESMO header, footer, botoes flutuantes e CSS
// compilado da home (extraidos do HTML renderizado da rota '/'), com hero no
// padrao das paginas internas. Nunca publicar pagina simplificada/fora do padrao:
// conferir visualmente contra a home (desktop e mobile) antes de entregar.
const homeHtml=render('/').html;
const pick=(re)=>{const m=homeHtml.match(re);return m?m[0]:'';};
let header=pick(/<header class="villa-header">[\s\S]*?<\/header>/);
const footer=pick(/<footer class="villa-footer">[\s\S]*?<\/footer>/);
const floating=pick(/<div class="floating-actions">[\s\S]*$/).replace(/<\/div>\s*$/,'');
header=header.replace(/href="#/g,'href="/#');
const cssLink=(template.match(/<link[^>]+href="\/assets\/[^"]+\.css"[^>]*>/)||[''])[0];
const articleCss=`<style>.villa-article{background:#f8f5ee;color:#233d32;font-family:'Open Sans',Arial,sans-serif;line-height:1.75}.villa-article-hero{background:#243f36;color:#fff;padding:56px 20px 48px;text-align:center}.villa-article-hero p{margin:0 0 14px}.villa-article-hero a{color:#d6ae84;text-decoration:none;font-weight:600}.villa-article-hero h1{font-family:'Playfair Display',Georgia,serif;font-size:clamp(1.9rem,4.5vw,3rem);line-height:1.2;margin:0 auto;max-width:900px}.villa-article-body{max-width:900px;margin:0 auto;padding:36px 20px 56px;font-size:1.05rem}.villa-article-body h2{font-family:'Playfair Display',Georgia,serif;color:#243f36;line-height:1.25;margin:36px 0 12px}.villa-article-body h3{color:#294c3f;margin:24px 0 8px}.villa-article-body img.hero{width:100%;height:auto;border-radius:14px}.villa-article-body a{color:#294c3f}.villa-article-body .cta{color:#fff;text-decoration:none;margin:14px 0}.floating-share{display:none}</style>`;
const menuScript=`<script>document.querySelector('.villa-menu-toggle')?.addEventListener('click',function(){var n=document.querySelector('.villa-nav');var open=n.classList.toggle('is-open');this.setAttribute('aria-expanded',open);});</script>`;
for(const route of extra){
 const file=path.join('dist',route.slice(1),'index.html');
 if(!fs.existsSync(file))continue;
 let page=fs.readFileSync(file,'utf8');
 if(page.includes('villa-article'))continue;
 const main=(page.match(/<main>([\s\S]*?)<\/main>/)||[])[1]||'';
 const h1=(main.match(/<h1>([\s\S]*?)<\/h1>/)||[])[1]||'';
 const crumb=(main.match(/<p>(<a href="\/">[\s\S]*?)<\/p>/)||[])[1]||'<a href="/">Início</a> › <a href="/blog">Blog</a>';
 const body=main.replace(/<p><a href="\/">[\s\S]*?<\/p>/,'').replace(/<h1>[\s\S]*?<\/h1>/,'').replace(/class="cta"/g,'class="cta villa-button"');
 const head=page.slice(0,page.indexOf('</head>')).replace(/<style>[\s\S]*?<\/style>/,'')+cssLink+articleCss+'</head>';
 page=head+`<body><div class="min-h-screen villa-home">${header}<main id="main-content" class="villa-article"><section class="villa-article-hero"><p>${crumb}</p><h1>${h1}</h1></section><div class="villa-article-body">${body}</div></main>${footer}${floating}</div>${menuScript}</body></html>`;
 fs.writeFileSync(file,page);
}
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+all.map(route=>'<url><loc>https://www.pousadaviladitalia.com.br'+route+'</loc></url>').join('')+'</urlset>';
fs.writeFileSync('dist/sitemap.xml',xml);
fs.writeFileSync('dist/routes.json',JSON.stringify(all));
// RealFavicon (Omar 13/12/2026): gerar PNGs validos a partir dos icones oficiais ja no repo
for(const [src,dst] of [['dist/android-chrome-192x192.png','dist/web-app-manifest-192x192.png'],['dist/android-chrome-512x512.png','dist/web-app-manifest-512x512.png'],['dist/apple-touch-icon.png','dist/favicon-96x96.png']]){if(fs.existsSync(src))fs.copyFileSync(src,dst);}
console.log('Rendered '+routes.length+' indexable routes + '+extra.length+' static blog pages (padrao index aplicado) and a noindex 404.');
