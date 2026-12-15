/*
 * Gera as molduras dos quadros do dormitório (assets/molduras/<estilo>-<formato>.svg).
 * Cada moldura tem a borda com 10% do lado menor e o miolo vazado: o quadro do aluno fica num tile por baixo.
 * Rode com: node tools/gerar-molduras.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DESTINO = join(RAIZ, "assets", "molduras");

const FORMATOS = {
	quadrado: [300, 300],
	retrato: [200, 300],
	paisagem: [300, 200]
};

const ESTILOS = {
	madeira: { cores: ["#8a5a2b", "#5a3716", "#a8743d", "#3b230d"], linha: "#2a1808", filete: "#c08a4f" },
	dourada: { cores: ["#f3d27a", "#a87b1f", "#ffe9a8", "#6e4f10"], linha: "#4d3708", filete: "#fff3c4" },
	ferro: { cores: ["#5d6268", "#2c3035", "#7b8188", "#16191c"], linha: "#0c0d0f", filete: "#9aa1a9" },
	arcana: { cores: ["#4b2a7a", "#1e0f38", "#6c42a8", "#120822"], linha: "#0a0414", filete: "#8fe3ff" }
};

const n = (v) => Math.round(v * 100) / 100;

function moldura(estilo, [L, A]) {
	const e = ESTILOS[estilo];
	const b = Math.min(L, A) * 0.1;
	const m = b / 2;
	const partes = [];
	const anel = `M0,0H${L}V${A}H0Z M${b},${b}V${A - b}H${L - b}V${b}Z`;

	partes.push(`<defs>
	<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
		<stop offset="0" stop-color="${e.cores[2]}"/><stop offset="0.45" stop-color="${e.cores[0]}"/><stop offset="1" stop-color="${e.cores[1]}"/>
	</linearGradient>
	<linearGradient id="h" x1="0" y1="1" x2="1" y2="0">
		<stop offset="0" stop-color="${e.cores[3]}" stop-opacity="0.55"/><stop offset="0.5" stop-color="${e.cores[3]}" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.18"/>
	</linearGradient>
	<filter id="brilho" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n(b * 0.12)}" result="d"/><feMerge><feMergeNode in="d"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`);
	partes.push(`<path d="${anel}" fill="url(#g)" fill-rule="evenodd"/>`);
	partes.push(`<path d="${anel}" fill="url(#h)" fill-rule="evenodd"/>`);

	// Veios da madeira: linhas finas ao longo de cada lado.
	if (estilo === "madeira") {
		for (let i = 1; i <= 3; i++) {
			const t = (b * i) / 4;
			partes.push(`<path d="M${n(t)},${n(t)}H${n(L - t)}M${n(t)},${n(A - t)}H${n(L - t)}M${n(t)},${n(t)}V${n(A - t)}M${n(L - t)},${n(t)}V${n(A - t)}" stroke="${e.cores[3]}" stroke-opacity="0.25" stroke-width="${n(b * 0.04)}" fill="none"/>`);
		}
	}

	// Filete do meio e as quinas em meia-esquadria.
	partes.push(`<rect x="${n(m)}" y="${n(m)}" width="${n(L - b)}" height="${n(A - b)}" fill="none" stroke="${e.filete}" stroke-opacity="0.55" stroke-width="${n(b * 0.07)}"/>`);
	partes.push(`<path d="M0,0L${b},${b}M${L},0L${L - b},${b}M0,${A}L${b},${A - b}M${L},${A}L${L - b},${A - b}" stroke="${e.linha}" stroke-opacity="0.6" stroke-width="${n(b * 0.05)}"/>`);
	partes.push(`<rect x="${n(b * 0.04)}" y="${n(b * 0.04)}" width="${n(L - b * 0.08)}" height="${n(A - b * 0.08)}" fill="none" stroke="${e.linha}" stroke-width="${n(b * 0.08)}"/>`);
	partes.push(`<rect x="${n(b)}" y="${n(b)}" width="${n(L - 2 * b)}" height="${n(A - 2 * b)}" fill="none" stroke="${e.linha}" stroke-width="${n(b * 0.12)}"/>`);

	const cantos = [
		[m, m],
		[L - m, m],
		[m, A - m],
		[L - m, A - m]
	];
	const meios = [
		[L / 2, m],
		[L / 2, A - m],
		[m, A / 2],
		[L - m, A / 2]
	];

	if (estilo === "dourada") {
		for (const [x, y] of cantos) {
			partes.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(b * 0.36)}" fill="${e.cores[2]}" stroke="${e.linha}" stroke-width="${n(b * 0.05)}"/>`);
			partes.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(b * 0.16)}" fill="${e.cores[1]}"/>`);
		}
		for (const [x, y] of meios) {
			const horizontal = y === m || y === A - m;
			const [rx, ry] = horizontal ? [b * 0.55, b * 0.22] : [b * 0.22, b * 0.55];
			partes.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${e.cores[2]}" stroke="${e.linha}" stroke-width="${n(b * 0.05)}"/>`);
		}
	}

	if (estilo === "ferro") {
		const rebites = [...cantos, ...meios];
		for (const [x, y] of rebites) {
			partes.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(b * 0.17)}" fill="${e.cores[2]}" stroke="${e.linha}" stroke-width="${n(b * 0.04)}"/>`);
			partes.push(`<circle cx="${n(x - b * 0.05)}" cy="${n(y - b * 0.05)}" r="${n(b * 0.06)}" fill="#c9cfd6" fill-opacity="0.7"/>`);
		}
	}

	if (estilo === "arcana") {
		const losango = (x, y, r) => `M${n(x)},${n(y - r)}L${n(x + r * 0.7)},${n(y)}L${n(x)},${n(y + r)}L${n(x - r * 0.7)},${n(y)}Z`;
		for (const [x, y] of cantos) {
			partes.push(`<path d="${losango(x, y, b * 0.38)}" fill="${e.filete}" fill-opacity="0.9" filter="url(#brilho)"/>`);
		}
		for (const [x, y] of meios) {
			partes.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(b * 0.22)}" fill="none" stroke="${e.filete}" stroke-width="${n(b * 0.07)}" filter="url(#brilho)"/>`);
			partes.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(b * 0.07)}" fill="${e.filete}"/>`);
		}
	}

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${L * 2}" height="${A * 2}" viewBox="0 0 ${L} ${A}">\n${partes.join("\n")}\n</svg>\n`;
}

mkdirSync(DESTINO, { recursive: true });
for (const estilo of Object.keys(ESTILOS)) {
	for (const [formato, medidas] of Object.entries(FORMATOS)) {
		writeFileSync(join(DESTINO, `${estilo}-${formato}.svg`), moldura(estilo, medidas));
	}
}
console.log(`Molduras geradas em ${DESTINO}`);
