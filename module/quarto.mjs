import { MODULO, ehAluno, opcao } from "./config.mjs";

/*
 * Dormitórios: cada cena de quarto fica vinculada a um aluno (flag "quarto" na cena).
 * O dono do aluno decora o quarto com móveis (tiles), quadros (tile da imagem + tile da moldura)
 * e luzes do Foundry (AmbientLight), além de ajustar a escuridão da cena.
 *
 * Jogadores não criam tiles nem luzes por conta própria: cada pedido vai ao mestre conectado pelo socket,
 * que confere se o quarto é mesmo do aluno daquele usuário e só mexe no que foi criado pela decoração.
 */

export const FLAG_QUARTO = "quarto";
export const FLAG_DECOR = "decoracao";
const EVENTO = `module.${MODULO}`;
/* Imagens enviadas pelos alunos: quadros e móveis próprios, uma pasta por aluno. */
const PASTAS_ENVIO = { quadro: ["assets/academia-arcana/quadros", "imagens"], movel: ["assets/academia-arcana/moveis", "moveis"] };
const TIPOS = new Set(["Tile", "AmbientLight"]);
const EXTENSOES = /\.(webp|png|jpe?g|gif|svg|avif)$/i;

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
	return cena.update(mudancas);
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
		if (!d) continue;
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
	return (cena?.lights ?? []).filter((l) => decoracaoDe(l));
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
	dia: { rotulo: "Luz do dia", icone: "fa-solid fa-sun", cor: "#fff4d6", raio: 8, brilho: 0.6, intensidade: 0.25, animacao: "", velocidade: 1 }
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

/* Dados de uma AmbientLight a partir dos campos simples da interface. */
export function dadosDaLuz({ x, y, cor, raio, brilho, intensidade, animacao, velocidade, nome, preset }, cena = canvas.scene) {
	const unidade = cena?.grid?.distance || 1;
	const dim = Math.max(0.25, Number(raio) || 1) * unidade;
	return {
		x: Math.round(x),
		y: Math.round(y),
		config: {
			dim,
			bright: dim * Math.min(1, Math.max(0, Number(brilho) || 0)),
			color: cor || null,
			alpha: Math.min(1, Math.max(0, Number(intensidade) || 0)),
			animation: { type: animacao || null, speed: Number(velocidade) || 1, intensity: 5 }
		},
		flags: { [MODULO]: { [FLAG_DECOR]: { tipo: "luz", nome: nome || "", preset: preset || "" } } }
	};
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

/* Executa direto se for o mestre; senão pede ao mestre conectado e espera a resposta. */
export async function pedir(acao, dados) {
	if (game.user.isGM) return executar(acao, dados, game.user);
	if (!game.users.activeGM) {
		ui.notifications.warn("A decoração precisa do mestre conectado.");
		throw new Error("sem mestre");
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
	if (d.hidden !== undefined) out.hidden = !!d.hidden;
	if (d.config) {
		const c = d.config;
		out.config = {};
		for (const k of ["dim", "bright", "alpha"]) if (c[k] !== undefined) out.config[k] = Math.max(0, Number(c[k]) || 0);
		if (c.color !== undefined) out.config.color = c.color || null;
		if (c.animation) out.config.animation = { type: c.animation.type || null, speed: Number(c.animation.speed) || 1, intensity: Number(c.animation.intensity) || 5 };
		if (out.config.dim !== undefined) out.config.dim = Math.min(out.config.dim, 60);
	}
	return out;
}

function flagsDecoracao(d) {
	const f = d?.flags?.[MODULO]?.[FLAG_DECOR] ?? {};
	const limpo = {};
	for (const k of ["tipo", "grupo", "nome", "moldura", "formato", "preset"]) if (f[k] !== undefined) limpo[k] = String(f[k]).slice(0, 120);
	if (!limpo.tipo) limpo.tipo = "movel";
	return { [MODULO]: { [FLAG_DECOR]: limpo } };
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
async function executar(acao, dados, usuario) {
	const cena = game.scenes.get(dados?.cena);
	if (!cena) throw new Error("Quarto não encontrado.");
	if (!podeDecorar(cena, usuario)) throw new Error("Você não pode decorar este quarto.");
	const tipo = dados.tipo;
	if (["criar", "atualizar", "remover"].includes(acao) && !TIPOS.has(tipo)) throw new Error("Tipo inválido.");
	const colecao = tipo === "Tile" ? cena.tiles : cena.lights;
	const daDecoracao = (id) => {
		const doc = colecao.get(id);
		if (!doc || !decoracaoDe(doc)) throw new Error("Só dá para mexer nas peças da decoração.");
		return doc;
	};
	const opcoes = { academiaUsuario: usuario.id };

	switch (acao) {
		case "criar": {
			const docs = (dados.docs ?? []).slice(0, 20).map((d) => ({
				...(tipo === "Tile" ? limparTile(d) : limparLuz(d)),
				flags: flagsDecoracao(d)
			}));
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
			await cena.deleteEmbeddedDocuments(tipo, ids, opcoes);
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
		if (luz) luz.raioInicial = luz.raioPx;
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
			const g = new PIXI.Graphics();
			const cor = Number(`0x${(this.luz.cor || "#ffffff").replace("#", "").slice(0, 6)}`);
			g.beginFill(cor, 0.18).lineStyle(3, cor, 0.9).drawCircle(0, 0, this.luz.raioPx).endFill();
			g.beginFill(cor, 0.35).lineStyle(0).drawCircle(0, 0, Math.max(6, this.luz.raioPx * (this.luz.brilho || 0.3))).endFill();
			g.beginFill(0xffffff, 1).lineStyle(2, 0x000000, 0.8).drawCircle(0, 0, 8).endFill();
			this.conteudo.addChild(g);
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
			} else if (!this.luz) {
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
		ui.notifications.info(this.luz ? "Clique no mapa para pôr a luz. Ctrl + roda muda o alcance; botão direito ou Esc cancela." : "Clique no mapa para soltar. Roda gira (Shift: 1°), Ctrl + roda muda o tamanho; botão direito ou Esc cancela.");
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
			const filho = this.conteudo.children[0];
			const escala = this.luz.raioPx / this.luz.raioInicial;
			filho.scale.set(escala);
		} else {
			this.contorno.lineStyle(2, 0xc9a227, 0.9).drawRect(-this.largura / 2, -this.altura / 2, this.largura, this.altura);
		}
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
