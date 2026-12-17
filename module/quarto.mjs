import { MODULO, ehAluno, opcao } from "./config.mjs";

/*
 * Dormitórios: cada cena de quarto fica vinculada a um aluno (flag "quarto" na cena).
 * O dono do aluno decora o quarto com móveis (tiles), quadros (tile da imagem + tile da moldura)
 * e luzes do Foundry (AmbientLight), além de ajustar a escuridão da cena.
 *
 * Jogadores não criam tiles nem luzes por conta própria: cada pedido vai ao mestre conectado pelo socket,
 * que confere se o quarto é mesmo do aluno daquele usuário e só mexe no que foi criado pela decoração.
 *
 * Sem mestre conectado, o dono do aluno decora sozinho: o mestre deixa o jogador como dono da cena e guarda
 * no quarto algumas peças de reserva (tiles e luzes invisíveis). O jogador só pode atualizar documentos, não
 * criar nem apagar; então "colocar" uma peça reaproveita uma reserva e "remover" devolve a peça à reserva.
 */

export const FLAG_QUARTO = "quarto";
export const FLAG_DECOR = "decoracao";
const EVENTO = `module.${MODULO}`;
/* Imagens enviadas pelos alunos: quadros e móveis próprios, uma pasta por aluno. */
const PASTAS_ENVIO = { quadro: ["assets/academia-arcana/quadros", "imagens"], movel: ["assets/academia-arcana/moveis", "moveis"] };
const TIPOS = new Set(["Tile", "AmbientLight"]);
const EXTENSOES = /\.(webp|png|jpe?g|gif|svg|avif)$/i;
/* Peças guardadas no quarto para o aluno decorar sem o mestre conectado. */
const RESERVA = "reserva";
const RESERVA_TILES = 16;
const RESERVA_LUZES = 6;
const CHAVES_DECOR = ["grupo", "nome", "moldura", "formato", "preset"];

/* ---------------------------------------------------------------- */
/*  Vínculo cena ↔ aluno                                            */
/* ---------------------------------------------------------------- */

export function alunoDoQuarto(cena) {
	const id = cena?.getFlag(MODULO, FLAG_QUARTO)?.aluno;
	return id ? (game.actors.get(id) ?? null) : null;
}

export function quartoDoAluno(actor) {
	if (!actor) return null;
	return game.scenes.find((c) => c.getFlag(MODULO, FLAG_QUARTO)?.aluno === actor.id) ?? null;
}

export function ehQuarto(cena) {
	return !!cena?.getFlag(MODULO, FLAG_QUARTO)?.aluno;
}

/* Quem pode decorar: o mestre, ou o dono do aluno do quarto quando a opção está ligada. */
export function podeDecorar(cena, usuario = game.user) {
	if (!cena || !usuario) return false;
	if (usuario.isGM) return true;
	if (!opcao("decoracaoJogadores")) return false;
	const aluno = alunoDoQuarto(cena);
	return !!aluno?.testUserPermission(usuario, "OWNER");
}

/* Liga a cena ao aluno (e solta qualquer outro quarto dele). Os donos do aluno passam a ver a cena. */
export async function vincularQuarto(cena, actor) {
	if (!game.user.isGM) return;
	for (const outra of game.scenes) {
		if (outra !== cena && actor && outra.getFlag(MODULO, FLAG_QUARTO)?.aluno === actor.id) await outra.unsetFlag(MODULO, FLAG_QUARTO);
	}
	if (!actor) return cena.unsetFlag(MODULO, FLAG_QUARTO);
	const nivel = CONST.DOCUMENT_OWNERSHIP_LEVELS;
	const ownership = {};
	for (const usuario of game.users) {
		if (usuario.isGM || !actor.testUserPermission(usuario, "OWNER")) continue;
		if ((cena.ownership[usuario.id] ?? cena.ownership.default ?? 0) < nivel.OBSERVER) ownership[usuario.id] = nivel.OBSERVER;
	}
	const mudancas = { [`flags.${MODULO}.${FLAG_QUARTO}`]: { ...(cena.getFlag(MODULO, FLAG_QUARTO) ?? {}), aluno: actor.id } };
	if (Object.keys(ownership).length) mudancas.ownership = ownership;
	await cena.update(mudancas);
	await prepararQuarto(cena);
	return cena;
}

/* Imagens de quadro que o aluno já enviou, para reaproveitar. */
export function imagensDoQuarto(cena) {
	return cena?.getFlag(MODULO, FLAG_QUARTO)?.imagens ?? [];
}

/* Móveis que o aluno enviou do computador (imagens próprias, com fundo transparente de preferência). */
export function moveisDoQuarto(cena) {
	return cena?.getFlag(MODULO, FLAG_QUARTO)?.moveis ?? [];
}

/* ---------------------------------------------------------------- */
/*  Peças da decoração                                              */
/* ---------------------------------------------------------------- */

export function decoracaoDe(doc) {
	return doc?.getFlag?.(MODULO, FLAG_DECOR) ?? null;
}

/* Peças do quarto: um móvel é um tile; um quadro são dois (imagem + moldura) com o mesmo grupo. */
export function pecasDoQuarto(cena) {
	const grupos = new Map();
	for (const tile of cena?.tiles ?? []) {
		const d = decoracaoDe(tile);
		if (!d || d.tipo === RESERVA) continue;
		const grupo = d.grupo || tile.id;
		if (!grupos.has(grupo)) grupos.set(grupo, { grupo, tipo: d.tipo === "movel" ? "movel" : "quadro", nome: d.nome || "", tiles: [] });
		const peca = grupos.get(grupo);
		peca.tiles.push(tile);
		if (d.tipo === "moldura") peca.moldura = tile;
		if (d.tipo === "quadro") peca.imagem = tile;
		if (d.tipo === "movel") peca.principal = tile;
		if (d.nome) peca.nome = d.nome;
	}
	for (const peca of grupos.values()) peca.principal ??= peca.moldura ?? peca.imagem ?? peca.tiles[0];
	return [...grupos.values()].sort((a, b) => b.principal.sort - a.principal.sort);
}

export function luzesDoQuarto(cena) {
	return (cena?.lights ?? []).filter(ehPeca);
}

/* ---------------------------------------------------------------- */
/*  Quadros                                                         */
/* ---------------------------------------------------------------- */

export const MOLDURAS = {
	madeira: "Madeira",
	dourada: "Dourada",
	ferro: "Ferro",
	arcana: "Arcana"
};

export const FORMATOS = {
	retrato: { rotulo: "Retrato", proporcao: [2, 3] },
	paisagem: { rotulo: "Paisagem", proporcao: [3, 2] },
	quadrado: { rotulo: "Quadrado", proporcao: [1, 1] }
};

export function srcMoldura(moldura, formato) {
	return `modules/${MODULO}/assets/molduras/${moldura in MOLDURAS ? moldura : "madeira"}-${formato in FORMATOS ? formato : "retrato"}.svg`;
}

/* Os dois tiles de um quadro, centrados em (cx, cy). A moldura tem borda de 10% do lado menor. */
export function tilesDoQuadro({ cx, cy, largura, altura, rotacao = 0, imagem, moldura, formato, sort = 0, grupo, nome }) {
	const borda = Math.min(largura, altura) * 0.1 * 0.85;
	const base = { rotation: rotacao, sort, alpha: 1 };
	const flags = (tipo) => ({ [MODULO]: { [FLAG_DECOR]: { tipo, grupo, nome, moldura, formato } } });
	return [
		{
			...base,
			x: Math.round(cx - largura / 2 + borda),
			y: Math.round(cy - altura / 2 + borda),
			width: Math.round(largura - 2 * borda),
			height: Math.round(altura - 2 * borda),
			texture: { src: imagem, fit: "cover" },
			flags: flags("quadro")
		},
		{
			...base,
			sort: sort + 1,
			x: Math.round(cx - largura / 2),
			y: Math.round(cy - altura / 2),
			width: Math.round(largura),
			height: Math.round(altura),
			texture: { src: srcMoldura(moldura, formato), fit: "fill" },
			flags: flags("moldura")
		}
	];
}

