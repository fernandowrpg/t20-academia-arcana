import { MODULO, opcao } from "../config.mjs";
import { GREMIOS, SITUACOES } from "../data/disciplinas.mjs";
import { formatarNota } from "../logica.mjs";
import { pontuacao, darPontos } from "../placar.mjs";
import {
	CARGOS,
	TIPOS_MURAL,
	alternarFixado,
	entradasDoMural,
	limparMural,
	marcarMuralLido,
	naoLidasDoMural,
	podePublicarAviso,
	professoresDoUsuario,
	publicarAviso,
	removerEntrada,
	rotuloDaEntrada
} from "../mural.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

const esc = (t) => foundry.utils.escapeHTML(String(t ?? ""));
const sinal = (n) => (n > 0 ? `+${n}` : String(n));

function plural(n, um, varios) {
	return `${n} ${n === 1 ? um : varios}`;
}

/* Texto curto de cada entrada, para a notificação e para a dica. */
export function resumoDaEntrada(e) {
	/* Os apelidos dos grêmios são todos masculinos e plurais: "aos Justiceiros", "para os Tiranos". */
	const gremio = GREMIOS[e.gremio]?.apelido ?? "";
	switch (e.tipo) {
		case "aviso":
			return `${e.autor?.nome ?? "Academia"}: ${e.titulo || "novo aviso"}`;
		case "pontos":
			if (e.origem === "avulso") return `${gremio}: ${sinal(e.pontos)} pontos${e.titulo ? ` (${e.titulo})` : ""}`;
			return `${e.nomeAluno} concluiu “${e.titulo}”${e.pontos ? ` e deu ${plural(e.pontos, "ponto", "pontos")} aos ${gremio}` : ""}`;
		case "boletim": {
			const aprov = e.disciplinas.filter((d) => d.situacao === "aprovado").length;
			const reprov = e.disciplinas.length - aprov;
			const partes = [aprov && plural(aprov, "aprovação", "aprovações"), reprov && plural(reprov, "reprovação", "reprovações")].filter(Boolean).join(" e ");
			return `${e.nomeAluno}: ${partes}${e.pontos ? ` (${sinal(e.pontos)} para os ${gremio})` : ""}`;
		}
		case "placar":
			return `Placar encerrado: ${e.titulo}`;
		default:
			return "";
	}
}

export class MuralApp extends HandlebarsApplicationMixin(ApplicationV2) {
	static instancia = null;

	/* Último registro já visto por este cliente, para notificar só o que é novo. */
	static #visto = null;

	static abrir() {
		this.instancia ??= new this();
		this.instancia.render({ force: true });
		return this.instancia;
	}

	static atualizar() {
		if (this.instancia?.rendered) this.instancia.render();
	}

