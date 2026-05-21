let produtos = [];

function adicionarProduto(){

  const nome = document.getElementById("nome").value;

  const lote = document.getElementById("lote").value;

  const validade = document.getElementById("validade").value;

  const imagemArquivo = document.getElementById("imagem").files[0];

  const urlImagem = document.getElementById("urlImagem").value;

  if(!nome){
    alert("Digite o nome do produto");
    return;
  }

  // IMAGEM LOCAL
  if(imagemArquivo){

    const reader = new FileReader();

    reader.onload = function(e){

      salvarProduto(
        nome,
        lote,
        validade,
        e.target.result
      );

    }

    reader.readAsDataURL(imagemArquivo);

  }

  // IMAGEM URL
  else{

    salvarProduto(
      nome,
      lote,
      validade,
      urlImagem
    );

  }

}

function salvarProduto(nome, lote, validade, imagem){

  produtos.push({
    nome,
    lote,
    validade,
    imagem
  });

  document.getElementById("contador").innerText =
    "Produtos adicionados: " + produtos.length;

  limparCampos();

  renderizarEtiquetas();

}

function limparCampos(){

  document.getElementById("nome").value = "";

  document.getElementById("lote").value = "";

  document.getElementById("validade").value = "";

  document.getElementById("imagem").value = "";

  document.getElementById("urlImagem").value = "";

}

function renderizarEtiquetas(){

  const area = document.getElementById("area-impressao");

  area.innerHTML = "";

  for(let i = 0; i < produtos.length; i += 2){

    const folha = document.createElement("div");

    folha.className = "folha";

    folha.innerHTML = `

      ${criarEtiqueta(produtos[i])}

      ${
        produtos[i + 1]
        ? criarEtiqueta(produtos[i + 1])
        : ""
      }

    `;

    area.appendChild(folha);

  }

}

function criarEtiqueta(produto){

  return `

    <div class="etiqueta">

      <div class="nome">
        ${produto.nome}
      </div>

      <div class="imagem-area">

        <img src="${produto.imagem}">

      </div>

      <div class="rodape">

        <div>
          Lote: ${produto.lote}
        </div>

        <div>
          Val: ${produto.validade}
        </div>

      </div>

    </div>

  `;

}

function imprimirEtiquetas(){

  window.print();

}