/* Retângulo externo (moldura ou móvel) de uma peça: centro, tamanho e rotação. */
export function geometriaDaPeca(peca) {
	const t = peca.moldura ?? peca.principal;
	return { cx: t.x + t.width / 2, cy: t.y + t.height / 2, largura: t.width, altura: t.height, rotacao: t.rotation };
}

/* Mudanças nos tiles de uma peça para uma nova geometria. */
export function atualizacoesDaPeca(peca, { cx, cy, largura, altura, rotacao }) {
	if (peca.tipo === "movel") {
		return [{ _id: peca.principal.id, x: Math.round(cx - largura / 2), y: Math.round(cy - altura / 2), width: Math.round(largura), height: Math.round(altura), rotation: rotacao }];
	}
	const d = decoracaoDe(peca.moldura ?? peca.principal);
	const [imagem, moldura] = tilesDoQuadro({ cx, cy, largura, altura, rotacao, imagem: "", moldura: d.moldura, formato: d.formato });
	const limpar = ({ texture, flags, sort, alpha, ...resto }) => resto;
	const mudancas = [];
	if (peca.imagem) mudancas.push({ _id: peca.imagem.id, ...limpar(imagem) });
	if (peca.moldura) mudancas.push({ _id: peca.moldura.id, ...limpar(moldura) });
	return mudancas;
}

/* ---------------------------------------------------------------- */
/*  Luzes                                                           */
/* ---------------------------------------------------------------- */

/* Raios em quadrados; viram unidades da cena na hora de criar. */
export const LUZES = {
	vela: { rotulo: "Vela", icone: "fa-solid fa-fire-flame-simple", cor: "#ffb04a", raio: 2, brilho: 0.25, intensidade: 0.45, animacao: "torch", velocidade: 3 },
	lampiao: { rotulo: "Lampião", icone: "fa-solid fa-lightbulb", cor: "#ffc56b", raio: 4, brilho: 0.4, intensidade: 0.45, animacao: "torch", velocidade: 2 },
	lareira: { rotulo: "Lareira", icone: "fa-solid fa-fire", cor: "#ff7a2e", raio: 6, brilho: 0.4, intensidade: 0.55, animacao: "flame", velocidade: 4 },
	cristal: { rotulo: "Cristal arcano", icone: "fa-solid fa-gem", cor: "#7ad7ff", raio: 3, brilho: 0.35, intensidade: 0.55, animacao: "pulse", velocidade: 2 },
	fatuo: { rotulo: "Fogo-fátuo", icone: "fa-solid fa-wand-sparkles", cor: "#a5ff8a", raio: 3, brilho: 0.2, intensidade: 0.5, animacao: "fairy", velocidade: 3 },
	estrelas: { rotulo: "Céu estrelado", icone: "fa-solid fa-star", cor: "#b9a6ff", raio: 5, brilho: 0.2, intensidade: 0.4, animacao: "starlight", velocidade: 2 },
	luar: { rotulo: "Luar", icone: "fa-solid fa-moon", cor: "#9fb6ff", raio: 6, brilho: 0.45, intensidade: 0.3, animacao: "", velocidade: 1 },
	dia: { rotulo: "Luz do dia", icone: "fa-solid fa-sun", cor: "#fff4d6", raio: 8, brilho: 0.6, intensidade: 0.25, animacao: "", velocidade: 1 },
	/* Em cone: a roda do mouse gira a direção na hora de pôr. */
	foco: { rotulo: "Foco (cone)", icone: "fa-solid fa-caret-down", cor: "#fff1c4", raio: 6, brilho: 0.5, intensidade: 0.35, animacao: "", velocidade: 1, angulo: 60 },
	janela: { rotulo: "Sol pela janela", icone: "fa-solid fa-table-cells-large", cor: "#ffe9b0", raio: 6, brilho: 0.4, intensidade: 0.3, animacao: "", velocidade: 1, angulo: 100 },
	sombra: { rotulo: "Sombra mágica", icone: "fa-solid fa-circle-half-stroke", cor: "#2a1f3d", raio: 3, brilho: 0.5, intensidade: 0.5, animacao: "", velocidade: 1, negativa: true }
};

export const ANIMACOES = {
	"": "Nenhuma",
	torch: "Tocha",
	flame: "Chama",
	pulse: "Pulsar",
	fairy: "Fada",
	starlight: "Estrelas",
	ghost: "Fantasma",
	sunburst: "Raios de sol",
	energy: "Energia",
	witchwave: "Onda bruxa",
	rainbowswirl: "Arco-íris"
};

/* Opções nativas do Foundry para as luzes: técnicas de cor e efeitos (de luz e de escuridão), com os nomes traduzidos. */
export function opcoesNativasDeLuz() {
	const shader = foundry.canvas?.rendering?.shaders?.AdaptiveLightingShader ?? globalThis.AdaptiveLightingShader;
	const tecnicas = Object.values(shader?.SHADER_TECHNIQUES ?? {}).map((t) => ({ v: t.id, r: game.i18n.localize(t.label) }));
	const efeitos = (lista) => ({
		"": "Nenhum",
		...Object.fromEntries(Object.entries(lista ?? {}).map(([k, a]) => [k, ANIMACOES[k] ?? game.i18n.localize(a.label ?? k)]))
	});
	return { tecnicas, efeitosLuz: efeitos(CONFIG.Canvas.lightAnimations), efeitosEscuridao: efeitos(CONFIG.Canvas.darknessAnimations) };
}

const faixa = (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0));

/* Dados de uma AmbientLight a partir dos campos simples da interface. Campos avançados sem valor ficam no padrão do Foundry. */
export function dadosDaLuz(campos, cena = canvas.scene) {
	const { x, y, cor, raio, brilho, intensidade, animacao, velocidade, nome, preset } = campos;
	const unidade = cena?.grid?.distance || 1;
	const dim = Math.max(0.25, Number(raio) || 1) * unidade;
	const config = {
		dim,
		bright: dim * faixa(brilho, 0, 1),
		color: cor || null,
		alpha: faixa(intensidade, 0, 1),
		angle: campos.angulo === undefined ? 360 : faixa(campos.angulo, 1, 360),
		animation: {
			type: animacao || null,
			speed: Number(velocidade) || 1,
			intensity: campos.forcaEfeito === undefined ? 5 : faixa(campos.forcaEfeito, 1, 10),
			reverse: !!campos.reverso
		}
	};
	if (campos.tecnica !== undefined) config.coloration = Math.round(Number(campos.tecnica) || 0);
	if (campos.luminosidade !== undefined) config.luminosity = faixa(campos.luminosidade, -1, 1);
	if (campos.atenuacao !== undefined) config.attenuation = faixa(campos.atenuacao, 0, 1);
	if (campos.saturacao !== undefined) config.saturation = faixa(campos.saturacao, -1, 1);
	if (campos.contraste !== undefined) config.contrast = faixa(campos.contraste, -1, 1);
	if (campos.sombras !== undefined) config.shadows = faixa(campos.sombras, 0, 1);
	if (campos.negativa !== undefined) config.negative = !!campos.negativa;
	const dados = {
		x: Math.round(x),
		y: Math.round(y),
		rotation: Math.round(Number(campos.direcao) || 0) % 360,
		config,
		flags: { [MODULO]: { [FLAG_DECOR]: { tipo: "luz", nome: nome || "", preset: preset || "" } } }
	};
	if (campos.paredes !== undefined) dados.walls = !!campos.paredes;
	if (campos.visao !== undefined) dados.vision = !!campos.visao;
	return dados;
}

