import { categoriaDe, pastaDecoracao } from "./quarto.mjs";

/*
 * Importa imagens (tiles e objetos) do Moulinette Cloud para a pasta da decoração no servidor.
 * Usa a sessão do módulo Moulinette, então aparece o que as assinaturas do Patreon conectadas a ele liberam
 * (mais os packs gratuitos). Nada fica no módulo: os arquivos vão para o servidor do mestre.
 */

const API = "https://assets.moulinette.cloud/api/v2";
const TIPO_IMAGEM = 3;

/* Packs com bastante mobília, sugeridos na primeira importação. */
export const SUGERIDOS = [
	{ criador: "Tom Cartos", pack: /basics assets/i },
	{ criador: "Cassastereo's Mapperie", pack: /coreoverhaul/i },
	{ criador: "InnScribeMaps", pack: /free sample asset pack 1/i }
];

export function sessaoMoulinette() {
	if (!game.modules.get("moulinette")?.active) return null;
	try {
		return game.settings.get("moulinette", "session_ID") || null;
	} catch {
		return null;
	}
}

async function post(caminho, corpo) {
	const r = await fetch(API + caminho, {
		method: "POST",
		headers: { Accept: "application/json", "Content-Type": "application/json" },
		body: JSON.stringify(corpo)
	});
	if (!r.ok) throw new Error(`Moulinette ${caminho}: HTTP ${r.status}`);
	return r.json();
}

function escopo() {
	const session = sessaoMoulinette();
	if (!session) throw new Error("Ative o módulo Moulinette e conecte o Patreon nele.");
	return { session, mode: "cloud-accessible" };
}

export async function assinaturas() {
	const session = sessaoMoulinette();
	if (!session) return [];
	try {
		const r = await fetch(`${API}/user?session=${session}&ms=${Date.now()}`);
		if (!r.ok) return [];
		const u = await r.json();
		return (u.pledges ?? []).map((p) => p.vanity).filter(Boolean);
	} catch {
		return [];
	}
}

export async function criadores() {
	const lista = await post("/creators", { type: TIPO_IMAGEM, searchTerms: "", creator: "", pack: [], folder: "", scope: escopo() });
	return lista.map((c) => ({ nome: c.name, total: c.assets }));
}

export async function packs(criador) {
	const lista = await post("/packs", { type: TIPO_IMAGEM, searchTerms: "", creator: criador, pack: [], folder: "", scope: escopo() });
	return lista.map((p) => ({ id: String(p.pack_ref), nome: p.name, total: p.assets, criador }));
}

async function assets(criador, pack) {
	const out = [];
	for (let pagina = 0; pagina < 100; pagina++) {
		const a = await post("/assets", { type: TIPO_IMAGEM, searchTerms: "", creator: criador, pack: String(pack), folder: "", page: pagina, scope: escopo() });
		out.push(...a);
		if (a.length < 100) break;
	}
	return out;
}

/* Nome de arquivo seguro, mantendo maiúsculas (dão nomes melhores no catálogo). */
const nomeSeguro = (t) =>
	String(t)
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^\w.-]+/g, "_")
		.replace(/_+/g, "_");

const slug = (t) =>
	String(t)
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/[^\w.-]+/g, "-")
		.replace(/-+/g, "-")
		.replace(/^-|-$/g, "")
		.toLowerCase();

async function garantirPasta(caminho, criadas) {
	const FP = foundry.applications.apps.FilePicker.implementation;
	let atual = "";
	for (const parte of caminho.split("/")) {
		atual = atual ? `${atual}/${parte}` : parte;
		if (criadas.has(atual)) continue;
		try {
			await FP.createDirectory("data", atual, {});
		} catch {
			/* já existe */
		}
		criadas.add(atual);
	}
}

async function arquivosExistentes(pasta) {
	const FP = foundry.applications.apps.FilePicker.implementation;
	try {
		const r = await FP.browse("data", pasta);
		return new Set(r.files.map((f) => decodeURIComponent(f.split("/").pop()).toLowerCase()));
	} catch {
		return new Set();
	}
}

async function emParalelo(itens, n, tarefa) {
	let i = 0;
	await Promise.all(
		Array.from({ length: Math.min(n, itens.length) }, async () => {
			while (i < itens.length) {
				const k = i++;
				await tarefa(itens[k], k);
			}
		})
	);
}

/*
 * Baixa os packs escolhidos para <pasta da decoração>/<criador>/<pack>/<categoria>/arquivo.
 * Com `soMobilia`, pula o que não cai em nenhuma categoria de mobília (tokens, chão, telhados...).
 */
export async function importarPacks(lista, { soMobilia = true, aoProgredir } = {}) {
	const FP = foundry.applications.apps.FilePicker.implementation;
	const session = escopo().session;
	const raiz = pastaDecoracao();
	const criadas = new Set();
	const tarefas = [];
	for (const p of lista) {
		const todos = await assets(p.criador, p.id);
		for (const a of todos) {
			const cat = categoriaDe(a.filepath);
			if (soMobilia && cat === "outros") continue;
			const nome = nomeSeguro(a.filepath.split("/").pop());
			tarefas.push({ a, pasta: `${raiz}/${slug(p.criador)}/${slug(p.nome)}/${cat}`, nome });
		}
	}
	const existentes = new Map();
	let feitos = 0;
	let baixados = 0;
	let falhas = 0;
	aoProgredir?.({ feitos, total: tarefas.length });
	await emParalelo(tarefas, 6, async (t) => {
		try {
			if (!existentes.has(t.pasta)) {
				await garantirPasta(t.pasta, criadas);
				existentes.set(t.pasta, await arquivosExistentes(t.pasta));
			}
			if (!existentes.get(t.pasta).has(t.nome.toLowerCase())) {
				const det = await fetch(`${API}/asset/${t.a._id}?session=${session}&ms=${Date.now()}`).then((r) => (r.ok ? r.json() : null));
				if (!det?.file_url) throw new Error("sem link");
				const url = /^https?:/.test(det.file_url) ? det.file_url : `${det.base_url.replace(/\/+$/, "")}/${det.file_url}`;
				const blob = await fetch(url).then((r) => {
					if (!r.ok) throw new Error(`HTTP ${r.status}`);
					return r.blob();
				});
				await FP.upload("data", t.pasta, new File([blob], t.nome, { type: blob.type || "image/webp" }), {}, { notify: false });
				existentes.get(t.pasta).add(t.nome.toLowerCase());
				baixados++;
			}
		} catch (e) {
			falhas++;
			console.warn("Academia Arcana | falha ao importar", t.a.filepath, e);
		}
		feitos++;
		aoProgredir?.({ feitos, total: tarefas.length });
	});
	return { total: tarefas.length, baixados, falhas };
}
