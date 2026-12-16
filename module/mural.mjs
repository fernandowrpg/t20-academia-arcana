import { GREMIOS } from "./data/disciplinas.mjs";
import { MODULO, corpoDocente, ehAluno, lerAluno, opcao } from "./config.mjs";
import { pontuacao } from "./placar.mjs";
import { rotuloData } from "./calendario.mjs";

/*
 * Mural do Grêmio Estudantil: tudo o que acontece com os grêmios fica registrado numa lista só.
 *  - pontos: um aluno concluiu uma atividade extracurricular ou o mestre mexeu nos pontos avulsos;
 *  - boletim: disciplinas aprovadas ou reprovadas de um aluno, com os pontos que valeram ao grêmio;
 *  - aviso: recado publicado por um professor ou funcionário;
 *  - placar: encerramento do placar do semestre, com os campeões.
 *
 * Só o mestre ativo grava. As mudanças nas fichas são percebidas comparando o registro do aluno com
 * uma "base" guardada junto do mural; assim o que os jogadores mudarem com o mestre desconectado
 * entra no mural quando ele voltar.
 */

const EVENTO = `module.${MODULO}`;
const LIMITE_ENTRADAS = 300;
const LIMITE_TITULO = 80;
const LIMITE_TEXTO = 2000;
const SITUACOES_FINAIS = new Set(["aprovado", "reprovado"]);

export const CARGOS = {
	professor: "Professor",
	funcionario: "Funcionário",
	diretoria: "Diretoria",
	secretaria: "Secretaria",
	gremio: "Grêmio Estudantil"
};

export const TIPOS_MURAL = {
	aviso: { nome: "Avisos", icone: "fa-solid fa-bullhorn" },
	pontos: { nome: "Pontos", icone: "fa-solid fa-star" },
	boletim: { nome: "Boletim", icone: "fa-solid fa-scroll" },
	placar: { nome: "Placar", icone: "fa-solid fa-trophy" }
};

export function lerMural() {
	const dados = foundry.utils.deepClone(opcao("mural") ?? {});
	dados.entradas ??= [];
	dados.base ??= null;
	return dados;
}

export function entradasDoMural() {
	return lerMural().entradas;
}

function responsavel() {
	return !!game.users.activeGM?.isSelf;
}

function limitar(texto, max) {
	return String(texto ?? "").trim().slice(0, max);
}

/* Data de Arton no momento do registro, para o mural ler como um jornal da Academia. */
function carimbo() {
	return { quando: Date.now(), dataArton: opcao("dataArton") ?? null };
}

export function rotuloDaEntrada(entrada) {
	return entrada?.dataArton ? rotuloData(entrada.dataArton, { semana: false }) : "";
}

async function gravar(mural) {
	mural.entradas.sort((a, b) => a.quando - b.quando);
	if (mural.entradas.length > LIMITE_ENTRADAS) {
		/* Os avisos fixados ficam; sai o que é mais antigo entre o resto. */
		let excesso = mural.entradas.length - LIMITE_ENTRADAS;
		mural.entradas = mural.entradas.filter((e) => (excesso > 0 && !e.fixado ? (excesso--, false) : true));
	}
	await game.settings.set(MODULO, "mural", mural);
}

/* As gravações passam numa fila: duas fichas mudando juntas não apagam a entrada uma da outra. */
let fila = Promise.resolve();
function enfileirar(tarefa) {
	const proxima = fila.then(tarefa, tarefa);
	fila = proxima.catch((erro) => console.error(`${MODULO} | mural`, erro));
	return proxima;
}

/* Acrescenta entradas no fim do mural. Só o mestre ativo chama, sempre de dentro da fila. */
async function publicar(novas, { base } = {}) {
	const mural = lerMural();
	for (const e of novas) mural.entradas.push({ id: foundry.utils.randomID(), ...carimbo(), ...e });
	if (base) mural.base = base;
	await gravar(mural);
}

/* ---------------------------------------------------------------- */
/*  Fichas dos alunos                                               */
/* ---------------------------------------------------------------- */

/* Os NPCs gerados só aparecem no mural quando contam para o placar, para o mural não virar uma enxurrada. */
function entraNoMural(aluno) {
	return !aluno.npc || opcao("placarNpcs");
}

function pontuaNoPlacar(aluno) {
	return !!GREMIOS[aluno.gremio] && (opcao("placarNpcs") || !aluno.npc);
}

function retrato(aluno) {
	const disciplinas = {};
	for (const s of aluno.semestres ?? []) {
		for (const d of s.disciplinas ?? []) disciplinas[`${s.numero}|${d.id}`] = d.situacao;
	}
	return { disciplinas, vantagens: (aluno.vantagens ?? []).map((v) => v.id) };
}

function retratosAtuais() {
	return Object.fromEntries(
		game.actors
			.filter((a) => ehAluno(a))
			.map((a) => [a.id, retrato(lerAluno(a))])
	);
}