/* Campos simples de uma luz existente (o inverso de dadosDaLuz). */
export function camposDaLuz(luz) {
	const unidade = luz.parent?.grid?.distance || 1;
	const c = luz.config;
	const d = decoracaoDe(luz) ?? {};
	return {
		id: luz.id,
		nome: d.nome || LUZES[d.preset]?.rotulo || "Luz",
		preset: d.preset || "",
		cor: c.color?.css ?? (c.color ? String(c.color) : "#ffffff"),
		raio: Math.round((c.dim / unidade) * 4) / 4,
		brilho: c.dim ? Math.round((c.bright / c.dim) * 100) / 100 : 0,
		intensidade: c.alpha,
		animacao: c.animation?.type ?? "",
		velocidade: c.animation?.speed ?? 1,
		forcaEfeito: c.animation?.intensity ?? 5,
		reverso: !!c.animation?.reverse,
		angulo: c.angle ?? 360,
		direcao: Math.round(luz.rotation ?? 0),
		tecnica: c.coloration ?? 1,
		luminosidade: c.luminosity ?? 0.5,
		atenuacao: c.attenuation ?? 0.5,
		saturacao: c.saturation ?? 0,
		contraste: c.contrast ?? 0,
		sombras: c.shadows ?? 0,
		negativa: !!c.negative,
		paredes: luz.walls !== false,
		visao: !!luz.vision,
		oculta: luz.hidden
	};
}

/* ---------------------------------------------------------------- */
/*  Catálogo de mobília (pasta no servidor)                         */
/* ---------------------------------------------------------------- */

export const CATEGORIAS = [
	["camas", "Camas", "fa-solid fa-bed", /\b(beds?|bunk|cot|hammock|pillows?|cama)\b|(^|[^a-z])bed|double ?bed|single ?bed|bedroll/],
	["iluminacao", "Iluminação", "fa-solid fa-fire-flame-simple", /candle|lamp|lantern|torch|chandelier|brazier|fireplace|hearth|stove|lighting|\bfire\b|campfire/],
	["estantes", "Estantes e livros", "fa-solid fa-book", /shel(f|ves)|bookcase|books?\b|book[_\s-]|scrolls?|library|wardrobe|cabinet|drawers?|dresser|cupboard|closet|locker/],
	["mesas", "Mesas", "fa-solid fa-table", /tables?|desk|workbench|counter|altar|lectern|podium/],
	["assentos", "Cadeiras e bancos", "fa-solid fa-chair", /chairs?|stools?|bench|couch|sofa|armchair|throne|seat/],
	["magia", "Magia e alquimia", "fa-solid fa-flask", /magic|crystal|orb|rune|alchem|potion|cauldron|skull|bones?|skeleton|candelabra|grimoire|wand|arcane|ritual/],
	["tapetes", "Tapetes e tecidos", "fa-solid fa-rug", /rugs?|carpet|cloth|pelt|\bfur\b|furpelt|\bmats?\b|curtain|banner|tapestr|blanket|flag/],
	["plantas", "Plantas", "fa-solid fa-seedling", /plants?|flowers?|trees?|\bpots?\b|bush|vase|garden|mushroom/],
	["bau", "Baús e caixas", "fa-solid fa-box-open", /chests?|crates?|barrels?|\bbox|sacks?|trunk|basket|bucket|storage/],
	["musica", "Música", "fa-solid fa-music", /instrument|piano|harp|lute|drums?|guitar|violin|flute|horn/],
	["mesa-posta", "Comida e louça", "fa-solid fa-mug-hot", /food|dining|plates?|bottles?|cups?|mugs?|bread|fruit|kitchen|goblet|jug|bowl|wine/],
	["decoracao", "Decoração", "fa-solid fa-chess-rook", /decor|statue|trophy|painting|mirror|clock|globe|armou?r|weapon|shields?|swords?|bust|figure|ornament|telescope|map/]
];
const OUTROS = ["outros", "Diversos", "fa-solid fa-shapes"];

export function categoriaDe(caminho) {
	const nome = caminho.split("/").pop().toLowerCase();
	const tudo = caminho.toLowerCase();
	for (const texto of [nome, tudo]) {
		const limpo = texto.replace(/[_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
		for (const [id, , , re] of CATEGORIAS) if (re.test(limpo)) return id;
	}
	return OUTROS[0];
}

export function categorias() {
	return [...CATEGORIAS.map(([id, rotulo, icone]) => ({ id, rotulo, icone })), { id: OUTROS[0], rotulo: OUTROS[1], icone: OUTROS[2] }];
}

/* Palavras para separar nomes colados em minúsculas ("doublebed" -> "double bed"). */
const PALAVRAS = new Set(
	"double single bed beds bench table tables treasure chest mounted torch lamp grand piano fur pelt book books leaning candle candles stick stair stairs stone small large wooden wood round big weapon barrel crate sack shelf shelves stove rock tree bucket ladder rake stool chair desk rug carpet wardrobe cabinet dresser plant pot vase flower bookcase case bottle cup plate bowl jug mug coat hanger arm armchair work bar counter end wall rack prop floor light flood basin locker display trophy alien grocery store screen couch square metal console curved corner terminal vent fabricator machinery medical pod cash register top side long short open closed broken old new red blue green dark white black iron gold golden silver magic crystal potion scroll map globe clock mirror statue banner curtain cloth blanket pillow fireplace chandelier lantern brazier cauldron altar throne harp lute drum dining kitchen food bread fruit wine goblet tray box pile set stack".split(" ")
);

function separarPalavras(texto) {
	if (texto.length < 7 || !/^[a-z]+$/.test(texto)) return texto;
	/* Programação dinâmica: menor número de pedaços, todos conhecidos. */
	const melhor = Array(texto.length + 1).fill(null);
	melhor[0] = [];
	for (let i = 1; i <= texto.length; i++) {
		for (let j = Math.max(0, i - 12); j < i; j++) {
			if (!melhor[j] || !PALAVRAS.has(texto.slice(j, i))) continue;
			if (!melhor[i] || melhor[j].length + 1 < melhor[i].length) melhor[i] = [...melhor[j], texto.slice(j, i)];
		}
	}
	return melhor[texto.length]?.join(" ") ?? texto;
}

/* "TC_Basics Asset Pack_DoubleBed2.webp" -> "Double bed 2" */
export function nomeDoArquivo(caminho) {
	let nome = caminho.split("/").pop();
	try {
		nome = decodeURIComponent(nome);
	} catch {
		/* nome já decodificado */
	}
	nome = nome.replace(EXTENSOES, "");
	nome = nome.replace(/^tc[\s_-]*basics[\s_-]*asset[\s_-]*pack[\s_-]*/i, "").replace(/\b(INNS|colorable)\b/gi, "");
	nome = nome.replace(/[_-]\d+x\d+$/i, "").replace(/[_-]a$/i, "");
	nome = nome.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z0-9])/g, "$1 $2").replace(/([a-z])(\d)/gi, "$1 $2").replace(/\(\s*(\d+)\s*\)/g, "$1");
	nome = nome
		.split(/\s+/)
		.map((p) => separarPalavras(p.toLowerCase()))
		.join(" ")
		.replace(/\s+/g, " ")
		.trim();
	return nome.charAt(0).toUpperCase() + nome.slice(1);
}

/* Nome de uma imagem enviada pelo aluno, sem o carimbo de tempo do arquivo ("cadeira-mxpcfj6z.webp" -> "Cadeira"). */
export function nomeEnviado(src) {
	return nomeDoArquivo(src.replace(/-[a-z0-9]{6,10}(\.\w+)$/i, "$1"));
}

/*
 * Tamanho de uma imagem de mobília no mapa, em pixels da cena.
 * Nomes com "_1x2" (Miska's Maps) dizem os quadrados; os demais usam a resolução do criador
 * (Tom Cartos e InnScribe desenham em ~400 px por quadrado) ou a configuração "pxPorQuadrado".
 */
const PPI_POR_CRIADOR = [
	[/tom-?cartos|tc[_-]basics/i, 400],
	[/innscribe/i, 400],
	[/cassastereo/i, 300]
];

