import { MODULO, ehAluno, ehNpcGerado, opcao } from "../config.mjs";
import {
	ANIMACOES,
	FORMATOS,
	LUZES,
	MOLDURAS,
	EditorNoMapa,
	Posicionador,
	alunoDoQuarto,
	atualizacoesDaPeca,
	atualizarCatalogo,
	camposDaLuz,
	categorias,
	dadosDaLuz,
	decoracaoDe,
	geometriaDaPeca,
	imagensDoQuarto,
	moveisDoQuarto,
	nomeEnviado,
	lerCatalogo,
	opcoesNativasDeLuz,
	luzesDoQuarto,
	pecasDoQuarto,
	pedir,
	podeDecorar,
	quartoDoAluno,
	reduzirImagem,
	srcMoldura,
	tamanhoNoMapa,
	tilesDoQuadro,
	vincularQuarto
} from "../quarto.mjs";
import { ImportarDecoracaoApp } from "./importar-decoracao.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

function alunosParaVincular() {
	return game.actors.filter((a) => ehAluno(a) && !ehNpcGerado(a)).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

/* Escolhe um aluno para a cena (ou nenhum). Só o mestre. */
export async function dialogoVincularCena(cena) {
	const atual = alunoDoQuarto(cena);
	const opcoes = [`<option value="">— Nenhum —</option>`]
		.concat(alunosParaVincular().map((a) => `<option value="${a.id}" ${a === atual ? "selected" : ""}>${foundry.utils.escapeHTML(a.name)}</option>`))
		.join("");
	const id = await DialogV2.prompt({
		window: { title: `Quarto: ${cena.name}`, icon: "fa-solid fa-bed" },
		content: `<p>De qual aluno é este quarto? O dono do aluno poderá decorá-lo.</p><label class="aa-campo"><span>Aluno</span><select name="aluno">${opcoes}</select></label>`,
		ok: { label: "Vincular", icon: "fa-solid fa-link", callback: (event, botao) => botao.form.elements.aluno.value },
		rejectClose: false
	});
	if (id === null || id === undefined) return;
	await vincularQuarto(cena, game.actors.get(id) ?? null);
	ui.notifications.info(id ? `${cena.name} agora é o quarto de ${game.actors.get(id).name}.` : `${cena.name} não é mais quarto de ninguém.`);
	QuartoApp.atualizar(cena.id);
}

/* Escolhe uma cena para o aluno. Sugere as que têm o primeiro nome dele. Só o mestre. */
export async function dialogoVincularAluno(actor) {
	const atual = quartoDoAluno(actor);
	const primeiro = actor.name.split(/\s+/)[0].toLowerCase();
	const cenas = [...game.scenes].sort((a, b) => {
		const pa = a.name.toLowerCase().includes(primeiro) ? 0 : 1;
		const pb = b.name.toLowerCase().includes(primeiro) ? 0 : 1;
		return pa - pb || a.name.localeCompare(b.name, "pt-BR");
	});
	const opcoes = [`<option value="">— Nenhuma —</option>`]
		.concat(cenas.map((c) => `<option value="${c.id}" ${c === atual || (!atual && c === cenas[0] && c.name.toLowerCase().includes(primeiro)) ? "selected" : ""}>${foundry.utils.escapeHTML(c.folder ? `${c.folder.name} › ${c.name}` : c.name)}</option>`))
		.join("");
	const id = await DialogV2.prompt({
		window: { title: `Quarto de ${actor.name}`, icon: "fa-solid fa-bed" },
		content: `<p>Qual cena é o quarto de <strong>${foundry.utils.escapeHTML(actor.name)}</strong>?</p><label class="aa-campo"><span>Cena</span><select name="cena">${opcoes}</select></label>`,
		ok: { label: "Vincular", icon: "fa-solid fa-link", callback: (event, botao) => botao.form.elements.cena.value },
		rejectClose: false
	});
	if (id === null || id === undefined) return null;
	const cena = game.scenes.get(id);
	if (cena) await vincularQuarto(cena, actor);
	else if (atual) await vincularQuarto(atual, null);
	return cena ?? null;
}

export class QuartoApp extends HandlebarsApplicationMixin(ApplicationV2) {
	static DEFAULT_OPTIONS = {
		classes: ["academia-arcana", "aa-quarto"],
		window: { title: "Decorar quarto", icon: "fa-solid fa-bed", resizable: true },
		position: { width: 470, height: 680 },
		actions: {
			trocarAba: QuartoApp.#trocarAba,
			categoria: QuartoApp.#categoria,
			irParaQuarto: QuartoApp.#irParaQuarto,
			vincular: QuartoApp.#vincular,
			atualizarCatalogo: QuartoApp.#atualizarCatalogo,
			importar: QuartoApp.#importar,
			colocarMovel: QuartoApp.#colocarMovel,
			escolherImagem: QuartoApp.#escolherImagem,
			esquecerImagem: QuartoApp.#esquecerImagem,
			enviarImagem: QuartoApp.#enviarImagem,
			enviarMovel: QuartoApp.#enviarMovel,
			imagemDoServidor: QuartoApp.#imagemDoServidor,
			moldura: QuartoApp.#moldura,
			formato: QuartoApp.#formato,
			pendurar: QuartoApp.#pendurar,
			colocarLuz: QuartoApp.#colocarLuz,
			moverLuz: QuartoApp.#moverLuz,
			alternarLuz: QuartoApp.#alternarLuz,
			apagarLuz: QuartoApp.#apagarLuz,
			moverPeca: QuartoApp.#moverPeca,
			girarPeca: QuartoApp.#girarPeca,
			tamanhoPeca: QuartoApp.#tamanhoPeca,
			camadaPeca: QuartoApp.#camadaPeca,
			apagarPeca: QuartoApp.#apagarPeca,
			selecionarPeca: QuartoApp.#selecionarPeca,
			alternarAjuste: QuartoApp.#alternarAjuste
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/quarto.hbs`, scrollable: [".aa-quarto-rolagem"] }
	};

	static abrir(cena) {
		if (!cena) return ui.notifications.warn("Este aluno ainda não tem quarto vinculado.");
		if (!podeDecorar(cena)) return ui.notifications.warn("Você não pode decorar este quarto.");
		const id = `aa-quarto-${cena.id}`;
		const app = foundry.applications.instances.get(id) ?? new this({ id, cena });
		return app.render({ force: true });
	}

	/* Abre o quarto do aluno; o mestre vincula um, se ainda não houver. */
	static async abrirDoAluno(actor) {
		let cena = quartoDoAluno(actor);
		if (!cena && game.user.isGM) cena = await dialogoVincularAluno(actor);
		if (cena) return this.abrir(cena);
		if (!game.user.isGM) ui.notifications.warn(`${actor.name} ainda não tem quarto. Peça ao mestre para vincular um.`);
	}

	static atualizar(cenaId) {
		const app = foundry.applications.instances.get(`aa-quarto-${cenaId}`);
		if (app?.rendered) app.renderizarDepois();
	}

	static atualizarTodas() {
		for (const app of foundry.applications.instances.values()) if (app instanceof QuartoApp && app.rendered) app.renderizarDepois();
	}

	constructor(options = {}) {
		super(options);
		this.cena = options.cena;
		this.aba = "mobilia";
		this.categoria = "";
		this.busca = "";
		this.escala = 1;
		this.quadro = { imagem: "", moldura: "madeira", formato: "retrato", tamanho: 1 };
		/* Luzes com os ajustes avançados abertos, para não fecharem a cada mudança. */
		this.luzesAbertas = new Set();
		this.renderizarDepois = foundry.utils.debounce(() => this.rendered && this.render(), 120);
		/* Ajustar no mapa: ligado enquanto a janela está aberta, até o usuário desligar. */
		this.ajustar = true;
		this.editor = new EditorNoMapa({
			cena: this.cena,
			aoAlterar: (peca, geo) => this.#atualizarPeca(peca, geo),
			aoRemover: (peca) => this.#pedir("remover", { tipo: "Tile", ids: peca.tiles.map((t) => t.id) }),
			aoSelecionar: (grupo) => {
				for (const li of this.element?.querySelectorAll("[data-grupo]") ?? []) li.classList.toggle("selecionada", li.dataset.grupo === grupo);
			}
		});
	}

	get title() {
		const aluno = alunoDoQuarto(this.cena);
		return aluno ? `Quarto de ${aluno.name}` : this.cena.name;
	}

	async _prepareContext() {
		const cena = this.cena;
		const aluno = alunoDoQuarto(cena);
		const gm = game.user.isGM;
		const naCena = canvas.ready && canvas.scene?.id === cena.id;
		const catalogo = lerCatalogo();
		const contagem = {};
		for (const i of catalogo) contagem[i.cat] = (contagem[i.cat] ?? 0) + 1;
		const termos = this.busca.toLowerCase().split(/\s+/).filter(Boolean);
		const filtrados = catalogo.filter((i) => (!this.categoria || i.cat === this.categoria) && termos.every((t) => i.nome.toLowerCase().includes(t) || i.src.toLowerCase().includes(t)));
		const LIMITE = 240;

		const pecas = pecasDoQuarto(cena).map((p) => {
			const d = decoracaoDe(p.principal) ?? {};
			return {
				grupo: p.grupo,
				tipo: p.tipo,
				nome: p.nome || (p.tipo === "quadro" ? "Quadro" : "Móvel"),
				img: (p.imagem ?? p.principal).texture.src,
				moldura: p.moldura?.texture.src,
				detalhe: p.tipo === "quadro" ? `Quadro · moldura ${MOLDURAS[d.moldura] ?? ""}`.trim() : "Móvel"
			};
		});

		const env = cena.environment;
		return {
			gm,
			naCena,
			cena: { id: cena.id, nome: cena.name, img: cena.thumb || cena.background?.src },
			aluno: aluno ? { nome: aluno.name, img: aluno.img } : null,
			alunos: gm ? alunosParaVincular().map((a) => ({ id: a.id, nome: a.name, selecionado: a === aluno })) : [],
			jogadoresPodem: opcao("decoracaoJogadores"),
			abas: [
				{ id: "mobilia", rotulo: "Mobília", icone: "fa-solid fa-couch" },
				{ id: "quadros", rotulo: "Quadros", icone: "fa-solid fa-image" },
				{ id: "luz", rotulo: "Luz", icone: "fa-solid fa-lightbulb" },
				{ id: "quarto", rotulo: `Peças (${pecas.length + luzesDoQuarto(cena).length})`, icone: "fa-solid fa-list" }
			].map((a) => ({ ...a, ativa: a.id === this.aba })),
			aba: this.aba,
			ajustar: this.ajustar,
			mobilia: {
				proprios: moveisDoQuarto(cena).map((src) => ({ src, nome: nomeEnviado(src) })),
				vazio: catalogo.length === 0,
				total: catalogo.length,
				busca: this.busca,
				escala: this.escala,
				escalaPct: Math.round(this.escala * 100),
				categorias: [{ id: "", rotulo: "Tudo", icone: "fa-solid fa-border-all", total: catalogo.length }]
					.concat(categorias().map((c) => ({ ...c, total: contagem[c.id] ?? 0 })).filter((c) => c.total))
					.map((c) => ({ ...c, ativa: c.id === this.categoria })),
				itens: filtrados.slice(0, LIMITE),
				mais: Math.max(0, filtrados.length - LIMITE),
				achados: filtrados.length
			},
			quadros: {
				imagem: this.quadro.imagem,
				imagens: imagensDoQuarto(cena).map((src) => ({ src, ativa: src === this.quadro.imagem })),
				molduras: Object.entries(MOLDURAS).map(([id, rotulo]) => ({ id, rotulo, src: srcMoldura(id, "quadrado"), ativa: id === this.quadro.moldura })),
				formatos: Object.entries(FORMATOS).map(([id, f]) => ({ id, rotulo: f.rotulo, ativa: id === this.quadro.formato })),
				previa: srcMoldura(this.quadro.moldura, this.quadro.formato),
				formato: this.quadro.formato,
				tamanho: this.quadro.tamanho,
				tamanhoPct: Math.round(this.quadro.tamanho * 100),
				podeProcurar: game.user.can("FILES_BROWSE")
			},
			luz: {
				escuridao: env.darknessLevel,
				escuridaoPct: Math.round(env.darknessLevel * 100),
				luzGlobal: env.globalLight.enabled,
				presets: Object.entries(LUZES).map(([id, l]) => ({ id, ...l })),
				luzes: luzesDoQuarto(cena).map((l) => this.#contextoDaLuz(l))
			},
			pecas
		};
	}

	/* Campos de uma luz para a lista: percentuais para os controles e as listas nativas do Foundry. */
	#contextoDaLuz(luz) {
		const c = camposDaLuz(luz);
		const nativas = opcoesNativasDeLuz();
		const pct = (v) => Math.round(v * 100);
		const efeitos = c.negativa ? nativas.efeitosEscuridao : nativas.efeitosLuz;
		if (c.animacao && !efeitos[c.animacao]) efeitos[c.animacao] = ANIMACOES[c.animacao] ?? c.animacao;
		return {
			...c,
			intensidadePct: pct(c.intensidade),
			brilhoPct: pct(c.brilho),
			luminosidadePct: pct(c.luminosidade),
			atenuacaoPct: pct(c.atenuacao),
			saturacaoPct: pct(c.saturacao),
			contrastePct: pct(c.contraste),
			sombrasPct: pct(c.sombras),
			emCone: c.angulo < 360,
			aberta: this.luzesAbertas.has(c.id),
			animacoes: Object.entries(efeitos).map(([v, r]) => ({ v, r, sel: v === c.animacao })),
			tecnicas: nativas.tecnicas.map((t) => ({ ...t, sel: t.v === c.tecnica }))
		};
	}

	_onRender(contexto, opcoes) {
		super._onRender?.(contexto, opcoes);
		const html = this.element;
		if (this.ajustar) this.editor.ativar();
		else this.editor.desativar();
		this.editor.redesenhar();
		if (this.editor.grupo) html.querySelector(`[data-grupo="${this.editor.grupo}"]`)?.classList.add("selecionada");
		const busca = html.querySelector("input[name=busca]");
		if (busca) {
			const aplicar = foundry.utils.debounce(() => {
				this.busca = busca.value;
				this.render().then(() => {
					const b = this.element.querySelector("input[name=busca]");
					b?.focus();
					b?.setSelectionRange(b.value.length, b.value.length);
				});
			}, 300);
			busca.addEventListener("input", aplicar);
		}
		html.querySelector("input[name=escala]")?.addEventListener("input", (e) => {
			this.escala = Number(e.target.value) / 100;
			e.target.nextElementSibling.textContent = `${e.target.value}%`;
		});
		html.querySelector("input[name=tamanhoQuadro]")?.addEventListener("input", (e) => {
			this.quadro.tamanho = Number(e.target.value) / 100;
			e.target.nextElementSibling.textContent = `${e.target.value}%`;
		});
		html.querySelector("input[name=urlImagem]")?.addEventListener("change", (e) => {
			this.quadro.imagem = e.target.value.trim();
			this.render();
		});
		html.querySelector("input[name=arquivoImagem]")?.addEventListener("change", (e) => this.#enviarArquivo(e.target.files?.[0], "quadro"));
		html.querySelector("input[name=arquivoMovel]")?.addEventListener("change", (e) => this.#enviarArquivo(e.target.files?.[0], "movel"));
		html.querySelector("select[name=aluno]")?.addEventListener("change", async (e) => {
			await vincularQuarto(this.cena, game.actors.get(e.target.value) ?? null);
			this.render();
		});
		html.querySelector("input[name=escuridao]")?.addEventListener("change", (e) => this.#pedir("ambiente", { escuridao: Number(e.target.value) / 100 }));
		html.querySelector("input[name=escuridao]")?.addEventListener("input", (e) => (e.target.nextElementSibling.textContent = `${e.target.value}%`));
		html.querySelector("input[name=luzGlobal]")?.addEventListener("change", (e) => this.#pedir("ambiente", { luzGlobal: e.target.checked }));
		for (const campo of html.querySelectorAll("[data-luz-campo]")) {
			campo.addEventListener("change", (e) => this.#editarLuz(e.target.closest("[data-luz]").dataset.luz));
			if (campo.type === "range") campo.addEventListener("input", (e) => {
				const saida = e.target.parentElement.querySelector("output");
				if (saida) saida.textContent = `${e.target.value}${e.target.dataset.sufixo ?? "%"}`;
			});
		}
		for (const detalhes of html.querySelectorAll("details[data-luz-avancado]")) {
			detalhes.addEventListener("toggle", () => {
				const id = detalhes.closest("[data-luz]").dataset.luz;
				if (detalhes.open) this.luzesAbertas.add(id);
				else this.luzesAbertas.delete(id);
			});
		}
		for (const linha of html.querySelectorAll("[data-grupo], [data-luz]")) {
			linha.addEventListener("pointerenter", () => this.#realcar(linha.dataset.grupo, linha.dataset.luz));
			linha.addEventListener("pointerleave", () => this.#realcar());
		}
	}

	_onClose(opcoes) {
		super._onClose?.(opcoes);
		this.editor.desativar();
		this.#realcar();
		Posicionador.cancelar();
	}

	/* ------------------------------------------------------------ */

	async #pedir(acao, dados) {
		try {
			return await pedir(acao, { cena: this.cena.id, ...dados });
		} catch (e) {
			console.warn(`${MODULO} |`, e);
			return null;
		}
	}

	#garantirCena() {
		if (canvas.ready && canvas.scene?.id === this.cena.id) return true;
		ui.notifications.warn("Abra o quarto no mapa para posicionar (botão “Ir para o quarto”).");
		return false;
	}

	#proximoSort() {
		const sorts = this.cena.tiles.map((t) => t.sort);
		return (sorts.length ? Math.max(...sorts) : 0) + 2;
	}

	#realcar(grupo, luzId) {
		this.realce?.destroy();
		this.realce = null;
		if (!canvas.ready || canvas.scene?.id !== this.cena.id || (!grupo && !luzId)) return;
		const g = new PIXI.Graphics();
		if (grupo) {
			const peca = pecasDoQuarto(this.cena).find((p) => p.grupo === grupo);
			if (!peca) return;
			const { cx, cy, largura, altura, rotacao } = geometriaDaPeca(peca);
			g.lineStyle(4, 0xc9a227, 1).drawRect(-largura / 2, -altura / 2, largura, altura);
			g.position.set(cx, cy);
			g.angle = rotacao;
		} else {
			const luz = this.cena.lights.get(luzId);
			if (!luz) return;
			g.lineStyle(4, 0xc9a227, 1).drawCircle(0, 0, 24);
			g.position.set(luz.x, luz.y);
		}
		canvas.controls.addChild(g);
		this.realce = g;
	}

	async #editarLuz(id) {
		const linha = this.element.querySelector(`[data-luz="${id}"]`);
		const luz = this.cena.lights.get(id);
		if (!linha || !luz) return;
		const campo = (nome) => linha.querySelector(`[data-luz-campo="${nome}"]`);
		const v = (nome) => campo(nome)?.value;
		const pct = (nome) => Number(v(nome)) / 100;
		const marcado = (nome) => !!campo(nome)?.checked;
		const negativa = marcado("negativa");
		/* Ao trocar entre luz e escuridão, o efeito da outra lista não vale mais. */
		const efeitos = negativa ? opcoesNativasDeLuz().efeitosEscuridao : opcoesNativasDeLuz().efeitosLuz;
		const animacao = efeitos[v("animacao")] ? v("animacao") : "";
		const dados = dadosDaLuz(
			{
				x: luz.x,
				y: luz.y,
				cor: v("cor"),
				raio: Number(v("raio")),
				brilho: pct("brilho"),
				intensidade: pct("intensidade"),
				animacao,
				velocidade: Number(v("velocidade")),
				forcaEfeito: Number(v("forcaEfeito")),
				reverso: marcado("reverso"),
				angulo: Number(v("angulo")),
				direcao: Number(v("direcao")),
				tecnica: v("tecnica") ? Number(v("tecnica")) : undefined,
				luminosidade: pct("luminosidade"),
				atenuacao: pct("atenuacao"),
				saturacao: pct("saturacao"),
				contraste: pct("contraste"),
				sombras: pct("sombras"),
				negativa,
				paredes: marcado("paredes"),
				visao: marcado("visao")
			},
			this.cena
		);
		await this.#pedir("atualizar", { tipo: "AmbientLight", mudancas: [{ _id: id, rotation: dados.rotation, walls: dados.walls, vision: dados.vision, config: dados.config }] });
	}

	async #enviarArquivo(arquivo, destino = "quadro") {
		if (!arquivo) return;
		if (!arquivo.type.startsWith("image/")) return ui.notifications.warn("Escolha um arquivo de imagem.");
		ui.notifications.info("Enviando a imagem…");
		const nome = arquivo.name.replace(/\.\w+$/, "");
		const dataUrl = await reduzirImagem(arquivo, 1024, { transparente: destino === "movel" });
		const caminho = await this.#pedir("enviarImagem", { dataUrl, nome, destino });
		if (!caminho) return;
		if (destino === "movel") {
			this.render();
			/* Já entra seguindo o mouse, se o quarto estiver aberto no mapa. */
			if (canvas.scene?.id === this.cena.id) await this.#posicionarMovel(caminho, nomeEnviado(caminho));
			return;
		}
		this.quadro.imagem = caminho;
		this.render();
	}

	/* ------------------------------------------------------------ */

	static #trocarAba(event, alvo) {
		this.aba = alvo.dataset.aba;
		this.render();
	}

	static #categoria(event, alvo) {
		this.categoria = alvo.dataset.categoria;
		this.render();
	}

	static async #irParaQuarto() {
		await this.cena.view();
		this.render();
	}

	static #vincular() {
		dialogoVincularCena(this.cena);
	}

	static async #atualizarCatalogo() {
		ui.notifications.info("Lendo a pasta da decoração…");
		const itens = await atualizarCatalogo();
		ui.notifications.info(`Catálogo atualizado: ${itens.length} peça(s).`);
		this.render();
	}

	static #importar() {
		ImportarDecoracaoApp.abrir(() => QuartoApp.atualizarTodas());
	}

	static async #colocarMovel(event, alvo) {
		await this.#posicionarMovel(alvo.dataset.src, alvo.dataset.nome);
	}

	async #posicionarMovel(src, nome) {
		if (!this.#garantirCena()) return;
		const textura = await foundry.canvas.loadTexture(src);
		if (!textura) return ui.notifications.warn("Não consegui carregar a imagem.");
		const grade = canvas.grid.size;
		const medida = tamanhoNoMapa(src, textura.width, textura.height, grade);
		let fator = this.escala;
		/* Imagens muito grandes (mais de 6 quadrados) começam menores. */
		const maior = Math.max(medida.largura, medida.altura) * fator;
		if (maior > grade * 6) fator *= (grade * 6) / maior;
		const largura = Math.max(10, medida.largura * fator);
		const altura = Math.max(10, medida.altura * fator);
		const r = await Posicionador.iniciar({ camadas: [{ src, rect: (l, a) => ({ largura: l, altura: a }) }], largura, altura });
		if (!r) return;
		await this.#pedir("criar", {
			tipo: "Tile",
			docs: [
				{
					x: Math.round(r.cx - r.largura / 2),
					y: Math.round(r.cy - r.altura / 2),
					width: Math.round(r.largura),
					height: Math.round(r.altura),
					rotation: r.rotacao,
					sort: this.#proximoSort(),
					texture: { src },
					flags: { [MODULO]: { decoracao: { tipo: "movel", nome } } }
				}
			]
		});
	}

	static #escolherImagem(event, alvo) {
		this.quadro.imagem = alvo.dataset.src;
		this.render();
	}

	static #enviarMovel() {
		this.element.querySelector("input[name=arquivoMovel]")?.click();
	}

	static async #esquecerImagem(event, alvo) {
		event.stopPropagation();
		await this.#pedir("esquecerImagem", { src: alvo.dataset.src, destino: alvo.dataset.destino || "quadro" });
		if (this.quadro.imagem === alvo.dataset.src) this.quadro.imagem = "";
		this.render();
	}

	static #enviarImagem() {
		this.element.querySelector("input[name=arquivoImagem]")?.click();
	}

	static #imagemDoServidor() {
		const FP = foundry.applications.apps.FilePicker.implementation;
		new FP({
			type: "image",
			current: this.quadro.imagem,
			callback: (caminho) => {
				this.quadro.imagem = caminho;
				this.render();
			}
		}).render(true);
	}

	static #moldura(event, alvo) {
		this.quadro.moldura = alvo.dataset.moldura;
		this.render();
	}

	static #formato(event, alvo) {
		this.quadro.formato = alvo.dataset.formato;
		this.render();
	}

	static async #pendurar() {
		if (!this.quadro.imagem) return ui.notifications.warn("Escolha a imagem do quadro primeiro.");
		if (!this.#garantirCena()) return;
		const { imagem, moldura, formato, tamanho } = this.quadro;
		const [pl, pa] = FORMATOS[formato].proporcao;
		const base = canvas.grid.size * 1.2 * tamanho;
		const largura = (base * pl) / Math.max(pl, pa);
		const altura = (base * pa) / Math.max(pl, pa);
		const inset = (l, a) => {
			const b = Math.min(l, a) * 0.1 * 0.85;
			return { largura: l - 2 * b, altura: a - 2 * b };
		};
		const r = await Posicionador.iniciar({
			camadas: [
				{ src: imagem, rect: inset, cobrir: true },
				{ src: srcMoldura(moldura, formato), rect: (l, a) => ({ largura: l, altura: a }) }
			],
			largura,
			altura
		});
		if (!r) return;
		let arquivo = imagem.split("/").pop().split("?")[0];
		try {
			arquivo = decodeURIComponent(arquivo);
		} catch {
			/* já decodificado */
		}
		const nome = arquivo.replace(/\.\w+$/, "").replace(/-[a-z0-9]{6,9}$/, "").replace(/[-_]+/g, " ").slice(0, 40);
		const docs = tilesDoQuadro({ ...r, imagem, moldura, formato, sort: this.#proximoSort(), grupo: foundry.utils.randomID(), nome: nome || "Quadro" });
		await this.#pedir("criar", { tipo: "Tile", docs });
	}

	static async #colocarLuz(event, alvo) {
		if (!this.#garantirCena()) return;
		const id = alvo.dataset.preset;
		const p = LUZES[id];
		const raioPx = p.raio * canvas.grid.size;
		const r = await Posicionador.iniciar({ luz: { cor: p.cor, raioPx, brilho: p.brilho, angulo: p.angulo ?? 360 }, camadas: [], largura: 0, altura: 0 });
		if (!r) return;
		const raio = Math.round((r.raioPx / canvas.grid.size) * 4) / 4;
		const dados = dadosDaLuz({ x: r.cx, y: r.cy, cor: p.cor, raio, brilho: p.brilho, intensidade: p.intensidade, animacao: p.animacao, velocidade: p.velocidade, angulo: p.angulo, direcao: r.rotacao, negativa: p.negativa, nome: p.rotulo, preset: id }, this.cena);
		await this.#pedir("criar", { tipo: "AmbientLight", docs: [dados] });
		this.aba = "luz";
	}

	static async #moverLuz(event, alvo) {
		if (!this.#garantirCena()) return;
		const luz = this.cena.lights.get(alvo.closest("[data-luz]").dataset.luz);
		if (!luz) return;
		const raioPx = (luz.config.dim / (this.cena.grid.distance || 1)) * canvas.grid.size;
		const cor = luz.config.color?.css ?? "#ffffff";
		const r = await Posicionador.iniciar({ luz: { cor, raioPx, brilho: luz.config.dim ? luz.config.bright / luz.config.dim : 0, angulo: luz.config.angle ?? 360 }, camadas: [], largura: 0, altura: 0, rotacao: luz.rotation ?? 0, centro: { x: luz.x, y: luz.y } });
		if (!r) return;
		const mudanca = { _id: luz.id, x: Math.round(r.cx), y: Math.round(r.cy), rotation: Math.round(r.rotacao) };
		if (Math.abs(r.raioPx - raioPx) > 1) {
			const fator = r.raioPx / raioPx;
			mudanca.config = { dim: luz.config.dim * fator, bright: luz.config.bright * fator };
		}
		await this.#pedir("atualizar", { tipo: "AmbientLight", mudancas: [mudanca] });
	}

	static async #alternarLuz(event, alvo) {
		const luz = this.cena.lights.get(alvo.closest("[data-luz]").dataset.luz);
		if (luz) await this.#pedir("atualizar", { tipo: "AmbientLight", mudancas: [{ _id: luz.id, hidden: !luz.hidden }] });
	}

	static async #apagarLuz(event, alvo) {
		const id = alvo.closest("[data-luz]").dataset.luz;
		await this.#pedir("remover", { tipo: "AmbientLight", ids: [id] });
	}

	#peca(alvo) {
		const grupo = alvo.closest("[data-grupo]")?.dataset.grupo;
		return pecasDoQuarto(this.cena).find((p) => p.grupo === grupo) ?? null;
	}

	async #atualizarPeca(peca, geo) {
		await this.#pedir("atualizar", { tipo: "Tile", mudancas: atualizacoesDaPeca(peca, geo) });
	}

	static async #moverPeca(event, alvo) {
		if (!this.#garantirCena()) return;
		const peca = this.#peca(alvo);
		if (!peca) return;
		const geo = geometriaDaPeca(peca);
		const camadas =
			peca.tipo === "movel"
				? [{ src: peca.principal.texture.src, rect: (l, a) => ({ largura: l, altura: a }) }]
				: [
						{ src: peca.imagem?.texture.src, rect: (l, a) => ({ largura: l - 2 * Math.min(l, a) * 0.085, altura: a - 2 * Math.min(l, a) * 0.085 }), cobrir: true },
						{ src: peca.moldura?.texture.src, rect: (l, a) => ({ largura: l, altura: a }) }
					].filter((c) => c.src);
		const r = await Posicionador.iniciar({ camadas, largura: geo.largura, altura: geo.altura, rotacao: geo.rotacao, centro: { x: geo.cx, y: geo.cy }, ocultar: peca.tiles });
		if (r) await this.#atualizarPeca(peca, r);
	}

	static async #girarPeca(event, alvo) {
		const peca = this.#peca(alvo);
		if (!peca) return;
		const geo = geometriaDaPeca(peca);
		geo.rotacao = (geo.rotacao + Number(alvo.dataset.graus) + 360) % 360;
		await this.#atualizarPeca(peca, geo);
	}

	static async #tamanhoPeca(event, alvo) {
		const peca = this.#peca(alvo);
		if (!peca) return;
		const geo = geometriaDaPeca(peca);
		const f = Number(alvo.dataset.fator);
		if (Math.min(geo.largura, geo.altura) * f < 12) return;
		geo.largura *= f;
		geo.altura *= f;
		await this.#atualizarPeca(peca, geo);
	}

	/*
	 * Setas: a peça troca de lugar com a vizinha de cima ou de baixo (uma camada por clique).
	 * Com Shift, vai direto para a frente ou para trás de tudo.
	 */
	static async #camadaPeca(event, alvo) {
		const peca = this.#peca(alvo);
		if (!peca) return;
		const frente = alvo.dataset.sentido === "frente";
		const porSort = (tiles) => [...tiles].sort((a, b) => a.sort - b.sort);
		if (event.shiftKey) {
			const sorts = this.cena.tiles.map((t) => t.sort);
			const base = frente ? Math.max(...sorts) + 2 : Math.min(...sorts) - 2 * peca.tiles.length;
			await this.#pedir("atualizar", { tipo: "Tile", mudancas: porSort(peca.tiles).map((t, i) => ({ _id: t.id, sort: base + i })) });
			return;
		}
		/* Mesma ordem da lista, de baixo para cima. */
		const pecas = pecasDoQuarto(this.cena).reverse();
		const i = pecas.findIndex((p) => p.grupo === peca.grupo);
		const j = frente ? i + 1 : i - 1;
		if (i < 0 || j < 0 || j >= pecas.length) return;
		[pecas[i], pecas[j]] = [pecas[j], pecas[i]];
		/* Renumera as peças em sequência: resolve empates de sort e mantém imagem e moldura juntas. */
		let sort = Math.min(...pecas.flatMap((p) => p.tiles.map((t) => t.sort)));
		const mudancas = [];
		for (const p of pecas) {
			for (const t of porSort(p.tiles)) {
				if (t.sort !== sort) mudancas.push({ _id: t.id, sort });
				sort++;
			}
		}
		for (let k = 0; k < mudancas.length; k += 40) {
			if ((await this.#pedir("atualizar", { tipo: "Tile", mudancas: mudancas.slice(k, k + 40) })) === null) return;
		}
	}

	static #selecionarPeca(event, alvo) {
		if (!this.ajustar) {
			this.ajustar = true;
			this.editor.ativar();
		}
		if (!this.#garantirCena()) return;
		this.editor.selecionar(alvo.closest("[data-grupo]")?.dataset.grupo);
	}

	static #alternarAjuste() {
		this.ajustar = !this.ajustar;
		this.render();
	}

	static async #apagarPeca(event, alvo) {
		const peca = this.#peca(alvo);
		if (!peca) return;
		await this.#pedir("remover", { tipo: "Tile", ids: peca.tiles.map((t) => t.id) });
	}
}