/* O que mudou na ficha desde a base: disciplinas que chegaram a aprovado/reprovado e atividades concluídas. */
function mudancasDoAluno(actor, aluno, antes) {
	if (!antes || !entraNoMural(aluno)) return [];
	const gremio = GREMIOS[aluno.gremio] ? aluno.gremio : "";
	const pontua = pontuaNoPlacar(aluno);
	const entradas = [];

	const resultados = [];
	for (const s of aluno.semestres ?? []) {
		for (const d of s.disciplinas ?? []) {
			const chave = `${s.numero}|${d.id}`;
			if (!SITUACOES_FINAIS.has(d.situacao) || antes.disciplinas?.[chave] === d.situacao) continue;
			const nota = typeof d.nota === "number" ? Math.min(10, d.nota + (Number(d.extra) || 0)) : null;
			resultados.push({ nome: d.nome, situacao: d.situacao, nota, semestre: s.numero });
		}
	}
	if (resultados.length) {
		const aprovadas = resultados.filter((r) => r.situacao === "aprovado").length;
		entradas.push({
			tipo: "boletim",
			aluno: actor.id,
			nomeAluno: actor.name,
			gremio,
			disciplinas: resultados,
			pontos: pontua ? aprovadas * opcao("pontosAprovacao") : 0
		});
	}

	const vistas = new Set(antes.vantagens ?? []);
	const novas = (aluno.vantagens ?? []).filter((v) => !vistas.has(v.id));
	for (const v of novas) {
		const professor = game.actors.get(v.professor)?.name ?? "";
		entradas.push({
			tipo: "pontos",
			origem: "atividade",
			aluno: actor.id,
			nomeAluno: actor.name,
			gremio,
			titulo: v.titulo ?? "Atividade extracurricular",
			professor,
			pontos: pontua ? opcao("pontosAtividade") : 0
		});
	}
	return entradas;
}

/* Total do grêmio depois da mudança, para o mural mostrar quanto o grêmio acumulou. */
function comTotais(entradas) {
	if (!entradas.length) return entradas;
	const { gremios } = pontuacao();
	const totais = Object.fromEntries(gremios.map((g) => [g.id, g.pontos]));
	for (const e of entradas) if (e.gremio && e.gremio in totais) e.total = totais[e.gremio];
	return entradas;
}

/* Confere todas as fichas contra a base. Sem base (primeira vez), só a cria. */
async function conferirFichasAgora() {
	if (!responsavel()) return;
	const mural = lerMural();
	const atuais = retratosAtuais();
	if (!mural.base) {
		mural.base = atuais;
		await gravar(mural);
		return;
	}
	const novas = [];
	for (const actor of game.actors) {
		if (!ehAluno(actor)) continue;
		/* Aluno que não estava na base é novo (criado ou gerado): entra na base sem anunciar o histórico dele. */
		if (!mural.base[actor.id]) continue;
		novas.push(...mudancasDoAluno(actor, lerAluno(actor), mural.base[actor.id]));
	}
	const mudouBase = JSON.stringify(atuais) !== JSON.stringify(mural.base);
	if (!novas.length && !mudouBase) return;
	await publicar(comTotais(novas), { base: atuais });
}

/* Uma ficha de aluno mudou: compara só ela e atualiza a base. */
async function conferirFichaAgora(actor) {
	if (!responsavel()) return;
	const mural = lerMural();
	if (!mural.base) return conferirFichasAgora();
	const aluno = lerAluno(actor);
	const base = { ...mural.base };
	if (!aluno) {
		if (!(actor.id in base)) return;
		delete base[actor.id];
		return publicar([], { base });
	}
	const antes = base[actor.id];
	const agora = retrato(aluno);
	base[actor.id] = agora;
	const novas = antes ? mudancasDoAluno(actor, aluno, antes) : [];
	if (!novas.length && JSON.stringify(antes) === JSON.stringify(agora)) return;
	await publicar(comTotais(novas), { base });
}

/* ---------------------------------------------------------------- */
/*  Placar                                                          */
/* ---------------------------------------------------------------- */

async function registrarAvulsosAgora(gremio, antes, depois, motivo = "") {
	if (!game.user.isGM || !GREMIOS[gremio]) return;
	const delta = (Number(depois) || 0) - (Number(antes) || 0);
	if (!delta) return;
	await publicar(comTotais([{ tipo: "pontos", origem: "avulso", gremio, pontos: delta, titulo: limitar(motivo, LIMITE_TITULO) }]));
}

async function registrarEncerramentoAgora(registro) {
	if (!game.user.isGM || !registro) return;
	await publicar([{ tipo: "placar", titulo: registro.rotulo, campeoes: registro.campeoes ?? [], placar: registro.pontos ?? {} }]);
}

