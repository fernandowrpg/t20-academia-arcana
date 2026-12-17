import { MODULO, aoMudarConfiguracao, contextoCatalogo, ehAluno, lerAluno, registrarConfiguracoes } from "./config.mjs";
import { VidaAcademicaApp } from "./apps/vida-academica.mjs";
import { SecretariaApp } from "./apps/secretaria.mjs";
import { CatalogoApp } from "./apps/catalogo.mjs";
import { CalendarioApp } from "./apps/calendario.mjs";
import { GeradorAlunosApp } from "./apps/gerador.mjs";
import { CorreioApp } from "./apps/correio.mjs";
import { AtividadesApp } from "./apps/atividades.mjs";
import { MuralApp } from "./apps/mural.mjs";
import { conferirFicha, conferirFichas, publicarAviso, registrarSocketMural } from "./mural.mjs";
import { darPontos } from "./placar.mjs";
import { ehConversa, migrarRegistroAntigo, registrarGuardas, registrarSocket, sincronizarPermissoes, totalNaoLidas } from "./correio.mjs";
import { PainelAlunosApp } from "./apps/painel-alunos.mjs";
import { PainelAmeacasApp } from "./apps/painel-ameacas.mjs";
import { PainelPlacarApp } from "./apps/painel-placar.mjs";
import { PainelPlanoApp } from "./apps/painel-plano.mjs";
import { PlanosApp } from "./apps/planos.mjs";
import { PainelTesteApp } from "./apps/painel-teste.mjs";
import { PainelCenaApp } from "./apps/painel-cena.mjs";
import { CartaApp, dadosDoToken } from "./apps/carta.mjs";
import { TesteEstendidoApp } from "./apps/teste-estendido.mjs";
import { importarTestes } from "./teste-estendido.mjs";
import { desafioParaTeste, exportarNota, lerDoVault, macroDoTeste, testeParaDesafio } from "./vault.mjs";
import { mostrarTransicao, mostrarTransicaoATodos, registrarSocketTransicao } from "./transicao.mjs";
import { aplicarTemaDoPlano, definirPlanoAtual, anunciarPlano } from "./planos.mjs";
import * as planos from "./data/planos.mjs";
import * as dados from "./data/disciplinas.mjs";
import * as logica from "./logica.mjs";
import * as geracao from "./gerador.mjs";
import { aplicarTema, registrarTema } from "./tema.mjs";
import { completarFichasDosNpcs } from "./fichas.mjs";
import { QuartoApp, dialogoVincularCena } from "./apps/quarto.mjs";
import { ImportarDecoracaoApp } from "./apps/importar-decoracao.mjs";
import { EditorNoMapa, Posicionador, alunoDoQuarto, atualizarCatalogo, ehQuarto, podeDecorar, prepararQuartos, quartoDoAluno, registrarSocketQuarto, vincularQuarto } from "./quarto.mjs";

const atualizarPainelAlunos = foundry.utils.debounce(() => PainelAlunosApp.sincronizar(), 100);
const atualizarPainelAmeacas = foundry.utils.debounce(() => PainelAmeacasApp.sincronizar(), 100);
const atualizarPainelCena = foundry.utils.debounce(() => PainelCenaApp.sincronizar(), 100);
const atualizarCartaDoTurno = foundry.utils.debounce(() => CartaApp.sincronizarTurno(), 50);
const atualizarPainelPlacar = foundry.utils.debounce(() => PainelPlacarApp.sincronizar(), 100);
const atualizarPlano = foundry.utils.debounce(() => {
	aplicarTemaDoPlano();
	PainelPlanoApp.sincronizar();
	PlanosApp.atualizar();
	PainelTesteApp.sincronizar();
	TesteEstendidoApp.atualizar();
}, 100);

let cartasPendentes = 0;

/* Avisa quando chega correspondência nova para os alunos do usuário. */
function conferirCorreio() {
	if (!game.ready) return;
	const total = totalNaoLidas();
	if (total > cartasPendentes) ui.notifications.info(game.i18n.localize("ACADEMIA.Aviso.CorreioNovo"));
	cartasPendentes = total;
}

