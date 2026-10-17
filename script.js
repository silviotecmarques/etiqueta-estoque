let produtos = [];
let buscaEmAndamento = false;

const campoCodigo = document.getElementById("codigoBarras");
const statusBusca = document.getElementById("statusBusca");
const galeria = document.getElementById("galeriaImagens");
const resultados = document.getElementById("resultadosImagens");
const previaImagem = document.getElementById("previaImagem");
const imagemEncontrada = document.getElementById("imagemEncontrada");
const campoUrlImagem = document.getElementById("urlImagem");

function atualizarStatus(mensagem) {
  statusBusca.textContent = mensagem;
}

campoCodigo.addEventListener("keydown", async function (evento) {
  if (evento.key !== "Enter") return;

  evento.preventDefault();

  const codigo = campoCodigo.value.trim();

  if (!codigo) {
    atualizarStatus("Leia ou digite um código de barras.");
    return;
  }

  await buscarImagens(codigo);
});

async function buscarImagens(codigo) {
  if (buscaEmAndamento) return;

  buscaEmAndamento = true;
  galeria.hidden = true;
  previaImagem.hidden = true;
  resultados.replaceChildren();

  atualizarStatus("Pesquisando imagens para " + codigo + "...");

  try {
    const resposta = await fetch(
      "/api/busca-imagens?codigo=" + encodeURIComponent(codigo)
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.erro || "Falha na pesquisa.");
    }

    if (!dados.imagens || dados.imagens.length === 0) {
      atualizarStatus("Nenhuma imagem encontrada para esse código.");
      return;
    }

    mostrarGaleria(dados.imagens);

    atualizarStatus(
      dados.imagens.length + " imagens encontradas. Escolha a correta."
    );
  } catch (erro) {
    console.error(erro);

    atualizarStatus(
      erro.message || "Não foi possível pesquisar. Tente novamente."
    );
  } finally {
    buscaEmAndamento = false;
    campoCodigo.focus();
  }
}

function mostrarGaleria(imagens) {
  resultados.replaceChildren();

  imagens.forEach((item) => {
    const cartao = document.createElement("article");
    cartao.className = "imagem-resultado";

    const imagem = document.createElement("img");
    imagem.src = item.miniatura;
    imagem.alt = item.titulo || "Imagem candidata";
    imagem.loading = "lazy";

    imagem.onerror = () => {
      cartao.remove();
    };

    const titulo = document.createElement("p");
    titulo.textContent = item.titulo || "Imagem do produto";

    const origem = document.createElement("small");
    origem.textContent = item.origem || "Fonte externa";

    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Selecionar imagem";

    botao.addEventListener("click", async () => {
      botao.disabled = true;
      botao.textContent = "Verificando...";

      const urlEscolhida = item.imagem || item.miniatura;
      const carregou = await testarImagem(urlEscolhida);

      if (carregou) {
        campoUrlImagem.value = urlEscolhida;
        galeria.hidden = true;
        previaImagem.hidden = false;

        atualizarStatus("Imagem selecionada. Preencha os dados da etiqueta.");
      } else {
        botao.disabled = false;
        botao.textContent = "Selecionar imagem";

        atualizarStatus(
          "Essa imagem não está acessível. Tente outra da galeria."
        );
      }
    });

    cartao.append(imagem, titulo, origem, botao);
    resultados.appendChild(cartao);
  });

  galeria.hidden = resultados.children.length === 0;
}

function testarImagem(url) {
  return new Promise((resolve) => {
    const teste = new Image();

    teste.onload = () => {
      imagemEncontrada.src = url;
      resolve(true);
    };

    teste.onerror = () => resolve(false);
    teste.src = url;
  });
}

document.getElementById("trocarImagem").addEventListener("click", () => {
  previaImagem.hidden = true;
  galeria.hidden = false;
  campoCodigo.focus();
});

// ==========================================
// LÓGICA ORIGINAL DAS ETIQUETAS
// ==========================================

function adicionarProduto() {
  const nome = document.getElementById("nome").value;
  const lote = document.getElementById("lote").value;
  const validade = document.getElementById("validade").value;
  const imagemArquivo = document.getElementById("imagem").files[0];
  const urlImagem = document.getElementById("urlImagem").value;

  if (!nome) {
    alert("Digite o nome do produto");
    return;
  }

  if (imagemArquivo) {
    const reader = new FileReader();

    reader.onload = function (e) {
      salvarProduto(nome, lote, validade, e.target.result);
    };

    reader.readAsDataURL(imagemArquivo);
  } else {
    salvarProduto(nome, lote, validade, urlImagem);
  }
}

function salvarProduto(nome, lote, validade, imagem) {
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

function limparCampos() {
  document.getElementById("nome").value = "";
  document.getElementById("lote").value = "";
  document.getElementById("validade").value = "";
  document.getElementById("imagem").value = "";
  document.getElementById("urlImagem").value = "";

  campoCodigo.value = "";
  previaImagem.hidden = true;
  galeria.hidden = true;
  imagemEncontrada.removeAttribute("src");

  atualizarStatus("Aguardando leitura do código de barras...");
}

function renderizarEtiquetas() {
  const area = document.getElementById("area-impressao");

  area.innerHTML = "";

  for (let i = 0; i < produtos.length; i += 2) {
    const folha = document.createElement("div");

    folha.className = "folha";

    folha.innerHTML = `
      ${criarEtiqueta(produtos[i])}
      ${produtos[i + 1] ? criarEtiqueta(produtos[i + 1]) : ""}
    `;

    area.appendChild(folha);
  }
}

function criarEtiqueta(produto) {
  return `
    <div class="etiqueta">
      <div class="nome">${produto.nome}</div>

      <div class="imagem-area">
        <img src="${produto.imagem || ""}" alt="">
      </div>

      <div class="rodape">
        <div>Lote: ${produto.lote}</div>
        <div>Val: ${produto.validade}</div>
      </div>
    </div>
  `;
}

function imprimirEtiquetas() {
  window.print();
}