export function tamanhoNoMapa(src, largura, altura, grade) {
	/* Móvel enviado pelo aluno: o lado maior entra com 1,5 quadrado. */
	if (src.includes(`${PASTAS_ENVIO.movel[0]}/`)) {
		const f = (grade * 1.5) / Math.max(largura, altura, 1);
		return { largura: largura * f, altura: altura * f };
	}
	const m = src.split("/").pop().match(/[_-](\d{1,2})x(\d{1,2})(?=[_.-])/i);
	if (m) {
		const [qx, qy] = [Number(m[1]), Number(m[2])];
		/* A imagem pode estar deitada em relação ao nome: usa a orientação da imagem. */
		const [a, b] = largura >= altura ? [Math.max(qx, qy), Math.min(qx, qy)] : [Math.min(qx, qy), Math.max(qx, qy)];
		return { largura: a * grade, altura: b * grade };
	}
	const ppi = PPI_POR_CRIADOR.find(([re]) => re.test(src))?.[1] ?? (Number(opcao("pxPorQuadrado")) || 300);
	return { largura: (largura * grade) / ppi, altura: (altura * grade) / ppi };
}

export function pastaDecoracao() {
	return (opcao("pastaDecoracao") || "assets/decoracao").replace(/^\/+|\/+$/g, "");
}

export function lerCatalogo() {
	return opcao("decoracao")?.itens ?? [];
}

/* Varre a pasta da decoração (e subpastas) e guarda a lista de imagens. Só o mestre. */
export async function atualizarCatalogo({ aoProgredir } = {}) {
	if (!game.user.isGM) return [];
	const FP = foundry.applications.apps.FilePicker.implementation;
	const raiz = pastaDecoracao();
	const itens = [];
	const fila = [raiz];
	while (fila.length) {
		const pasta = fila.shift();
		let resposta;
		try {
			resposta = await FP.browse("data", pasta);
		} catch {
			continue;
		}
		fila.push(...resposta.dirs);
		for (const arquivo of resposta.files) {
			if (!EXTENSOES.test(arquivo)) continue;
			const src = decodeURIComponent(arquivo);
			itens.push({ src, nome: nomeDoArquivo(src), cat: categoriaDe(src.slice(raiz.length)) });
		}
		aoProgredir?.(itens.length);
	}
	itens.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
	await game.settings.set(MODULO, "decoracao", { itens, atualizado: Date.now() });
	return itens;
}

/* ---------------------------------------------------------------- */
/*  Pedidos ao mestre (socket)                                      */
/* ---------------------------------------------------------------- */

const pendentes = new Map();

/*
 * Executa direto se for o mestre; senão pede ao mestre conectado e espera a resposta.
 * Sem mestre conectado, o próprio jogador faz o pedido (veja as reservas no começo do arquivo).
 */
export async function pedir(acao, dados) {
	if (game.user.isGM) return executar(acao, dados, game.user);
	if (!game.users.activeGM) {
		try {
			return await executar(acao, dados, game.user, { local: true });
		} catch (e) {
			ui.notifications.warn(e.message || String(e));
			throw e;
		}
	}
	const pedido = foundry.utils.randomID();
	return new Promise((resolver, rejeitar) => {
		const limite = setTimeout(() => {
			pendentes.delete(pedido);
			rejeitar(new Error("O mestre não respondeu."));
		}, 20000);
		pendentes.set(pedido, { resolver, rejeitar, limite });
		game.socket.emit(EVENTO, { acao: "quarto", pedido, usuario: game.user.id, tipo: acao, dados });
	});
}

export function registrarSocketQuarto() {
	game.socket.on(EVENTO, async (msg) => {
		if (msg?.acao === "quartoResposta") {
			if (msg.usuario !== game.user.id) return;
			const p = pendentes.get(msg.pedido);
			if (!p) return;
			clearTimeout(p.limite);
			pendentes.delete(msg.pedido);
			if (msg.erro) {
				ui.notifications.warn(msg.erro);
				p.rejeitar(new Error(msg.erro));
			} else p.resolver(msg.resultado);
			return;
		}
		if (msg?.acao !== "quarto" || !game.users.activeGM?.isSelf) return;
		const usuario = game.users.get(msg.usuario);
		let resultado = null;
		let erro = null;
		try {
			resultado = await executar(msg.tipo, msg.dados, usuario);
		} catch (e) {
			erro = e.message || String(e);
			console.warn(`${MODULO} | pedido de decoração recusado`, e);
		}
		game.socket.emit(EVENTO, { acao: "quartoResposta", pedido: msg.pedido, usuario: msg.usuario, resultado, erro });
	});
}

/* Só campos que a decoração usa; as flags são sempre as da decoração. */
function limparTile(d) {
	const out = {};
	for (const k of ["x", "y", "width", "height", "rotation", "sort", "alpha"]) if (d[k] !== undefined) out[k] = Number(d[k]) || 0;
	if (d.texture) {
		out.texture = {};
		if (typeof d.texture.src === "string") out.texture.src = d.texture.src;
		if (["fill", "contain", "cover", "width", "height"].includes(d.texture.fit)) out.texture.fit = d.texture.fit;
		if (d.texture.tint !== undefined) out.texture.tint = d.texture.tint;
	}
	return out;
}

function limparLuz(d) {
	const out = {};
	for (const k of ["x", "y", "rotation"]) if (d[k] !== undefined) out[k] = Number(d[k]) || 0;
	for (const k of ["hidden", "walls", "vision"]) if (d[k] !== undefined) out[k] = !!d[k];
	if (d.config) {
		const c = d.config;
		out.config = {};
		for (const k of ["dim", "bright", "alpha"]) if (c[k] !== undefined) out.config[k] = Math.max(0, Number(c[k]) || 0);
		if (c.color !== undefined) out.config.color = c.color || null;
		if (c.animation) {
			out.config.animation = { type: c.animation.type || null, speed: Number(c.animation.speed) || 1, intensity: faixa(c.animation.intensity || 5, 1, 10) };
			if (c.animation.reverse !== undefined) out.config.animation.reverse = !!c.animation.reverse;
		}
		if (out.config.dim !== undefined) out.config.dim = Math.min(out.config.dim, 60);
		if (c.angle !== undefined) out.config.angle = faixa(c.angle, 1, 360);
		if (c.coloration !== undefined) out.config.coloration = Math.round(faixa(c.coloration, 0, 20));
		for (const k of ["luminosity", "saturation", "contrast"]) if (c[k] !== undefined) out.config[k] = faixa(c[k], -1, 1);
		for (const k of ["attenuation", "shadows"]) if (c[k] !== undefined) out.config[k] = faixa(c[k], 0, 1);
		if (c.negative !== undefined) out.config.negative = !!c.negative;
	}
	return out;
}

export function ehReserva(doc) {
	return decoracaoDe(doc)?.tipo === RESERVA;
}

/* Peça de verdade da decoração (não conta as reservas). */
function ehPeca(doc) {
	const d = decoracaoDe(doc);
	return !!d && d.tipo !== RESERVA;
}

/* `completo` zera as chaves ausentes: ao reaproveitar uma reserva, nada da peça anterior fica para trás. */
function flagsDecoracao(d, { completo = false } = {}) {
	const f = d?.flags?.[MODULO]?.[FLAG_DECOR] ?? {};
	const limpo = {};
	for (const k of ["tipo", ...CHAVES_DECOR]) {
		if (f[k] !== undefined && f[k] !== null) limpo[k] = String(f[k]).slice(0, 120);
		else if (completo) limpo[k] = null;
	}
	if (!limpo.tipo || limpo.tipo === RESERVA) limpo.tipo = "movel";
	return { [MODULO]: { [FLAG_DECOR]: limpo } };
}

function flagsReserva() {
	return { [MODULO]: { [FLAG_DECOR]: { tipo: RESERVA, ...Object.fromEntries(CHAVES_DECOR.map((k) => [k, null])) } } };
}

/* Valores de base de cada peça: tudo que uma peça anterior possa ter mudado volta ao padrão. */
const TILE_PADRAO = { hidden: false, alpha: 1, rotation: 0, texture: { fit: "fill", tint: "#ffffff" } };
const LUZ_PADRAO = {
	hidden: false,
	rotation: 0,
	walls: true,
	vision: false,
	config: {
		dim: 0,
		bright: 0,
		alpha: 0.5,
		color: null,
		angle: 360,
		coloration: 1,
		luminosity: 0.5,
		saturation: 0,
		contrast: 0,
		attenuation: 0.5,
		shadows: 0,
		negative: false,
		animation: { type: null, speed: 5, intensity: 5, reverse: false }
	}
};