function abrir(actor) {
	actor ??= canvas?.tokens?.controlled[0]?.actor ?? game.user.character;
	return VidaAcademicaApp.abrir(actor);
}

Hooks.once("init", () => {
	registrarConfiguracoes(CatalogoApp);
	/* Esc cancela a peça que está sendo posicionada antes de o Foundry fechar janelas ou abrir o menu. */
	game.keybindings.register(MODULO, "cancelarDecoracao", {
		name: "Cancelar a peça da decoração",
		hint: "Enquanto uma peça do quarto segue o mouse, cancela o posicionamento.",
		editable: [{ key: "Escape" }],
		precedence: CONST.KEYBINDING_PRECEDENCE.PRIORITY,
		onDown: () => {
			if (Posicionador.atual) {
				Posicionador.cancelar();
				return true;
			}
			return !!EditorNoMapa.atual?.soltarSelecao();
		}
	});
	registrarTema();
	aplicarTema();
	aoMudarConfiguracao(() => {
		VidaAcademicaApp.atualizarTodas();
		SecretariaApp.atualizar();
		CalendarioApp.atualizar();
		CorreioApp.atualizar();
		AtividadesApp.atualizar();
		MuralApp.atualizar();
		MuralApp.conferirNovidades();
		conferirCorreio();
		atualizarPainelPlacar();
		atualizarPainelAlunos();
		atualizarPainelAmeacas();
		atualizarPainelCena();
		atualizarCartaDoTurno();
		if (game.ready) atualizarPlano();
		QuartoApp.atualizarTodas();
	});
	game.modules.get(MODULO).api = {
		abrir,
		secretaria: () => SecretariaApp.abrir(),
		catalogo: () => new CatalogoApp().render({ force: true }),
		calendario: () => CalendarioApp.abrir(),
		gerador: () => GeradorAlunosApp.abrir(),
		/* Põe raça, classe do compêndio e origem nas fichas dos alunos gerados antes da 1.25.0. */
		completarFichas: () => completarFichasDosNpcs(),
		correio: (opcoes) => CorreioApp.abrir(opcoes),
		atividades: () => AtividadesApp.abrir(),
		/* Mural do Grêmio Estudantil; aviso({ titulo, texto, gremio, autor (id da ficha do professor) | cargo + nomeAutor }). */
		mural: () => MuralApp.abrir(),
		aviso: (dados) => publicarAviso(dados),
		darPontos: (gremio, pontos, motivo) => darPontos(gremio, pontos, motivo),
		painelAlunos: () => PainelAlunosApp.sincronizar(),
		painelAmeacas: () => PainelAmeacasApp.sincronizar(),
		painelPlacar: () => PainelPlacarApp.sincronizar(),
		painelPlano: () => PainelPlanoApp.sincronizar(),
		planos: (id) => PlanosApp.abrir(id),
		painelTeste: () => PainelTesteApp.sincronizar(),
		painelCena: () => PainelCenaApp.sincronizar(),
		/* Carta de personagem: carta(token) mostra a todos (mestre) ou só para si; carta(null) tira. */
		carta: (token) => (token ? (game.user.isGM ? CartaApp.mostrarATodos(token) : CartaApp.mostrar(dadosDoToken(token.document ?? token, "manual"))) : CartaApp.esconderDeTodos()),
		testeEstendido: () => TesteEstendidoApp.abrir(),
		/* Usada pelas macros das notas do Vault: cria ou atualiza (pelo título) o teste, guarda e mostra a todos. */
		desafio: async (dados, { mostrar = true } = {}) => {
			if (!game.user.isGM) return ui.notifications.warn(game.i18n.localize("ACADEMIA.Aviso.SomenteMestreTeste"));
			const [teste] = await importarTestes([{ teste: desafioParaTeste(dados), progresso: dados?.progresso ?? null }], { mostrar });
			if (teste) ui.notifications.info(`Teste estendido na tela: ${teste.titulo || "sem título"}.`);
			return teste ?? null;
		},
		vault: { lerDoVault, exportarNota, macroDoTeste, desafioParaTeste, testeParaDesafio },
		quarto: (alvo) => {
			const actor = alvo instanceof Actor ? alvo : null;
			const cena = actor ? quartoDoAluno(actor) : (alvo ?? canvas.scene);
			return actor && !cena ? QuartoApp.abrirDoAluno(actor) : QuartoApp.abrir(cena);
		},
		quartos: { alunoDoQuarto, quartoDoAluno, vincularQuarto, atualizarCatalogo, importar: () => ImportarDecoracaoApp.abrir() },
		transicao: (id) => mostrarTransicao(id),
		transicaoParaTodos: (id) => mostrarTransicaoATodos(id),
		irParaPlano: (id) => definirPlanoAtual(id),
		anunciarPlano: (id) => anunciarPlano(id),
		dadosPlanos: planos,
		lerAluno,
		contextoCatalogo,
		dados,
		logica,
		geracao
	};
});

