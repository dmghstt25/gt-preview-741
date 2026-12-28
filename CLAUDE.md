# Guerra 3D Live

Jogo 3D vertical 9:16 de guerra de trincheira, engraçado, para TikTok Live. Fica em games/05-guerra-3d-live/.
Dono: Demetrio. Fale com ele em português brasileiro, curto e direto.

## Rodar
- cd games/05-guerra-3d-live && python3 -m http.server 8080
- Sem build. Three.js r160 global (three.min.js) + GLTFLoader.js, JS puro.
- ?roster=intl traz Trump e Putin. ?fx=0 desliga os efeitos. ?live=1 esconde o painel de baixo.

## Regras
- Lapidar, não refazer. Manter a ideia, o humor, o visual de trincheira e o HUD tático.
- Nunca trocar, cortar ou regravar as falas reais dos líderes em sfx/voices/.
- Manter todos os poderes atuais e window.triggerLiveEvent funcionando.
- Manter ?roster=intl funcionando.
- Não usar emoji estilo Android. Se precisar de emoji, só estilo iPhone. Presentes: ícones reais do TikTok.
- Não colocar nomes de armas na tela.
- Antes de publicar: node --check em cada .js e aumentar ?v=NN em index.html.
- Trabalhar em branch. Não fazer push na main nem force push sem o Demetrio aprovar.
- Não subir screenshots/, sfx-raw/, tools/, model-previews/.

## Economia de uso
- Ler só o trecho necessário de cada arquivo (grep antes de ler).
- Three.js r160 com <script> comum: adaptar exemplos de skills feitas para versões novas; não atualizar o Three.js sem ganho claro e aprovação.
- Efeitos novos não podem deixar a imagem lavada ou desfocada. Comparar com ?fx=0 no mesmo enquadramento.
- Uma tarefa por vez. Mostrar prints antes/depois. Respostas curtas.
