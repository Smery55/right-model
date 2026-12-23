# right-model

**O modelo do Claude e o esforço certos para cada pedido, escolhidos automaticamente.** Um mod para o Claude Code: Haiku para uma pergunta rápida, Opus para o trabalho de verdade, e você sempre vê o que foi escolhido.

![A barra acima da caixa de texto depois de três pedidos](../assets/bar.png)

## Instalar

Em uma sessão do Claude Code, no terminal:

```
/plugin install right-model --marketplace Smery55/right-model
```

No aplicativo para desktop: **+** ao lado da caixa de texto, depois **Plugins**, **Add marketplace** com `Smery55/right-model` e **Add plugin**. Em seguida, comece uma nova conversa.

## O que ele faz

- **Modelo**: escolhido no primeiro pedido da conversa. Depois ele pode subir, nunca descer, porque trocar de modelo faz o Claude reler a conversa inteira. O modelo do seletor continua sendo o teto.
- **Esforço**: ajustado a cada pedido.
- **Subagentes**: cada um recebe seu próprio modelo e esforço.
- **Mais leve / Mais forte**: corrige a escolha. O mod aprende com suas últimas 12 correções.
- **✦ Melhorar**: transforma seu rascunho em um pedido claro e completo. Nada é enviado por você, e **Desfazer** traz seu texto de volta.
- **`/right-model improve`** seguido do seu rascunho: a mesma reescrita desde a primeira mensagem, quando os botões da barra ainda estão inativos no app.
- **`/right-model stats`**: o que o mod mudou em 30 dias.
- **Idioma**: o do seu computador. 36 idiomas incluídos; os outros são traduzidos uma única vez pelo Claude.

## Configurações

Em `/config`, no terminal: `profile` (`balanced`, `savings` para modelos mais leves, `quality` para mais reflexão) e `language` (`auto` ou um código como `pt`).

## Custo e dados

Cada pedido passa primeiro por uma chamada curta ao Haiku, e **Melhorar** chama o Opus: essas chamadas contam no seu uso. Tudo passa pela sua própria sessão do Claude Code, sem nenhum outro servidor. Um registro fica no seu computador, sem o texto dos seus pedidos.

## Desativar ou remover

`/right-model` ou um clique no ponto para a conversa atual; `claude plugin uninstall right-model` para remover de vez.

A [página em inglês](../README.md) é a referência completa.
