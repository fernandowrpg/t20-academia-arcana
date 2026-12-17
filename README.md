# Academia Arcana

Módulo para **Foundry VTT v13** e o sistema **Tormenta20** que acompanha a vida acadêmica dos alunos da Grande Academia Arcana de Arton: ficha do aluno, matrícula com as disciplinas do *Manual do Arcano* agrupadas pelas perícias de Tormenta20, boletim por semestre e um compêndio de referência sobre a Academia.

| Requisito | Versão |
| --- | --- |
| Foundry VTT | 13 (verificado na 13.351) |
| Sistema Tormenta20 | 1.5.015 |

## Recursos

- **Ficha do Aluno**: grêmio, ingresso, bolsa, situação do curso, desempenho (semestres, aprovações, reprovações, coeficiente), Teste dos Quatro Elementos e anotações.
- **Matrícula**: 158 disciplinas do *Manual do Arcano* agrupadas por perícia de Tormenta20. Nas disciplinas de *Ofício (à escolha)* o aluno escolhe qual ofício usar: os oficiais (Armeiro, Artesão, Alquimista, Cozinheiro, Alfaiate), Engenhoqueiro ou um ofício personalizado da ficha. Bloqueia disciplinas sem pré-requisito, já aprovadas ou especiais não ofertadas; respeita mínimo e máximo por semestre; mostra a perícia predominante do semestre. Tem busca e filtro "somente disponíveis".
- **Boletim**: um quadro por semestre com nota, situação (Cursando, Aprovado, Recuperação, Reprovado, Trancado), média, observações e um botão que rola a perícia de T20 do personagem (ou o ofício escolhido).
- **Painel de alunos**: widget flutuante, sempre visível, com vida (PV), mana (PM), resumo das notas do semestre mais recente e atalho para a matrícula de cada aluno. O retrato leva o brasão do grêmio, e o botão de ficha mostra uma versão detalhada com o grêmio e as perícias treinadas, com o bônus de cada uma.
- **Painel de ameaças**: widget separado que aparece durante o combate com PV, PM, ND, Defesa, iniciativa e condições de cada ameaça.
- **Painel da cena e cartas de personagem**: os personagens do mestre na cena, separados dos alunos. Clicar no retrato mostra a arte como uma carta que vira no lado esquerdo da tela de todos; no combate, a carta de quem está na vez aparece sozinha. A carta segue o tema do plano atual e tem a borda na cor da disposição do token.
- **Painel do plano**: para a expedição aos mundos dos deuses, um painel flutuante com o plano atual, deus, nível sugerido, CD, regra planar e anotações do mestre, com um tema visual próprio para cada um dos 20 planos. Ao trocar de plano, um cartão de transição aparece no centro da tela.
- **Teste estendido**: painel flutuante com o teste estendido da cena (CD, abordagens, eventos por falha) e um contador de sucessos e falhas, no formato do template de teste estendido de T20, também para **perigos complexos** (rodadas, trilhas com meta e marcadores). As perícias das abordagens rolam com um clique. O mestre mostra, esconde e edita pelo painel do plano e **importa e exporta notas do Vault do Obsidian**, com a macro do Foundry num bloco que o Obsidian copia com um clique.
- **Secretaria** (mestre): admissão de personagens e ações em lote (abrir matrículas, iniciar e encerrar semestre).
- **Catálogo editável** (mestre): trocar a perícia de T20 de qualquer disciplina, ocultar disciplinas, ofertar disciplinas especiais e criar disciplinas da mesa. Disciplinas com numeral romano encadeiam pré-requisitos automaticamente.
- **Compêndio** *Academia Arcana: Compêndio* com 16 páginas: visão geral, acesso, período letivo, admissão, classes, campus, grêmios, disciplinas, Teste dos Quatro Elementos, corpo docente, Raschid, itens e guia de uso.
- **Ambientes** no compêndio *Academia Arcana: Ambientes*: uma página para cada lugar do semiplano (Administração, Biblioteca, Centro de Testes, Zoo e os demais), com descrição, uso em jogo pelas regras de Tormenta20, ganchos de aventura e um bloco secreto para as notas do mestre. As regras sem equivalente direto em T20 foram adaptadas e vêm explicadas em cada página.
- **Mapa** no compêndio *Academia Arcana: Mapa*: uma aventura que cria a cena com o mapa da Academia e um pino clicável por ambiente, ligado à página correspondente. Depois de importados, cena, pinos e páginas são editáveis. A imagem do mapa é gerada a partir do seu PDF (veja [Mapa da Academia](#mapa-da-academia)).
- **Macros** prontas no compêndio *Academia Arcana: Macros*.

As regras de **vida estudantil** do livro (atividades do semestre e os testes de Estudo, Frustração e Convívio Social) **não** são automatizadas: o compêndio tem uma página reservada para a adaptação a T20, e o resultado de cada semestre é lançado pelo mestre.

## Adaptação das perícias

O livro usa as perícias de Tormenta RPG; o módulo usa as de Tormenta20:

| Manual do Arcano | Tormenta20 |
| --- | --- |
| Adestrar Animais | Adestramento |
| Conhecimento (arcano), Identificar Magia | Misticismo |
| Conhecimento (engenharia) | Ofício: Engenhoqueiro |
| Conhecimento (geografia, história, Tormenta) | Conhecimento |
| Conhecimento (natureza) | Sobrevivência |
| Conhecimento (nobreza) | Nobreza |
| Conhecimento (religião) | Religião |
| Ofício (alquimia) | Ofício: Alquimista |
| Ofício (administração), Ofício (metalurgia) | Ofício (à escolha do aluno) |
| Obter Informação (bônus do Grêmio do Falcão) | Investigação |
| Atletismo, Atuação, Cura, Diplomacia, Furtividade, Iniciativa, Intuição, Ladinagem, Percepção, Sobrevivência | mesmo nome |

## Instalação

No Foundry, em **Add-on Modules → Install Module**, cole a URL do manifesto:

```
https://github.com/fernandowrpg/t20-academia-arcana/releases/latest/download/module.json
```

Ative o módulo no mundo Tormenta20.

## Como usar

1. **Admissão**: o mestre clica em **Academia** no cabeçalho da ficha do personagem (ou usa a **Secretaria da Academia** no diretório de Atores) e admite o personagem.
2. **Abrir matrícula**: na Ficha do Aluno (ou em lote pela Secretaria), o mestre abre a matrícula do próximo semestre.
3. **Matrícula**: o jogador escolhe as disciplinas na aba **Matrícula**.
4. **Iniciar semestre**: o mestre fecha a matrícula.
5. **Boletim**: o mestre lança notas e situação de cada disciplina.
6. **Encerrar semestre**: só é permitido quando todas as disciplinas têm situação final.

Configurações em **Configure Settings → Academia Arcana**: mínimo e máximo de disciplinas, semestres regulares, limite de semestres, se jogadores fazem a própria matrícula, uso de notas numéricas, exibição dos painéis e o editor do catálogo.

### Painéis

Os painéis ficam flutuando sobre a mesa. Arraste pelo título para mover (clique duplo no título volta à posição padrão) e use a seta para alternar entre a versão completa e a compacta. O botão de minimizar transforma o painel num ícone redondo: clique nele para abrir o painel de novo, arraste para movê-lo ou solte-o perto de um canto da tela para prendê-lo ali (ícones no mesmo canto ficam em fila). A posição e o modo ficam salvos por navegador, e cada usuário pode desligar um painel nas configurações do módulo.

- **Alunos**: lista os alunos ativos ou com o curso trancado. O mestre vê todos; o jogador vê os personagens em que tem permissão de observador ou dono. Cada aluno mostra PV, PM, o semestre mais recente com notas (média, aprovações, reprovações, pendências e, ao clicar, as disciplinas) e o botão **Matrícula**, que abre direto a aba de matrícula e fica destacado enquanto a matrícula está aberta.
- **Ameaças**: aparece quando o combate é iniciado e some quando ele termina. Lista os combatentes sem jogador dono cujo token não é amistoso, na ordem de iniciativa, com destaque para quem está na vez. Clicar no nome centraliza o token; clicar no retrato abre a ficha. Por padrão só o mestre vê; em **Painel de ameaças para jogadores** ele pode liberar o estado aproximado (sem números) ou os valores completos. Ameaças ocultas nunca aparecem para jogadores.
- **Na cena**: os personagens do mestre (tokens com ficha e sem jogador dono) na cena que está na tela, separados do painel de alunos, com um ponto na cor da disposição e, para o mestre, a vida, o botão de ocultar ou revelar o token e o de abrir a ficha. Clicar no nome centraliza o token; clicar no retrato mostra a **carta** do personagem a todos (clicar de novo a tira). O botão de carta no HUD do token (botão direito) faz o mesmo. Por padrão só o mestre vê o painel; em **Jogadores veem o painel da cena** eles veem nome e retrato dos personagens visíveis, e a carta que abrem fica só na tela deles. O botão de coração de cada personagem escolhe se os jogadores veem as barras de PV e PM na carta dele.
- **Carta de personagem**: a arte do personagem (o retrato da ficha ou, sem ele, a imagem do token) entra pelo lado esquerdo da tela de costas e vira para a frente. As cores, o verso e o desenho seguem o plano atual da expedição (roxo e ouro na Academia), e a borda muda com a disposição do token: vermelha para hostil, cinza-prata para neutro, verde para amistoso, roxa para secreto. Na base da arte, barras de PV e PM sem números mostram a proporção e mudam com o dano; nos personagens de jogador todos as veem, nos do mestre só quando ele libera. Minimize a carta para virar um ícone redondo com a arte, como os outros painéis; o PV e o PM continuam à vista num anel em volta do ícone (PV por dentro, PM por fora), e uma carta nova faz o ícone pulsar. No combate, com **Carta de quem está na vez** ligada, a carta do combatente da vez, do mestre ou de jogador, aparece com o selo *Na vez* e sai quando o turno passa; combatentes ocultos só aparecem para o mestre. O X (ou `game.modules.get("t20-academia-arcana").api.carta(null)`) tira a carta; o do mestre a tira da tela de todos.

### Expedição aos mundos dos deuses

Para campanhas em que a turma visita os reinos dos deuses (o Roteiro da Expedição da Wiki Divina, de Magika a Pyra).

- **Painel do plano**: mostra o plano em que a turma está, o deus, o ato, a parada no roteiro, o nível sugerido, a CD dos desafios de perícia (18 + nível), o perigo, a regra planar e as anotações da mesa. Arraste, recolha (fica só a faixa do plano) e minimize como os outros painéis. O mestre vê também as notas secretas; o painel do mestre aparece mesmo na Academia, para escolher o destino.
- **Planos da expedição** (mestre): abre pelo lápis do painel, pela Secretaria ou pela macro. Escolha o plano atual, edite o título e as regras (uma por linha; `**negrito**` e `*itálico*`), escreva anotações que todos veem e notas só do mestre, restaure as regras originais e anuncie a chegada no chat. As setas do painel andam pelo roteiro.
- **Tema de cada plano**: cores, emblema e desenho próprios para os 20 mundos. Em *Tema do plano*, cada usuário escolhe o alcance: só o painel do plano, também os outros painéis ou ainda uma moldura nas bordas da tela.
- **Transição entre planos**: quando o mestre leva a turma a outro plano (pelas setas do painel ou por *Planos da expedição*) ou de volta à Academia, um cartão aparece no centro da tela de quem vê o painel do plano, nas cores do plano, com o ato e a parada, o nome, o deus, a regra planar, o nível, a CD e o perigo. Some sozinho em alguns segundos (passar o mouse segura o cartão; clicar fecha). O botão de claquete no painel do plano mostra o cartão a todos a qualquer momento. A configuração *Transição ao trocar de plano* desliga o cartão automático.
- **Teste estendido**: no rodapé do painel do plano (só o mestre vê), o olho mostra ou esconde o painel do teste para todos e o lápis abre o editor. O editor segue o template *T20 - Teste Estendido*: título, o que está em jogo, CD (vazia usa a do plano atual, 18 + nível), sucessos necessários e limite de falhas, o que cada teste representa, perícias principais e alternativas (CD +5), abordagens (`Perícia | CD | descrição`, uma por linha), regras especiais, eventos por falha, resultados (sucesso total, parcial e fracasso) e notas do mestre. O painel mostra as caixas de sucessos e falhas: o mestre marca clicando nelas ou nos botões + e −; os jogadores só veem. Cada evento de falha aparece para os jogadores quando a falha acontece, e o resultado aparece para todos quando o teste termina. Para esconder a CD dos jogadores, clique na CD do painel ou marque *Esconder* no editor: eles veem "?" no lugar da CD do teste e das abordagens, e você continua vendo os números. O teste pode ser guardado numa lista para reaproveitar, anunciado no chat e minimizado em ícone como os outros painéis. O botão *Exemplo* carrega *A Rua que Andou* (Magika).
- **Perigo complexo**: no editor, o tipo *Perigo complexo* troca as caixas de sucesso e falha por um contador de **rodadas**, **trilhas** com meta (`Nome | meta | dica`, uma por linha; por exemplo, Pistas por escola de magia) e **marcadores** livres (`Nome | dica`; por exemplo, Marcadores do Vazio). O mestre ajusta tudo com + e −; quando uma trilha chega à meta, o chat avisa.
- **Rolagem**: no painel, cada perícia reconhecida de uma abordagem (`Misticismo`, `Luta ou Atletismo`, `Ofício (alquimia)`) vira um botão que rola com o token selecionado ou o personagem do jogador.
- **Vault do Obsidian**: no editor, *Importar* lê notas `.md` (várias de uma vez) ou texto colado; *Exportar* baixa a nota no formato do template; *Macro* (também no rodapé do painel) copia a macro do teste. A nota guarda o teste num bloco `js` que é ao mesmo tempo **macro do Foundry** e **dado de importação**: no modo de leitura, o Obsidian mostra um botão de copiar no canto do bloco; cole numa macro do tipo Script e execute para pôr o teste na tela de todos. Notas sem o bloco, no formato do template *T20 - Teste Estendido*, também são importadas. Importar guarda o teste na lista (substitui o de mesmo título) e o mostra a todos.
- **Gerador de testes estendidos** ([fernandowrpg.github.io/t20-academia-arcana/teste-estendido](https://fernandowrpg.github.io/t20-academia-arcana/teste-estendido/)): página fora do Foundry para montar testes estendidos e perigos complexos com sugestões de CD por ND e pelo plano, revisão do que o painel aceita e chance da turma em cada ação. Copie a macro e cole em *Importar* (ou numa macro do tipo Script), ou copie a nota pronta para o Vault. Os bônus da turma vêm de uma macro que a própria página fornece. O botão *Gerador* do editor do teste estendido abre esta página numa nova aba. O código fica em `docs/teste-estendido/`.

```js
game.modules.get("t20-academia-arcana")?.api.desafio({
	"nome": "O Torneio da Grande Academia Arcana",
	"tipo": "estendido",
	"cd": 20,
	"sucessos": 5,
	"falhas": 3,
	"acoes": [
		{"nome":"Contrafeitiço","pericias":["Misticismo"],"cd":22},
		{"nome":"Atravessar o feitiço","pericias":["Luta","Atletismo"],"cd":18}
	]
});
```

  Campos da macro: `nome`, `tipo` (`estendido` ou `complexo`), `cd`, `cdOculta`, `sucessos`, `falhas`, `rodadas`, `intervalo`, `descricao`, `principais`, `alternativas`, `acoes` (`{"nome", "pericias", "cd", "nota"}`), `trilhas` (`{"nome", "meta", "dica"}`), `marcadores` (nomes ou `{"nome", "dica"}`), `regras` e `eventos` (listas de texto), `resultados` (`{"total", "parcial", "fracasso"}`), `notas` (só o mestre) e `progresso` (opcional, gravado ao exportar com progresso).
- **Na Academia**: sem plano ativo, o painel mostra as anotações da Academia, para cenas e eventos. Em *Planos da expedição*, o item *Academia* tem um título (o nome do painel), anotações que todos veem e notas só do mestre; os jogadores veem o painel quando há anotações para eles.
- *Jogadores veem o painel do plano* (mundo): desmarcada, só o mestre vê o painel e o tema. Os jogadores nunca veem as notas do mestre.

### Placar dos grêmios

Um painel pequeno, sempre visível, mostra uma bandeira por grêmio. Cada bandeira se enche de brilho conforme o grêmio pontua, e a líder ganha uma coroa. Passe o mouse para ver o detalhe; como os outros painéis, ele pode ser arrastado, recolhido, minimizado e desligado por usuário.

- **Na Ficha do Aluno**: o cabeçalho mostra a bandeira do grêmio do aluno, com o mesmo enchimento, os pontos e a coroa do placar.
- **O que pontua**: cada disciplina aprovada (10 pontos) e cada atividade extracurricular concluída (15 pontos) por um aluno do grêmio, mais os **pontos avulsos** que o mestre lança na Secretaria para torneios, façanhas e punições. Os valores e a meta que enche a bandeira (100 pontos) são configuráveis.
- **Quem pontua**: os alunos com grêmio definido. Os NPCs do Gerador de Alunos ficam de fora por padrão; a configuração *Placar: NPCs gerados pontuam* os inclui.
- **Encerrar o semestre**: na Secretaria, **Encerrar o placar do semestre** pede um nome para o período, registra os pontos e os campeões (empates dividem o título), anuncia o resultado no chat e recomeça a contagem do zero. O histórico fica na Secretaria, e o painel mostra o último campeão. Não dá para desfazer um encerramento.
- A contagem recomeça a partir do que cada aluno já tinha no momento do encerramento: aprovações e atividades anteriores não voltam a pontuar.

### Mural do Grêmio Estudantil

O botão de alfinete no painel do placar abre o **Mural do Grêmio**, onde fica registrada cada novidade dos grêmios, da mais nova para a mais antiga, com a data de Arton e a hora real. O alfinete mostra quantas novidades o usuário ainda não viu, e cada usuário recebe uma notificação quando chega uma (configuração *Avisar quando o Mural do Grêmio tiver novidade*).

- **Pontos**: quando um aluno conclui uma atividade extracurricular, o mural mostra o aluno, a atividade, o professor, quantos pontos o grêmio ganhou e com quantos pontos ficou no placar. Os pontos avulsos do mestre (na Secretaria ou no botão *Dar ou tirar pontos* do mural, com o motivo) também entram, positivos ou negativos.
- **Boletim**: quando uma disciplina passa a *Aprovado* ou *Reprovado*, o mural mostra o aluno, as disciplinas com a nota, os pontos que as aprovações renderam ao grêmio e o total acumulado. Disciplinas fechadas juntas (no encerramento do semestre, por exemplo) saem numa entrada só.
- **Avisos**: o mestre publica avisos assinados por um professor com ficha ou por um funcionário, a diretoria, a secretaria ou o próprio grêmio estudantil, com nome livre; os jogadores donos da ficha de um professor publicam em nome dele. O aviso pode ser para todos os alunos ou para um grêmio.
- **Placar**: o encerramento do placar do semestre entra com os campeões e a pontuação final.
- Filtros por tipo e por grêmio. O mestre fixa avisos no topo, tira entradas e limpa o mural (os fixados ficam); tirar uma entrada não muda o placar. O mural guarda as 300 entradas mais recentes.
- Só o mestre conectado grava no mural. O que os jogadores mudarem nas fichas com o mestre fora entra no mural quando ele voltar. Os NPCs do Gerador de Alunos só aparecem se *Placar: NPCs gerados pontuam* estiver marcada.

### Corpo docente

Na Secretaria, o quadro **Corpo docente** lista os professores citados no catálogo de disciplinas e os cadastrados pelo mestre. Em cada linha, escolha a ficha (ator) daquele professor ou use o botão para criar uma ficha de NPC com o nome dele, na pasta *Professores da Academia*. Disciplinas com dois professores (como *Prática Aventuresca*) contam para os dois.

- **Novo professor**: digite o nome, escolha a ficha (criar uma de NPC, nenhuma ou uma já existente) e clique em **Cadastrar professor**. Em seguida abre a janela de disciplinas.
- **Disciplinas**: o botão com o livro e o número de disciplinas abre a lista do catálogo por perícia; marque o que o professor leciona. Quem já divide a disciplina continua nela. Vale para professores do livro e cadastrados, e para disciplinas do livro e da mesa.
- **Remover**: a lixeira tira o professor de todas as disciplinas e desfaz o vínculo; a ficha continua no mundo. *Restaurar padrão* no catálogo devolve os professores do livro às disciplinas originais.
- No **Catálogo de disciplinas**, o professor de cada disciplina do livro também pode ser editado direto (dois professores separados por barra).

- **No correio**: o professor com ficha entra na lista de conversas com o ícone de professor e as disciplinas que leciona, e as mensagens dele saem marcadas como "Prof.". O mestre escreve em nome dele escolhendo a ficha em *Escrever como*.
- **No boletim**: a coluna **Professor** passa a guardar a ficha de quem lançou cada avaliação. Quando o mestre lança a nota ou a situação, o módulo assina com o professor da disciplina que tiver ficha; o mestre pode trocar a ficha. Os jogadores veem o retrato e o nome de quem lançou.
- **Enviar a avaliação**: com a situação definida e um professor associado, o ícone de envio na linha manda o resultado ao aluno pelo correio, em nome daquele professor.

### Atividades extracurriculares

Na Secretaria, **Atividades extracurriculares** abre a janela de missões. O mestre dá um título e uma descrição, escolhe o professor que oferece a missão, a vantagem e os alunos. Se o professor tiver ficha, ele avisa cada aluno pelo correio.

- **Situação**: em cada missão, o mestre marca cada aluno como *Em andamento*, *Concluída* ou *Fracassou*. Ao concluir, o aluno ganha a vantagem; se a conclusão for desfeita antes do uso, ele a perde.
- **Vantagens**: *Preparo* (+2 no teste de uma prova), *Segunda chamada* (refaz uma prova e fica com o melhor resultado) e *Ponto extra* (+1 na nota final, até 10).
- **Uso**: no boletim, as disciplinas em que o aluno pode usar uma vantagem ganham a lista *Usar vantagem…*. Vale uma vantagem por disciplina, e só em disciplinas do professor que deu a missão (qualquer uma, se ele não tiver ficha ou não lecionar nenhuma). O *Ponto extra* é somado sozinho à nota, na média, no coeficiente e no painel de alunos; *Preparo* e *Segunda chamada* ficam marcados na disciplina e o mestre aplica o efeito na rolagem.
- **Recompensa extra**: opcional em cada missão, configurada pelo mestre e válida por uma cena, uma única vez. Pode ser uma *perícia* (o aluno conta como treinado pela cena, ou recebe +2 se já for treinado; o quadro mostra qual dos dois vale para aquela ficha), um *poder* (você escreve o nome do poder geral) ou *outra* vantagem descrita livremente. No quadro da Ficha do Aluno, o dono do personagem clica em **Usar**; o uso é anunciado no chat e a recompensa fica marcada como usada. O mestre pode devolvê-la. O módulo só registra e anuncia: o bônus ou o poder não são aplicados na ficha.
- **Para o jogador**: a Ficha do Aluno mostra as atividades dele, as recompensas de cena e as vantagens de avaliação conquistadas, disponíveis ou já usadas.

As regras estão na seção *Atividades extracurriculares* de [docs/regras-da-academia.md](docs/regras-da-academia.md).

### Correio da Academia

Abre pelo envelope no painel de alunos, pela Secretaria ou pela macro. À esquerda ficam os outros alunos (personagens e NPCs); à direita, a conversa com o histórico completo.

- **Quem escreve**: cada jogador escreve pelos personagens que controla. O mestre escolhe em nome de qual aluno escrever, o que serve para responder como os NPCs, e consegue ler todas as conversas.
- **Escrevendo como**: o botão no topo da lista mostra quem está escrevendo. Ao clicar, abre a lista de identidades, com busca quando há muitas: primeiro as que têm mensagens novas (com o número de cada uma), depois professores, NPCs e personagens dos jogadores. Quando outro personagem seu recebe mensagens, a faixa *Novas para* aparece acima das conversas com o retrato e o número de mensagens de cada um; um clique troca para ele e já abre a conversa mais recente com novidade. O topo da conversa e a caixa de texto mostram de quem para quem a mensagem vai.
- **Grupos**: o botão ao lado do nome do remetente abre um grupo com nome e dois ou mais colegas. Todos os participantes veem as mensagens. O ícone de engrenagem no topo do grupo adiciona ou remove participantes: pode usá-lo quem criou o grupo (com o mestre conectado, que é quem ajusta os donos da nota) e o próprio mestre. A conversa registra quem entrou e quem saiu; quem sai deixa de ver a nota, e quem entra passa a ver o histórico inteiro. Quem criou o grupo não pode ser removido.
- **Lida ou não lida**: cada mensagem que você enviou mostra um visto duplo e "lida" quando o destinatário abriu a conversa, ou um visto simples e "não lida". Em grupo, a marca diz quantos leram, e a dica lista quem leu e quem falta. As mensagens recebidas que você ainda não tinha visto aparecem com a marca "nova" até você trocar de conversa. O mestre vê a marca de leitura de todas as mensagens.
- **Avisar quando eu ler**: a caixa abaixo do nome do remetente é de cada aluno. Desmarcada, os colegas veem "leitura não informada" nas mensagens enviadas a ele, mesmo as que ele já tinha lido antes. O aluno continua vendo normalmente o que ainda não leu. Quando o mestre lê uma conversa escrevendo como personagem de jogador, isso não conta como leitura do personagem.
- **Edição pelo mestre**: o lápis em cada mensagem troca o texto. O texto anterior nunca é apagado: vai para o *Histórico de edições* da mensagem. Só o mestre vê esse histórico e a marca de "editada"; o olho ao lado revela (ou volta a ocultar) as edições daquela mensagem para os jogadores.
- **Itens**: escolha um item do inventário do remetente na lista (ou arraste da ficha para a área de escrita) e, se houver mais de um, a quantidade. Ao enviar, o item sai da ficha do remetente e fica guardado na mensagem; o destinatário (ou o mestre, no caso de NPCs) clica em **Receber** para colocá-lo na própria ficha. Num grupo, você escolhe qual colega recebe. Se o destinatário já tiver um item igual, ele entra como uma linha separada no inventário.
- **Onde fica guardado**: cada conversa é uma nota (Journal) na pasta *Correio da Academia*, e cada mensagem é uma página dela. Os donos da nota são os jogadores dos alunos participantes; os demais não têm acesso. O ícone de livro no topo da conversa abre a nota. Quando um personagem muda de jogador, o mestre conectado ajusta os donos das notas.
- **Mestre conectado**: só é necessário para abrir uma conversa nova quando o jogador não tem a permissão *Criar notas* do Foundry (por padrão, só jogadores de confiança têm). Mensagens em conversas que já existem não dependem do mestre.
- **Histórico garantido**: qualquer alteração no texto de uma mensagem, pela janela ou direto na nota, guarda o texto anterior no histórico. Só o mestre pode apagar mensagens ou conversas.
- **Privacidade das edições**: o histórico de edições fica na própria página da nota. A janela só o mostra aos jogadores quando o mestre revela, mas um dono da nota que saiba usar o console do navegador consegue lê-lo.
- A configuração **Jogadores usam o correio** liga ou desliga o acesso dos jogadores.

### Tema Scriptorium

O módulo traz um tema de escola de magia: janelas como rolos de pergaminho, cabeçalhos em forma de haste de madeira com ponteiras de latão, tinta sépia, roxo arcano e dourado divino. Em **Configure Settings → Academia Arcana → Tema Scriptorium**, cada usuário escolhe:

- **Foundry inteiro e janelas do módulo** (padrão): cobre janelas, barra lateral, chat, controles de cena, abas de cena, macros e lista de jogadores.
- **Somente as janelas e painéis do módulo**.
- **Desligado**.

A escolha vale só para aquele navegador e recarrega a página. O tema é claro: as janelas cobertas passam a usar o esquema claro do Foundry. As regras gerais têm prioridade baixa de propósito, para que fichas de sistema e outros módulos com estilo próprio continuem mandando na sua aparência. As fontes (Cinzel e IM Fell English) vêm do Google Fonts; sem internet, o Foundry usa fontes parecidas.

### Gerador de Alunos

Na Secretaria, **Gerar alunos** cria colegas para povoar a Academia. O mestre pode fixar nível, período, raça e classe; o que ficar em branco ou em *Aleatório* é sorteado, junto com nome, atributos, grêmio, histórico de disciplinas e notas.

- **Nível e período andam juntos**, um nível por semestre: informe só o nível e o período acompanha (até o último semestre regular); informe só o período e o nível acompanha; em branco, os dois são sorteados. Se você informar os dois, o módulo respeita. Ao **abrir matrículas** em lote, cada NPC gerado sobe um nível.

- As fichas são do tipo **personagem**, sem jogador dono (só o mestre controla), com token **neutro**, e vão para a pasta de atores *Alunos da Academia*.
- A ficha recebe a raça, um item de classe com o nível escolhido (é dele que o sistema Tormenta20 calcula nível, PV e PM) e um resumo na biografia.
- Os atributos são sorteados entre distribuições de 10 pontos da compra de atributos, com o maior valor no atributo principal da classe (Inteligência para arcanistas, Força para guerreiros etc.). Depois o aluno recebe +2 nesse atributo e +1 em outros dois sorteados; na ficha, esse bônus fica no campo racial do atributo.
- **Parceiro**: cada aluno tem um tipo de parceiro de *Tormenta20* (capítulo 6) definido pela classe, para quando acompanhar um personagem de jogador: arcanistas são adeptos, destruidores ou magivocadores; guerreiros, combatentes; clérigos, médicos; e assim por diante. O grau acompanha o nível do aluno: iniciante até o 4º nível, veterano do 5º ao 10º e mestre do 11º em diante. O parceiro aparece na lista do gerador, na Secretaria, nos colegas de turma do calendário e na biografia da ficha. A partir do 2º semestre, as perícias de todas as disciplinas em que o aluno se matriculou, nos semestres passados e no atual, ficam marcadas como treinadas; no 1º semestre, nenhuma é marcada.
- Nomes: Tabela 1-24 de *Heróis de Arton*. Raças sem tabela própria usam a tabela humana (eiradaan usa a élfica; meio-elfo, a humana ou a élfica; lefou, qualquer uma).
- Classes: as 14 de *Tormenta20*, o treinador e as 14 variantes de *Heróis de Arton* e o frade de *Deuses de Arton*. Arcanistas são os mais comuns.
- Os NPCs tendem a se matricular nas disciplinas que os personagens cursam. Ao **abrir matrículas** em lote eles escolhem as disciplinas sozinhos, e ao **encerrar o semestre** em lote recebem notas sorteadas nas disciplinas pendentes.

### Calendário do Período Letivo

Abre pela Secretaria, pelo ícone de calendário no painel de alunos ou pela macro. Mostra a semana letiva com os dias de Arton (Valk, Hedryl, Luna, Astar e Dallia, com Haya e Leen de folga; 3 turnos) com uma aula por disciplina e quem está em cada turma: personagens em destaque e NPCs ao lado. Abaixo da grade, a lista **Colegas de turma** resume quais NPCs dividem aula com quais personagens.

- O filtro alterna entre as aulas dos personagens, as de um personagem só e todas as aulas da Academia.
- Os horários são distribuídos evitando choque entre as aulas de um mesmo aluno e ficam salvos no mundo. O mestre muda o horário de uma turma no próprio cartão ou usa **Redistribuir**.
- A grade se adapta à largura da janela: cinco colunas quando há espaço, um dia por linha em janelas médias e uma lista em janelas estreitas.
- **Data de Arton**: o topo mostra a data da campanha (dia da semana, dia, mês e ano), a estação e o significado do mês. Cada coluna da grade traz a data daquele dia e o dia de hoje fica marcado. O ano tem 12 meses (Caravana, Pomo e Keenvia na primavera; Sirravia, Vigília e Prussvia no verão; Ceifa, Contenda e Clausura no outono; Pharstyth, Véu e Pyra no inverno), cada um com quatro semanas de Valk a Leen (28 dias). O mestre avança ou volta um dia ou uma semana pelas setas, define a data no ícone de calendário ou clica num dia em *Mês de …*.
- **Resumo do mestre** (só para o mestre): lista, em ordem de dia e turno, as aulas em que dois ou mais personagens estão juntos, ou, pelo filtro, as aulas que os personagens dividem com um aluno NPC ou um professor específico. Marca quando todos os personagens estão na mesma aula.
- A configuração **Jogadores veem o calendário** controla o acesso dos jogadores.

As regras de matrícula e avaliação estão em [docs/regras-da-academia.md](docs/regras-da-academia.md), em Markdown compatível com o Notion.

### Mapa da Academia

1. Abra o compêndio *Academia Arcana: Mapa* e importe a aventura *Mapa da Grande Academia Arcana*. Ela cria, na pasta *Academia Arcana*, a cena do mapa e a nota *Ambientes da Academia Arcana*, já ligadas.
2. Clique duas vezes num pino para abrir a página do ambiente. O mestre move o pino arrastando e muda ícone ou texto na configuração dele (camada de Notas). Para um ambiente novo, crie uma página na nota e um pino apontando para ela.
3. A imagem do mapa é a arte da p. 93 do *Manual do Arcano* e **não** vem com o módulo. Gere a sua a partir do seu PDF:

```bash
pip install pymupdf pillow
python tools/extrair-mapa.py "caminho/Manual do Arcano.pdf"
```

A imagem vai para `assets/mapas/academia-arcana.webp` (1275×1650), o caminho que a cena usa. Se o módulo foi instalado pelo manifesto, copie o arquivo para essa pasta dentro de `Data/modules/t20-academia-arcana` ou troque o fundo da cena por um upload seu (fora da pasta do módulo, a imagem sobrevive às atualizações).

### Dormitórios

Cada aluno pode ter um quarto (uma cena) e decorá-lo com móveis, quadros e luzes do Foundry.

1. **Vincular o quarto**: no painel de alunos, o mestre clica na cama ao lado do nome e escolhe a cena (o módulo sugere a que tem o nome do aluno). Também dá para vincular pelo menu da cena no diretório (*Vincular quarto a um aluno*). Os donos do aluno passam a ver a cena.
2. **Mobília**: na primeira vez, o mestre abre o quarto e clica em **Importar do Moulinette**. A janela lista o que as suas assinaturas do Patreon conectadas ao Moulinette liberam (as assinaturas aparecem primeiro, com estrela), mais os packs gratuitos. *Marcar os packs de mobília sugeridos* escolhe Tom Cartos (Basics), Cassastereo (Core Overhaul) e InnScribe (Inns). As imagens vão para a pasta da mobília no servidor (`assets/decoracao`, configurável), separadas por categoria. Imagens postas à mão nessa pasta entram com **Atualizar catálogo**.
3. **Decorar**: o aluno abre o quarto pela cama do painel, pelo botão **Decorar quarto** nos controles de token (dentro do quarto) ou pelo menu da cena. Também pode enviar **móveis próprios** do computador (*Seus móveis*, de preferência PNG ou WebP com fundo transparente): a imagem é guardada em `assets/academia-arcana/moveis` e entra no mapa com 1,5 quadrado no lado maior. Clica numa peça e depois no mapa: a roda do mouse gira (Shift: de 1 em 1 grau), Ctrl + roda muda o tamanho, botão direito ou Esc cancela.
4. **Quadros**: envie uma imagem do computador (é reduzida para 1024 px e guardada em `assets/academia-arcana/quadros`), cole um endereço ou, com permissão de navegar arquivos, escolha no servidor. Escolha a moldura (madeira, dourada, ferro ou arcana), o formato (retrato, paisagem ou quadrado) e pendure.
5. **Iluminação**: escuridão do quarto, luz global e luzes prontas (vela, lampião, lareira, cristal arcano, fogo-fátuo, céu estrelado, luar, luz do dia, foco em cone, sol pela janela e sombra mágica). Cada luz tem cor, alcance, luz forte, intensidade da cor, abertura e direção (menos de 360° vira um cone; a roda do mouse gira o cone ao pôr ou mover), efeito nativo do Foundry, velocidade e força do efeito. Em *Mais ajustes de luz* ficam a técnica de cor, luminosidade, atenuação, saturação, contraste, sombras, escuridão (a luz escurece em vez de iluminar), barrada por paredes, dá visão e efeito ao contrário. Toda luz pode ser movida, apagada ou removida.
6. **Ajustar no mapa**: com a janela aberta, clique num móvel ou quadro no mapa. Arraste para mover, puxe os cantos para redimensionar (Shift: sem manter a proporção) e a alça redonda para girar (Shift: de 15 em 15°). Delete remove; Esc solta. O rodapé da janela liga e desliga o modo.
7. **Peças**: lista das peças com mover, girar 90°, aumentar, diminuir, trazer para frente, mandar para trás e remover. Passar o mouse numa linha destaca a peça no mapa.

Os jogadores não ganham permissão de criar tiles ou luzes: cada pedido vai ao mestre conectado, que confere se o quarto é do aluno daquele usuário e só mexe nas peças criadas pela decoração. A configuração **Alunos decoram o próprio quarto** desliga a decoração pelos jogadores. As imagens importadas e enviadas ficam no seu servidor; o módulo só traz as molduras, que são originais.

### API

```js
const api = game.modules.get("t20-academia-arcana").api;
api.abrir(actor);
api.secretaria();
api.catalogo();
api.calendario();
api.gerador();
api.completarFichas(); // raça, classe e origem nos alunos gerados antigos (mestre)
api.correio();
api.atividades();
api.painelAlunos();
api.painelAmeacas();
api.painelPlacar();
api.mural(); // Mural do Grêmio Estudantil
api.aviso({ titulo, texto, gremio, autor }); // autor: id da ficha do professor; sem ficha (mestre): cargo e nomeAutor
api.darPontos("leao", 10, "Venceu o torneio"); // pontos avulsos com motivo no mural (mestre)
api.painelTeste();
api.testeEstendido(); // editor (mestre)
api.desafio(dados); // cria ou atualiza (pelo título) o teste estendido, guarda e mostra a todos
api.quarto(actorOuCena); // abre a decoração do quarto
api.quartos.importar(); // importação do Moulinette (mestre)
api.lerAluno(actor);
```

Os dados ficam no ator em `flags["t20-academia-arcana"].aluno`.

## Desenvolvimento

Requer Node.js 18 ou superior.

```bash
npm install
npm run build
```

- `npm run build:packs`: gera os compêndios LevelDB em `packs/` a partir de `src/compendio` (páginas HTML), `src/ambientes` (páginas dos ambientes e posição dos pinos no mapa) e `src/macros`. A página **Disciplinas** é gerada a partir de `module/data/disciplinas.mjs`, a mesma fonte usada pela interface.
- `npm run build:release`: atualiza `module.json` (versão e URLs) e cria `dist/module.json` e `dist/module.zip`. A imagem do mapa fica fora do zip; para um zip de uso próprio com ela, rode `node tools/build-release.mjs --com-mapa` (não publique esse zip).
- `npm run unpack`: extrai os packs para `extraido/`, só para conferência.

Para testar localmente, copie (ou crie um link simbólico para) a pasta do projeto em `Data/modules/t20-academia-arcana` depois de rodar `npm run build:packs`.

### Estrutura

```
module/            código do módulo (main.mjs, logica.mjs, config.mjs, apps/, data/)
templates/         templates Handlebars das janelas
styles/            CSS
lang/              traduções
src/compendio/     páginas do compêndio (HTML) e index.json com a ordem
src/ambientes/     páginas dos ambientes e index.json com a ordem, os ícones e a posição dos pinos
src/macros/        macros do compêndio
assets/mapas/      imagem do mapa gerada por tools/extrair-mapa.py (fora do git)
tools/             scripts de build
```

## Publicação manual no GitHub

### Primeira publicação

O repositório é `fernandowrpg/t20-academia-arcana`, já configurado em `package.json` (`foundry.github`) e nas URLs de `module.json`.

1. Crie no GitHub o repositório público `t20-academia-arcana`, vazio (sem README, licença ou .gitignore, para não conflitar).
2. Gere a release:
   ```bash
   npm install
   npm run build
   ```
3. Envie o código:
   ```bash
   git remote add origin https://github.com/fernandowrpg/t20-academia-arcana.git
   git push -u origin main
   ```
4. No GitHub, abra **Releases → Draft a new release**:
   - **Tag**: `v1.0.0` (precisa ser igual à `version` com o prefixo `v`).
   - **Título**: `v1.0.0`.
   - **Assets**: anexe `dist/module.json` e `dist/module.zip`.
   - Publique.
5. Confira se a URL do manifesto abre o JSON:
   `https://github.com/fernandowrpg/t20-academia-arcana/releases/latest/download/module.json`

### Novas versões (automático)

O workflow `.github/workflows/release.yml` publica a release sozinho: quando um push na `main` muda o `package.json` para uma versão que ainda não tem a tag `v<versão>`, ele roda o build, cria a release com essa tag, usa a seção da versão no `CHANGELOG.md` como notas e anexa `module.json` e `module.zip`. Também dá para rodar à mão em **Actions → Release → Run workflow**. Basta atualizar `version` no `package.json` e o `CHANGELOG.md`.

### Novas versões (manual)

1. Atualize `version` em `package.json` (ex.: `1.1.0`) e registre as mudanças no `CHANGELOG.md`.
2. Rode `npm run build`.
3. Faça o commit e o push.
4. Crie uma release com a tag `v1.1.0` e anexe os novos `dist/module.json` e `dist/module.zip`.

O Foundry detecta a atualização pelo manifesto em `releases/latest`.

### Listagem oficial (opcional)

Para aparecer na busca do Foundry, cadastre o pacote em <https://foundryvtt.com/packages/submit> usando a URL do manifesto.

## Aviso legal

Módulo de fã, **não oficial**. *Tormenta*, *Arton*, a Academia Arcana e seus personagens são propriedade da **Jambô Editora**. O compêndio traz apenas resumos em texto próprio e a lista de nomes de disciplinas do *Manual do Arcano* (2012), não uma reprodução do livro. A arte do mapa não é distribuída: cada mestre a gera a partir do próprio exemplar. Para o conteúdo completo, adquira a obra.

O código está sob a licença MIT (veja `LICENSE`).
