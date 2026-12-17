# Changelog

## 1.31.0

- Decoração dos quartos **sem o mestre conectado**: o aluno põe, ajusta e tira móveis, quadros e luzes, e muda a escuridão, mesmo com o mestre fora. Quando o mestre entra, o módulo prepara cada quarto: os donos do aluno viram donos da cena e o quarto guarda 16 peças e 6 luzes de reserva, invisíveis. Sem mestre, pôr uma peça ocupa uma reserva e remover devolve a peça à reserva; quando as reservas acabam, um aviso pede para esperar o mestre. Enviar imagem do computador sem o mestre só funciona se o jogador tiver a permissão de enviar arquivos.
- Aba Peças: as setas sobem ou descem a peça **uma camada por clique**, trocando de lugar com a vizinha da lista. Com Shift, a peça vai direto para a frente ou para trás de tudo, como antes.

## 1.30.0

- Carta de personagem: minimizada, o ícone mostra o PV e o PM num anel em volta da arte, sem números: o PV no anel de dentro (verde, âmbar quando ferido, vermelho em estado grave) e o PM no de fora, em azul. O anel acompanha o dano em tempo real e segue a mesma regra das barras: personagens de jogador sempre, os do mestre só quando ele libera.
- Decoração dos quartos, aba Iluminação: cada luz ganha **Abertura** e **Direção**, para virar um cone (360° é o círculo de sempre), e todos os efeitos nativos do Foundry na lista de efeitos, com a força do efeito. Em *Mais ajustes de luz*: técnica de cor, luminosidade, atenuação, saturação, contraste e sombras, além de escuridão (a luz escurece a área, com os efeitos de escuridão do Foundry), barrada por paredes, dá visão e efeito ao contrário.
- Novas luzes prontas: *Foco (cone)*, *Sol pela janela* e *Sombra mágica*. Ao pôr ou mover uma luz em cone, a roda do mouse gira a direção (Shift: de 1 em 1°) e a prévia mostra o cone.

## 1.29.0

