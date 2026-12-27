# Meu 2027

[![Testes](https://github.com/PatrickCaramico/Meu_2027/actions/workflows/testes.yml/badge.svg)](https://github.com/PatrickCaramico/Meu_2027/actions/workflows/testes.yml)
[![Versão](https://img.shields.io/github/v/release/PatrickCaramico/Meu_2027?label=vers%C3%A3o)](https://github.com/PatrickCaramico/Meu_2027/releases/latest)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-7B2FD6)](LICENSE)

Um painel pessoal de objetivos e sonhos para 2027, para abrir todos os dias. Quando algo fura, ele não zera nem cobra em dobro: mostra uma **rota de volta**.

HTML, CSS e JavaScript puro: sem instalação, sem login e sem servidor. Funciona sem internet, e nenhum dado sai do seu navegador.

**[Abrir o Meu 2027](https://patrickcaramico.github.io/Meu_2027/)** no celular ou no computador.

![Tela Hoje: o anel do ano, a rota de volta, os hábitos da semana e os conselhos](docs/hoje.webp)

<img src="docs/celular-abertura.webp" alt="Abertura: a primeira das três perguntas" width="265"> <img src="docs/celular-hoje.webp" alt="Tela Hoje no celular" width="265"> <img src="docs/celular-claro.webp" alt="Hábitos da semana no tema claro" width="265">

## Modo recuperação

É o coração do app. Ele aparece sozinho quando a semana de um hábito já não fecha, ou quando a anterior ficou em branco. Também dá para chamar em um toque: **Furei**, **Estou sem tempo**, **Perdi a motivação**, **Meta atrasada** e **Quero desistir**.

<img src="docs/celular-pergunta.webp" alt="Quando dá para voltar? Horários entre 24 e 48 horas" width="265"> <img src="docs/celular-plano.webp" alt="O plano no fim: três passos e o próximo compromisso, com horário" width="265"> <img src="docs/celular-rota.webp" alt="Tela Rota de volta com o próximo compromisso" width="265">

Cada conselho faz três perguntas e termina em um plano pequeno:

- **Próximo compromisso entre 24 e 48 horas,** com horário.
- **Versão mínima do hábito,** a que você escreveu ou uma sugestão. Fazer o mínimo conta igual.
- **A meta da semana se ajusta para baixo,** ao que ainda cabe. A semana seguinte volta ao combinado, sem somar o que faltou.
- **Nunca perder duas vezes seguidas.** Se o horário novo também passar, o app propõe outro, com um passo menor.

São regras fixas, escritas em [`js/conselhos.js`](js/conselhos.js). Não há inteligência artificial, e nada é enviado.

**Como a sequência conta:** ela soma semanas cumpridas. Uma semana incompleta ou em branco só pausa a contagem. Depois de duas semanas em branco seguidas ela recomeça, e a sua melhor sequência e o total continuam guardados.

## Começa Aí!

Às vezes o que trava não é fazer, é começar. A roleta escolhe uma tarefa, você faz só os 2 primeiros minutos, e um timer curto roda **com permissão de parar no fim**.

<img src="docs/celular-comeca.webp" alt="Roleta com as tarefas que cabem no tempo e na energia de agora" width="265"> <img src="docs/celular-micro.webp" alt="A tarefa sorteada, com o micro-passo de 2 minutos para editar" width="265"> <img src="docs/celular-timer.webp" alt="Timer rodando, com a regra de parar sem culpa" width="265">

- **Sem cadastrar de novo.** Ela gira com as prioridades de *Fazer agora*, os próximos passos das metas e os hábitos de hoje. Concluir ali fecha a prioridade, marca o hábito ou atualiza a meta.
- **Só o que cabe:** filtre por tempo, energia e área. O app estima quanto cada tarefa pede, e você ajusta. Se nada couber, ele oferece uma versão mínima.
- **Quem decide é você:** recuse e gire de novo, escolha direto na lista ou faça um melhor de 3. Nenhuma recusa é contada.
- **Tá difícil?** Diminua ou troque por algo menor. Conta como avanço.
- **XP que só soma:** micro-passo vale 10, timer completo 15, e destravar algo parado há mais de 7 dias, 20. Não há sequência diária para perder.

A roleta é a do [Vem Girar!](https://github.com/PatrickCaramico/Girando). Animação e som se desligam, e quem pediu menos movimento no aparelho recebe o resultado direto.

## Prioridades

Anote o que está na cabeça, uma coisa por vez. Depois, um toque diz onde cada uma fica: **Fazer agora**, **Dar uma data**, **Encurtar ou passar adiante** ou **Soltar**.

<img src="docs/celular-prioridades.webp" alt="Matriz de prioridades: anotar, decidir o lugar e a lista para fazer agora" width="265">

- **A data puxa sozinha:** o que importa entra em *Fazer agora* dois dias antes.
- **Ligada às metas:** traga os próximos passos já escritos nelas, sem digitar de novo.
- **Soltar é uma decisão,** não um fracasso. Fica no histórico e dá para reabrir.

## Pra onde foi meu tempo?

Um registro livre do dia inteiro, para olhar sem culpa. Dê play no que está fazendo e, quando mudar, toque na próxima atividade: a anterior fecha no mesmo instante.

<img src="docs/celular-tempo.webp" alt="Cronômetro rodando e as categorias para trocar em um toque" width="265"> <img src="docs/celular-semana.webp" alt="Relatório da semana: tempo intencional, neutro e vazamento, dia a dia" width="265"> <img src="docs/celular-sugado.webp" alt="Fui sugado: categoria e duração aproximada" width="265">

- **Fui sugado:** para quando você só percebe no fim. Escolha a categoria e 15, 30, 60 minutos ou outro valor.
- **Você decide o que é vazamento.** Cada categoria é intencional, neutra ou vazamento, e um registro pode contar diferente da categoria dele. Descanso merecido nunca é vazamento.
- **Esqueceu o play ligado?** Ajuste o começo ou diga quando parou. Registros passados podem ser editados, divididos e excluídos, com desfazer.
- **O que caberia ali:** o vazamento da semana em vezes dos seus hábitos e sessões dos seus projetos. O app pergunta quanto dura cada um, não inventa meta e não soma nada à próxima semana.
- **Experimento da semana:** no fim da revisão semanal, um passo opcional propõe 15 minutos a menos no maior vazamento. Depois ele mostra se funcionou, ou diz que há poucos dias registrados para saber.

Não é um Pomodoro. Se você usa outro app de foco, como o FocoWave, registre a sessão pronta em *Tempo*, *Registrar algo que já fiz*.

## O que mais ele faz

<img src="docs/celular-meta.webp" alt="Meta de resultado com o ritmo necessário e a projeção" width="265"> <img src="docs/celular-revisao.webp" alt="Revisão da semana, primeiro passo" width="265"> <img src="docs/celular-conquistas.webp" alt="Parede de conquistas" width="265">

- **Quatro tipos de meta** em sete áreas: resultado (juntar um valor), hábito (vezes por semana), projeto (etapas) e limite (reduzir algo). Cada uma com porquê, prazo e menor próximo passo.
- **Ritmo e projeção:** quanto falta por mês e por semana até o prazo, e onde você chega se continuar no ritmo das últimas oito semanas.
- **Hoje:** o anel do ano com os dias restantes, até três metas em foco e os hábitos da semana, com marcação em um toque.
- **Revisões:** a da semana em três passos de 5 minutos e a do mês por área. O rascunho se guarda sozinho, e o histórico fica para consultar.
- **Parede de conquistas:** marcos que entram sozinhos e os que você pendura.
- **Carta para dezembro de 2027,** que dá para mudar quando quiser.

## Começar

1. Responda às três perguntas, ou pule e responda depois.
2. Crie **uma** meta. Se quiser ver o painel cheio antes, use os exemplos: eles são genéricos e saem com um toque.
3. Marque os hábitos em **Hoje**. Quando algo furar, abra a **Rota**.

## Instalar no celular

- **Android (Chrome):** abra o endereço, toque no menu de três pontinhos e em *Instalar app*.
- **iPhone (Safari):** toque em *Compartilhar* e em *Adicionar à Tela de Início*.

Abra uma vez com internet. Depois, funciona sem conexão. Quando sair uma versão nova, aparece um aviso com o resumo, e ela só entra quando você tocar em *Atualizar* ou fechar o app. O número no topo mostra o que mudou em cada versão.

O app não manda notificações: sem servidor, um app da web fechado não consegue garantir isso. Para o horário de uma rota, use um alarme do celular.

## Seus dados

Ficam só no navegador, neste endereço e neste aparelho. **Limpar os dados do navegador ou trocar de celular apaga tudo**, então baixe um backup de vez em quando em *Ajustes*. O app lembra quando faz mais de 30 dias.

- O backup é um arquivo JSON **sem senha**: quem abrir consegue ler.
- **Restaurar** pergunta se você quer só acrescentar o que falta ou substituir tudo, avisa quando o arquivo é mais antigo que o aparelho, e dá para desfazer em seguida.
- Uma política de segurança na própria página só deixa o navegador falar com este endereço.

## Para quem vai mexer no código

Não há build: edite e recarregue. Para usar sem publicar, baixe o repositório e abra o `index.html`.

| Onde | O quê |
|---|---|
| `js/modelo.js` | Formato dos dados: cada módulo registra a sua fatia |
| `js/metas.js`, `js/ritmo.js`, `js/habitos.js` | Metas, ritmo necessário e projeção, semanas e sequência |
| `js/recuperacao.js`, `js/conselhos.js` | Rota de volta e os cinco conselhos |
| `js/prioridades.js` | A matriz: lugares, datas e ligação com as metas |
| `js/comeca.js` | Começa Aí!: de onde vêm as tarefas, filtros, timer, XP e níveis |
| `js/tempo.js` | Registros de tempo, divisão por dia, totais, comparação com as metas e experimento |
| `js/revisoes.js`, `js/conquistas.js`, `js/abertura.js`, `js/backup.js` | Revisões, parede e carta, as três perguntas, exportar e importar |
| `js/loja.js`, `js/app.js`, `js/ui.js`, `js/tela-*.js` | Gravação e desfazer, navegação, peças e telas |

### Rodar os testes

```bash
npm install           # uma vez, só para os testes
npm test              # lógica: ritmo, sequência, modo recuperação, prioridades, Começa Aí!, tempo, revisões, backup, contraste
npm run navegador     # fluxos reais, acessibilidade (axe), sem internet e atualização
npm run servir        # http://localhost:8080
npm run marca         # depois de mudar qualquer arquivo do app ou o CHANGELOG
```

Na primeira vez, `npx playwright install chromium` baixa o navegador dos testes. Para usar o Edge ou o Chrome já instalado, defina `NAVEGADOR=msedge` ou `NAVEGADOR=chrome`.

### Acrescentar um módulo

Um módulo novo é um arquivo em `js/`, com uma linha no `index.html`, e entra por quatro portas, sem mexer nos outros:

```js
M27.modelo.fatia('assinaturas', { inicial: () => [], limpar: (bruto) => [], juntar: (aqui, backup) => aqui }); // salvo, exportado e importado
M27.app.registrar('assinaturas', { titulo: 'Assinaturas', menu: { nome: 'Assinaturas', icone: 'dinheiro', ordem: 36 }, desenhar: (estado, op) => '<h1 tabindex="-1">…</h1>' });
M27.app.cartao({ ordem: 36, lado: 'principal', desenhar: (estado, op) => '' }); // um bloco na tela Hoje
M27.app.passo({ titulo: 'Assinaturas', convite: 'Rever assinaturas (opcional)', existe: (estado, segunda, op) => true, desenhar: (estado, segunda, op) => '', resumo: (estado, segunda, op) => '' }); // um passo opcional no fim da revisão da semana
```

Para pôr marcos na parede, acrescente uma função em `M27.conquistas.fontes`.

Com mais de cinco telas, o menu do celular passa a mostrar "Mais". Ao criar uma fatia, suba `FORMATO` em `js/modelo.js`, para uma versão antiga não importar um backup que ela não entende. Uma fatia que a versão atual não conhece atravessa a importação e a exportação inteira.

Para lançar uma versão, suba o número em `package.json` e `js/modelo.js`, escreva no `CHANGELOG.md`, rode `npm run marca` e crie a tag `vX.Y.Z`.

## Próximos passos

- Assinaturas.

## Licença

[MIT](LICENSE). As fontes Bricolage Grotesque e Figtree seguem a [SIL Open Font License](fontes/LICENCAS.txt).
