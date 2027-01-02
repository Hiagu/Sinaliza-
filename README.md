<div align="center">

<img src="public/favicon.svg" alt="" width="56">

# Sinaliza

**Zeladoria urbana para municípios de pequeno e médio porte**

O morador avisa o problema da rua. A Prefeitura resolve e mostra o conserto.

![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-34489e)
![Gratuito](https://img.shields.io/badge/100%25-gratuito-2e7d32)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Material 3](https://img.shields.io/badge/Material%203-6750a4?logo=materialdesign&logoColor=white)

[Introdução](#introdução) &nbsp;|&nbsp; [Como funciona](#como-funciona) &nbsp;|&nbsp; [Telas](#telas) &nbsp;|&nbsp; [Experiência](#design-e-experiência) &nbsp;|&nbsp; [Segurança](#segurança) &nbsp;|&nbsp; [Como rodar](#como-rodar)

</div>

---

## Introdução

Um buraco, um poste apagado, um monte de lixo. Quem passa vê, mas nem sempre sabe a quem avisar, e quase nunca fica sabendo se alguém fez algo.

O **Sinaliza** fecha esse ciclo: o morador avisa em **4 passos, sem cadastro**, acompanha por um protocolo e confirma se o conserto ficou bom. A Prefeitura recebe uma fila organizada por urgência. É o projeto do **Hackathon Individual do IFPI, tema Cidades Inteligentes**.

> [!TIP]
> Feito para municípios de pequeno e médio porte, com ferramentas **100% gratuitas**. **Piripiri (PI)** é a cidade piloto.

### O que o diferencia

| Diferencial | Na prática |
| :--- | :--- |
| **Conserto com prova** | Só vira "resolvido" com foto, e o morador pode contestar |
| **Foto verificada em duas etapas** | No aparelho e depois pelo gestor |
| **Urgência justa e explicada** | Bairros que relatam pouco sobem na fila, com o motivo à mostra |
| **Funciona sem internet** | O relato fica guardado e é enviado depois |
| **Fácil para todos** | Tutorial, linguagem simples, relato por voz e nenhum cadastro |
| **Sem relato repetido** | Avisa quando já existe um igual a até 30 metros |

## Como funciona

```mermaid
flowchart LR
  A[Recebido] --> B[Em andamento] --> C[Resolvido com foto] --> D{Ficou bom?}
  D -- sim --> E[Encerrado]
  D -- não --> F[Contestado] --> A
```

| Morador | Gestor |
| :--- | :--- |
| Relata em 4 passos, por texto ou voz | Vê a fila por urgência, com o motivo |
| Apoia um relato com "Também vi isso" | Libera ou recusa cada foto |
| Acompanha pelo protocolo | Consulta o mapa e o resumo por bairro |
| É avisado de foto recusada ou conserto feito | Conclui o relato com foto do conserto |
| Denuncia foto imprópria | Apaga texto impróprio |
| Envia o protocolo pelo WhatsApp | Exporta em planilha (CSV) |

### Urgência

| Nível | Quando |
| :--- | :--- |
| **Resolver agora** | 10 pessoas ou mais, mais de 30 dias ou conserto contestado |
| **Nesta semana** | 3 pessoas ou mais, ou mais de 7 dias |
| **Pode esperar** | Os demais |

Foco de dengue, ou bairro que relata pouco para a sua população, sobe um nível.

## Telas

### Morador

<table>
<tr>
<td align="center"><img src="docs/telas/tutorial.png" alt="Tutorial de boas-vindas no primeiro acesso" width="150"><br><sub><b>Primeiro acesso</b></sub></td>
<td align="center"><img src="docs/telas/inicio.png" alt="Tela inicial com problemas abertos e o botão Reportar problema" width="150"><br><sub><b>Início</b></sub></td>
<td align="center"><img src="docs/telas/tipo.png" alt="Escolha do tipo de problema" width="150"><br><sub><b>Tipo de problema</b></sub></td>
</tr>
<tr>
<td align="center"><img src="docs/telas/foto.png" alt="Foto borrada anexada ao relato" width="150"><br><sub><b>Foto</b></sub></td>
<td align="center"><img src="docs/telas/acompanhar.png" alt="Andamento do relato pelo protocolo" width="150"><br><sub><b>Acompanhamento</b></sub></td>
<td align="center"><img src="docs/telas/mapa.png" alt="Mapa com os relatos agrupados" width="150"><br><sub><b>Mapa</b></sub></td>
</tr>
</table>

### Gestor

<table>
<tr>
<td align="center"><img src="docs/telas/gestor-celular.png" alt="Fila do dia por urgência" width="150"><br><sub><b>Fila do dia</b></sub></td>
<td align="center"><img src="docs/telas/gestor-fotos.png" alt="Foto em análise com os botões Recusar e Liberar" width="150"><br><sub><b>Análise de foto</b></sub></td>
<td align="center"><img src="docs/telas/gestor-resumo.png" alt="Resumo com recebidos, resolvidos e tempo médio" width="150"><br><sub><b>Resumo</b></sub></td>
</tr>
</table>

## Design e experiência

A interface segue o trabalho de quem definiu como se projeta para pessoas. Cada referência aparece em uma decisão do aplicativo.

| Referência | Por que importa | No Sinaliza |
| :--- | :--- | :--- |
| [**Don Norman**](https://www.nngroup.com/articles/definition-user-experience/) | Popularizou o termo "experiência do usuário" e o design centrado nas pessoas | Toda ação dá retorno: aviso na tela e linha do tempo |
| [**Jakob Nielsen**](https://www.nngroup.com/articles/ten-usability-heuristics/) | As 10 heurísticas são uma base clássica para avaliar usabilidade | Confirmação antes de perder um relato e situação sempre visível |
| [**Jon Yablonski**, Laws of UX](https://lawsofux.com/) | Reúne princípios de psicologia aplicados a interfaces, como as leis de Fitts e de Hick | Botão principal ao alcance do polegar e uma decisão por tela |
| [**Google**, Material Design 3](https://m3.material.io/) | Sistema de design aberto, com cores, componentes e acessibilidade | Paleta, ícones e componentes |
| [**Apple**, Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines) | Referência em clareza e conforto de toque | Áreas de toque amplas e hierarquia limpa |
| [**W3C**, WCAG](https://www.w3.org/TR/WCAG22/) | Padrão internacional de acessibilidade na web | Contraste, foco visível e ícone junto da cor |

### Tema claro e escuro

<table>
<tr>
<td align="center" width="200"><img src="docs/telas/tema.png" alt="Tela inicial com metade no tema claro e metade no tema escuro" width="150"></td>
<td>

O tema acompanha o aparelho, sem configuração.

</td>
</tr>
</table>

### Multiplataforma

Um só código, no navegador do celular ou do computador, **instalável como aplicativo** (PWA).

<table>
<tr>
<td align="center"><img src="docs/telas/gestor-celular.png" alt="Painel do gestor no celular" width="150"><br><sub><b>Celular</b></sub></td>
<td align="center"><img src="docs/telas/gestor-hoje.png" alt="Painel do gestor no computador, com a fila em três níveis de urgência" width="520"><br><sub><b>Computador</b></sub></td>
</tr>
</table>

> [!NOTE]
> As imagens são apenas exemplos, com **dados fictícios** de demonstração.

## Segurança

```mermaid
flowchart LR
  A[Foto] --> B["1ª etapa<br>no aparelho"] --> C["2ª etapa<br>gestor"] --> D[Pública]
  B -- nudez --> X[Barrada]
  C -- recusa --> Y[Apagada e morador avisado]
```

<table>
<tr>
<td align="center" width="200"><img src="docs/telas/privacidade.png" alt="Tela de privacidade do aplicativo" width="150"></td>
<td>

| Proteção | Como |
| :--- | :--- |
| **Anonimato** | Nenhum nome, telefone ou CPF é pedido |
| **Texto** | CPF, telefone e e-mail digitados viram `[oculto]` |
| **Localização na foto** | Metadados, como o GPS, são removidos |
| **Nudez** | A foto é conferida no próprio aparelho |
| **Rostos e placas** | O morador borra antes de enviar |
| **Publicação** | A foto só fica pública depois do gestor |

</td>
</tr>
</table>

> [!IMPORTANT]
> O filtro automático erra: pode deixar passar o impróprio ou barrar uma foto comum. Nomes escritos no texto não são detectados.

## Tecnologia

| Área | Ferramentas |
| :--- | :--- |
| **Aplicativo** | TypeScript, React, Vite |
| **Visual** | Tailwind CSS, Material 3, Material Symbols |
| **Offline** | PWA, IndexedDB |
| **Mapa** | Leaflet, OpenStreetMap, limites e bairros do IBGE |
| **Fotos** | NSFWJS, TensorFlow.js |

## Como rodar

Requisito: **Node.js 24** ou mais novo.

```bash
npm install
npm run dev
```

> [!NOTE]
> O app abre em **demonstração**: os dados ficam só no navegador e o painel do gestor (`/gestor`) entra sem senha. Para começar do zero, toque em **Apagar relatos de exemplo** no painel.

## Metodologia

Cada mudança segue o mesmo caminho: **issue → branch → commits pequenos → pull request → revisão → merge**.

<details>
<summary><b>Estudos que apoiam as decisões</b></summary>

<br>

| Achado | Fonte |
| :--- | :--- |
| Quem teve o primeiro relato resolvido voltou a relatar mais (associação, não causa) | [mySociety](https://research.mysociety.org/html/government-responsiveness/) |
| Relatos com foto foram consertados cerca de 15% mais vezes, exceto iluminação e calçada | [mySociety](https://www.mysociety.org/2020/11/16/do-photos-help-resolution-of-fixmystreet-reports/) |
| Em Lisboa, moradores apontaram casos encerrados sem solução real (amostra escolhida por eles) | [Vizinhos](https://www.vizinhos.org/propostas/na-minha-rua-muitas-ocorrncias-demasiados-fechos-administrativos-e-pouca-resoluo-real) |
| No Piauí, só 8,4% dos moradores vivem em ruas com rampa | [Censo 2022](https://agenciagov.ebc.com.br/noticias/202504/censo-2022-retrata-melhorias-na-infraestrutura-urbana-no-intervalo-de-uma-decada) |
| A lei dá 30 dias, prorrogáveis, para a ouvidoria responder; não há prazo legal de conserto | [Lei 13.460/2017](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/lei/l13460.htm) |

</details>

---

<div align="center">

Hackathon Individual IFPI &nbsp;|&nbsp; Cidades Inteligentes &nbsp;|&nbsp; **Hiago Medeiros Correia**

<sub>Mapas © colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></sub>

</div>
