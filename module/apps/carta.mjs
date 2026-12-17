import { MODULO, estadoPainel, opcao } from "../config.mjs";
import { recurso } from "../logica.mjs";
import { PainelFlutuante } from "./painel.mjs";

/*
 * Carta de personagem: a arte de um personagem como uma carta no lado esquerdo da tela, que entra
 * de costas e vira (flip) para mostrar a frente. O mestre mostra a carta a todos pelo painel da cena
 * ou pelo HUD do token; no combate, a carta de quem está na vez aparece sozinha e sai quando o turno passa.
 * É um painel flutuante: arrasta pelo topo e minimiza num ícone redondo com a arte, com PV e PM num anel em volta.
 */

const EVENTO = `module.${MODULO}`;
const ARTE_PADRAO = "icons/svg/mystery-man.svg";
const LARGURA = 230;
const SAIDA_MS = 600;

/* A arte da carta: o retrato do personagem; sem retrato próprio, a imagem do token. */
export function arteDoToken(token) {
	const retrato = token?.actor?.img;
	if (retrato && retrato !== ARTE_PADRAO) return retrato;
	return token?.texture?.src || retrato || ARTE_PADRAO;
}

/* Disposição do token: a borda da carta muda de cor com ela. */
export const DISPOSICOES = {
	[CONST.TOKEN_DISPOSITIONS.SECRET]: { chave: "secreto", nome: "Secreto" },
	[CONST.TOKEN_DISPOSITIONS.HOSTILE]: { chave: "hostil", nome: "Hostil" },
	[CONST.TOKEN_DISPOSITIONS.NEUTRAL]: { chave: "neutro", nome: "Neutro" },
	[CONST.TOKEN_DISPOSITIONS.FRIENDLY]: { chave: "amistoso", nome: "Amistoso" }
};

export function disposicaoDoToken(token) {
	return DISPOSICOES[token?.disposition] ?? DISPOSICOES[CONST.TOKEN_DISPOSITIONS.NEUTRAL];
}

export function dadosDoToken(token, origem) {
	const disp = disposicaoDoToken(token);
	return { tokenId: token.id, cena: token.parent?.id ?? null, img: arteDoToken(token), nome: token.name, disposicao: disp.chave, disposicaoNome: disp.nome, origem };
}

const ESTADO_PV = { ileso: "Ileso", leve: "Ferido leve", ferido: "Ferido", critico: "Estado grave", caido: "Caído" };

/* Barras de PV e PM na base da carta, sem números: só a proporção e, no PV, o estado.
 * Minimizada, viram um anel em volta do ícone: o PV por dentro (raio 41) e o PM por fora (raio 47). */
function barrasDoToken(token) {
	/* Personagens de jogador mostram sempre; os do mestre, só se ele liberou (o mestre sempre vê). */
	if (!token?.actor) return [];
	if (!game.user.isGM && !token.actor.hasPlayerOwner && !token.getFlag(MODULO, "barrasCarta")) return [];
	const atributos = token?.actor?.system?.attributes ?? {};
	const barras = [];
	const pv = recurso(atributos.pv);
	if (pv?.max > 0) barras.push({ tipo: "pv", raio: 41, pct: pv.pct, faixa: pv.faixa, dica: `Vida: ${ESTADO_PV[pv.faixa]}` });
	const pm = recurso(atributos.pm);
	if (pm?.max > 0) barras.push({ tipo: "pm", raio: 47, pct: pm.pct, faixa: pm.faixa, dica: "Mana" });
	return barras;
}

/* Espera a imagem carregar (até um limite), para a carta virar já com a arte. */
async function precarregar(src) {
	const img = new Image();
	img.src = src;
	try {
		await Promise.race([img.decode(), new Promise((r) => setTimeout(r, 1500))]);
	} catch {
		/* Imagem quebrada: a carta aparece mesmo assim. */
	}
}

export class CartaApp extends PainelFlutuante {
	static CHAVE = "carta";

	static instancia = null;

	/* Carta na tela neste navegador: { tokenId, img, nome, origem: "manual" | "turno" }. */
	static dados = null;

	static #geracao = 0;

	/* Vez do combate que já ganhou carta, para não repetir a cada atualização do combate. */
	static #ultimoTurno = null;

	/* Origem da carta que está carregando a arte para entrar, se houver. */
	static #pendente = null;

	static deveExibir() {
		return !!this.dados;
	}

	static get atual() {
		return this.dados;
	}

