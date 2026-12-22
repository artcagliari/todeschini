# Todeschini, site conceito

No ar: https://todeschini-conceito.vercel.app

Um fole de acordeão que vira porta e abre num closet. Vite + TypeScript + Three.js, sem framework.

```bash
npm install
npm run dev       # http://127.0.0.1:5150
npm test
npm run build     # confere os tipos e gera dist/
npm run preview   # http://127.0.0.1:5151
```

## Onde mexer

| O quê | Arquivo |
| --- | --- |
| Textos e seções | `index.html` |
| WhatsApp, e-mail e mensagens prontas | `src/lib/contato.ts` |
| Cores e acabamentos da LifeColors | `src/lib/acabamentos.ts` |
| Poses da câmera e do fole em cada ponto da rolagem | `src/lib/roteiro.ts` |
| Móvel, roupas, objetos, sala e luz | `src/cena3d/` |
| Estilos por seção | `src/estilos/` |

## Endereços de teste

- `?diagnostico`: resolução, tempo de quadro e peso da cena.
- `?sem3d`: a página como aparece sem WebGL.

## Antes de publicar para valer

- Autorização da Todeschini para marca e fotos. Depois: tirar o `noindex` e o aviso do rodapé em `index.html`.
- Origem das fotos em `FOTOS.md`; imagens geradas em `IMAGENS-GERADAS.md`.
- Se o domínio mudar, trocar `og:url` e `og:image` em `index.html`.
