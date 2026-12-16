import { recurso } from "../logica.mjs";
import { MODULO, opcao } from "../config.mjs";
import { PainelFlutuante, barra } from "./painel.mjs";
import { CartaApp, arteDoToken, dadosDoToken, disposicaoDoToken } from "./carta.mjs";

/*
 * Painel da cena: os personagens do mestre (tokens com ficha e sem jogador dono) na cena que está
 * na tela, separados do painel dos alunos. Clicar no retrato mostra a arte como carta a todos.
 */

const LARGURA = 260;

function personagensDaCena() {
	const cena = canvas?.scene;
	if (!cena) return [];
	return cena.tokens
		.filter((t) => t.actor && !t.actor.hasPlayerOwner && (game.user.isGM || !t.hidden))
		.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export class PainelCenaApp extends PainelFlutuante {
	static CHAVE = "cena";

	static instancia = null;

	static deveExibir() {
		if (!opcao("painelCena")) return false;
		if (!game.user.isGM && !opcao("cenaJogadores")) return false;
		return personagensDaCena().length > 0;
	}

	static DEFAULT_OPTIONS = {
		classes: ["aa-painel-cena"],
		actions: {
			carta: PainelCenaApp.#carta,
			focar: PainelCenaApp.#focar,
			ocultar: PainelCenaApp.#ocultar,
			alternarBarras: PainelCenaApp.#alternarBarras,
			abrirFicha: PainelCenaApp.#abrirFicha
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/painel-cena.hbs`, scrollable: [".aa-painel-lista"] }
	};

	posicaoPadrao() {
		const lateral = document.getElementById("sidebar")?.getBoundingClientRect();
		return { left: Math.round((lateral?.left || window.innerWidth) - LARGURA - 16), top: Math.round(window.innerHeight * 0.45) };
	}

	async _prepareContext() {
		const gm = game.user.isGM;
		const naCarta = CartaApp.atual?.tokenId;
		const personagens = personagensDaCena().map((t) => {
			const disp = disposicaoDoToken(t);
			const pv = recurso(t.actor.system?.attributes?.pv);
			return {
				id: t.id,
				nome: t.name,
				img: arteDoToken(t),
				disposicao: disp.chave,
				disposicaoNome: disp.nome,
				oculto: t.hidden,
				barrasJogadores: !!t.getFlag(MODULO, "barrasCarta"),
				naCarta: t.id === naCarta,
				ficha: t.actor.testUserPermission(game.user, "LIMITED"),
				barras: gm && pv?.max > 0 ? [barra("pv", "PV", pv)] : []
			};
		});
		return { gm, cena: canvas.scene?.navName || canvas.scene?.name || "", recolhido: this.recolhido, minimizado: this.minimizado, personagens, total: personagens.length };
	}

	#token(alvo) {
		return canvas.scene?.tokens.get(alvo.closest("[data-token]")?.dataset.token);
	}

	/* Mestre: mostra (ou tira) a carta para todos. Jogador: só para si. */
	static #carta(event, alvo) {
		const token = this.#token(alvo);
		if (!token) return;
		if (game.user.isGM) return CartaApp.alternar(token);
		if (CartaApp.atual?.tokenId === token.id) return CartaApp.esconder();
		return CartaApp.mostrar(dadosDoToken(token, "manual"));
	}

	static #focar(event, alvo) {
		const token = this.#token(alvo)?.object;
		if (!token) return;
		if (token.isOwner) token.control({ releaseOthers: true });
		canvas.animatePan({ x: token.center.x, y: token.center.y });
	}

	static #ocultar(event, alvo) {
		const token = this.#token(alvo);
		if (game.user.isGM && token) token.update({ hidden: !token.hidden });
	}

	/* Libera (ou esconde) para os jogadores as barras de PV e PM na carta deste personagem. */
	static #alternarBarras(event, alvo) {
		const token = this.#token(alvo);
		if (game.user.isGM && token) token.setFlag(MODULO, "barrasCarta", !token.getFlag(MODULO, "barrasCarta"));
	}

	static #abrirFicha(event, alvo) {
		const actor = this.#token(alvo)?.actor;
		if (actor?.testUserPermission(game.user, "LIMITED")) actor.sheet.render(true);
	}
}