/* Peça guardada: invisível, sem imagem e sem luz, num canto do mapa. */
function dadosReserva(tipo, cena) {
	const x = cena.dimensions?.sceneX ?? 0;
	const y = cena.dimensions?.sceneY ?? 0;
	if (tipo === "Tile") {
		const lado = cena.grid?.size ?? 100;
		return { x, y, width: lado, height: lado, rotation: 0, alpha: 0, hidden: true, texture: { src: null }, flags: flagsReserva() };
	}
	return { x, y, ...foundry.utils.deepClone(LUZ_PADRAO), hidden: true, flags: flagsReserva() };
}

/*
 * Mestre: deixa o quarto pronto para o aluno decorar sozinho. Os donos do aluno viram donos da cena
 * (para poder atualizar as peças) e o quarto ganha reservas até o número combinado.
 */
export async function prepararQuarto(cena) {
	if (!game.user.isGM || !game.users.activeGM?.isSelf || !opcao("decoracaoJogadores")) return;
	const aluno = alunoDoQuarto(cena);
	if (!aluno) return;
	const dono = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
	const ownership = {};
	for (const usuario of game.users) {
		if (usuario.isGM || !aluno.testUserPermission(usuario, "OWNER")) continue;
		if ((cena.ownership[usuario.id] ?? 0) < dono) ownership[usuario.id] = dono;
	}
	if (Object.keys(ownership).length) await cena.update({ ownership });
	for (const [tipo, colecao, alvo] of [
		["Tile", cena.tiles, RESERVA_TILES],
		["AmbientLight", cena.lights, RESERVA_LUZES]
	]) {
		const faltam = alvo - colecao.filter(ehReserva).length;
		if (faltam > 0) await cena.createEmbeddedDocuments(tipo, Array.from({ length: faltam }, () => dadosReserva(tipo, cena)));
	}
}

export async function prepararQuartos() {
	if (!game.user.isGM) return;
	for (const cena of game.scenes) {
		if (!ehQuarto(cena)) continue;
		try {
			await prepararQuarto(cena);
		} catch (e) {
			console.warn(`${MODULO} | não deu para preparar o quarto ${cena.name}`, e);
		}
	}
}

async function garantirPasta(caminho) {
	const FP = foundry.applications.apps.FilePicker.implementation;
	let atual = "";
	for (const parte of caminho.split("/")) {
		atual = atual ? `${atual}/${parte}` : parte;
		try {
			await FP.createDirectory("data", atual, {});
		} catch {
			/* já existe */
		}
	}
}

/* Faz o pedido valendo as regras: só no quarto do aluno do usuário e só nas peças da decoração. */
async function executar(acao, dados, usuario, { local = false } = {}) {
	const cena = game.scenes.get(dados?.cena);
	if (!cena) throw new Error("Quarto não encontrado.");
	if (!podeDecorar(cena, usuario)) throw new Error("Você não pode decorar este quarto.");
	const tipo = dados.tipo;
	if (["criar", "atualizar", "remover"].includes(acao) && !TIPOS.has(tipo)) throw new Error("Tipo inválido.");
	if (local && !cena.testUserPermission(usuario, "OWNER")) {
		throw new Error("Para decorar sem o mestre, ele precisa entrar uma vez depois da atualização para liberar o quarto.");
	}
	const colecao = tipo === "Tile" ? cena.tiles : cena.lights;
	const daDecoracao = (id) => {
		const doc = colecao.get(id);
		if (!doc || !ehPeca(doc)) throw new Error("Só dá para mexer nas peças da decoração.");
		return doc;
	};
	const opcoes = { academiaUsuario: usuario.id };

	switch (acao) {
		case "criar": {
			const docs = (dados.docs ?? []).slice(0, 20).map((d) => ({
				...(tipo === "Tile" ? limparTile(d) : limparLuz(d)),
				flags: flagsDecoracao(d, { completo: local })
			}));
			if (local) {
				/* Sem mestre: cada peça nova ocupa uma reserva do quarto. */
				const livres = colecao.filter(ehReserva);
				if (livres.length < docs.length) {
					throw new Error("As peças de reserva do quarto acabaram. Quando o mestre entrar, o quarto ganha mais.");
				}
				const padrao = tipo === "Tile" ? TILE_PADRAO : LUZ_PADRAO;
				const mudancas = docs.map((d, i) => ({ ...foundry.utils.mergeObject(foundry.utils.deepClone(padrao), d), _id: livres[i].id }));
				await cena.updateEmbeddedDocuments(tipo, mudancas, opcoes);
				return mudancas.map((m) => m._id);
			}
			const criados = await cena.createEmbeddedDocuments(tipo, docs, opcoes);
			return criados.map((c) => c.id);
		}
		case "atualizar": {
			const mudancas = (dados.mudancas ?? []).slice(0, 40).map((m) => {
				daDecoracao(m._id);
				return { _id: m._id, ...(tipo === "Tile" ? limparTile(m) : limparLuz(m)) };
			});
			await cena.updateEmbeddedDocuments(tipo, mudancas, opcoes);
			return true;
		}
		case "remover": {
			const ids = (dados.ids ?? []).slice(0, 40).filter((id) => daDecoracao(id));
			/* Sem mestre: a peça volta a ser reserva em vez de ser apagada. */
			if (local) await cena.updateEmbeddedDocuments(tipo, ids.map((id) => ({ ...dadosReserva(tipo, cena), _id: id })), opcoes);
			else await cena.deleteEmbeddedDocuments(tipo, ids, opcoes);
			return true;
		}
		case "ambiente": {
			const m = {};
			if (dados.escuridao !== undefined) m["environment.darknessLevel"] = Math.min(1, Math.max(0, Number(dados.escuridao) || 0));
			if (dados.luzGlobal !== undefined) m["environment.globalLight.enabled"] = !!dados.luzGlobal;
			await cena.update(m, { animateDarkness: 600 });
			return true;
		}
		case "enviarImagem": {
			const texto = String(dados.dataUrl ?? "");
			const tipoImagem = texto.match(/^data:(image\/(webp|png|jpeg));base64,/);
			if (!tipoImagem) throw new Error("Imagem inválida.");
			if (texto.length > 4_000_000) throw new Error("Imagem grande demais.");
			if (local && !usuario.can("FILES_UPLOAD")) throw new Error("Enviar imagens do computador precisa do mestre conectado.");
			const binario = Uint8Array.from(atob(texto.slice(tipoImagem[0].length)), (c) => c.charCodeAt(0));
			const ext = tipoImagem[2] === "jpeg" ? "jpg" : tipoImagem[2];
			const aluno = alunoDoQuarto(cena);
			const [raiz, chave] = PASTAS_ENVIO[dados.destino] ?? PASTAS_ENVIO.quadro;
			const pasta = `${raiz}/${aluno?.id ?? cena.id}`;
			await garantirPasta(pasta);
			const nome = `${(dados.nome || "imagem").replace(/[^\w-]+/g, "-").slice(0, 40)}-${Date.now().toString(36)}.${ext}`;
			const arquivo = new File([binario], nome, { type: tipoImagem[1] });
			const FP = foundry.applications.apps.FilePicker.implementation;
			const resposta = await FP.upload("data", pasta, arquivo, {}, { notify: false });
			const caminho = resposta?.path ?? `${pasta}/${nome}`;
			const flag = cena.getFlag(MODULO, FLAG_QUARTO) ?? {};
			const lista = [caminho, ...(flag[chave] ?? []).filter((i) => i !== caminho)].slice(0, 60);
			await cena.setFlag(MODULO, FLAG_QUARTO, { ...flag, [chave]: lista });
			return caminho;
		}
		case "esquecerImagem": {
			const chave = (PASTAS_ENVIO[dados.destino] ?? PASTAS_ENVIO.quadro)[1];
			const flag = cena.getFlag(MODULO, FLAG_QUARTO) ?? {};
			await cena.setFlag(MODULO, FLAG_QUARTO, { ...flag, [chave]: (flag[chave] ?? []).filter((i) => i !== dados.src) });
			return true;
		}
		default:
			throw new Error("Pedido desconhecido.");
	}
}

