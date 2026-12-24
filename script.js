"use strict";
const $=id=>document.getElementById(id);
const C=Labels, campo=$("codigoBarras"), form=$("produtoForm");
let produtos=[],editId=null,editImage="",nextId=1,searchId=0,selectionId=0,abort=null,selectedCode="",selectedUrl="",busy=false,addingVersion=0;
const status=(id,text,kind="")=>{$(id).textContent=text;$(id).className="status "+kind;if(id==="statusBusca"){$("statusGaleria").textContent=text;$("statusGaleria").className="status "+kind;}};
function msg(t,k=""){status("statusForm",t,k)}
const dialog=$("galeriaImagens"),internalCode=$("codigoGaleria");
function clearResults(){ $("resultadosImagens").replaceChildren();$("abrirGaleria").hidden=true; }
function clearGallery(){clearResults();$("previaImagem").hidden=true;$("imagemEncontrada").removeAttribute("src");}
function stopSearch(){searchId++;selectionId++;if(abort){abort.abort();abort=null}$("buscar").disabled=false;$("buscarGaleria").disabled=false;}
function closeGallery(){selectionId++;if(abort){stopSearch();clearResults();status("statusBusca","Pesquisa cancelada.");}if(dialog.open)dialog.close();}
function showGallery(code){internalCode.value=code;if(!dialog.open)dialog.showModal();}
function openSearch(){showGallery(campo.value.trim());if(!campo.value.trim()){status("statusBusca","Leia ou digite o código de barras.");internalCode.focus();return;}return buscarImagens();}
$("fecharGaleria").addEventListener("click",closeGallery);
dialog.addEventListener("cancel",e=>{e.preventDefault();closeGallery();});
$("abrirGaleria").addEventListener("click",()=>{showGallery(campo.value.trim());});
function changeCode(){invalidateSearch();editImage="";$("imagem").value="";$("urlImagem").value="";status("statusBusca","Pressione Enter ou Buscar para pesquisar.");}
function searchInside(){const code=internalCode.value.trim();try{C.codigo(code)}catch(e){status("statusBusca",e.message,"error");return;}if(campo.value.trim()!==code){campo.value=code;addingVersion++;changeCode();}return buscarImagens();}
$("buscarGaleria").addEventListener("click",searchInside);
internalCode.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchInside();}});
internalCode.addEventListener("input",()=>{stopSearch();clearResults();status("statusBusca","Pressione Enter ou Buscar imagens.");});
function invalidateSearch(clearUrl=true){stopSearch();clearGallery();if(clearUrl&&selectedUrl&&$("urlImagem").value===selectedUrl)$("urlImagem").value="";selectedCode="";selectedUrl="";}
function imageOK(url,timeout=6000){return new Promise(resolve=>{if(!url){resolve(true);return}const img=new Image();let done=false;const finish=x=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(x)};const timer=setTimeout(()=>finish(false),timeout);img.referrerPolicy="no-referrer";img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=url;});}
campo.addEventListener("input",()=>{closeGallery();changeCode();});
campo.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();openSearch();}});
$("buscar").addEventListener("click",openSearch);
async function buscarImagens(){
 let code;try{code=C.codigo(campo.value)}catch(e){invalidateSearch();status("statusBusca",e.message,"error");return}
 stopSearch();clearResults();showGallery(code);const token=searchId,controller=new AbortController();abort=controller;$("buscar").disabled=true;$("buscarGaleria").disabled=true;
 const timeout=setTimeout(()=>controller.abort(),12000);
 status("statusBusca","Pesquisando imagens para "+code+"…");
 try{
  const res=await fetch("/api/busca-imagens?codigo="+encodeURIComponent(code),{signal:controller.signal,headers:{"Accept":"application/json"}});
  if(!res.ok)throw Error("Busca indisponível. Use arquivo ou URL manualmente.");
  const data=await res.json();
  if(token!==searchId||campo.value.trim()!==code||internalCode.value.trim()!==code||!dialog.open)return;
  const images=(Array.isArray(data.imagens)?data.imagens:[]).slice(0,24).map(C.safeCandidate).filter(Boolean);
  if(!images.length){status("statusBusca","Nenhuma imagem válida encontrada. Use arquivo ou URL manualmente.");return}
  status("statusBusca",images.length+" imagens encontradas. Confira a correta.");
  renderGallery(images,code,token);
 }catch(e){if(token===searchId){status("statusBusca",controller.signal.aborted?"Busca demorou demais. Tente novamente.":"Não foi possível buscar imagens. Use arquivo ou URL manualmente.","error");}}
 finally{clearTimeout(timeout);if(token===searchId){abort=null;$("buscar").disabled=false;$("buscarGaleria").disabled=false}}
}
function renderGallery(images,code,token){
 const container=$("resultadosImagens");container.replaceChildren();
 for(const item of images){
  const article=document.createElement("article");article.className="imagem-resultado";
  const img=document.createElement("img");img.alt=item.title;img.loading="lazy";img.referrerPolicy="no-referrer";img.src=item.thumb;
  img.onerror=()=>{img.hidden=true;if(token!==searchId||!dialog.open)return;if(container.querySelectorAll("img:not([hidden])").length===0)status("statusBusca","Miniaturas indisponíveis; tente uma imagem manual.");};
  const p=document.createElement("p");p.textContent=item.title;const small=document.createElement("small");small.textContent=item.source;
  const btn=document.createElement("button");btn.type="button";btn.textContent="Selecionar";btn.className="secondary";
  btn.addEventListener("click",async()=>{const chosen=++selectionId;btn.disabled=true;btn.textContent="Verificando…";const ok=await imageOK(item.url);if(token!==searchId||chosen!==selectionId||campo.value.trim()!==code||internalCode.value.trim()!==code||!dialog.open){btn.disabled=false;btn.textContent="Selecionar";return;}
   if(!ok){btn.disabled=false;btn.textContent="Selecionar";status("statusBusca","Imagem indisponível. Tente outra.","error");return}
   addingVersion++;selectedCode=code;selectedUrl=item.url;editImage=""; $("urlImagem").value=item.url;$("imagem").value="";$("imagemEncontrada").src=item.url;$("previaImagem").hidden=false;btn.disabled=false;btn.textContent="Selecionar";closeGallery();status("statusBusca","Imagem selecionada.","success");
  });img.addEventListener("click",()=>{if(!btn.disabled)btn.click();});article.append(img,p,small,btn);container.append(article);
 }
 $("abrirGaleria").hidden=!container.children.length;
}
$("trocarImagem").addEventListener("click",()=>{if($("resultadosImagens").children.length){showGallery(campo.value.trim());}else{openSearch();}});
$("removerImagem").addEventListener("click",()=>{addingVersion++;selectionId++;editImage="";selectedUrl="";selectedCode="";$("imagem").value="";$("urlImagem").value="";$("previaImagem").hidden=true;$("imagemEncontrada").removeAttribute("src");});
$("imagem").addEventListener("change",()=>{addingVersion++;selectionId++;if($("imagem").files[0]){$("urlImagem").value="";editImage="";selectedUrl="";selectedCode="";$("previaImagem").hidden=true;}});
$("urlImagem").addEventListener("input",()=>{addingVersion++;selectionId++;if($("urlImagem").value.trim())$("imagem").value="";if($("urlImagem").value!==selectedUrl){selectedUrl="";selectedCode="";$("previaImagem").hidden=true;editImage="";}});
const validityField=$("validade");
validityField.addEventListener("input",()=>{
 const oldValue=validityField.value, formatted=C.formatValidityInput(oldValue);
 if(oldValue===formatted)return;
 const caret=validityField.selectionStart;
 validityField.value=formatted;
 if(typeof caret==="number"&&typeof validityField.setSelectionRange==="function"){
  const before=oldValue.slice(0,caret).replace(/\D/g,"").length;
  let position=0,seen=0;
  while(position<formatted.length&&seen<before){if(/\d/.test(formatted[position]))seen++;position++;}
  if(caret===oldValue.length)position=formatted.length;
  validityField.setSelectionRange(position,position);
 }
});
for(const id of ["nome","lote","validade","quantidade","codigoBarras"])$(id).addEventListener("input",()=>{addingVersion++});
function readFile(file){C.fileAllowed(file);return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{try{resolve(C.rasterData(reader.result))}catch(e){reject(e)}};reader.onerror=()=>reject(Error("Não foi possível abrir a imagem."));reader.readAsDataURL(file);});}
function resetForm(){addingVersion++;closeGallery();invalidateSearch(false);form.reset();campo.value="";$("quantidade").value="1";editId=null;editImage="";$("form-title").textContent="Nova etiqueta";$("adicionar").textContent="Adicionar produto";$("cancelar").hidden=true;status("statusBusca","Aguardando leitura do código de barras.");}
form.addEventListener("submit",async(e)=>{
 e.preventDefault();if(busy)return;busy=true;$("adicionar").disabled=true;const version=addingVersion;
 try{
  const input={nome:$("nome").value,lote:$("lote").value,validade:$("validade").value,quantidade:$("quantidade").value,codigo:campo.value};
  const file=$("imagem").files[0]; const url=$("urlImagem").value;
  const img=file?await readFile(file):url?C.httpsImage(url):editImage;
  const product=C.normalize({...input,imagem:img},editId??String(nextId));
  if(img&&!await imageOK(img))throw Error("A imagem não carregou. Escolha outra ou deixe sem imagem.");
  if(version!==addingVersion)throw Error("Os dados mudaram. Confira e adicione novamente.");
  produtos=C.upsert(produtos,product);if(editId===null)nextId++;resetForm();render();msg("Produto salvo na fila.","success");campo.focus();
 }catch(e){msg(e.message||"Não foi possível adicionar.","error");}
 finally{busy=false;$("adicionar").disabled=false;}
});
$("cancelar").addEventListener("click",()=>{resetForm();msg("Edição cancelada.");});
function edit(p){if(busy)return;resetForm();editId=p.id;editImage=p.imagem;campo.value=p.codigo;for(const k of ["nome","lote","validade","quantidade"])$(k).value=p[k];if(p.imagem&&!p.imagem.startsWith("data:"))$("urlImagem").value=p.imagem;if(p.imagem){$("imagemEncontrada").src=p.imagem;$("previaImagem").hidden=false;}$("form-title").textContent="Editar etiqueta";$("adicionar").textContent="Salvar edição";$("cancelar").hidden=false;msg("Altere os campos e salve.");$("nome").focus();}
function adjust(p,delta){if(busy)return;try{const q=p.quantidade+delta;if(q<1||q>C.MAX_QTY)return;produtos=C.upsert(produtos,{...p,quantidade:q});if(editId===p.id){$("quantidade").value=String(q);}render();msg("Quantidade atualizada.","success");}catch(e){msg(e.message,"error");}}
function remove(p){if(busy)return;if(editId===p.id)resetForm();produtos=C.remove(produtos,p.id);render();msg("Produto removido da fila.");}
$("limparTudo").addEventListener("click",()=>{if(busy||!produtos.length||!confirm("Remover todos os produtos da fila de impressão?"))return;produtos=[];resetForm();render();msg("Fila limpa.");});
function elem(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;}
function label(p){const root=elem("div","etiqueta"),name=elem("div","nome",p.nome),wrap=elem("div","imagem-area"),footer=elem("div","rodape");
 if(p.imagem){const img=elem("img");img.alt="";img.referrerPolicy="no-referrer";img.src=p.imagem;img.onerror=()=>{img.hidden=true;};wrap.append(img);}
 footer.append(elem("div","","Lote: "+(p.lote||"—")),elem("div","","Val: "+(p.validade||"—")));root.append(name,wrap,footer);return root;}
