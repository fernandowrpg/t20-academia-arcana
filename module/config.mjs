import { DISCIPLINAS } from "./data/disciplinas.mjs";
import { configPadrao, montarCatalogo, normalizarPersonalizada, novoAluno, periciasDoCatalogo } from "./logica.mjs";
import { atualizarResumoNpc, periciasTreinadas } from "./gerador.mjs";

export const MODULO = "t20-academia-arcana";
export const FLAG = "aluno";

const ouvintes = new Set();

export function aoMudarConfiguracao(fn) {
	ouvintes.add(fn);
}

function notificar() {
	for (const fn of ouvintes) fn();
}

export function registrarConfiguracoes(CatalogoApp) {
	const numero = (chave, padrao, min, max) =>
		game.settings.register(MODULO, chave, {
			name: `ACADEMIA.Config.${chave}.Nome`,
			hint: `ACADEMIA.Config.${chave}.Dica`,
			scope: "world",
			config: true,
			type: new foundry.data.fields.NumberField({ min, max, step: 1, integer: true, nullable: false, initial: padrao }),
			default: padrao,
			onChange: notificar
		});

	numero("minDisciplinas", 3, 0, 20);
	numero("maxDisciplinas", 6, 0, 30);
	numero("semestresRegulares", 8, 1, 20);
	numero("maxSemestres", 10, 1, 30);

	game.settings.register(MODULO, "jogadoresMatriculam", {
		name: "ACADEMIA.Config.jogadoresMatriculam.Nome",
		hint: "ACADEMIA.Config.jogadoresMatriculam.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	game.settings.register(MODULO, "usarNotas", {
		name: "ACADEMIA.Config.usarNotas.Nome",
		hint: "ACADEMIA.Config.usarNotas.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	const painel = (chave) =>
		game.settings.register(MODULO, chave, {
			name: `ACADEMIA.Config.${chave}.Nome`,
			hint: `ACADEMIA.Config.${chave}.Dica`,
			scope: "client",
			config: true,
			type: Boolean,
			default: true,
			onChange: notificar
		});

	painel("painelAlunos");
	painel("painelAmeacas");
	painel("painelPlacar");
	painel("painelPlano");
	painel("painelTeste");
	painel("painelCena");

	game.settings.register(MODULO, "cenaJogadores", {
		name: "ACADEMIA.Config.cenaJogadores.Nome",
		hint: "ACADEMIA.Config.cenaJogadores.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: false,
		onChange: notificar
	});

	game.settings.register(MODULO, "cartaNoTurno", {
		name: "ACADEMIA.Config.cartaNoTurno.Nome",
		hint: "ACADEMIA.Config.cartaNoTurno.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	game.settings.register(MODULO, "temaPlano", {
		name: "ACADEMIA.Config.temaPlano.Nome",
		hint: "ACADEMIA.Config.temaPlano.Dica",
		scope: "client",
		config: true,
		type: String,
		choices: {
			moldura: "ACADEMIA.Config.temaPlano.Moldura",
			paineis: "ACADEMIA.Config.temaPlano.Paineis",
			painel: "ACADEMIA.Config.temaPlano.Painel"
		},
		default: "moldura",
		onChange: notificar
	});

	game.settings.register(MODULO, "planoJogadores", {
		name: "ACADEMIA.Config.planoJogadores.Nome",
		hint: "ACADEMIA.Config.planoJogadores.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	game.settings.register(MODULO, "transicaoPlano", {
		name: "ACADEMIA.Config.transicaoPlano.Nome",
		hint: "ACADEMIA.Config.transicaoPlano.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	/* Teste estendido do painel flutuante: o teste atual, o progresso e os testes guardados (veja teste-estendido.mjs). */
	game.settings.register(MODULO, "testeEstendido", {
		scope: "world",
		config: false,
		type: Object,
		default: { visivel: false, atual: {}, sucessos: 0, falhas: 0, salvos: [] },
		onChange: notificar
	});

	/* Expedição aos mundos dos deuses: plano atual e o texto do mestre de cada plano (veja planos.mjs). */
	game.settings.register(MODULO, "expedicao", {
		scope: "world",
		config: false,
		type: Object,
		default: { atual: "", planos: {} },
		onChange: notificar
	});

	numero("pontosAprovacao", 10, 0, 1000);
	numero("pontosAtividade", 15, 0, 1000);
	numero("metaPlacar", 100, 1, 100000);

	game.settings.register(MODULO, "placarNpcs", {
		name: "ACADEMIA.Config.placarNpcs.Nome",
		hint: "ACADEMIA.Config.placarNpcs.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: false,
		onChange: notificar
	});

	game.settings.register(MODULO, "placar", {
		scope: "world",
		config: false,
		type: Object,
		default: { base: {}, ajustes: {}, historico: [] },
		onChange: notificar
	});

	/* Mural do Grêmio Estudantil: entradas e a base das fichas para perceber o que mudou (veja mural.mjs). */
	game.settings.register(MODULO, "mural", {
		scope: "world",
		config: false,
		type: Object,
		default: { entradas: [], base: null },
		onChange: notificar
	});

	game.settings.register(MODULO, "muralLido", {
		scope: "client",
		config: false,
		type: Number,
		default: 0,
		onChange: notificar
	});

	game.settings.register(MODULO, "muralAvisos", {
		name: "ACADEMIA.Config.muralAvisos.Nome",
		hint: "ACADEMIA.Config.muralAvisos.Dica",
		scope: "client",
		config: true,
		type: Boolean,
		default: true
	});

	game.settings.register(MODULO, "ameacasJogadores", {
		name: "ACADEMIA.Config.ameacasJogadores.Nome",
		hint: "ACADEMIA.Config.ameacasJogadores.Dica",
		scope: "world",
		config: true,
		type: String,
		choices: {
			nenhum: "ACADEMIA.Config.ameacasJogadores.Nenhum",
			estado: "ACADEMIA.Config.ameacasJogadores.Estado",
			valores: "ACADEMIA.Config.ameacasJogadores.Valores"
		},
		default: "nenhum",
		onChange: notificar
	});

	game.settings.register(MODULO, "calendarioJogadores", {
		name: "ACADEMIA.Config.calendarioJogadores.Nome",
		hint: "ACADEMIA.Config.calendarioJogadores.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	game.settings.register(MODULO, "horarios", {
		scope: "world",
		config: false,
		type: Object,
		default: {},
		onChange: notificar
	});

	/* A data de Arton em que a campanha está: { ano, mes (0 a 11), dia (1 a 28) }. */
	game.settings.register(MODULO, "dataArton", {
		scope: "world",
		config: false,
		type: Object,
		default: { ano: 1420, mes: 0, dia: 1 },
		onChange: notificar
	});

	game.settings.register(MODULO, "correioJogadores", {
		name: "ACADEMIA.Config.correioJogadores.Nome",
		hint: "ACADEMIA.Config.correioJogadores.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	game.settings.register(MODULO, "correio", {
		scope: "world",
		config: false,
		type: Object,
		default: { conversas: {} },
		onChange: notificar
	});

	game.settings.register(MODULO, "correioLido", {
		scope: "client",
		config: false,
		type: Object,
		default: {},
		onChange: notificar
	});

	game.settings.register(MODULO, "atividades", {
		scope: "world",
		config: false,
		type: Array,
		default: [],
		onChange: notificar
	});

	game.settings.register(MODULO, "professores", {
		scope: "world",
		config: false,
		type: Object,
		default: {},
		onChange: notificar
	});

	game.settings.register(MODULO, "docentes", {
		scope: "world",
		config: false,
		type: Array,
		default: [],
		onChange: notificar
	});

	game.settings.register(MODULO, "paineis", {
		scope: "client",
		config: false,
		type: Object,
		default: {}
	});

	/* Dormitórios: decoração dos quartos (veja quarto.mjs). */
	game.settings.register(MODULO, "decoracaoJogadores", {
		name: "ACADEMIA.Config.decoracaoJogadores.Nome",
		hint: "ACADEMIA.Config.decoracaoJogadores.Dica",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: notificar
	});

	game.settings.register(MODULO, "pastaDecoracao", {
		name: "ACADEMIA.Config.pastaDecoracao.Nome",
		hint: "ACADEMIA.Config.pastaDecoracao.Dica",
		scope: "world",
		config: true,
		type: String,
		default: "assets/decoracao",
		onChange: notificar
	});

	numero("pxPorQuadrado", 300, 20, 1000);

	game.settings.register(MODULO, "decoracao", {
		scope: "world",
		config: false,
		type: Object,
		default: { itens: [], atualizado: 0 },
		onChange: notificar
	});

	game.settings.register(MODULO, "catalogo", {
		scope: "world",
		config: false,
		type: Object,
		default: configPadrao(),
		onChange: notificar
	});

	game.settings.registerMenu(MODULO, "catalogoMenu", {
		name: "ACADEMIA.Config.catalogoMenu.Nome",
		label: "ACADEMIA.Config.catalogoMenu.Rotulo",
		hint: "ACADEMIA.Config.catalogoMenu.Dica",
		icon: "fa-solid fa-book-open",
		type: CatalogoApp,
		restricted: true
	});
}

export function opcao(chave) {
	return game.settings.get(MODULO, chave);
}

export function estadoPainel(chave) {
	return opcao("paineis")?.[chave] ?? {};
}

export async function salvarEstadoPainel(chave, dados) {
	const todos = foundry.utils.deepClone(opcao("paineis") ?? {});
	todos[chave] = { ...todos[chave], ...dados };
	return game.settings.set(MODULO, "paineis", todos);
}

export function lerConfigCatalogo() {
	return foundry.utils.mergeObject(configPadrao(), foundry.utils.deepClone(opcao("catalogo") ?? {}), { inplace: false });
}

export function contextoCatalogo() {
	const config = lerConfigCatalogo();
	const catalogo = montarCatalogo(config);
	return {
		config,
		catalogo,
		pericias: periciasDoCatalogo(catalogo),
		ofertas: new Set(config.ofertas)
	};
}

export function lerAluno(actor) {
	const dados = actor?.getFlag(MODULO, FLAG);
	if (!dados) return null;
	return foundry.utils.mergeObject(novoAluno(), foundry.utils.deepClone(dados), { inplace: false });
}

export function ehAluno(actor) {
	return !!actor?.getFlag(MODULO, FLAG);
}

export async function salvarAluno(actor, aluno) {
	return actor.update({ [`flags.${MODULO}.${FLAG}`]: aluno });
}

export async function removerAluno(actor) {
	return actor.unsetFlag(MODULO, FLAG);
}

/* O catálogo pode trazer dois professores na mesma disciplina, separados por barra. */
export function nomesDeProfessor(texto) {
	return String(texto ?? "")
		.split("/")
		.map((n) => n.trim())
		.filter(Boolean);
}

/* Nome do professor no catálogo -> id da ficha vinculada pelo mestre na Secretaria. */
export function vinculosDeProfessores() {
	return opcao("professores") ?? {};
}

export function ehProfessor(actor) {
	return !!actor && Object.values(vinculosDeProfessores()).includes(actor.id);
}

export function fichasDoProfessor(texto) {
	const vinculos = vinculosDeProfessores();
	return nomesDeProfessor(texto)
		.map((n) => game.actors.get(vinculos[n]))
		.filter(Boolean);
}

/* Professores cadastrados pelo mestre na Secretaria, além dos citados no catálogo. */
export function docentesCadastrados() {
	return opcao("docentes") ?? [];
}

/* Todos os professores: os citados no catálogo, os cadastrados e os que têm ficha vinculada, com disciplinas e ficha. */
export function corpoDocente() {
	const vinculos = vinculosDeProfessores();
	const cadastrados = new Set(docentesCadastrados());
	const porNome = new Map();
	for (const nome of [...cadastrados, ...Object.keys(vinculos)]) porNome.set(nome, []);
	for (const d of contextoCatalogo().catalogo.values()) {
		for (const nome of nomesDeProfessor(d.professor)) {
			if (!porNome.has(nome)) porNome.set(nome, []);
			porNome.get(nome).push(d.nome);
		}
	}
	return [...porNome.entries()]
		.map(([nome, disciplinas]) => ({ nome, disciplinas, cadastrado: cadastrados.has(nome), actor: game.actors.get(vinculos[nome]) ?? null }))
		.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function vincularProfessor(nome, idDaFicha) {
	const vinculos = foundry.utils.deepClone(vinculosDeProfessores());
	if (idDaFicha) vinculos[nome] = idDaFicha;
	else delete vinculos[nome];
	await game.settings.set(MODULO, "professores", vinculos);
}

export async function cadastrarProfessor(nome) {
	const lista = docentesCadastrados();
	if (!lista.includes(nome)) await game.settings.set(MODULO, "docentes", [...lista, nome]);
}

/*
 * Define quais disciplinas o professor leciona, sem tirar os colegas que dividem a turma.
 * Só mexe nas disciplinas de `escopo` (ids); sem escopo, em todas, inclusive as ocultas.
 * Nas do livro grava a troca em `catalogo.professores`; nas da mesa, no próprio registro.
 */
export async function definirDisciplinasDoProfessor(nome, ids, escopo = null) {
	const config = lerConfigCatalogo();
	const marcadas = new Set(ids);
	const ajustar = (texto, id) => {
		if (escopo && !escopo.has(id)) return null;
		const antes = nomesDeProfessor(texto);
		const depois = antes.filter((n) => n !== nome);
		if (marcadas.has(id)) depois.push(nome);
		return antes.join("|") === depois.join("|") ? null : depois.join(" / ");
	};
	config.professores ??= {};
	for (const d of DISCIPLINAS) {
		const novo = ajustar(config.professores[d.id] ?? d.professor, d.id);
		if (novo === null) continue;
		if (novo === d.professor) delete config.professores[d.id];
		else config.professores[d.id] = novo;
	}
	for (const p of config.personalizadas) {
		const novo = ajustar(p.professor, normalizarPersonalizada(p).id);
		if (novo !== null) p.professor = novo;
	}
	await game.settings.set(MODULO, "catalogo", config);
}

/* Tira o professor das disciplinas, do cadastro e desfaz o vínculo com a ficha (a ficha continua no mundo). */
export async function removerProfessor(nome) {
	await definirDisciplinasDoProfessor(nome, []);
	await game.settings.set(MODULO, "docentes", docentesCadastrados().filter((n) => n !== nome));
	await vincularProfessor(nome, "");
}

export function ehNpcGerado(actor) {
	return !!actor?.getFlag(MODULO, FLAG)?.npc;
}

/* Marca como treinadas, na ficha do NPC, as perícias das matrículas passadas e atuais, a partir do 2º semestre. */
export async function sincronizarPericias(actor, aluno) {
	const pericias = actor.system?.pericias ?? {};
	const mudancas = {};
	for (const chave of periciasTreinadas(aluno)) {
		if (pericias[chave] && !pericias[chave].treinado) mudancas[`system.pericias.${chave}.treinado`] = true;
	}
	if (Object.keys(mudancas).length) await actor.update(mudancas);
}

/* Leva para a ficha do NPC gerado o que mudou no registro: perícias, nível da classe e o resumo na biografia. */
export async function sincronizarFicha(actor, aluno) {
	await sincronizarPericias(actor, aluno);
	if (!aluno.npc) return;
	const classe = actor.items?.find((i) => i.type === "classe");
	const subiu = !!classe && classe.system?.niveis !== aluno.npc.nivel;
	if (subiu) await classe.update({ "system.niveis": aluno.npc.nivel });
	const mudancas = {};
	const biografia = atualizarResumoNpc(actor.system?.detalhes?.biography?.value, aluno);
	if (biografia !== null) mudancas["system.detalhes.biography.value"] = biografia;
	if (subiu) {
		mudancas["system.attributes.pv.value"] = actor.system.attributes.pv.max;
		mudancas["system.attributes.pm.value"] = actor.system.attributes.pm.max;
	}
	if (Object.keys(mudancas).length) await actor.update(mudancas);
}

/* Disciplinas do período vigente dos personagens; os NPCs gerados tendem a escolhê-las para dividir turma. */
export function disciplinasDosPersonagens() {
	const ids = new Set();
	for (const actor of game.actors) {
		const aluno = lerAluno(actor);
		if (!aluno || aluno.npc) continue;
		const atual = aluno.semestres.at(-1);
		if (atual && atual.status !== "encerrado") for (const d of atual.disciplinas) ids.add(d.id);
	}
	return ids;
}

export function podeMatricular(actor) {
	return game.user.isGM || (actor.isOwner && opcao("jogadoresMatriculam"));
}
