(function(root){"use strict";
const MAX_LABELS=200,MAX_QTY=99,MAX_FILE=5*1024*1024;
function codigo(value){const c=String(value||"").trim();if(!/^\d{1,32}$/.test(c))throw Error("Digite um código de barras numérico.");return c;}
function httpsImage(value){const s=String(value||"").trim();if(!s)return "";try{const u=new URL(s);if(u.protocol!=="https:"||u.username||u.password||s.length>4096)throw Error();return u.href}catch{throw Error("Use uma URL de imagem HTTPS válida.");}}
function rasterData(value){const s=String(value||"");if(s.length>Math.ceil(MAX_FILE*4/3)+100||!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s))throw Error("Formato de imagem não aceito.");return s;}
function fileAllowed(file){if(!file||!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type)||!Number.isFinite(file.size)||file.size<1||file.size>MAX_FILE)throw Error("Envie uma imagem PNG, JPEG, WebP ou GIF de até 5 MB.");return true;}
function formatValidityInput(value){
 const raw=String(value??"");if(!/^[\d/]*$/.test(raw))return raw;
 const digits=raw.replace(/\//g,"");if(digits.length>8)return raw;
 // Preserve an explicitly entered month/year, including the existing 12/2027 format.
 if(/^\d{2}\/\d{4}$/.test(raw)&&Number(raw.slice(0,2))>=1&&Number(raw.slice(0,2))<=12)return raw;
 if(digits.length>=5&&digits.length<=6&&Number(digits.slice(0,2))>=1&&Number(digits.slice(0,2))<=12&&Number(digits.slice(2,4))>12)return digits.slice(0,2)+"/"+digits.slice(2);
 if(/^\d{2}\/$/.test(raw)||/^\d{2}\/\d{2}\/$/.test(raw))return raw;
 return [digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join("/");
}
function normalizeValidity(value){
 let s=String(value??"").trim();if(!s)return "";
 if(/^\d{4}$|^\d{8}$/.test(s))s=formatValidityInput(s);
 const fail=()=>{throw Error("Validade inválida. Use DD/MM, DD/MM/AAAA ou MM/AAAA.");};
 let match=s.match(/^(\d{2})\/(\d{4})$/);
 if(match){if(Number(match[1])<1||Number(match[1])>12||Number(match[2])<1)fail();return s;}
 match=s.match(/^(\d{2})\/(\d{2})(?:\/(\d{4}))?$/);
 if(!match)fail();
 const day=Number(match[1]),month=Number(match[2]),year=match[3]===undefined?null:Number(match[3]);
 if(month<1||month>12||day<1||year===0)fail();
 const leap=year===null||(year%4===0&&(year%100!==0||year%400===0));
 const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(day>days[month-1])fail();return s;
}
function normalize(input,id){const nome=String(input.nome||"").trim(),lote=String(input.lote||"").trim(),validade=normalizeValidity(input.validade),qty=String(input.quantidade||"").trim();if(!nome||nome.length>120)throw Error("Digite o nome do produto (até 120 caracteres).");if(lote.length>40||validade.length>30)throw Error("Lote ou validade muito longos.");if(!/^\d{1,2}$/.test(qty)||Number(qty)<1||Number(qty)>MAX_QTY)throw Error("Use quantidade de 1 a 99.");const img=String(input.imagem||"");return {id,nome,lote,validade,quantidade:Number(qty),imagem:img.startsWith("data:")?rasterData(img):httpsImage(img),codigo:String(input.codigo||"").trim()};}
function counts(rows){const labels=rows.reduce((sum,p)=>sum+p.quantidade,0);return {products:rows.length,labels,sheets:Math.ceil(labels/2)}}
function upsert(rows,product){const next=rows.some(r=>r.id===product.id)?rows.map(r=>r.id===product.id?product:r):[...rows,product];if(counts(next).labels>MAX_LABELS)throw Error("Limite de 200 etiquetas por impressão.");return next;}
function remove(rows,id){return rows.filter(r=>r.id!==id)}
function sheets(rows){const expanded=rows.flatMap(r=>Array.from({length:r.quantidade},()=>r));const out=[];for(let i=0;i<expanded.length;i+=2)out.push(expanded.slice(i,i+2));return out;}
function safeCandidate(item){if(!item||typeof item!=="object")return null;try{const url=httpsImage(item.imagem||item.miniatura);if(!url)return null;let thumb=url;try{thumb=httpsImage(item.miniatura)||url}catch{}return {url,thumb,title:String(item.titulo||"Imagem do produto").slice(0,180),source:String(item.origem||"Fonte externa").slice(0,100)}}catch{return null}}
const api={MAX_LABELS,MAX_QTY,MAX_FILE,codigo,httpsImage,rasterData,fileAllowed,formatValidityInput,normalizeValidity,normalize,counts,upsert,remove,sheets,safeCandidate};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.Labels=api;
})(typeof window==="undefined"?globalThis:window);
