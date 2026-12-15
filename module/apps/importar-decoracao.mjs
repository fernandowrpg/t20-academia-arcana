import { MODULO } from "../config.mjs";
import { atualizarCatalogo, pastaDecoracao } from "../quarto.mjs";
import { SUGERIDOS, assinaturas, criadores, importarPacks, packs, sessaoMoulinette } from "../moulinette.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/* Janela do mestre: escolhe packs do Moulinette e baixa as imagens para a pasta da decoração. */
export class ImportarDecoracaoApp extends HandlebarsApplicationMixin(ApplicationV2) {
	static DEFAULT_OPTIONS = {
		id: "aa-importar-decoracao",
		classes: ["academia-arcana", "aa-importar-decoracao"],
		window: { title: "Importar decoração do Moulinette", icon: "fa-solid fa-cloud-arrow-down", resizable: true },
		position: { width: 620, height: 640 },
		actions: {
			escolherCriador: ImportarDecoracaoApp.#escolherCriador,
			alternarPack: ImportarDecoracaoApp.#alternarPack,
			sugeridos: ImportarDecoracaoApp.#sugeridos,
			importar: ImportarDecoracaoApp.#importar
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/importar-decoracao.hbs`, scrollable: [".aa-imp-packs"] }
	};

	static abrir(aoTerminar) {
		const app = foundry.applications.instances.get(this.DEFAULT_OPTIONS.id) ?? new this();
		app.aoTerminar = aoTerminar;
		return app.render({ force: true });
	}

	criadores = null;
	vanities = [];
	criador = "";
	packsDoCriador = new Map();
	selecionados = new Map();
	soMobilia = true;
	progresso = null;
	erro = "";

	async _prepareContext() {
		const sessao = !!sessaoMoulinette();
		if (sessao && !this.criadores && !this.erro) {
			try {
				[this.criadores, this.vanities] = await Promise.all([criadores(), assinaturas()]);
			} catch (e) {
				this.erro = e.message;
			}
		}
		const assinado = (nome) => {
			/* "Cze and Peku" assina como "czepeku": tira o "and" antes de comparar. */
			const n = nome.toLowerCase().replace(/\band\b/g, "").replace(/[^a-z0-9]/g, "");
			return this.vanities.some((v) => n.startsWith(v.toLowerCase().replace(/[^a-z0-9]/g, "")));
		};
		const lista = (this.criadores ?? [])
			.map((c) => ({ ...c, assinado: assinado(c.nome), ativo: c.nome === this.criador }))
			.sort((a, b) => b.assinado - a.assinado || a.nome.localeCompare(b.nome));
		const packsAtuais = (this.packsDoCriador.get(this.criador) ?? []).map((p) => ({ ...p, marcado: this.selecionados.has(`${p.criador}|${p.id}`) }));
		const total = [...this.selecionados.values()].reduce((s, p) => s + p.total, 0);
		return {
			sessao,
			erro: this.erro,
			pasta: pastaDecoracao(),
			criadores: lista,
			criador: this.criador,
			packs: packsAtuais,
			selecionados: [...this.selecionados.values()],
			total,
			soMobilia: this.soMobilia,
			progresso: this.progresso
		};
	}

	_onRender() {
		this.element.querySelector("[name=soMobilia]")?.addEventListener("change", (e) => (this.soMobilia = e.target.checked));
	}

	async #carregarPacks(criador) {
		if (!this.packsDoCriador.has(criador)) this.packsDoCriador.set(criador, await packs(criador));
		return this.packsDoCriador.get(criador);
	}

	static async #escolherCriador(event, alvo) {
		this.criador = alvo.dataset.criador;
		await this.#carregarPacks(this.criador);
		this.render();
	}

	static #alternarPack(event, alvo) {
		const pack = (this.packsDoCriador.get(alvo.dataset.criador) ?? []).find((p) => p.id === alvo.dataset.pack);
		if (!pack) return;
		const chave = `${pack.criador}|${pack.id}`;
		if (this.selecionados.has(chave)) this.selecionados.delete(chave);
		else this.selecionados.set(chave, pack);
		this.render();
	}

	static async #sugeridos() {
		for (const s of SUGERIDOS) {
			if (!this.criadores?.some((c) => c.nome === s.criador)) continue;
			for (const p of await this.#carregarPacks(s.criador)) if (s.pack.test(p.nome)) this.selecionados.set(`${p.criador}|${p.id}`, p);
		}
		this.render();
	}

	static async #importar() {
		if (!this.selecionados.size || this.progresso) return;
		this.progresso = { feitos: 0, total: 0, pct: 0, texto: "Lendo os packs…" };
		this.render();
		const atualizar = foundry.utils.throttle(() => this.render(), 400);
		try {
			const r = await importarPacks([...this.selecionados.values()], {
				soMobilia: this.soMobilia,
				aoProgredir: ({ feitos, total }) => {
					this.progresso = { feitos, total, pct: total ? Math.round((feitos / total) * 100) : 0, texto: `${feitos} de ${total}` };
					atualizar();
				}
			});
			this.progresso = { feitos: r.total, total: r.total, pct: 100, texto: "Atualizando o catálogo…" };
			this.render();
			const itens = await atualizarCatalogo();
			ui.notifications.info(`Decoração importada: ${r.baixados} arquivo(s) novo(s)${r.falhas ? `, ${r.falhas} falha(s)` : ""}. O catálogo tem ${itens.length} peça(s).`);
			this.selecionados.clear();
			this.aoTerminar?.();
		} catch (e) {
			ui.notifications.error(`Falha ao importar: ${e.message}`);
		}
		this.progresso = null;
		this.render();
	}
}
