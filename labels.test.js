const {test}=require("node:test");const a=require("node:assert/strict");const C=require("./labels-core");
const base={nome:"Produto",lote:"A",validade:"12/2027",quantidade:"1",imagem:""};
const p=(x={},id="1")=>C.normalize({...base,...x},id);
test("quantidade 1, duas e três etiquetas, duas por A4",()=>{for(let q=1;q<=99;q++){const rows=[p({quantidade:String(q)})];a.equal(C.counts(rows).sheets,Math.ceil(q/2));a.equal(C.sheets(rows).flat().length,q);a.ok(C.sheets(rows).every(s=>s.length<=2));}});
test("mistura de produtos preserva ordem",()=>{const rows=[p({nome:"A",quantidade:"3"}),p({nome:"B",quantidade:"2"},"2")];a.deepEqual(C.sheets(rows).map(s=>s.map(r=>r.nome)),[["A","A"],["A","B"],["B"]]);});
test("editar e remover sem duplicar fila",()=>{let rows=C.upsert([],p());rows=C.upsert(rows,p({nome:"Editado",quantidade:"3"}));a.equal(rows.length,1);a.equal(C.counts(rows).labels,3);a.equal(rows[0].nome,"Editado");a.equal(C.remove(rows,"1").length,0);});
test("limite 200 etiquetas",()=>{let rows=[p({quantidade:"99"}),p({quantidade:"99"},"2")];a.throws(()=>C.upsert(rows,p({quantidade:"3"},"3")));a.equal(C.counts(C.upsert(rows,p({quantidade:"2"},"3"))).labels,200);});
test("validacao de quantidade e nome, lote/validade opcionais",()=>{for(const q of ["0","100","1.5","-2","abc"])a.throws(()=>p({quantidade:q}));a.throws(()=>p({nome:" "}));a.equal(p({lote:"",validade:""}).lote,"");});
test("codigo numerico com zeros, bloqueia texto e URL",()=>{a.equal(C.codigo("001234"),"001234");for(const v of ["","abc","12?x=1"])a.throws(()=>C.codigo(v));});
test("URLs somente HTTPS sem credenciais: bloquear protocolos perigosos",()=>{for(const url of ["javascript:alert(1)","http://example.com/a.png","https://u:p@example.com/a.png","file:///x.png","data:image/svg+xml,abc"])a.throws(()=>C.httpsImage(url));a.equal(C.httpsImage("https://example.com/a.png"),"https://example.com/a.png");});
test("arquivo raster limitado e data URL nao SVG",()=>{a.equal(C.fileAllowed({type:"image/png",size:1}),true);a.throws(()=>C.fileAllowed({type:"image/svg+xml",size:100}));a.throws(()=>C.fileAllowed({type:"image/png",size:6e6}));a.throws(()=>C.rasterData("data:image/svg+xml;base64,AAA"));});
test("texto do produto e candidato preservado como texto",()=>{const x="<img src=x onerror=alert(1)>";a.equal(p({nome:x}).nome,x);a.equal(C.safeCandidate({imagem:"https://example.com/a.png",titulo:x}).title,x);a.equal(C.safeCandidate({imagem:"javascript:alert(1)"}),null);});
test("impressao sem produto",()=>{a.deepEqual(C.counts([]),{products:0,labels:0,sheets:0});a.deepEqual(C.sheets([]),[]);});

test("gabaritos concretos: 1+2+3=6 etiquetas e 3 folhas; 10 unidades=5 folhas",()=>{const rows=[p({quantidade:"1"}),p({quantidade:"2"},"2"),p({quantidade:"3"},"3")];a.deepEqual(C.counts(rows),{products:3,labels:6,sheets:3});a.equal(C.counts([p({quantidade:"10"})]).sheets,5);});

test("validade: formatação progressiva e formatos anteriores",()=>{
 for(const [raw,expected] of [["2","2"],["22","22"],["221","22/1"],["2212","22/12"],["22/122","22/12/2"],["22122026","22/12/2026"],["12/202","12/202"],["12/2027","12/2027"],["",""]])a.equal(C.formatValidityInput(raw),expected);
 for(const [raw,expected] of [["2212","22/12"],["22122026","22/12/2026"],["12/2027","12/2027"],["29/02","29/02"],["29/02/2028","29/02/2028"],["",""]])a.equal(p({validade:raw}).validade,expected);
});
test("validade: rejeita dias, meses, anos e formatos inválidos",()=>{for(const raw of ["31/02","31/04","00/12","22/00","22/13","29/02/2026","29/02/1900","12/0000","13/2027","22/12/0000","22/12/26","22//12","abc","123"])a.throws(()=>p({validade:raw}),/Validade inválida/);a.equal(p({validade:"29/02/2000"}).validade,"29/02/2000");});