	static DEFAULT_OPTIONS = {
		classes: ["aa-carta-painel"],
		actions: {
			fecharCarta: CartaApp.#fecharCarta
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/carta.hbs` }
	};

	posicaoPadrao() {
		const controles = document.getElementById("scene-controls")?.getBoundingClientRect();
		const left = Math.round((controles?.right || 60) + 16);
		return { left, top: Math.max(60, Math.round(window.innerHeight / 2 - (LARGURA * 1.4) / 2)) };
	}

	async _prepareContext() {
		const d = this.constructor.dados ?? {};
		return {
			gm: game.user.isGM,
			img: d.img,
			nome: d.nome || "Personagem",
			turno: d.origem === "turno",
			disposicaoNome: d.disposicaoNome,
			barras: barrasDoToken(this.constructor.token),
			minimizado: this.minimizado
		};
	}

	async _onRender(context, options) {
		await super._onRender(context, options);
		this.element.classList.toggle("no-turno", context.turno);
		/* As cores e o desenho vêm do plano atual (body[data-aa-plano]); a borda, da disposição do token. */
		this.element.dataset.aaDisp = this.constructor.dados?.disposicao ?? "neutro";
		this.element.classList.remove("saindo");
		if (!context.minimizado) this.element.classList.remove("nova");
	}

	/* Token da carta na tela: na cena guardada ou, sem ela, na cena que está na tela. */
	static get token() {
		const d = this.dados;
		if (!d?.tokenId) return null;
		return game.scenes.get(d.cena)?.tokens.get(d.tokenId) ?? canvas?.scene?.tokens.get(d.tokenId) ?? null;
	}

	/* Atualiza as barras no lugar, sem renderizar de novo (renderizar repetiria o flip). */
	static atualizarBarras() {
		const el = this.instancia?.element;
		if (!el || !this.dados) return;
		const barras = barrasDoToken(this.token);
		const atuais = el.querySelectorAll(".aa-carta-barras .aa-barra");
		const aneis = el.querySelectorAll(".aa-carta-anel .aa-anel");
		if (atuais.length !== barras.length || aneis.length !== barras.length) return this.instancia.render();
		barras.forEach((b, i) => {
			const barra = atuais[i];
			barra.className = `aa-barra aa-barra-${b.tipo} faixa-${b.faixa}`;
			barra.dataset.tooltip = b.dica;
			barra.querySelector(".aa-barra-nivel").style.width = `${b.pct}%`;
			/* O anel do ícone minimizado acompanha as barras. */
			aneis[i].setAttribute("class", `aa-anel aa-anel-${b.tipo} faixa-${b.faixa}`);
			aneis[i].querySelector(".aa-anel-nivel").setAttribute("stroke-dasharray", `${b.pct} 100`);
		});
	}

	/* Mostra a carta neste navegador. Se estiver minimizada, só o ícone troca de arte e pisca. */
	static async mostrar({ tokenId = null, cena = null, img, nome, disposicao = "neutro", disposicaoNome = "Neutro", origem = "manual" }) {
		if (!img) return;
		const minha = ++this.#geracao;
		this.#pendente = origem;
		await precarregar(img);
		if (minha !== this.#geracao) return;
		this.#pendente = null;
		this.dados = { tokenId, cena, img, nome, disposicao, disposicaoNome, origem };
		this.sincronizar();
		Hooks.callAll(`${MODULO}.carta`, this.dados);
		const app = this.instancia;
		if (app && estadoPainel(this.CHAVE).minimizado) {
			app.element?.classList.remove("nova");
			void app.element?.offsetWidth;
			app.element?.classList.add("nova");
		}
	}

	/* Tira a carta da tela (virando de costas). Com origem, só tira se a carta for daquela origem. */
	static async esconder({ origem = null } = {}) {
		/* Uma carta ainda carregando a arte também conta: o novo número de geração a cancela. */
		const naTela = this.dados?.origem ?? this.#pendente;
		if (!naTela || (origem && naTela !== origem)) return;
		const minha = ++this.#geracao;
		this.#pendente = null;
		this.dados = null;
		Hooks.callAll(`${MODULO}.carta`, null);
		const el = this.instancia?.element;
		if (el && !el.classList.contains("minimizado")) {
			el.classList.add("saindo");
			await new Promise((r) => setTimeout(r, SAIDA_MS));
		}
		if (minha === this.#geracao) this.sincronizar();
	}

	/* O mestre mostra a carta do token a todos os conectados (ele incluído). */
	static mostrarATodos(token) {
		const doc = token?.document ?? token;
		if (!doc) return;
		const dados = dadosDoToken(doc, "manual");
		if (game.user.isGM) game.socket.emit(EVENTO, { acao: "cartaMostrar", ...dados });
		return this.mostrar(dados);
	}

	static esconderDeTodos() {
		if (game.user.isGM) game.socket.emit(EVENTO, { acao: "cartaEsconder" });
		return this.esconder();
	}

	/* O mesmo clique mostra a carta do token ou a tira, se já for ela. */
	static alternar(token) {
		const doc = token?.document ?? token;
		if (!doc) return;
		if (this.dados?.tokenId === doc.id) return this.esconderDeTodos();
		return this.mostrarATodos(doc);
	}

	/* Combate: a carta de quem está na vez. Cada navegador decide sozinho; ocultos só aparecem ao mestre. */
	static sincronizarTurno() {
		if (!game.ready) return;
		/* Logo depois de apagar o combate, o rastreador ainda o aponta como visto: só vale um combate que existe. */
		let combate = game.combats?.viewed;
		if (!combate || !game.combats.has(combate.id)) combate = game.combat;
		const combatente = opcao("cartaNoTurno") && combate?.started ? combate.combatant : null;
		const token = combatente?.token;
		const valido = token && (!combatente.hidden || game.user.isGM);
		/* Só age quando a vez muda: uma carta mostrada à mão no meio do turno fica até o próximo. */
		const chave = valido ? `${combate.id}.${combatente.id}.${combate.round}.${combate.turn}` : null;
		if (chave === this.#ultimoTurno) return;
		this.#ultimoTurno = chave;
		if (!valido) return this.esconder({ origem: "turno" });
		return this.mostrar(dadosDoToken(token, "turno"));
	}

	static registrarSocket() {
		game.socket.on(EVENTO, (dados) => {
			if (dados?.acao === "cartaMostrar") this.mostrar(dados);
			else if (dados?.acao === "cartaEsconder") this.esconder();
		});
	}

	static #fecharCarta() {
		if (game.user.isGM) CartaApp.esconderDeTodos();
		else CartaApp.esconder();
	}
}
