# RunaForge

**[Abrir o planejador](https://arthurfred-dev.github.io/runaforge/)** · [Algoritmo](src/planner.js) · [Testes](tests/planner.test.js)

Como investir 24 pontos em uma árvore de 39 talentos quando as runas mais poderosas exigem caminhos diferentes? RunaForge permite explorar as combinações manualmente e encontrar a melhor pontuação possível para uma prioridade. A árvore, os atributos e os símbolos fazem parte de um RPG fictício.

> **English** · A browser-based RPG skill planner with an exact tree knapsack solver. Pin talents, optimize a weighted objective under a point budget, compare builds and share the resulting URL. Built with native JavaScript, SVG and Canvas. No server-side state.

[![Árvore de runas com os caminhos ativados e o painel de atributos](docs/atlas.png)](https://arthurfred-dev.github.io/runaforge/)

## Experimento de um minuto

1. Abra a build inicial e clique em **Salvar para comparar**. Os 22 pontos usados rendem 90 de poder arcano, 54 de ataque e 38 de defesa.
2. Mantenha o limite em 24 e clique em **Otimizar build**. A soma passa de 182 para 228. Os três atributos chegam a 76.
3. Troque a prioridade para **Ataque** e otimize de novo. Observe o que perdeu em outros atributos para conseguir o ganho.
4. Selecione uma runa e use **Fixar** para preservar seu caminho na próxima otimização. Experimente também [uma build com Supernova fixada](https://arthurfred-dev.github.io/runaforge/#v1/24/attack/1.2.5.10/10).

Ao ativar uma runa, o planejador compra apenas os pré-requisitos que faltam. Quando você retira uma runa, os talentos que dependem dela também saem. Ações manuais podem remover uma runa fixada. Use Ctrl+Z para desfazer e Ctrl+Y para refazer.

## Como ler o astrolábio

As três escolas ocupam setores do mapa. Arcano aumenta o poder arcano, Fúria favorece o ataque e Égide reforça a defesa. Uma gema acesa indica uma runa ativa. O formato mostra o custo de cada talento, mesmo sem distinguir as cores.

| Símbolo | Custo |
| --- | --- |
| Círculo | 1 ponto |
| Losango | 2 pontos |
| Coroa de seis pontas | 3 pontos |

Passe o ponteiro sobre uma runa ou navegue com Tab para destacar o caminho até ela. Clique, toque ou pressione Enter para ver o custo de ativar o caminho inteiro. Os botões de zoom ampliam o mapa e, em seguida, você pode arrastá-lo.

## Como o otimizador funciona

A árvore tem uma raiz gratuita e três escolas. Cada nó tem um custo de 1 a 3 e um vetor de bônus. A pontuação é a soma dos atributos, com peso 5 para o atributo priorizado e peso 1 para os demais. Na prioridade padrão, todos os pesos valem 1.

Para cada nó, o algoritmo de programação dinâmica mantém uma tabela com a melhor pontuação para cada custo exato da subárvore que inclui aquele nó.

- A primeira opção é comprar apenas o nó.
- Para cada filho, combine os custos da tabela atual com os custos viáveis do filho. Descarte totais acima do limite. Se o ramo não tiver uma runa fixada, é possível ignorá-lo.
- Guarde a seleção em uma máscara de bits `BigInt`. Quando dois planos atingem a mesma pontuação, o resultado final prefere o de menor custo. Empates restantes seguem a ordem do catálogo.

Com `n` runas e orçamento `B`, são até `O(n B²)` combinações e `O(n B)` entradas nas tabelas. Cada máscara usa até `n + 1` bits. A [suíte de testes](tests/planner.test.js) compara a resposta com uma busca exaustiva em 500 cenários de árvores pequenas e verifica limites, pré-requisitos, empates e links inválidos.

A garantia de ótimo vale para o modelo aditivo apresentado. Efeitos condicionais, multiplicadores e dependências com vários pais exigiriam outro modelo. A soma máxima pode selecionar uma distribuição desigual.

## Executar localmente

Sirva a pasta na raiz do repositório. Por exemplo, com Python 3,

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Abra [localhost:8080](http://127.0.0.1:8080/). Os módulos ES precisam de um servidor HTTP. Para testar com Node.js 22 ou superior,

```sh
node --test
```

Não há pacotes de execução para instalar. O link codifica limite, prioridade, seleção e runas fixadas no fragmento após `#`. O histórico de edição e a referência de comparação ficam na memória da aba.

## Estrutura

| Arquivo | Responsabilidade |
| --- | --- |
| [tree.js](src/tree.js) | Catálogo de talentos e coordenadas polares das três escolas |
| [planner.js](src/planner.js) | Caminhos, poda, pontuação e otimização |
| [state.js](src/state.js) | Edição e validação de builds compartilhadas |
| [atlas.js](src/atlas.js) | Astrolábio em SVG, bússola e gemas das três escolas |
| [landscape.js](src/landscape.js) | Ilustração original em Canvas com montanhas, observatório e floresta |
| [app.js](src/app.js) | Interação por mouse, toque e teclado |

As fontes [Cinzel](fonts/Cinzel-LICENSE.txt) e [Manrope](fonts/Manrope-LICENSE.txt) são distribuídas sob a SIL Open Font License 1.1.
