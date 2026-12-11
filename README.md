# Point × P2 • Calculadora de Cervejas da Mesa

Aplicação web mobile-first para dividir a conta única de cervejas do **O Point** e **P2 Bar** de forma exata por garrafa, considerando o momento em que cada amigo chegou (`Nº X`) e se alguém foi embora mais cedo (`Saiu na Nº Y`), com ou sem os **10%** do garçom.

## Funcionalidades

- **Rateio Exato por Garrafa**: cada cerveja `Nº 1` até `Nº N` é dividida apenas entre quem estava presente na mesa naquela cerveja.
- **Modo Mesa ao Vivo**: contador `+1 Cerveja` em tempo real com horário da última garrafa e entrada rápida na cerveja atual.
- **Modo Cálculo Rápido**: digite o total de cervejas no final da noite, o valor unitário e o `Nº` de chegada de cada pessoa.
- **Saída Antecipada (`Saiu na Nº X`)**: fecha o valor exato de quem precisa ir embora mais cedo e passar o cartão na maquininha.
- **Controle de Maquininha**: opção para marcar quem já deixou sua parte paga na máquina do bar, mostrando quanto ainda falta acertar no fechamento.
- **Memória Automática**: tudo fica salvo no navegador (`localStorage`) para não perder a contagem durante a noite.

## Rodar Localmente

```bash
npm install
npm run dev
```

## Publicar na Vercel

O projeto já está configurado com Vite + `vercel.json`:

1. Suba esta pasta para um repositório no GitHub, **ou** rode direto pelo terminal com a CLI da Vercel:
   ```bash
   npx vercel
   ```
2. Para publicar em produção:
   ```bash
   npx vercel --prod
   ```

