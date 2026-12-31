# Sinaliza

**Zeladoria urbana colaborativa para municípios de pequeno e médio porte.**

PWA em que o cidadão relata problemas urbanos (buracos, iluminação, lixo, acessibilidade, focos de dengue…) **sem login e sem dados pessoais**, acompanha a solução por um protocolo anônimo e valida o conserto. O gestor público prioriza com um mapa de calor e uma fila de prioridade transparente.

> Hackathon Individual IFPI — Cidades Inteligentes · Autor: Hiago Medeiros Correia

## Funcionalidades

### Cidadão (acesso livre, sem login)

| Código | Funcionalidade |
| :--- | :--- |
| RF01 | Registro guiado em 4 passos, com barra de progresso e botões ≥ 48px na zona do polegar |
| RF02 | Categorias com ícone + palavra + cor |
| RF03 | Fotos guiadas (de longe e de perto), câmera ou galeria, comprimidas no aparelho |
| RF04 | GPS com pino confirmável e geofencing dos municípios atendidos, ou escolha manual |
| RF05 | Descrição opcional por voz (Web Speech API, quando suportada) |
| RF06 | Offline-first: sem internet o relato fica no aparelho e é enviado sozinho depois |
| RF07 | Aviso amigável de relato parecido a até 30 m e apoio "Também vi isso" em 1 toque |
| RF08 | Protocolo anônimo (`SNZ-XXXX-XXXX`) e compartilhamento via WhatsApp |
| RF09 | Mapa público com agrupamento de pinos, filtros e busca por protocolo |
| RF10 | Validação comunitária do fechamento com fotos Antes e Depois |

### Gestor (painel autenticado)

| Código | Funcionalidade |
| :--- | :--- |
| RF11 | Mapa de calor ponderado por confirmações, pinos por prioridade e filtros combinados |
| RF12 | Fila ordenada por `(confirmações × dias em aberto) + bônus dengue + peso de equidade`, com o cálculo à mostra |
| RF13 | Mudança de status restrita ao gestor; "Resolvido" exige foto do local corrigido |