Hooks.once("ready", () => {
	if (game.system.id !== "tormenta20") {
		console.warn(`${MODULO} | Este módulo foi feito para o sistema Tormenta20; sistema atual: ${game.system.id}`);
	}
	registrarSocket();
	registrarSocketTransicao();
	registrarSocketQuarto();
	registrarSocketMural();
	CartaApp.registrarSocket();
	registrarGuardas();
	migrarRegistroAntigo().then(() => sincronizarPermissoes());
	cartasPendentes = totalNaoLidas();
	PainelAlunosApp.sincronizar();
	PainelAmeacasApp.sincronizar();
	PainelPlacarApp.sincronizar();
	aplicarTemaDoPlano();
	PainelPlanoApp.sincronizar();
	PainelTesteApp.sincronizar();
	PainelCenaApp.sincronizar();
	CartaApp.sincronizarTurno();
	MuralApp.conferirNovidades();
	/* O que mudou nas fichas enquanto o mestre estava fora entra no mural agora. */
	conferirFichas();
	/* Quartos prontos para os alunos decorarem mesmo quando o mestre sair. */
	prepararQuartos();
});

Hooks.on("updateSetting", (configuracao) => {
	if (configuracao.key === `${MODULO}.decoracaoJogadores`) prepararQuartos();
});

Hooks.on("updateActor", (actor, mudancas) => {
	if (foundry.utils.hasProperty(mudancas, `flags.${MODULO}`) || foundry.utils.hasProperty(mudancas, `flags.-=${MODULO}`)) conferirFicha(actor);
	atualizarPainelAlunos();
	if (foundry.utils.hasProperty(mudancas, `flags.${MODULO}`)) atualizarPainelPlacar();
	atualizarPainelAmeacas();
	atualizarPainelCena();
	if ("name" in mudancas) CalendarioApp.atualizar();
	if ("ownership" in mudancas && ehAluno(actor)) sincronizarPermissoes();
	if (!foundry.utils.hasProperty(mudancas, `flags.${MODULO}`)) return;
	VidaAcademicaApp.atualizar(actor);
	SecretariaApp.atualizar();
	CalendarioApp.atualizar();
	CorreioApp.atualizar();
});

/* O correio vive em notas: qualquer mudança nelas atualiza a janela, o contador e o aviso. */
const atualizarCorreio = foundry.utils.debounce(() => {
	CorreioApp.atualizar();
	conferirCorreio();
	PainelAlunosApp.sincronizar();
}, 100);

for (const gancho of ["createJournalEntry", "updateJournalEntry", "deleteJournalEntry"]) {
	Hooks.on(gancho, (nota) => ehConversa(nota) && atualizarCorreio());
}
for (const gancho of ["createJournalEntryPage", "updateJournalEntryPage", "deleteJournalEntryPage"]) {
	Hooks.on(gancho, (pagina) => ehConversa(pagina.parent) && atualizarCorreio());
}