/* Imagem escolhida pelo aluno -> dataURL webp com no máximo `lado` px, pronta para enviar. */
export async function reduzirImagem(arquivo, lado = 1024, { transparente = false } = {}) {
	const url = URL.createObjectURL(arquivo);
	try {
		const img = new Image();
		img.src = url;
		await img.decode();
		const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
		const c = document.createElement("canvas");
		c.width = Math.max(1, Math.round(img.naturalWidth * escala));
		c.height = Math.max(1, Math.round(img.naturalHeight * escala));
		c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
		let dataUrl = c.toDataURL("image/webp", 0.85);
		/* Sem webp no navegador: PNG mantém o fundo transparente dos móveis; JPEG basta para quadros. */
		if (!dataUrl.startsWith("data:image/webp")) dataUrl = transparente ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.85);
		return dataUrl;
	} finally {
		URL.revokeObjectURL(url);
	}
}

/* ---------------------------------------------------------------- */
/*  Posicionar no mapa                                              */
/* ---------------------------------------------------------------- */

/*
 * Uma prévia segue o mouse sobre o mapa: clique para soltar, roda para girar (Shift: 1°),
 * Ctrl + roda para mudar o tamanho, botão direito ou Esc para cancelar.
 * `camadas` são as texturas da prévia, de baixo para cima, cada uma com o próprio retângulo relativo ao centro.
 */
export class Posicionador {
	static atual = null;

	static cancelar() {
		Posicionador.atual?.encerrar(null);
	}

	static async iniciar(opcoes) {
		Posicionador.cancelar();
		const p = new Posicionador(opcoes);
		Posicionador.atual = p;
		await p.montar();
		return p.promessa;
	}

	constructor({ camadas = [], largura, altura, rotacao = 0, luz = null, centro = null, ocultar = [] }) {
		this.camadas = camadas;
		this.largura = largura;
		this.altura = altura;
		this.rotacao = rotacao;
		this.luz = luz;
		this.centro = centro;
		this.ocultar = ocultar;
		this.promessa = new Promise((r) => (this.resolver = r));
	}

	async montar() {
		const PIXI = globalThis.PIXI;
		this.raiz = new PIXI.Container();
		this.raiz.eventMode = "none";
		this.conteudo = new PIXI.Container();
		this.raiz.addChild(this.conteudo);
		if (this.luz) {
			this.grafLuz = new PIXI.Graphics();
			this.raiz.addChild(this.grafLuz);
		}
		for (const camada of this.camadas) {
			const textura = await foundry.canvas.loadTexture(camada.src);
			const sprite = new PIXI.Sprite(textura ?? PIXI.Texture.WHITE);
			sprite.anchor.set(0.5);
			sprite.alpha = 0.8;
			camada.sprite = sprite;
			this.conteudo.addChild(sprite);
		}
		this.contorno = new PIXI.Graphics();
		this.conteudo.addChild(this.contorno);
		this.desenhar();
		canvas.controls.addChild(this.raiz);
		for (const doc of this.ocultar) if (doc?.object?.mesh) doc.object.mesh.alpha = 0.3;

		const board = document.getElementById("board");
		this.board = board;
		this.aoMover = (e) => {
			if (e.target !== board) return;
			this.posicionar(e);
		};
		this.aoApertar = (e) => {
			if (e.target !== board) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			e.stopPropagation();
			if (e.button === 2) return this.encerrar(null);
			if (e.button !== 0) return;
			this.posicionar(e);
			this.encerrar({ cx: this.cx, cy: this.cy, largura: this.largura, altura: this.altura, rotacao: this.rotacao });
		};
		this.aoBloquear = (e) => {
			if (e.target !== board) return;
			e.preventDefault();
			e.stopImmediatePropagation();
		};
		this.aoRodar = (e) => {
			if (e.target !== board) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			const sentido = Math.sign(e.deltaY || e.deltaX);
			if (e.ctrlKey || e.metaKey) {
				const f = sentido > 0 ? 0.92 : 1.08;
				if (this.luz) this.luz.raioPx = Math.max(20, this.luz.raioPx * f);
				else {
					this.largura = Math.max(10, this.largura * f);
					this.altura = Math.max(10, this.altura * f);
				}
			} else if (!this.luz || this.emCone) {
				this.rotacao = (this.rotacao + sentido * (e.shiftKey ? 1 : 15) + 360) % 360;
			}
			this.desenhar();
		};
		this.aoTeclar = (e) => {
			if (e.key === "Escape") {
				e.preventDefault();
				e.stopImmediatePropagation();
				this.encerrar(null);
			}
		};
		window.addEventListener("pointermove", this.aoMover, true);
		window.addEventListener("pointerdown", this.aoApertar, true);
		window.addEventListener("pointerup", this.aoBloquear, true);
		window.addEventListener("contextmenu", this.aoBloquear, true);
		window.addEventListener("wheel", this.aoRodar, { capture: true, passive: false });
		window.addEventListener("keydown", this.aoTeclar, true);
		board.style.cursor = "crosshair";

		if (this.centro) {
			this.cx = this.centro.x;
			this.cy = this.centro.y;
		} else {
			const r = canvas.dimensions.sceneRect;
			this.cx = r.x + r.width / 2;
			this.cy = r.y + r.height / 2;
		}
		this.raiz.position.set(this.cx, this.cy);
		ui.notifications.info(this.luz ? `Clique no mapa para pôr a luz. ${this.emCone ? "Roda gira o cone (Shift: 1°), " : ""}Ctrl + roda muda o alcance; botão direito ou Esc cancela.` : "Clique no mapa para soltar. Roda gira (Shift: 1°), Ctrl + roda muda o tamanho; botão direito ou Esc cancela.");
	}

	posicionar(e) {
		const p = canvas.canvasCoordinatesFromClient
			? canvas.canvasCoordinatesFromClient({ x: e.clientX, y: e.clientY })
			: canvas.stage.worldTransform.applyInverse({ x: e.clientX, y: e.clientY });
		this.cx = p.x;
		this.cy = p.y;
		this.raiz.position.set(this.cx, this.cy);
	}

	desenhar() {
		this.conteudo.angle = this.rotacao;
		for (const camada of this.camadas) {
			const r = camada.rect(this.largura, this.altura);
			camada.sprite.width = r.largura;
			camada.sprite.height = r.altura;
			if (camada.cobrir && camada.sprite.texture?.width) {
				/* Prévia aproximada do "cover": recorta a textura para a proporção do quadro. */
				const t = camada.sprite.texture;
				const alvo = r.largura / r.altura;
				const base = t.baseTexture;
				const ratio = base.width / base.height;
				const PIXI = globalThis.PIXI;
				const frame = ratio > alvo
					? new PIXI.Rectangle((base.width - base.height * alvo) / 2, 0, base.height * alvo, base.height)
					: new PIXI.Rectangle(0, (base.height - base.width / alvo) / 2, base.width, base.width / alvo);
				camada.sprite.texture = new PIXI.Texture(base, frame);
				camada.sprite.width = r.largura;
				camada.sprite.height = r.altura;
				camada.cobrir = false;
			}
		}
		this.contorno.clear();
		if (this.luz) {
			this.desenharLuz();
		} else {
			this.contorno.lineStyle(2, 0xc9a227, 0.9).drawRect(-this.largura / 2, -this.altura / 2, this.largura, this.altura);
		}
	}

	/* A luz em círculo ou, com abertura menor que 360°, em cone (rotação 0 aponta para baixo, como no Foundry). */
	get emCone() {
		return (this.luz?.angulo ?? 360) < 360;
	}