	/* Notifica as entradas que chegaram desde a última vez (avisos e pontos), se o usuário quiser. */
	static conferirNovidades() {
		if (!game.ready) return;
		const entradas = entradasDoMural();
		const ultimo = Math.max(0, ...entradas.map((e) => e.quando));
		if (this.#visto === null) {
			this.#visto = ultimo;
			return;
		}
		if (ultimo <= this.#visto) return;
		const novas = entradas.filter((e) => e.quando > this.#visto && e.usuario !== game.user.id && e.tipo !== "placar");
		this.#visto = ultimo;
		if (!novas.length || !opcao("muralAvisos")) return;
		/* Com a janela aberta o mural já mostra a novidade; marca como lida. */
		if (this.instancia?.rendered) {
			marcarMuralLido();
			return;
		}
		const texto = novas.length === 1 ? resumoDaEntrada(novas[0]) : `${novas.length} novidades`;
		ui.notifications.info(`Mural do Grêmio: ${texto}`);
	}

	static DEFAULT_OPTIONS = {
		id: "academia-arcana-mural",
		classes: ["academia-arcana", "aa-mural-app"],
		window: { title: "ACADEMIA.Mural", icon: "fa-solid fa-thumbtack", resizable: true },
		position: { width: 620, height: 720 },
		actions: {
			filtro: MuralApp.#filtro,
			publicar: MuralApp.#publicar,
			darPontos: MuralApp.#darPontos,
			fixar: MuralApp.#fixar,
			remover: MuralApp.#remover,
			limpar: MuralApp.#limpar,
			abrirAluno: MuralApp.#abrirAluno
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/mural.hbs`, scrollable: [".aa-conteudo"] }
	};

	#tipo = "";

	#gremio = "";

	/* O que era novo quando a janela abriu continua destacado enquanto ela estiver aberta. */
	#lidoAte = null;

	async _onClose(options) {
		await super._onClose(options);
		MuralApp.instancia = null;
	}

	async _prepareContext() {
		const gm = game.user.isGM;
		const { gremios } = pontuacao();
		const pontos = Object.fromEntries(gremios.map((g) => [g.id, g.pontos]));
		const naoLidas = naoLidasDoMural();
		const todas = entradasDoMural().slice().reverse();
		this.#lidoAte ??= Number(opcao("muralLido")) || 0;
		const lidoAte = this.#lidoAte;
		const filtradas = todas.filter((e) => (!this.#tipo || e.tipo === this.#tipo) && (!this.#gremio || e.gremio === this.#gremio || (e.tipo === "aviso" && !e.gremio) || e.tipo === "placar"));
		/* Fixados primeiro, depois do mais novo para o mais antigo. */
		filtradas.sort((a, b) => Number(!!b.fixado) - Number(!!a.fixado) || b.quando - a.quando);
		const professores = professoresDoUsuario();
		return {
			gm,
			naoLidas,
			podePublicar: podePublicarAviso(),
			professores,
			cargos: Object.entries(CARGOS)
				.filter(([id]) => id !== "professor")
				.map(([id, nome]) => ({ id, nome })),
			gremios: Object.entries(GREMIOS).map(([id, g]) => ({ id, ...g, pontos: pontos[id] ?? 0, selecionado: id === this.#gremio })),
			filtros: [{ id: "", nome: "Tudo", icone: "fa-solid fa-layer-group" }, ...Object.entries(TIPOS_MURAL).map(([id, t]) => ({ id, ...t }))].map((f) => ({ ...f, ativo: f.id === this.#tipo })),
			entradas: filtradas.map((e) => this.#entrada(e, lidoAte)),
			valores: { aprovacao: opcao("pontosAprovacao"), atividade: opcao("pontosAtividade") }
		};
	}

	#entrada(e, lidoAte) {
		const g = GREMIOS[e.gremio];
		const base = {
			id: e.id,
			tipo: e.tipo,
			icone: TIPOS_MURAL[e.tipo]?.icone ?? "fa-solid fa-circle",
			fixado: !!e.fixado,
			nova: e.quando > lidoAte && e.usuario !== game.user.id,
			cor: g?.cor ?? "var(--aa-roxo)",
			gremio: g ? { nome: g.nome, apelido: g.apelido, icone: g.icone, cor: g.cor } : null,
			dataArton: rotuloDaEntrada(e),
			quando: new Date(e.quando).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
			aluno: game.actors.get(e.aluno)?.testUserPermission(game.user, "OBSERVER") ? e.aluno : "",
			nomeAluno: e.nomeAluno ?? "",
			pontos: e.pontos ?? 0,
			pontosTexto: e.pontos ? sinal(e.pontos) : "",
			negativo: (e.pontos ?? 0) < 0,
			total: typeof e.total === "number" ? e.total : null,
			temTotal: typeof e.total === "number"
		};
		switch (e.tipo) {
			case "aviso":
				return {
					...base,
					titulo: e.titulo,
					texto: e.texto,
					autor: e.autor?.nome ?? "",
					cargo: CARGOS[e.autor?.cargo] ?? "",
					paraTodos: !g
				};
			case "pontos":
				return {
					...base,
					titulo: e.origem === "avulso" ? "Pontos do mestre" : "Atividade extracurricular concluída",
					detalhe: e.origem === "avulso" ? e.titulo || "Ajuste no placar" : `${e.titulo}${e.professor ? `, com ${e.professor}` : ""}`,
					avulso: e.origem === "avulso",
					semPontos: !e.pontos
				};
			case "boletim": {
				const aprov = e.disciplinas.filter((d) => d.situacao === "aprovado").length;
				return {
					...base,
					titulo: aprov === e.disciplinas.length ? "Aprovação" : aprov ? "Resultado das disciplinas" : "Reprovação",
					disciplinas: e.disciplinas.map((d) => ({
						nome: d.nome,
						situacao: d.situacao,
						rotulo: SITUACOES[d.situacao] ?? d.situacao,
						nota: d.nota === null || d.nota === undefined ? "" : formatarNota(d.nota),
						semestre: d.semestre
					})),
					semPontos: !e.pontos
				};
			}
			case "placar":
				return {
					...base,
					titulo: `Placar encerrado: ${e.titulo}`,
					campeoes: (e.campeoes ?? []).map((id) => GREMIOS[id]?.apelido ?? id).join(" e ") || "nenhum grêmio pontuou",
					placar: Object.entries(e.placar ?? {})
						.map(([id, pontos]) => ({ nome: GREMIOS[id]?.apelido ?? id, cor: GREMIOS[id]?.cor, pontos, campeao: (e.campeoes ?? []).includes(id) }))
						.sort((a, b) => b.pontos - a.pontos)
				};
			default:
				return base;
		}
	}

	async _onRender(context, options) {
		await super._onRender(context, options);
		const autor = this.element.querySelector("[name='aa-mural-autor']");
		const mostrar = () => {
			const livre = !autor || autor.value === "";
			this.element.querySelectorAll(".aa-mural-livre").forEach((el) => (el.hidden = !livre));
		};
		autor?.addEventListener("change", mostrar);
		mostrar();
		this.element.querySelector("[name='aa-mural-filtro-gremio']")?.addEventListener("change", (ev) => {
			this.#gremio = ev.target.value;
			this.render();
		});
		if (context.naoLidas) marcarMuralLido();
	}

	static #filtro(event, alvo) {
		this.#tipo = alvo.dataset.tipo ?? "";
		this.render();
	}

	static async #publicar() {
		const campo = (nome) => this.element.querySelector(`[name='aa-mural-${nome}']`)?.value ?? "";
		const dados = { titulo: campo("titulo"), texto: campo("texto"), gremio: campo("gremio"), autor: campo("autor"), cargo: campo("cargo"), nomeAutor: campo("nome") };
		if (!dados.titulo.trim() && !dados.texto.trim()) {
			ui.notifications.warn("Escreva o título ou o texto do aviso.");
			return;
		}
		if (await publicarAviso(dados)) {
			this.element.querySelector("[name='aa-mural-titulo']").value = "";
			this.element.querySelector("[name='aa-mural-texto']").value = "";
			if (!game.user.isGM) ui.notifications.info("Aviso enviado ao mural.");
		}
	}

	static async #darPontos() {
		const opcoes = Object.entries(GREMIOS)
			.map(([id, g]) => `<option value="${id}">${esc(g.apelido)} (${esc(g.nome)})</option>`)
			.join("");
		const dados = await DialogV2.prompt({
			window: { title: "Pontos para um grêmio" },
			content: `<div class="academia-arcana"><label>Grêmio<select name="gremio">${opcoes}</select></label>
				<label>Pontos (negativo para tirar)<input type="number" name="pontos" step="1" value="10"></label>
				<label>Motivo<input type="text" name="motivo" maxlength="80" placeholder="Venceu o torneio de duelos"></label></div>`,
			ok: {
				label: "Lançar no placar",
				callback: (ev, botao) => {
					const f = botao.form.elements;
					return { gremio: f.gremio.value, pontos: Number(f.pontos.value) || 0, motivo: f.motivo.value };
				}
			},
			rejectClose: false
		});
		if (!dados?.pontos) return;
		await darPontos(dados.gremio, dados.pontos, dados.motivo);
	}

	static async #fixar(event, alvo) {
		await alternarFixado(alvo.closest("[data-entrada]")?.dataset.entrada);
	}

	static async #remover(event, alvo) {
		const id = alvo.closest("[data-entrada]")?.dataset.entrada;
		const ok = await DialogV2.confirm({
			window: { title: "Tirar do mural" },
			content: "<p>Tirar esta entrada do mural? Os pontos do placar não mudam.</p>"
		});
		if (ok) await removerEntrada(id);
	}

	static async #limpar() {
		const ok = await DialogV2.confirm({
			window: { title: "Limpar o mural" },
			content: "<p>Tirar do mural tudo o que não está fixado? Os pontos do placar não mudam. Não dá para desfazer.</p>"
		});
		if (ok) await limparMural();
	}

	static #abrirAluno(event, alvo) {
		const actor = game.actors.get(alvo.dataset.aluno);
		if (actor) game.modules.get(MODULO).api.abrir(actor);
	}
}