- Teste estendido: botão *Gerador* no editor, abaixo de *Importar*, que abre o [gerador de testes estendidos](https://fernandowrpg.github.io/t20-academia-arcana/teste-estendido/) numa nova aba. Lá você monta o teste e cola a macro em *Importar*.

## 1.28.1

- Mural do Grêmio: os grêmios aparecem pelo apelido em todo o mural, como no placar do topo. As listas de grêmio (filtro, *Para* e *Dar ou tirar pontos*) mostram o apelido com o nome, por exemplo *Justiceiros (Grêmio do Leão)*, e as etiquetas das entradas mostram o apelido, com o nome na dica. As notificações e o encerramento do placar também usam o apelido.
- Mural do Grêmio: quando um jogador sem ficha de professor tenta publicar um aviso (pela API), aparece um aviso de que ele não pode publicar e `api.aviso()` devolve `false`. Antes devolvia `true`, embora o mestre descartasse o aviso.

## 1.28.0

- **Mural do Grêmio Estudantil**: o botão de alfinete no painel do placar abre um mural com cada novidade dos grêmios, da mais nova para a mais antiga, com data de Arton e hora real. O alfinete conta as novidades ainda não vistas, e uma notificação avisa quando chega uma (configuração *Avisar quando o Mural do Grêmio tiver novidade*).
- Entram no mural sozinhos: disciplinas que passam a **aprovado ou reprovado** (com a nota, os pontos que as aprovações renderam ao grêmio e o total acumulado), **atividades extracurriculares concluídas** (com os pontos), **pontos avulsos** do mestre e o **encerramento do placar** com os campeões.
- **Avisos**: o mestre publica em nome de um professor com ficha ou de um funcionário, da diretoria, da secretaria ou do grêmio estudantil; jogadores donos da ficha de um professor publicam em nome dele. O aviso vai para todos os alunos ou para um grêmio, e o mestre pode fixá-lo no topo.
- Botão *Dar ou tirar pontos* no mural (mestre): lança pontos avulsos com o motivo. Filtros por tipo e por grêmio; o mestre tira entradas e limpa o mural sem mexer no placar.
- API: `api.mural()`, `api.aviso(dados)` e `api.darPontos(gremio, pontos, motivo)`.

## 1.27.0

- Carta de personagem: **barras de PV e PM sem números**, sobrepostas na base da arte, logo acima do nome. A barra de PV muda de cor com o estado (ferido, grave) e as barras acompanham o dano em tempo real, sem virar a carta de novo. Personagens de jogador mostram as barras a todos; nos personagens do mestre, ele escolhe pelo botão de coração no painel da cena se os jogadores as veem (o mestre sempre vê).
- Carta de personagem: se o combate acabar (ou o turno passar) enquanto a arte da carta ainda carrega, a carta não aparece mais depois do fim.
- Com o tema do plano nos painéis, a carta não tem mais uma sombra retangular atrás dela.
- Painel da cena: personagens sem PV na ficha não mostram mais a barra “0/0”.

## 1.26.0

- **Painel da cena**: os personagens do mestre (tokens com ficha e sem jogador dono) na cena que está na tela, separados do painel de alunos. Mostra a disposição e, para o mestre, a vida, o botão de ocultar ou revelar o token e o de abrir a ficha. Clicar no nome centraliza o token. Por padrão só o mestre vê; a opção *Jogadores veem o painel da cena* libera nome e retrato dos personagens visíveis.
- **Carta de personagem**: clicar no retrato no painel da cena (ou no botão novo do HUD do token) mostra a arte do personagem como uma carta no lado esquerdo da tela de todos, entrando de costas e virando para a frente. A carta segue o tema do plano atual, a borda muda com a disposição do token (hostil, neutro, amistoso, secreto), e ela minimiza num ícone redondo com a arte, como os outros painéis.
- No combate, a carta de quem está na vez (personagem do mestre ou de jogador) aparece sozinha com o selo *Na vez* e sai quando o turno passa (opção *Carta de quem está na vez*, ligada por padrão).

## 1.25.2

- Dormitórios: clicar num móvel ou quadro no mapa tira o foco do chat, para Delete e Esc funcionarem na peça selecionada (antes, se o cursor estivesse no chat, as teclas iam para o campo de texto).

## 1.25.1

- *Completar fichas* não troca de novo a classe de quem já tem a do compêndio (as classes do compêndio vêm sem descrição, e a checagem antiga as confundia com a classe simples). Raça e classe copiadas agora guardam a origem no compêndio.

## 1.25.0

- Gerador de alunos: as fichas saem com o **item de raça** do compêndio (com os poderes raciais) e a **classe do compêndio** no nível sorteado, em vez de só o nome. Suraggel vira Aggelus ou Sulfure; raças e classes de *Heróis de Arton* vêm do Suplementos de Arton.
- Cada aluno gerado ganha uma **origem** do Tormenta20, na ficha e no resumo da biografia.
- Botão **Completar fichas** no gerador (e `api.completarFichas()`): põe raça, classe do compêndio e origem nos alunos gerados antes desta versão, mantendo os atributos que eles já tinham.
- O nome “Nilga” saiu da tabela de nomes humanos (no lugar, “Morvena”).

## 1.24.0

- Dormitórios: **ajustar no mapa**. Com a janela do quarto aberta, clicar num móvel ou quadro o seleciona com alças: arrastar move, os cantos redimensionam (mantendo a proporção; Shift deixa livre) e a alça redonda gira (Shift: de 15 em 15°). Delete remove a peça e Esc solta a seleção. Vale para os jogadores no próprio quarto, pelo mesmo caminho do mestre.
- Clicar na miniatura ou no nome de uma peça na aba *Peças* a seleciona no mapa. O rodapé da janela liga e desliga o ajuste (desligado, os cliques nos móveis voltam a ser do Foundry); um token do usuário em cima do móvel continua recebendo o clique.

## 1.23.2

- Dormitórios: os alunos também enviam **móveis próprios** do computador (aba Mobília, *Seus móveis*). A imagem é reduzida a 1024 px mantendo o fundo transparente, guardada em `assets/academia-arcana/moveis/<aluno>` e entra no mapa seguindo o mouse com 1,5 quadrado no lado maior. Os móveis enviados ficam na lista do quarto para usar de novo.
- A aba Mobília funciona mesmo sem catálogo importado: o aluno pode decorar só com imagens próprias.

## 1.23.1

- Dormitórios: os móveis entram no tamanho certo para cada criador (Tom Cartos e InnScribe a ~400 px por quadrado, Cassastereo a 300; nomes com tamanho, como “_1x2” do Miska's Maps, ocupam esses quadrados). A configuração *Pixels por quadrado* passa a valer só para os demais e começa em 300.
- Esc cancela a peça que está sendo posicionada sem fechar a janela do quarto nem abrir o menu do Foundry.
- Nomes mais legíveis no catálogo (“Double bed 2” em vez de “Tc basics asset pack doublebed 2”) e nos quadros (sem “%20”). Use *Atualizar catálogo* para renomear o que já foi importado.
- A importação do Moulinette marca o Cze and Peku como assinatura e não baixa de novo arquivos que já estão no servidor.
- Miniaturas do catálogo com proporção fixa e abas mais curtas (*Luz*, *Peças*).

## 1.23.0

- **Dormitórios**: cada aluno pode ter um quarto (cena) vinculado e decorá-lo. O mestre vincula pela cama no painel de alunos ou pelo menu da cena (*Vincular quarto a um aluno*).
- **Decorar quarto**: janela com mobília (catálogo por categoria e busca), quadros, iluminação e a lista das peças do quarto. Abre pela cama do painel, pelo botão nos controles de token dentro do quarto ou pelo menu da cena. As peças são posicionadas com o mouse no mapa, girando com a roda e mudando de tamanho com Ctrl + roda.
- **Quadros nas paredes**: imagem enviada do computador, colada por endereço ou escolhida no servidor, com moldura de madeira, dourada, ferro ou arcana em retrato, paisagem ou quadrado.
- **Iluminação do Foundry**: escuridão do quarto, luz global e luzes prontas (vela, lampião, lareira, cristal arcano, fogo-fátuo, céu estrelado, luar, luz do dia), cada uma com cor, alcance, intensidade e efeito ajustáveis.
- **Importar do Moulinette** (mestre): baixa para o servidor as imagens dos packs que as suas assinaturas do Patreon liberam no Moulinette (e dos gratuitos), separadas por categoria de mobília.
- Os jogadores decoram sem permissão extra: os pedidos passam pelo mestre conectado, que só aceita mudanças nas peças da decoração do quarto do próprio aluno. Novas configurações: *Alunos decoram o próprio quarto*, *Pasta da mobília* e *Pixels por quadrado da mobília*.

## 1.22.0

- **Perigo complexo** no teste estendido: o tipo *Perigo complexo* troca as caixas de sucesso e falha por um contador de rodadas, trilhas com meta (a primeira a completar é anunciada no chat) e marcadores livres. O cartão do chat mostra a rodada, as trilhas e os marcadores.
- **Rolagem pelas abordagens**: no painel, cada perícia reconhecida de uma abordagem vira um botão que rola com o token selecionado ou o personagem do jogador.
- **Vault do Obsidian**: o editor importa notas `.md` (várias de uma vez) ou texto colado, exporta a nota no formato do template *T20 - Teste Estendido* (com ou sem o progresso) e copia a macro do teste; o rodapé do painel também copia a macro. A nota guarda o teste num bloco `js` que é ao mesmo tempo macro do Foundry e dado de importação, e o Obsidian copia o bloco com um clique. Notas sem o bloco, no formato do template, também são importadas.
- API: `api.desafio(dados)` cria ou atualiza (pelo título) o teste, guarda na lista e o mostra a todos; `api.vault` traz o leitor e o exportador.

## 1.21.0

- **Transição entre planos**: ao levar a turma a outro plano ou de volta à Academia, um cartão aparece no centro da tela, nas cores do plano, com o ato e a parada do roteiro, o nome, o deus, a regra planar, o nível, a CD e o perigo. Some sozinho (o mouse em cima segura o cartão; um clique fecha) e substitui o aviso de chegada. Aparece para quem vê o painel do plano e pode ser desligado na configuração *Transição ao trocar de plano*.
- Painel do plano: novo botão (claquete) para o mestre mostrar o cartão de transição a todos a qualquer momento.
- **Teste estendido**: novo painel flutuante com o teste estendido da cena e um contador de sucessos e falhas, no formato do template *T20 - Teste Estendido*. Mostra a CD (vazia usa a do plano atual), "X sucessos antes de Y falhas", o que cada teste representa, perícias principais e alternativas, a tabela de abordagens, regras especiais, os eventos de cada falha (os jogadores veem quando a falha acontece) e o resultado quando o teste termina (sucesso total, parcial ou fracasso). Arrasta, recolhe e minimiza em ícone como os outros painéis; cada usuário pode desligá-lo nas configurações.
- O mestre controla o teste pelo rodapé do painel do plano: o olho mostra ou esconde o painel para todos e o lápis abre o editor. No painel, marca sucessos e falhas clicando nas caixas ou em + e −.
- A CD do teste estendido pode ser escondida dos jogadores: eles veem "?" no lugar da CD do teste e das abordagens (também no cartão do chat), e o mestre continua vendo os números. Liga e desliga clicando na CD do painel ou na opção *Esconder* do editor.
- **Editor do teste estendido** (mestre): todos os campos do template, lista de testes guardados para reaproveitar, zerar o contador, anunciar no chat e um exemplo pronto (*A Rua que Andou*).

## 1.20.1

- Painel de alunos, versão detalhada: letras maiores no grêmio e nas perícias, e o bônus de cada perícia numa pastilha de cor sólida com algarismos alinhados, legível nos dois temas. O brasão do grêmio no retrato ficou um pouco maior.
- Tema Scriptorium: os números de PV e PM dos painéis usam algarismos alinhados e ficaram maiores.

## 1.20.0

- Painel de alunos: o retrato ganha o brasão do grêmio no canto, um escudo na cor do grêmio com o ícone dele (passe o mouse para ver o nome), além da borda colorida.
- Painel de alunos: novo botão de ficha no título liga a versão detalhada, que mostra o grêmio e as perícias treinadas de cada aluno com o bônus total da ficha. Ofícios personalizados aparecem com o nome dado na ficha. A escolha fica salva por usuário, junto com a posição.

## 1.19.0

- Painéis flutuantes (alunos, ameaças, grêmios e plano): minimizado, o painel vira um ícone redondo em vez de uma barra de título. Clique no ícone para abrir o painel de novo; arraste para movê-lo.
- Solte o ícone perto de um canto da tela para prendê-lo ali: ele brilha durante o arraste para avisar. Ícones presos no mesmo canto ficam em fila e continuam no canto quando a janela muda de tamanho. Arraste de novo para soltá-lo.
- O ícone do painel de alunos mostra o número de cartas novas do correio; o do plano usa as cores do plano atual.

## 1.18.0

- Painel do plano na Academia: enquanto a turma não está em nenhum plano, o painel mostra as anotações da Academia, para cenas e eventos (um baile, uma prova, um toque de recolher). O mestre define um título (que vira o nome do painel), anotações que todos veem e notas só dele, e pode anunciá-las no chat.
- Em *Planos da expedição*, a Academia é o primeiro item da lista, com os mesmos campos. Os jogadores veem o painel na Academia quando há anotações para eles; as anotações continuam guardadas durante a expedição.
- A configuração *Jogadores veem o plano atual* passou a se chamar *Jogadores veem o painel do plano* e vale também para as anotações da Academia.

## 1.17.0

- **Expedição aos mundos dos deuses**: novo painel flutuante do plano, igual aos de alunos e ameaças (arrastar, recolher, minimizar, desligar por usuário). Mostra o plano em que a turma está, o deus, o ato do roteiro, a parada (1 a 20), o nível sugerido, a CD dos desafios (18 + nível), o perigo, a regra planar e as anotações da mesa. O mestre vê também as próprias notas secretas e se o grupo sobe de nível ao sair.
- Os 20 planos vêm na ordem do Roteiro da Expedição (de Magika a Pyra), com as regras planares resumidas da Wiki Divina. Tudo é editável.
- **Planos da expedição** (mestre): janela para escolher o plano atual, editar o título e as regras de cada plano (uma por linha, com negrito e itálico), escrever anotações que todos veem e notas só do mestre, restaurar as regras originais e anunciar a chegada no chat. Abre pelo painel, pela Secretaria ou pela macro. No painel, as setas levam a turma ao plano anterior ou ao próximo.
- **Um tema por plano**: cada mundo tem cores, emblema e desenho próprios (runas em Magika, mármore em Ordine, tabuleiro em Al-Gazara, raios de sol em Solaris, escamas em Drashantyr, tempestade rubra em Shand'krar, brasas em Pyra e assim por diante). Em *Tema do plano*, cada usuário escolhe se o tema vale só para o painel do plano, também para os outros painéis ou ainda para uma moldura nas bordas da tela.
- Configuração de mundo *Jogadores veem o plano atual*: desmarcada, só o mestre vê o painel e o tema.

## 1.16.1

- Gerador de alunos: a partir do 2º semestre, as perícias de todas as disciplinas em que o aluno se matriculou, nos semestres passados e no atual, ficam treinadas na ficha (inclusive as de disciplinas em que foi reprovado). No 1º semestre, nenhuma perícia é marcada. A mesma regra vale quando o NPC avança de semestre.

## 1.16.0

- Correio, *Escrevendo como*: o seletor de remetente virou um botão com retrato e nome que abre a lista de identidades, com busca quando há muitas. Quem tem mensagens novas aparece primeiro, com o número de cada um; depois vêm professores, NPCs e personagens dos jogadores. O botão mostra quantas mensagens novas esperam em outras identidades.
- Correio: a faixa *Novas para* lista, acima das conversas, os outros personagens ou NPCs que receberam mensagens. Um clique troca para ele e já abre a conversa mais recente com novidade. Ao abrir o correio, o mestre começa pela identidade com mensagens novas.
- Correio: o topo da conversa mostra de quem para quem (retrato do remetente → destinatário), e a caixa de texto diz "Fulano para Beltrano…".
- Calendário: data da campanha no calendário de Arton, com dia da semana, mês, ano, estação e o significado de cada mês. Os 12 meses vão de Caravana (início da primavera) a Pyra (fim do inverno); cada um tem quatro semanas de Valk a Leen (28 dias). As colunas da grade e a folga mostram a data de cada dia, e o dia de hoje fica marcado. O mestre avança ou volta um dia ou uma semana, define a data ou escolhe um dia na tabela do mês.

## 1.15.0

- Painéis flutuantes (alunos, ameaças e grêmios): novo botão de minimizar no título, que deixa só a barra do topo à vista. Clique de novo para mostrar o painel. Cada usuário escolhe por conta própria e a escolha fica salva no navegador, junto com a posição.

## 1.14.0

- Calendário: os dias da semana passam a ser os de Arton. As aulas acontecem de Valk a Dallia (Valk, Hedryl, Luna, Astar e Dallia), e Haya e Leen são a folga. Os horários já salvos continuam nos mesmos lugares.
- Calendário, *Resumo do mestre*: quadro só para o mestre com os momentos da semana, em ordem de dia e turno, em que os personagens têm aula juntos. O filtro troca para as aulas que os personagens dividem com um aluno NPC ou com um professor específico; o número ao lado do nome é quantas aulas em comum. Uma marca avisa quando todos os personagens estão na mesma aula.

## 1.13.1

- Tema Scriptorium (modo "tudo"): os títulos das páginas no índice lateral dos diários e compêndios ficavam brancos sobre o pergaminho. Agora usam a tinta sépia, e a página aberta aparece em roxo.

## 1.13.0

- Secretaria, *Corpo docente*: cadastre professores novos, com uma ficha de NPC criada na hora, sem ficha ou com uma ficha existente.
- Cada professor, do livro ou cadastrado, tem um botão de disciplinas: uma janela com o catálogo por perícia para marcar o que ele leciona, sem tirar os colegas que dividem a turma. Vale para disciplinas do livro e da mesa.
- Botão para remover o professor do corpo docente: sai das disciplinas e perde o vínculo, mas a ficha continua no mundo.
- Catálogo de disciplinas: o professor das disciplinas do livro passa a ser editável. *Restaurar padrão* devolve os professores originais.

## 1.12.0

- Compêndio *Academia Arcana: Ambientes*: uma página por lugar da Academia (14 ambientes e um índice), com descrição, uso em jogo pelas regras do Tormenta20 Jogo do Ano, ganchos e um bloco secreto para notas do mestre. Biblioteca (+5 em pesquisa e em Misticismo para Identificar Magia), Laboratório Alquímico (+2 e matéria-prima a ¼ do preço), Enfermaria (+5 em Cura), câmaras do Centro de Testes (Metamágicas, agora com Magia Ilimitada, e Inesgotável) e Observatório (CD 15 e 20) adaptados para T20.
- Compêndio *Academia Arcana: Mapa*: aventura que cria a cena do mapa da Academia com um pino clicável por ambiente, ligado à página dele. Cena, pinos e páginas ficam editáveis no mundo.
- `tools/extrair-mapa.py` gera a imagem do mapa a partir do PDF do *Manual do Arcano*; a arte não vai para o repositório nem para a release.
- A página *O Campus* do compêndio principal aponta para os ambientes.

## 1.11.1

- Ficha do Aluno: o cabeçalho mostra a bandeira do grêmio do aluno, igual à do placar, com o mesmo enchimento, os pontos e a coroa de líder.

## 1.11.0

- Placar dos grêmios: cada aprovação e cada atividade extracurricular concluída rende pontos ao grêmio do aluno (valores configuráveis), além de pontos avulsos do mestre.
- Painel pequeno e sempre visível com uma bandeira por grêmio, que se enche de brilho conforme o grêmio pontua; a líder ganha uma coroa.
- Secretaria: quadro do placar com o detalhe por grêmio e o botão para encerrar o placar do semestre, que registra pontos e campeões, anuncia no chat e recomeça a contagem.

## 1.10.0

- Atividades extracurriculares: cada missão pode ter uma recompensa extra configurada pelo mestre, usada em uma cena: perícia (fica treinado pela cena, ou +2 se já for), poder geral ou outra vantagem descrita livremente.
- A recompensa aparece no quadro de atividades da Ficha do Aluno. O jogador clica em **Usar** para gastá-la, e o uso é anunciado no chat; o mestre pode devolver.

## 1.9.0

- Atividades extracurriculares: o mestre cria missões dadas por um professor a um ou mais alunos. Concluir a missão rende uma vantagem para a avaliação de uma disciplina daquele professor: *Preparo* (+2 no teste de uma prova), *Segunda chamada* (refaz uma prova) ou *Ponto extra* (+1 na nota final, até 10).
- A Ficha do Aluno lista as atividades e as vantagens conquistadas; no boletim, o mestre usa a vantagem numa disciplina. O ponto extra entra na média do semestre, no coeficiente e no painel de alunos.
- O professor com ficha avisa os alunos da missão pelo correio.
- As regras entraram em `docs/regras-da-academia.md` e na página *Regras dos Semestres* do compêndio.

## 1.8.0

- Corpo docente: na Secretaria, o mestre vincula uma ficha a cada professor do catálogo (ou cria uma ficha de NPC com um clique).
- Correio: professores com ficha participam das conversas e aparecem destacados, com o ícone de professor e as disciplinas que lecionam. O mestre escreve em nome deles.
- Boletim: cada avaliação guarda a ficha do professor que a lançou. Ao lançar nota ou situação, o módulo assina com o professor da disciplina; o mestre pode trocar. Um botão envia a avaliação ao aluno pelo correio, em nome do professor.

## 1.7.0

- Correio: confirmação de leitura. Cada mensagem enviada mostra se foi lida (em grupo, por quem), e as mensagens recebidas que você ainda não tinha visto aparecem marcadas como novas.
- Correio: cada aluno escolhe, em *Avisar quando eu ler*, se os colegas ficam sabendo que ele leu.

## 1.6.1

- Correio: o criador do grupo e o mestre podem adicionar e remover participantes. A conversa registra quem entrou e quem saiu, e quem sai deixa de ter acesso à nota.

## 1.6.0

- Correio: cada conversa agora é uma nota (Journal), na pasta *Correio da Academia*, cujos donos são os jogadores dos alunos participantes. Cada mensagem é uma página da nota. Com isso, enviar e ler mensagens não depende mais do mestre conectado.
- Correio: o item enviado sai da ficha do remetente e fica guardado na mensagem até o destinatário clicar em **Receber**.
- Correio: toda alteração de texto deixa histórico, inclusive as feitas direto na nota, e só o mestre pode apagar mensagens ou conversas.
- As conversas da v1.5.0 são convertidas em notas na primeira vez que o mestre entrar.

## 1.5.0

- Correio da Academia: os alunos trocam mensagens em conversas com histórico. Cada jogador escreve pelos seus personagens; o mestre lê tudo e escreve como qualquer aluno, inclusive os NPCs gerados.
- Grupos: qualquer aluno pode abrir uma conversa em grupo com dois ou mais colegas. Em grupo, o item enviado vai para o colega escolhido.
- O mestre pode editar qualquer mensagem. O texto anterior fica guardado no histórico da mensagem, que só o mestre vê até decidir revelar as edições aos jogadores.
- Envio de itens pelo correio: a mensagem pode levar um item do inventário do remetente (com quantidade), que passa para a ficha do destinatário.
- Aviso de correspondência nova e contador de mensagens não lidas no painel de alunos.

## 1.4.0

- Tema Scriptorium: aparência de escola de magia com janelas em pergaminho, hastes de madeira com ponteiras de latão, tinta sépia, roxo arcano e dourado divino. Cada usuário escolhe em *Tema Scriptorium* se aplica ao Foundry inteiro, só às janelas do módulo ou a nada.
- Os três protótipos de interface que deram origem ao tema ficam em `prototipos/interface.html`.

## 1.3.0

- Gerador de Alunos: depois da compra aleatória, o aluno recebe +2 no atributo da classe e +1 em outros dois atributos sorteados.
- Gerador de Alunos: nível e período andam juntos (um nível por semestre). Informe um deles e o outro acompanha; em branco, os dois são sorteados. Ao abrir matrículas em lote, cada NPC gerado sobe um nível.
- Gerador de Alunos: cada aluno ganha um tipo de parceiro de Tormenta20 conforme a classe (adepto, combatente, médico etc.), que pode acompanhar um personagem de jogador. O grau (iniciante, veterano ou mestre) acompanha o nível do aluno. O parceiro aparece no gerador, na Secretaria, no calendário e na biografia da ficha.
- A biografia do NPC gerado é atualizada a cada semestre, preservando o que o mestre escreveu fora do bloco do módulo.

## 1.2.2

- Gerador de Alunos: os atributos também são sorteados (distribuições de 10 pontos da compra de atributos), e o atributo principal da classe é sempre o mais alto. O PV já considera a Constituição sorteada.
- Compêndio: nova página *Regras dos Semestres*, gerada a partir de `docs/regras-da-academia.md`.

## 1.2.1

- Gerador de Alunos: as fichas passam a ser criadas como personagem do mestre (sem jogador dono), com um item de classe no nível escolhido, em vez de ameaça. Assim nível, PV e PM aparecem como em qualquer personagem.

## 1.2.0

- Gerador de Alunos: cria fichas de NPC neutro escolhendo o nível e sorteando nome, raça, classe, período, grêmio, histórico de disciplinas e notas. Nomes da Tabela 1-24 de *Heróis de Arton*; classes de *Tormenta20*, *Heróis de Arton* e *Deuses de Arton*. As perícias das disciplinas aprovadas e em curso ficam treinadas na ficha.
- Calendário do Período Letivo: grade semanal com as turmas, os personagens e os NPCs de cada aula, lista de colegas de turma, filtro por personagem e aviso de choque de horário. O mestre pode mudar o horário de cada turma ou redistribuir tudo. A grade se adapta à largura da janela.
- Secretaria: os NPCs gerados se matriculam sozinhos ao abrir as matrículas em lote e recebem notas sorteadas ao encerrar o semestre em lote.
- O painel de alunos deixa de listar os NPCs gerados e ganha um atalho para o calendário.
- Novo documento `docs/regras-da-academia.md` com as regras de matrícula e avaliação, pronto para importar no Notion.

## 1.1.0

- Painel de alunos: widget flutuante, sempre visível, com vida (PV), mana (PM), resumo das notas do semestre mais recente e atalho para a matrícula de cada aluno.
- Painel de ameaças: widget separado que aparece durante o combate, com PV, PM, ND, Defesa, iniciativa e condições de cada ameaça, além do total de PV do encontro.
- Os painéis podem ser arrastados, recolhidos e desligados por usuário; o mestre escolhe o que os jogadores veem das ameaças (nada, estado aproximado ou valores).
- Repositório organizado: o código-fonte saiu do arquivo zip e passou a ficar versionado em pastas.

## 1.0.0

- Ficha do Aluno com grêmio, ingresso, bolsa, situação do curso, desempenho, Teste dos Quatro Elementos e anotações.
- Matrícula por semestre com as disciplinas do *Manual do Arcano* agrupadas por perícia de Tormenta20, pré-requisitos, disciplinas especiais, ofício à escolha do aluno e limites configuráveis.
- Boletim com notas, situação, média, observações e rolagem da perícia de Tormenta20.
- Secretaria da Academia para o mestre, com admissão e ações em lote.
- Catálogo editável: perícia de Tormenta20 por disciplina, disciplinas ocultas, ofertas especiais e disciplinas da mesa.
- Compêndio de referência sobre a Academia Arcana e macros de atalho.