	desenharLuz() {
		const g = this.grafLuz;
		const { raioPx } = this.luz;
		const cor = Number(`0x${(this.luz.cor || "#ffffff").replace("#", "").slice(0, 6)}`);
		const forte = Math.max(6, raioPx * (this.luz.brilho || 0.3));
		g.clear();
		if (this.emCone) {
			const meio = ((this.rotacao + 90) * Math.PI) / 180;
			const metade = ((this.luz.angulo / 2) * Math.PI) / 180;
			const fatia = (r) => g.moveTo(0, 0).arc(0, 0, r, meio - metade, meio + metade).lineTo(0, 0);
			g.beginFill(cor, 0.18).lineStyle(3, cor, 0.9);
			fatia(raioPx);
			g.endFill().beginFill(cor, 0.35).lineStyle(0);
			fatia(forte);
			g.endFill();
		} else {
			g.beginFill(cor, 0.18).lineStyle(3, cor, 0.9).drawCircle(0, 0, raioPx).endFill();
			g.beginFill(cor, 0.35).lineStyle(0).drawCircle(0, 0, forte).endFill();
		}
		g.beginFill(0xffffff, 1).lineStyle(2, 0x000000, 0.8).drawCircle(0, 0, 8).endFill();
	}

	encerrar(resultado) {
		if (this.encerrado) return;
		this.encerrado = true;
		if (Posicionador.atual === this) Posicionador.atual = null;
		window.removeEventListener("pointermove", this.aoMover, true);
		window.removeEventListener("pointerdown", this.aoApertar, true);
		window.removeEventListener("wheel", this.aoRodar, { capture: true });
		window.removeEventListener("keydown", this.aoTeclar, true);
		/* Solta o bloqueio do pointerup/contextmenu um instante depois, para o clique de soltar não vazar para o mapa. */
		setTimeout(() => {
			window.removeEventListener("pointerup", this.aoBloquear, true);
			window.removeEventListener("contextmenu", this.aoBloquear, true);
		}, 50);
		if (this.board) this.board.style.cursor = "";
		for (const doc of this.ocultar) if (doc?.object?.mesh) doc.object.mesh.alpha = doc.alpha ?? 1;
		this.raiz?.destroy({ children: true });
		if (resultado && this.luz) resultado.raioPx = this.luz.raioPx;
		this.resolver(resultado);
	}
}

/* ---------------------------------------------------------------- */
/*  Ajustar no mapa (arrastar, redimensionar e girar)               */
/* ---------------------------------------------------------------- */

/* Camadas da prévia de uma peça, de baixo para cima, com o retângulo de cada uma dado o tamanho externo. */
export function camadasDaPeca(peca) {
	if (peca.tipo === "movel") return [{ src: peca.principal.texture.src, rect: (l, a) => ({ largura: l, altura: a }) }];
	return [
		{ src: peca.imagem?.texture.src, rect: (l, a) => ({ largura: l - 2 * Math.min(l, a) * 0.085, altura: a - 2 * Math.min(l, a) * 0.085 }), cobrir: true },
		{ src: peca.moldura?.texture.src, rect: (l, a) => ({ largura: l, altura: a }) }
	].filter((c) => c.src);
}

const girarPonto = (x, y, graus) => {
	const r = Math.toRadians(graus);
	const [c, s] = [Math.cos(r), Math.sin(r)];
	return { x: x * c - y * s, y: x * s + y * c };
};

/*
 * Enquanto a janela do quarto está aberta (e o modo ligado), clicar numa peça da decoração no mapa a seleciona:
 * arrastar o corpo move, as alças dos cantos redimensionam (mantendo a proporção; Shift deixa livre),
 * a alça redonda gira (Shift: de 15 em 15°). Delete remove a peça; Esc tira a seleção.
 * Cliques fora das peças passam direto para o Foundry (tokens, réguas etc.).
 */
export class EditorNoMapa {
	static atual = null;

	constructor({ cena, aoAlterar, aoRemover, aoSelecionar }) {
		this.cena = cena;
		this.aoAlterar = aoAlterar;
		this.aoRemover = aoRemover;
		this.aoSelecionar = aoSelecionar;
		this.grupo = null;
		this.operacao = null;
		this.ativo = false;
	}

	get noQuarto() {
		return canvas.ready && canvas.scene?.id === this.cena.id;
	}

	ativar() {
		if (this.ativo) return;
		EditorNoMapa.atual?.desativar();
		EditorNoMapa.atual = this;
		this.ativo = true;
		this.aoApertar = (e) => this.#apertar(e);
		this.aoMover = (e) => this.#mover(e);
		this.aoSoltar = (e) => this.#soltar(e);
		this.aoTeclar = (e) => this.#teclar(e);
		this.aoPanorama = () => this.redesenhar();
		window.addEventListener("pointerdown", this.aoApertar, true);
		window.addEventListener("pointermove", this.aoMover, true);
		window.addEventListener("pointerup", this.aoSoltar, true);
		window.addEventListener("keydown", this.aoTeclar, true);
		this.ganchoPan = Hooks.on("canvasPan", this.aoPanorama);
		this.redesenhar();
	}

	desativar() {
		if (!this.ativo) return;
		this.ativo = false;
		if (EditorNoMapa.atual === this) EditorNoMapa.atual = null;
		window.removeEventListener("pointerdown", this.aoApertar, true);
		window.removeEventListener("pointermove", this.aoMover, true);
		window.removeEventListener("pointerup", this.aoSoltar, true);
		window.removeEventListener("keydown", this.aoTeclar, true);
		Hooks.off("canvasPan", this.ganchoPan);
		this.#cancelarOperacao();
		this.grupo = null;
		this.#limpar();
		const board = document.getElementById("board");
		if (board) board.style.cursor = "";
	}

	selecionar(grupo) {
		this.grupo = grupo || null;
		this.redesenhar();
		this.aoSelecionar?.(this.grupo);
	}

	peca() {
		return this.grupo ? (pecasDoQuarto(this.cena).find((p) => p.grupo === this.grupo) ?? null) : null;
	}

	/* ------------------------------------------------------------ */

