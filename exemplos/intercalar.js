// Trecho da fila de postagens do Ed Radar.
//
// Problema: o usuário seleciona 100 produtos (ex.: 40 de Pet, 30 de Casa, 30 de Cozinha; 60 da Shopee e
// 40 do Mercado Livre). Postar na ordem da seleção deixa o grupo com 10 posts de Pet seguidos.
// Solução: espalhar cada nicho por igual na fila e alternar as lojas seguindo um peso.

// Espalha os nichos: "Pet, Pet, Pet, Casa, Casa" vira "Pet, Casa, Pet, Casa, Pet".
// Cada item recebe uma posição relativa (j + 0,5) / total dentro do seu nicho; ordenar por ela
// distribui cada nicho de forma uniforme, mantendo a ordem original dentro do nicho.
export function intercalarPorNicho(lista, nichoDe, { evitarSeguidos = true } = {}) {
  const ordemNicho = [];
  const porNicho = {};
  for (const p of lista) {
    const n = nichoDe(p) || "Outros";
    if (!porNicho[n]) { porNicho[n] = []; ordemNicho.push(n); }
    porNicho[n].push(p);
  }
  const comChave = [];
  ordemNicho.forEach((n, i) => {
    const itens = porNicho[n];
    itens.forEach((p, j) => comChave.push({ p, chave: (j + 0.5) / itens.length, i }));
  });
  comChave.sort((a, b) => a.chave - b.chave || a.i - b.i);

  // Se ainda sobrar dois do mesmo nicho seguidos, puxa o próximo de nicho diferente.
  const r = comChave.map((x) => x.p);
  if (!evitarSeguidos) return r;
  for (let k = 1; k < r.length; k++) {
    if (nichoDe(r[k]) !== nichoDe(r[k - 1])) continue;
    const t = r.findIndex((p, m) => m > k && nichoDe(p) !== nichoDe(r[k - 1]));
    if (t > 0) r.splice(k, 0, r.splice(t, 1)[0]);
  }
  return r;
}

// Peso das lojas: a cada 9 posts, 4 da Shopee, 3 do Mercado Livre e 2 das outras lojas.
export const PESO_LOJAS = { shopee: 4, ml: 3, diversos: 2 };
const baldeDaLoja = (l) => (l === "shopee" || l === "ml" ? l : "diversos");

// Mistura LOJA e NICHO com um rodízio ponderado suave (o mesmo algoritmo usado em balanceadores
// de carga): a cada passo, cada loja ganha o seu peso; a que tiver mais crédito sai e perde o total.
// Resultado com pesos 4·3·2: S M D S M S D M S ... sem sequências longas de uma loja só.
export function intercalarLojaENicho(lista, nichoDe, lojaDe) {
  const porLoja = {};
  const ordem = [];
  for (const p of lista) {
    const l = lojaDe(p) || "shopee";
    if (!porLoja[l]) { porLoja[l] = []; ordem.push(l); }
    porLoja[l].push(p);
  }
  const baldes = {};
  for (const l of ordem) (baldes[baldeDaLoja(l)] ??= []).push(...intercalarPorNicho(porLoja[l], nichoDe));
  if (baldes.diversos) baldes.diversos = intercalarPorNicho(baldes.diversos, lojaDe, { evitarSeguidos: false });

  const r = [];
  const credito = {};
  const nomes = Object.keys(baldes);
  for (;;) {
    const vivos = nomes.filter((b) => baldes[b].length); // loja sem produto é pulada
    if (!vivos.length) break;
    const total = vivos.reduce((s, b) => s + (PESO_LOJAS[b] || 1), 0);
    let melhor = null;
    for (const b of vivos) {
      credito[b] = (credito[b] || 0) + (PESO_LOJAS[b] || 1);
      if (!melhor || credito[b] > credito[melhor]) melhor = b;
    }
    credito[melhor] -= total;
    r.push(baldes[melhor].shift());
  }

  // Ajuste final: evita dois do mesmo nicho seguidos trocando com um item da MESMA loja
  // (assim a alternância de lojas não se perde).
  for (let k = 1; k < r.length; k++) {
    if (nichoDe(r[k]) !== nichoDe(r[k - 1])) continue;
    const t = r.findIndex((p, m) => m > k && lojaDe(p) === lojaDe(r[k]) && nichoDe(p) !== nichoDe(r[k - 1]));
    if (t > 0) [r[k], r[t]] = [r[t], r[k]];
  }
  return r;
}

// Exemplo:
// const fila = intercalarLojaENicho(produtos, (p) => p.nicho, (p) => p.loja);