function render(){
 const s=C.counts(produtos);$("contador").textContent=String(s.products);$("totalEtiquetas").textContent=String(s.labels);$("totalFolhas").textContent=String(s.sheets);$("vazio").hidden=s.labels>0;$("listaVazia").hidden=s.products>0;$("imprimir").disabled=!s.labels;$("limparTudo").disabled=!s.products;
 const list=$("listaProdutos");list.replaceChildren();
 for(const p of produtos){const row=elem("div","queue-item");const name=elem("strong","",p.nome+" × "+p.quantidade);const sub=elem("div","queue-text","Lote: "+(p.lote||"—")+" · Val: "+(p.validade||"—"));const actions=elem("div","queue-actions");for(const [title,fn] of [["Editar",()=>edit(p)],["Remover",()=>remove(p)]]){const b=elem("button","secondary",title);b.type="button";b.addEventListener("click",fn);actions.append(b)}for(const [title,delta] of [["−",-1],["+",1]]){const b=elem("button","secondary",title);b.type="button";b.setAttribute("aria-label",(delta<0?"Diminuir":"Aumentar")+" quantidade de "+p.nome);b.disabled=delta<0?p.quantidade<=1:p.quantidade>=C.MAX_QTY||s.labels>=C.MAX_LABELS;b.addEventListener("click",()=>adjust(p,delta));actions.append(b);}row.append(name,sub,actions);list.append(row);}
 const area=$("area-impressao");area.replaceChildren();for(const page of C.sheets(produtos)){const sheet=elem("div","folha");page.forEach(p=>sheet.append(label(p)));area.append(sheet);}
}
$("imprimir").addEventListener("click",async()=>{if(!produtos.length||busy)return;busy=true;$("imprimir").disabled=true;status("statusImpressao","Conferindo as imagens…");
 try{
 const images=[...new Set(produtos.map(p=>p.imagem).filter(Boolean))];let failed=0;
 for(let i=0;i<images.length;i+=6){const checks=await Promise.all(images.slice(i,i+6).map(url=>imageOK(url,3000)));failed+=checks.filter(x=>!x).length;}
 if(failed&&!confirm(failed+" imagem(ns) não carregaram. Deseja imprimir mesmo assim?")){status("statusImpressao","Impressão cancelada. Edite o produto para trocar a imagem.");return}
 status("statusImpressao","Abrindo a impressão.");window.print();
 }finally{busy=false;$("imprimir").disabled=!produtos.length;}
});
render();