/* ---------------------------------------------------------------- */
/*  Avisos                                                          */
/* ---------------------------------------------------------------- */

/* Fichas de professor que o usuário controla: o mestre, todas as vinculadas; o jogador, as que é dono. */
export function professoresDoUsuario(user = game.user) {
	return corpoDocente()
		.filter((p) => p.actor && (user.isGM || p.actor.testUserPermission(user, "OWNER")))
		.map((p) => ({ id: p.actor.id, nome: p.actor.name, disciplinas: p.disciplinas }));
}

export function podePublicarAviso(user = game.user) {
	return user.isGM || professoresDoUsuario(user).length > 0;
}

function montarAviso(dados, user) {
	const titulo = limitar(dados?.titulo, LIMITE_TITULO);
	const texto = limitar(dados?.texto, LIMITE_TEXTO);
	if (!titulo && !texto) return null;
	const gremio = GREMIOS[dados?.gremio] ? dados.gremio : "";
	let autor;
	if (dados?.autor) {
		/* Autor com ficha: tem que ser um professor que o usuário controla. */
		const prof = professoresDoUsuario(user).find((p) => p.id === dados.autor);
		if (!prof) return null;
		autor = { actor: prof.id, nome: prof.nome, cargo: "professor" };
	} else {
		/* Sem ficha (funcionário, diretoria, secretaria): só o mestre assina com nome livre. */
		if (!user.isGM) return null;
		const cargo = CARGOS[dados?.cargo] ? dados.cargo : "funcionario";
		autor = { actor: "", nome: limitar(dados?.nomeAutor, 60) || CARGOS[cargo], cargo };
	}
	return { tipo: "aviso", titulo, texto, gremio, autor, usuario: user.id, fixado: false };
}

export async function publicarAviso(dados) {
	if (game.user.isGM) {
		const aviso = montarAviso(dados, game.user);
		if (!aviso) return false;
		await enfileirar(() => publicar([aviso]));
		return true;
	}
	if (!game.users.activeGM) {
		ui.notifications.warn("O mural precisa de um mestre conectado para publicar avisos.");
		return false;
	}
	/* Confere antes de enviar: o mestre também confere ao receber, mas sem isto quem não pode publicar recebia "true". */
	if (!montarAviso(dados, game.user)) {
		ui.notifications.warn("Você não pode publicar este aviso. Só o mestre ou o dono da ficha de um professor publicam no mural, em nome desse professor.");
		return false;
	}
	game.socket.emit(EVENTO, { acao: "muralAviso", usuario: game.user.id, dados });
	return true;
}

async function alternarFixadoAgora(id) {
	if (!game.user.isGM) return;
	const mural = lerMural();
	const e = mural.entradas.find((x) => x.id === id);
	if (!e) return;
	e.fixado = !e.fixado;
	await gravar(mural);
}

async function removerEntradaAgora(id) {
	if (!game.user.isGM) return;
	const mural = lerMural();
	mural.entradas = mural.entradas.filter((x) => x.id !== id);
	await gravar(mural);
}

async function limparMuralAgora() {
	if (!game.user.isGM) return;
	const mural = lerMural();
	mural.entradas = mural.entradas.filter((x) => x.fixado);
	await gravar(mural);
}

export function registrarSocketMural() {
	game.socket.on(EVENTO, async (dados) => {
		if (dados?.acao !== "muralAviso" || !responsavel()) return;
		const usuario = game.users.get(dados.usuario);
		if (!usuario) return;
		const aviso = montarAviso(dados.dados, usuario);
		if (aviso) await enfileirar(() => publicar([aviso]));
	});
}

/* Tudo o que grava no mural passa pela fila. */
export const conferirFichas = () => enfileirar(() => conferirFichasAgora());
export const conferirFicha = (actor) => enfileirar(() => conferirFichaAgora(actor));
export const registrarAvulsos = (gremio, antes, depois, motivo = "") => enfileirar(() => registrarAvulsosAgora(gremio, antes, depois, motivo));
export const registrarEncerramento = (registro) => enfileirar(() => registrarEncerramentoAgora(registro));
export const alternarFixado = (id) => enfileirar(() => alternarFixadoAgora(id));
export const removerEntrada = (id) => enfileirar(() => removerEntradaAgora(id));
export const limparMural = () => enfileirar(() => limparMuralAgora());

/* ---------------------------------------------------------------- */
/*  Leitura                                                         */
/* ---------------------------------------------------------------- */

export function naoLidasDoMural() {
	const lido = Number(opcao("muralLido")) || 0;
	return entradasDoMural().filter((e) => e.quando > lido && e.usuario !== game.user.id).length;
}

export async function marcarMuralLido() {
	const ultimo = Math.max(0, ...entradasDoMural().map((e) => e.quando));
	if (ultimo > (Number(opcao("muralLido")) || 0)) await game.settings.set(MODULO, "muralLido", ultimo);
}
