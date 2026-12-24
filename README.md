# Hospital Maria Grossa — Sinal Vital (RPG Isométrico em Pixel Art)

Jogo web isométrico em estilo **pixel art 2:1**, feito em HTML5, CSS3 e JavaScript puro (zero dependências), que une exploração livre de um quarteirão hospitalar completo ao sistema narrativo **Sinal Vital — Sistema d20 Narrativo (Edição 1.0)**.

## Estrutura do Hospital (`60 × 40`)

- **Entrada Central & Área Externa**: Pracinha arborizada com fonte, Estacionamento de Visitantes e baia de Ambulâncias.
- **Eixo Central**: Recepção → Triagem (sinais vitais) → Setor de Imagem (**Tomografia**, **Radiografia**, **Ultrassonografia**) em frente à Triagem e **Setor Laboratorial** por trás da Triagem.
- **Apoio**: **Farmácia**, **Refeitório** (em frente à Farmácia) e **Cozinha** (ao lado do Refeitório).
- **Ala de Urgência (12 leitos clínicos)**: Enfermaria Masculina (`5`), Enfermaria Feminina (`5`) e Sala de Estabilização (`2`), integradas ao Pronto Atendimento.
- **Ala de Enfermaria (27 leitos)**: Pediátrica (`5`), Masculina (`5`), Feminina (`5`), 2 Isolamentos individuais (`1` cada), Cirúrgica (`5`) e Obstétrica (`5`).
- **Ala Cirúrgica**: `3` Salas Cirúrgicas (`01`, `02`, `03`).
- **Ala Obstétrica**: `1` Sala de Parto + `1` Enfermaria Pré-Parto (`3` leitos).

> **Total:** `42` leitos, `3` salas cirúrgicas e `1` sala de parto.

## Regras **Sinal Vital (Edição 1.0)**

- **6 Atributos** (`15, 14, 13, 12, 10, 8` + `+1` Função + `+1` Origem): `FOR`, `DES`, `CON`, `INT`, `SAB` e `CAR`.
- **21 Especialidades** com **Bônus de Treinamento (`BT`)**: `+2` (nv. 1–4), `+3` (nv. 5–8) e `+4` (nv. 9–10).
- **6 Defesas Passivas**: Bloqueio (`FOR`), Esquiva (`DES`), Vigor (`CON`), Clareza (`INT`), Equilíbrio (`SAB`) e Postura (`CAR`).
- **8 Funções** (com Dons de cena/caso), **8 Origens**, **8 Equipamentos Extras** (sem acúmulo de bônus numéricos), **9 Talentos** e **4 Fichas Prontas** (incluindo *Dra. Helena Vasconcelos*, *Enf. Clara*, *Bioméd. Ana* e *Téc. Mateus*).
- **Rolagens `1d20` / `2d20`**: Vantagem, Desvantagem, cancelamento mútuo, `5` graus de resultado (`20 natural`, `Sucesso Amplo +5`, `Sucesso`, `Falhar para a frente`, `1 natural`), **Firmar (`1 PD`)**, **Refazer (`1 PD`)**, **Mãos Firmes** e **Dupla Checagem**.
- **Corpo, Mente & Progressão**: `PV` com **Risco Vital (`0/4`)**, **Estado Crítico** e **Regra de Ouro**; **Estresse** com **Colapso Momentâneo**; **Marcos de Carreira (`3/nível`)** até o Nível 10.
- **Caso Oficial *"A Cor Azul do 4º Andar"***: Dona Célia Nunes (`Isolamento 01`), `8` fontes de pistas (`F1–F8`), fusão de `2` Pistas Parciais em `+1` Completa, **Pergunta Direta**, **Formular Hipótese**, **Relógios** (`Conduta 0/6`, `Deterioração 0/6`, `Boato`, `Limpeza B-4`, `Otávio Reis`, `Sr. Valdo`), **REP (`5`, 0–10)** e **SUP (`4`, 0–6)**.

## Controles

- **`WASD` / `Setas` / Clique no chão ou minimapa**: mover (pathfinding A\*).
- **`Shift`**: correr (consome fôlego).
- **`E` / `Espaço`**: interagir, conversar, abrir portas e examinar equipamentos.
- **`P`** (ou botão **Caso**): Folha de Caso Médico, Relógios, Pistas, Hipóteses e Diretório dos `42` leitos.
- **`C`** (ou botão **Ficha**): Ficha Sinal Vital (atributos, 6 defesas, 21 especialidades, condições, Dom, talentos e crônica).
- **`F`**: ligar/desligar lanterna.
- **`L`** / **`M`** / **`+` `−`**: alternar placas dos setores, minimapa e zoom.

## Como executar localmente

```bash
python3 -m http.server 8090
```

Depois acesse `http://localhost:8090/` no navegador (ou abra `index.html` diretamente).

## Publicação no GitHub Pages

Como o projeto é 100% estático (sem etapa de build), basta ativar **Settings → Pages → Deploy from a branch (`main` / `/root`)** no repositório público do GitHub.
