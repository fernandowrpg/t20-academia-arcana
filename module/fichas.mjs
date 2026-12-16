import { CLASSES, ORIGENS, RACAS } from "./data/alunos.mjs";
import { FLAG, MODULO } from "./config.mjs";
import { atualizarResumoNpc } from "./gerador.mjs";

/*
 * Itens de raça e de classe dos compêndios do sistema, para que a ficha dos alunos gerados
 * tenha a raça (com os poderes raciais) e a classe completas, e não só o nome.
 */

/* Ordem de busca: livro básico primeiro, depois os suplementos. */
const PRIORIDADE = ["tormenta20.", "suplementos-de-arton.herois-de-arton", "suplementos-de-arton."];

let indice = null;

async function indiceDeItens() {
	if (indice) return indice;
	const lista = [];
	for (const pack of game.packs.filter((p) => p.documentName === "Item")) {
		const entradas = await pack.getIndex({ fields: ["type"] });
		for (const e of entradas) if (e.type === "race" || e.type === "classe") lista.push({ pack: pack.collection, id: e._id, nome: e.name, tipo: e.type });
	}
	const peso = (colecao) => {
		const i = PRIORIDADE.findIndex((p) => colecao.startsWith(p));
		return i < 0 ? PRIORIDADE.length : i;
	};
	lista.sort((a, b) => peso(a.pack) - peso(b.pack));
	indice = lista;
	return indice;
}

async function documentoDoCompendio(tipo, nome) {
	const alvo = String(nome ?? "").toLocaleLowerCase("pt-BR");
	const entrada = (await indiceDeItens()).find((e) => e.tipo === tipo && e.nome.toLocaleLowerCase("pt-BR") === alvo);
	return entrada ? game.packs.get(entrada.pack).getDocument(entrada.id) : null;
}

function nomesDoItemDaRaca(chave, rng = Math.random) {
	const raca = RACAS[chave];
	const opcoes = raca?.itens ?? [raca?.nome ?? chave];
	return opcoes[Math.floor(rng() * opcoes.length)];
}

/*
 * Item de raça com os poderes que ela concede, prontos para entrar no Actor.create.
 * Itens embutidos na criação do ator não passam pelo _preCreate do sistema, então os poderes raciais vêm daqui.
 */
export async function itensDaRaca(chave, rng = Math.random) {
	const doc = await documentoDoCompendio("race", nomesDoItemDaRaca(chave, rng));
	if (!doc) return [];
	const raca = doc.toObject();
	raca._id = foundry.utils.randomID();
	foundry.utils.setProperty(raca, "_stats.compendiumSource", doc.uuid);
	const concedidos = [];
	for (const grant of raca.system?.grants ?? []) {
		for (const escolha of grant.choices ?? []) {
			const item = await fromUuid(escolha.uuid);
			if (!item) continue;
			const dados = item.toObject();
			dados._id = foundry.utils.randomID();
			concedidos.push(dados);
		}
	}
	foundry.utils.setProperty(raca, "flags.tormenta20.grantedItems", concedidos.map((i) => i._id));
	return [raca, ...concedidos];
}

/* Item de classe do compêndio no nível pedido; se a classe não estiver nos compêndios, um item simples com PV e PM. */
export async function itemDaClasse(chave, nivel) {
	const classe = CLASSES[chave];
	const doc = await documentoDoCompendio("classe", classe?.nome ?? chave);
	if (doc) {
		const dados = doc.toObject();
		delete dados._id;
		foundry.utils.setProperty(dados, "_stats.compendiumSource", doc.uuid);
		dados.system.niveis = nivel;
		dados.system.inicial = true;
		return dados;
	}
	return {
		name: classe?.nome ?? chave,
		type: "classe",
		system: { niveis: nivel, pvPorNivel: classe?.pv?.[1], pmPorNivel: classe?.pm, inicial: true }
	};
}

/* Fecha o diálogo de atributos raciais do sistema: os atributos do aluno gerado já trazem o bônus racial. */
function fecharDialogoDeAtributos(app) {
	const classes = app.options?.window?.contentClasses ?? [];
	if (classes.includes("attribute-config") || app.element?.querySelector?.(".attribute-config")) app.close();
}

/*
 * Completa a ficha de um aluno gerado antes da 1.25.0: põe o item de raça (com poderes raciais),
 * troca a classe simples pela do compêndio e define a origem. Devolve o que mudou.
 */
export async function completarFichaNpc(actor) {
	const aluno = foundry.utils.deepClone(actor?.getFlag(MODULO, FLAG));
	const npc = aluno?.npc;
	if (!npc) return [];
	const feito = [];

	if (!actor.items.some((i) => i.type === "race")) {
		const doc = await documentoDoCompendio("race", nomesDoItemDaRaca(npc.raca));
		if (doc) {
			const racial = Object.fromEntries(Object.entries(actor.system.atributos ?? {}).map(([k, v]) => [`system.atributos.${k}.racial`, v.racial ?? 0]));
			const gancho = Hooks.on("renderDialogV2", fecharDialogoDeAtributos);
			try {
				const dados = doc.toObject();
				delete dados._id;
				foundry.utils.setProperty(dados, "_stats.compendiumSource", doc.uuid);
				await actor.createEmbeddedDocuments("Item", [dados]);
			} finally {
				Hooks.off("renderDialogV2", gancho);
			}
			/* O sistema troca o bônus racial pelo padrão da raça; o aluno gerado já tinha o dele. */
			await actor.update(racial);
			feito.push(`raça ${doc.name}`);
		}
	}

	const classe = actor.items.find((i) => i.type === "classe");
	/* A classe criada pelo gerador antigo só tinha nível, PV e PM; a do compêndio traz o texto das perícias. */
	const simples = classe && !classe._stats?.compendiumSource && !classe.system?.pericias?.inatas;
	if (simples) {
		const nova = await itemDaClasse(npc.classe, classe.system?.niveis ?? npc.nivel);
		if (nova._stats?.compendiumSource) {
			await actor.createEmbeddedDocuments("Item", [nova]);
			await classe.delete();
			feito.push(`classe ${nova.name}`);
		}
	}

	if (!actor.system?.detalhes?.origem) {
		npc.origem ||= ORIGENS[Math.floor(Math.random() * ORIGENS.length)];
		const mudancas = { "system.detalhes.origem": npc.origem, [`flags.${MODULO}.${FLAG}.npc.origem`]: npc.origem };
		const biografia = atualizarResumoNpc(actor.system?.detalhes?.biography?.value, aluno);
		if (biografia !== null) mudancas["system.detalhes.biography.value"] = biografia;
		await actor.update(mudancas);
		feito.push(`origem ${npc.origem}`);
	}
	return feito;
}

/* Completa todos os alunos gerados do mundo. */
export async function completarFichasDosNpcs() {
	if (!game.user.isGM) return [];
	const resultado = [];
	for (const actor of game.actors.filter((a) => a.getFlag(MODULO, FLAG)?.npc)) {
		const feito = await completarFichaNpc(actor);
		if (feito.length) resultado.push({ nome: actor.name, feito });
	}
	return resultado;
}