Hooks.on("createActor", (actor) => {
	if (!ehAluno(actor)) return;
	conferirFicha(actor);
	atualizarPainelPlacar();
	SecretariaApp.atualizar();
	CalendarioApp.atualizar();
});

Hooks.on("deleteActor", () => {
	conferirFichas();
	atualizarPainelPlacar();
	SecretariaApp.atualizar();
	CalendarioApp.atualizar();
	atualizarPainelAlunos();
});

for (const gancho of [
	"createCombat",
	"updateCombat",
	"deleteCombat",
	"combatStart",
	"createCombatant",
	"updateCombatant",
	"deleteCombatant",
	"updateActorDelta",
	"createActiveEffect",
	"updateActiveEffect",
	"deleteActiveEffect",
	"canvasReady"
]) {
	Hooks.on(gancho, atualizarPainelAmeacas);
}

/* Carta de quem está na vez: troca com o turno e sai quando o combate acaba. */
for (const gancho of ["updateCombat", "deleteCombat", "combatStart", "updateCombatant", "deleteCombatant", "canvasReady"]) {
	Hooks.on(gancho, atualizarCartaDoTurno);
}

/* Painel da cena: tokens entrando, saindo ou mudando na cena que está na tela. */
for (const gancho of ["createToken", "updateToken", "deleteToken"]) {
	Hooks.on(gancho, (token) => token.parent === canvas?.scene && atualizarPainelCena());
}
for (const gancho of ["canvasReady", "updateActorDelta", "createActor", "updateActor"]) {
	Hooks.on(gancho, atualizarPainelCena);
}
/* Barras de PV e PM acima da carta. */
const atualizarBarrasDaCarta = foundry.utils.debounce(() => CartaApp.atualizarBarras(), 100);
for (const gancho of ["updateActor", "updateActorDelta", "updateToken"]) {
	Hooks.on(gancho, atualizarBarrasDaCarta);
}

/* O painel da cena destaca o personagem cuja carta está na tela. */
Hooks.on(`${MODULO}.carta`, atualizarPainelCena);

Hooks.on("updateToken", (token, mudancas) => {
	if ("disposition" in mudancas || "name" in mudancas) atualizarPainelAmeacas();
});

/* HUD do token (botão direito): o mestre mostra ou tira a carta do personagem para todos. */
Hooks.on("renderTokenHUD", (hud, html) => {
	if (!game.user.isGM) return;
	const raiz = html instanceof HTMLElement ? html : html?.[0];
	const coluna = raiz?.querySelector(".col.left") ?? raiz?.querySelector(".col.right");
	const token = hud.object?.document;
	if (!coluna || !token?.actor || coluna.querySelector(".aa-hud-carta")) return;
	const naTela = CartaApp.atual?.tokenId === token.id;
	const botao = document.createElement("button");
	botao.type = "button";
	botao.className = `control-icon aa-hud-carta${naTela ? " active" : ""}`;
	botao.dataset.tooltip = naTela ? "Tirar a carta da tela de todos" : "Mostrar a carta a todos";
	botao.innerHTML = '<i class="fa-solid fa-id-badge"></i>';
	botao.addEventListener("click", (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		CartaApp.alternar(token);
		hud.close?.();
	});
	coluna.append(botao);
});

Hooks.on("getActorSheetHeaderButtons", (sheet, botoes) => {
	const actor = sheet.actor ?? sheet.document;
	if (!actor || (actor.type !== "character" && !ehAluno(actor))) return;
	if (!game.user.isGM && !ehAluno(actor)) return;
	botoes.unshift({
		label: game.i18n.localize("ACADEMIA.BotaoFicha"),
		class: "academia-arcana-ficha",
		icon: "fa-solid fa-hat-wizard",
		onclick: () => VidaAcademicaApp.abrir(actor)
	});
});

