export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");

  if (req.method !== "GET") {
    return res.status(405).json({
      erro: "Método não permitido."
    });
  }

  const chave = process.env.SERPAPI_KEY;

  if (!chave) {
    return res.status(500).json({
      erro: "A chave SERPAPI_KEY não foi configurada na Vercel."
    });
  }

  const codigo = String(req.query.codigo || "").trim();

  if (!/^[a-zA-Z0-9-]{4,40}$/.test(codigo)) {
    return res.status(400).json({
      erro: "Informe um código de barras válido."
    });
  }

  const consulta = `${codigo} produto embalagem`;

  try {
    const parametros = new URLSearchParams({
      engine: "google_images",
      q: consulta,
      api_key: chave,
      gl: "br",
      hl: "pt",
      safe: "active"
    });

    const resposta = await fetch(
      `https://serpapi.com/search.json?${parametros}`
    );

    if (!resposta.ok) {
      console.error("Erro SerpApi:", resposta.status);

      return res.status(502).json({
        erro: "O serviço de pesquisa de imagens não respondeu corretamente."
      });
    }

    const dados = await resposta.json();

    const imagens = (dados.images_results || [])
      .filter((item) => item.thumbnail || item.original)
      .slice(0, 12)
      .map((item, indice) => ({
        id: `${codigo}-${indice}`,
        titulo: item.title || "Imagem do produto",
        miniatura: item.thumbnail || item.original,
        imagem: item.original || item.thumbnail,
        origem: item.source || "",
        pagina: item.link || ""
      }));

    return res.status(200).json({
      codigo,
      total: imagens.length,
      imagens
    });
  } catch (erro) {
    console.error("Falha na busca:", erro);

    return res.status(500).json({
      erro: "Não foi possível pesquisar imagens neste momento."
    });
  }
}