	#limpar() {
		if (this.contorno && !this.contorno.destroyed) this.contorno.destroy({ children: true });
		this.contorno = null;
	}

	#escala() {
		return canvas.stage?.scale?.x || 1;
	}

	/* Contorno e alças da peça selecionada (ou da prévia durante a operação). */
	redesenhar(geo = null) {
		this.#limpar();
		if (!this.ativo || !this.noQuarto) return;
		const peca = this.peca();
		if (!peca) {
			this.grupo = null;
			return;
		}
		geo ??= geometriaDaPeca(peca);
		const PIXI = globalThis.PIXI;
		const k = 1 / this.#escala();
		const g = new PIXI.Graphics();
		const [l, a] = [geo.largura / 2, geo.altura / 2];
		g.lineStyle(2 * k, 0xc9a227, 1).drawRect(-l, -a, geo.largura, geo.altura);
		const alca = 7 * k;
		g.lineStyle(1.5 * k, 0x1d1230, 1);
		for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.beginFill(0xffffff, 1).drawRect(sx * l - alca, sy * a - alca, alca * 2, alca * 2).endFill();
		const haste = 28 * k;
		g.lineStyle(2 * k, 0xc9a227, 1).moveTo(0, -a).lineTo(0, -a - haste);
		g.lineStyle(1.5 * k, 0x1d1230, 1).beginFill(0xc9a227, 1).drawCircle(0, -a - haste, alca * 1.1).endFill();
		g.position.set(geo.cx, geo.cy);
		g.angle = geo.rotacao;
		g.eventMode = "none";
		this.contorno = g;
		canvas.controls.addChild(g);
	}

	/* Onde está o ponto (em coordenadas da cena) em relação à peça: alça, corpo ou nada. */
	#alvo(p, peca) {
		const geo = geometriaDaPeca(peca);
		const q = girarPonto(p.x - geo.cx, p.y - geo.cy, -geo.rotacao);
		const k = 1 / this.#escala();
		const [l, a] = [geo.largura / 2, geo.altura / 2];
		const perto = 11 * k;
		if (Math.hypot(q.x, q.y + a + 28 * k) <= perto * 1.2) return { tipo: "girar", geo };
		for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
			if (Math.abs(q.x - sx * l) <= perto && Math.abs(q.y - sy * a) <= perto) return { tipo: "canto", sx, sy, geo };
		}
		if (Math.abs(q.x) <= l && Math.abs(q.y) <= a) return { tipo: "mover", geo };
		return null;
	}

	#pecaSob(p) {
		for (const peca of pecasDoQuarto(this.cena)) {
			const geo = geometriaDaPeca(peca);
			const q = girarPonto(p.x - geo.cx, p.y - geo.cy, -geo.rotacao);
			if (Math.abs(q.x) <= geo.largura / 2 && Math.abs(q.y) <= geo.altura / 2) return peca;
		}
		return null;
	}

	#ponto(e) {
		return canvas.canvasCoordinatesFromClient({ x: e.clientX, y: e.clientY });
	}

	#bloquear(e) {
		e.preventDefault();
		e.stopImmediatePropagation();
		e.stopPropagation();
	}

	#apertar(e) {
		if (e.target?.id !== "board" || e.button !== 0 || !this.noQuarto || Posicionador.atual) return;
		const p = this.#ponto(e);
		const selecionada = this.peca();
		let alvo = selecionada ? this.#alvo(p, selecionada) : null;
		let peca = selecionada;
		if (!alvo) {
			/* Token do usuário em cima do móvel: o clique é do token. */
			const token = canvas.tokens?.placeables.some((t) => t.visible && t.isOwner && t.bounds?.contains(p.x, p.y));
			if (token) return;
			peca = this.#pecaSob(p);
			if (!peca) {
				if (this.grupo) this.selecionar(null);
				return;
			}
			this.selecionar(peca.grupo);
			alvo = { tipo: "mover", geo: geometriaDaPeca(peca) };
		}
		this.#bloquear(e);
		/* Sem o comportamento padrão o foco não sai do chat; sem isso, Delete e Esc iriam para o campo de texto. */
		const focado = document.activeElement;
		if (focado instanceof HTMLElement && focado.matches("input, textarea, select, [contenteditable]")) focado.blur();
		this.operacao = { ...alvo, peca, inicio: p, atual: { ...alvo.geo } };
		this.#montarPrevia(peca, alvo.geo);
	}

	#mover(e) {
		if (!this.noQuarto) return;
		const board = document.getElementById("board");
		const p = this.#ponto(e);
		if (!this.operacao) {
			if (e.target?.id !== "board" || Posicionador.atual) return;
			const selecionada = this.peca();
			const alvo = selecionada ? this.#alvo(p, selecionada) : null;
			const sobre = alvo?.tipo ?? (this.#pecaSob(p) ? "mover" : null);
			const cursor = { mover: "move", girar: "grab", canto: "nwse-resize" }[sobre] ?? "";
			if (board && board.dataset.aaCursor !== cursor) {
				board.style.cursor = cursor;
				board.dataset.aaCursor = cursor;
			}
			return;
		}
		this.#bloquear(e);
		const op = this.operacao;
		const g = op.geo;
		const nova = { ...g };
		if (op.tipo === "mover") {
			nova.cx = g.cx + (p.x - op.inicio.x);
			nova.cy = g.cy + (p.y - op.inicio.y);
		} else if (op.tipo === "girar") {
			let angulo = (Math.atan2(p.y - g.cy, p.x - g.cx) * 180) / Math.PI + 90;
			if (e.shiftKey) angulo = Math.round(angulo / 15) * 15;
			nova.rotacao = Math.round(((angulo % 360) + 360) % 360);
		} else if (op.tipo === "canto") {
			/* O canto oposto fica parado; a conta é feita no referencial da peça. */
			const q = girarPonto(p.x - g.cx, p.y - g.cy, -g.rotacao);
			const oposto = { x: (-op.sx * g.largura) / 2, y: (-op.sy * g.altura) / 2 };
			let largura = Math.max(12, Math.abs(q.x - oposto.x));
			let altura = Math.max(12, Math.abs(q.y - oposto.y));
			if (!e.shiftKey) {
				const s = Math.max(largura / g.largura, altura / g.altura);
				largura = Math.max(12, g.largura * s);
				altura = Math.max(12, g.altura * s);
			}
			const centroLocal = { x: oposto.x + (op.sx * largura) / 2, y: oposto.y + (op.sy * altura) / 2 };
			const c = girarPonto(centroLocal.x, centroLocal.y, g.rotacao);
			Object.assign(nova, { cx: g.cx + c.x, cy: g.cy + c.y, largura, altura });
		}
		op.atual = nova;
		this.#atualizarPrevia(nova);
		this.redesenhar(nova);
	}

	async #soltar(e) {
		const op = this.operacao;
		if (!op) return;
		this.#bloquear(e);
		this.operacao = null;
		const g = op.atual;
		const mudou = Math.abs(g.cx - op.geo.cx) > 0.5 || Math.abs(g.cy - op.geo.cy) > 0.5 || Math.abs(g.largura - op.geo.largura) > 0.5 || Math.abs(g.altura - op.geo.altura) > 0.5 || g.rotacao !== op.geo.rotacao;
		if (mudou) {
			try {
				await this.aoAlterar?.(op.peca, g);
			} catch (erro) {
				console.warn(erro);
			}
		}
		this.#desmontarPrevia();
		this.redesenhar();
	}

	#teclar(e) {
		if (!this.grupo || !this.noQuarto) return;
		const alvo = e.target;
		if (alvo instanceof HTMLInputElement || alvo instanceof HTMLTextAreaElement || alvo?.isContentEditable) return;
		if (e.key === "Delete" || e.key === "Backspace") {
			this.#bloquear(e);
			const peca = this.peca();
			this.selecionar(null);
			if (peca) this.aoRemover?.(peca);
		}
	}

	/* Esc: tira a seleção. Devolve true se havia algo selecionado. */
	soltarSelecao() {
		if (this.operacao) {
			this.#cancelarOperacao();
			this.redesenhar();
			return true;
		}
		if (!this.grupo) return false;
		this.selecionar(null);
		return true;
	}

	#cancelarOperacao() {
		this.operacao = null;
		this.#desmontarPrevia();
	}

	/* Prévia: cópias das texturas por cima, e as peças originais esmaecidas. */
	#montarPrevia(peca, geo) {
		this.#desmontarPrevia();
		const PIXI = globalThis.PIXI;
		const raiz = new PIXI.Container();
		raiz.eventMode = "none";
		const camadas = camadasDaPeca(peca).map((c) => {
			const textura = PIXI.Texture.from(c.src);
			const sprite = new PIXI.Sprite(textura);
			sprite.anchor.set(0.5);
			if (c.cobrir) {
				const t = peca.imagem?.object?.texture ?? peca.imagem?.object?.mesh?.texture;
				if (t) sprite.texture = t;
			}
			raiz.addChild(sprite);
			return { ...c, sprite };
		});
		canvas.controls.addChild(raiz);
		this.previa = { raiz, camadas, tiles: peca.tiles };
		for (const t of peca.tiles) if (t.object?.mesh) t.object.mesh.alpha = 0.25;
		this.#atualizarPrevia(geo);
	}

	#atualizarPrevia(geo) {
		if (!this.previa) return;
		const { raiz, camadas } = this.previa;
		raiz.position.set(geo.cx, geo.cy);
		raiz.angle = geo.rotacao;
		for (const c of camadas) {
			const r = c.rect(geo.largura, geo.altura);
			c.sprite.width = r.largura;
			c.sprite.height = r.altura;
		}
	}

	#desmontarPrevia() {
		if (!this.previa) return;
		for (const t of this.previa.tiles) if (t.object?.mesh) t.object.mesh.alpha = t.alpha ?? 1;
		if (!this.previa.raiz.destroyed) this.previa.raiz.destroy({ children: true });
		this.previa = null;
	}
}