Hooks.on("getHeaderControlsActorSheetV2", (sheet, controles) => {
	const actor = sheet.document;
	if (!actor || (actor.type !== "character" && !ehAluno(actor))) return;
	if (!game.user.isGM && !ehAluno(actor)) return;
	controles.unshift({
		label: "ACADEMIA.BotaoFicha",
		icon: "fa-solid fa-hat-wizard",
		action: "academiaArcana",
		onClick: () => VidaAcademicaApp.abrir(actor)
	});
});

Hooks.on("renderActorDirectory", (app, html) => {
	const raiz = html instanceof HTMLElement ? html : html?.[0];
	if (!raiz || raiz.querySelector(".academia-arcana-diretorio")) return;
	const destino = raiz.querySelector(".header-actions") ?? raiz.querySelector(".directory-header");
	if (!destino) return;
	const botao = document.createElement("button");
	botao.type = "button";
	botao.className = "academia-arcana-diretorio";
	if (game.user.isGM) {
		botao.innerHTML = `<i class="fa-solid fa-building-columns"></i> ${game.i18n.localize("ACADEMIA.Secretaria")}`;
		botao.addEventListener("click", () => SecretariaApp.abrir());
	} else {
		if (!game.user.character || !ehAluno(game.user.character)) return;
		botao.innerHTML = `<i class="fa-solid fa-hat-wizard"></i> ${game.i18n.localize("ACADEMIA.VidaAcademica")}`;
		botao.addEventListener("click", () => VidaAcademicaApp.abrir(game.user.character));
	}
	destino.append(botao);
});

/* ---------------------------------------------------------------- */
/*  Dormitórios                                                     */
/* ---------------------------------------------------------------- */

for (const documento of ["Tile", "AmbientLight"]) {
	for (const acao of ["create", "update", "delete"]) {
		Hooks.on(`${acao}${documento}`, (doc) => doc.parent && QuartoApp.atualizar(doc.parent.id));
	}
}

Hooks.on("updateScene", (cena, mudancas) => {
	QuartoApp.atualizar(cena.id);
	if (foundry.utils.hasProperty(mudancas, `flags.${MODULO}`)) atualizarPainelAlunos();
});
Hooks.on("canvasReady", () => QuartoApp.atualizarTodas());

/* Menu da cena (diretório de cenas): vincular a um aluno e decorar. */
function opcoesDaCena(app, opcoes) {
	const cenaDe = (li) => {
		const el = li instanceof HTMLElement ? li : li?.[0];
		return game.scenes.get(el?.dataset.entryId ?? el?.dataset.documentId ?? el?.dataset.sceneId);
	};
	opcoes.push(
		{
			name: "Vincular quarto a um aluno",
			icon: '<i class="fa-solid fa-bed"></i>',
			condition: () => game.user.isGM,
			callback: (li) => {
				const cena = cenaDe(li);
				if (cena) dialogoVincularCena(cena);
			}
		},
		{
			name: "Decorar quarto",
			icon: '<i class="fa-solid fa-couch"></i>',
			condition: (li) => {
				const cena = cenaDe(li);
				return ehQuarto(cena) && podeDecorar(cena);
			},
			callback: (li) => QuartoApp.abrir(cenaDe(li))
		}
	);
}
Hooks.on("getSceneContextOptions", opcoesDaCena);
Hooks.on("getSceneDirectoryEntryContext", opcoesDaCena);
Hooks.on("getSceneNavigationContext", opcoesDaCena);

/* Botão "Decorar quarto" nos controles de token quando a cena atual é um quarto que o usuário pode decorar. */
Hooks.on("getSceneControlButtons", (controles) => {
	const cena = canvas?.scene;
	if (!ehQuarto(cena) || !podeDecorar(cena)) return;
	const tokens = controles.tokens ?? controles.token;
	if (!tokens?.tools) return;
	tokens.tools.academiaQuarto = {
		name: "academiaQuarto",
		title: "Decorar quarto",
		icon: "fa-solid fa-couch",
		order: Object.keys(tokens.tools).length + 1,
		button: true,
		onChange: () => QuartoApp.abrir(canvas.scene)
	};
});
Hooks.on("canvasReady", () => ui.controls?.render?.());
