# Plano de Implementação — Novo Layout UI/UX Responsivo

Este documento descreve o passo a passo para migrar o layout atual do **Organize Project** para o padrão visual e responsivo definido no protótipo `organize_project_prot_tipo_ui_ux_responsivo.html`, preservando as funcionalidades existentes e mantendo o projeto com CSS modular + Angular Material (sem necessidade de adicionar Tailwind como dependência obrigatória).

---

## 1. Resumo da Análise do Protótipo vs. Projeto Atual

| Área | Estado Atual | Novo Layout (Protótipo) |
| :--- | :--- | :--- |
| **Tipografia e Base** | Mistura de `Arial`, `Segoe UI`, `Roboto` e `sans-serif` | Fonte única `Inter` (`400`, `500`, `600`, `700`), fundo `slate-50` (`#f8fafc`) |
| **App Shell (`Home`)** | `top-toolbar` transparente sem título da aplicação | Barra superior branca (`56px`), borda `#e2e8f0`, botão menu + título `Organize Project` |
| **Tela de Projetos (`Dashboard`)** | `flex-wrap` com cards de `220px` fixos, sombra pesada (`0.3`), botões finos (`25px`) | Grid responsivo (`1` / `2` / `3` colunas), cards flexíveis com borda sutil, hierarquia clara entre botão secundário (**Editar**) e primário (**Tarefas**) |
| **Tela de Tarefas (`Task`)** | 3 colunas `flex` lado a lado sem quebra no mobile; cards com textos prefixados ("Título:", "Descrição:", "Categoria:") | Header unificado (`← Projetos`, título e `+ Tarefa`); Kanban em grid `3` colunas no desktop e carrossel horizontal com `scroll-snap` (`86%`) no mobile; cards com borda lateral por status e badges |
| **Modais (`ModalComponent`)** | `border-radius: 8px`, `max-width: 500px`, botões com margens fixas e `style="color: gray;"` inline | `border-radius: 16px`, `max-width: 448px`, overlay `slate-900/50`, animação suave `modalIn`, inputs com focus ring e rodapé responsivo (`column-reverse` no mobile) |

---

## 2. Etapa 1 — Fundações Visuais e Design Tokens

**Arquivos:** `src/index.html`, `src/styles.css`

1. Em `src/index.html`:
   - Alterar `<html lang="en">` para `<html lang="pt-BR">`.
   - Importar a fonte **Inter** do Google Fonts (`400;500;600;700`).
2. Em `src/styles.css`:
   - Definir os tokens de cor, tipografia, bordas e sombras em `:root`:
     ```css
     :root {
       --font-sans: 'Inter', system-ui, -apple-system, sans-serif;

       /* Brand */
       --brand-50: #eff6ff;
       --brand-100: #dbeafe;
       --brand-500: #3b82f6;
       --brand-600: #2563eb;
       --brand-700: #1d4ed8;

       /* Neutros (Slate) */
       --slate-50: #f8fafc;
       --slate-100: #f1f5f9;
       --slate-200: #e2e8f0;
       --slate-300: #cbd5e1;
       --slate-400: #94a3b8;
       --slate-500: #64748b;
       --slate-600: #475569;
       --slate-700: #334155;
       --slate-900: #0f172a;

       /* Status */
       --emerald-100: #d1fae5;
       --emerald-500: #10b981;
       --emerald-700: #047857;

       /* Superfícies e Elevação */
       --surface: #ffffff;
       --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
       --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
       --shadow-modal: 0 20px 40px rgba(15, 23, 42, 0.2);
       --focus-ring: 0 0 0 4px rgba(59, 130, 246, 0.15);
     }
     ```
   - Aplicar reset básico (`*, *::before, *::after { box-sizing: border-box; }`) e fonte padrão no `body` (`font-family: var(--font-sans); color: var(--slate-900); background-color: var(--slate-50);`).
   - Criar classes globais reutilizáveis para formulários e botões (`.btn-primary`, `.btn-secondary`, `.form-field`, `.form-label`, `.form-input`, `.form-error`) para evitar duplicação entre `dashboard.css`, `task.component.css` e `category.css`.

---

## 3. Etapa 2 — App Shell e Menu Lateral (`Home`)

**Arquivos:** `src/app/component/home/home.html`, `src/app/component/home/home.css`

1. **Barra superior (`top-toolbar`)**:
   - Alterar fundo para `var(--surface)` (`#ffffff`), altura `56px`, borda inferior `1px solid var(--slate-200)` e padding lateral responsivo (`16px` no mobile, `24px` em `>= 640px`).
   - Exibir o título `Organize Project` (`14px`, `font-weight: 600`, `var(--slate-900)`) ao lado do botão de expandir o menu.
2. **Área de conteúdo (`mat-sidenav-content` e `.main-content`)**:
   - Definir fundo `var(--slate-50)` no `mat-sidenav-content`.
   - Em `.main-content`, aplicar `max-width: 1280px; margin: 0 auto; width: 100%;` e padding responsivo:
     - Mobile: `16px`
     - `>= 640px`: `24px`
     - `>= 1024px`: `32px`
3. **Menu lateral (`mat-sidenav`)**:
   - Manter o comportamento responsivo já implementado (`< 750px` inicia fechado em `mode="over"`).
   - Atualizar cores do link ativo (`var(--brand-50)` com texto `var(--brand-700)`), hover (`var(--slate-100)`) e item **Sair** (hover suave em vermelho claro) para harmonizar com a paleta `slate`/`brand`.

---

## 4. Etapa 3 — Tela de Projetos (`Dashboard`)

**Arquivos:** `src/app/dashboard/dashboard.html`, `src/app/dashboard/dashboard.css`

1. **Cabeçalho da página**:
   - Organizar em layout flexível (`flex-direction: column` no mobile, `row` com `justify-content: space-between; align-items: center` em `>= 640px`).
   - Título `Projetos` (`24px`, `font-weight: 700`, `var(--slate-900)`) + subtítulo `"Selecione um projeto para editar ou visualizar suas tarefas."` (`14px`, `var(--slate-500)`).
   - Estilizar `+ Criar Projeto` com o padrão primário (`var(--brand-600)`, hover `var(--brand-700)`, `border-radius: 8px`, `padding: 10px 16px`, `width: 100%` no mobile e `auto` em `>= 640px`).
2. **Grid responsivo de cards**:
   - Substituir `.container` (`display: flex` + `width: 220px`) por CSS Grid:
     - Padrão (mobile): `grid-template-columns: 1fr; gap: 16px;`
     - `>= 640px`: `grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px;`
     - `>= 1024px`: `grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px;`
3. **Estrutura visual de cada card**:
   - Fundo branco, borda `1px solid var(--slate-200)`, `border-radius: 12px`, `padding: 20px`, `box-shadow: var(--shadow-sm)`.
   - Hover: `box-shadow: var(--shadow-md)` e `border-color: var(--slate-300)`.
   - Layout interno: `display: flex; flex-direction: column; justify-content: space-between; height: 100%;`.
   - Título (`18px`, `600`, `var(--slate-900)`, `overflow-wrap: break-word`) e descrição (`14px`, `var(--slate-600)`, `line-height: 1.6`).
   - Rodapé do card com `margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--slate-100); display: flex; gap: 10px;`:
     - Botão **Editar**: estilo secundário (`flex: 1`, fundo branco, borda `var(--slate-300)`, texto `var(--slate-700)`, hover `var(--slate-50)`).
     - Botão **Tarefas**: estilo primário (`flex: 1`, fundo `var(--brand-600)`, texto branco, hover `var(--brand-700)`).
4. **Limpeza de CSS legado em `dashboard.css`**:
   - Remover a regra `body` (contendo inclusive `min-height: 100-vh` inválido) e estilos duplicados que passam a ser cobertos pelos tokens globais.

---

## 5. Etapa 4 — Visão de Tarefas e Quadro Kanban (`Dashboard` + `Task`)

**Arquivos:** `src/app/dashboard/dashboard.html`, `src/app/component/task/task.component.html`, `src/app/component/task/task.component.css`, `src/app/component/task/task.component.ts`

1. **Header unificado das Tarefas**:
   - Mover ou alinhar o botão `← Projetos`, o título `Tarefas: {{ project?.name }}` e o botão `+ Tarefa` em um cabeçalho único separado do quadro por `border-bottom: 1px solid var(--slate-200)` e `padding-bottom: 20px; margin-bottom: 24px`.
   - Botão `← Projetos`: estilo ghost/link (`var(--brand-600)`, ícone seta à esquerda, hover `var(--brand-50)`).
   - Botão `+ Tarefa`: estilo primário (`var(--brand-600)`), `width: 100%` no mobile e `width: auto` em `>= 640px`.
2. **Dica de navegação horizontal no mobile**:
   - Adicionar faixa discreta visível apenas em `< 768px` (`display: flex` no mobile, `display: none` em `>= 768px`): `"Deslize para o lado para ver as colunas"` à esquerda e `"3 colunas →"` à direita.
3. **Layout responsivo do Kanban**:
   - **Mobile (`< 768px`)**:
     - `.kanban-board`: `display: flex; gap: 12px; overflow-x: auto; padding-bottom: 16px; margin: 0 -16px; padding-inline: 16px; scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch;`
     - `.kanban-column`: `flex: 0 0 86%; min-width: 86%; scroll-snap-align: center;`
     - Estilizar scrollbar horizontal fina (`height: 6px`, track `var(--slate-100)`, thumb `var(--slate-300)`).
   - **Desktop (`>= 768px`)**:
     - `.kanban-board`: `display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; align-items: start;`
     - `.kanban-column`: `width: 100%;`
4. **Colunas e cabeçalhos de status**:
   - Container da coluna: `background: rgba(241, 245, 249, 0.8); border: 1px solid rgba(226, 232, 240, 0.8); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 12px;`.
   - Cabeçalho com indicador circular (`8px`), pill badge colorido e contador de tarefas da coluna (criar helpers ou computados em `task.component.ts` para filtrar/contar por status: `todoJobs`, `inProgressJobs`, `doneJobs`):
     - **A fazer**: dot `#64748b`, badge `#e2e8f0` / `#334155`, borda do card `#94a3b8`.
     - **Em Progresso**: dot `#3b82f6`, badge `#dbeafe` / `#1d4ed8`, borda do card `#3b82f6`.
     - **Concluído**: dot `#10b981`, badge `#d1fae5` / `#047857`, borda do card `#10b981`.
5. **Cards de tarefa**:
   - Remover os prefixos literais `"Título:"`, `"Descrição:"` e `"Categoria:"` do template.
   - Estruturar cada card como elemento clicável acessível (`<button type="button">` ou `role="button"` com `tabindex="0"`):
     - Fundo branco, `border: 1px solid var(--slate-200)`, `border-left: 4px solid <cor-status>`, `border-radius: 12px`, `padding: 16px`, `box-shadow: var(--shadow-sm)`.
     - Título (`14px`, `600`, `var(--slate-900)`, hover `var(--brand-700)`).
     - Descrição (`12px`, `var(--slate-600)`, `line-height: 1.5`).
     - Tag da categoria no rodapé do card (`11px`, `500`, `border-radius: 6px`, mantendo a cor dinâmica da categoria ou estilo neutro `slate-100` com borda `slate-200`).
6. **Ajuste de largura dos selects**:
   - Substituir `width: 250px` em `.combo-status` por `width: 100%` para evitar estouro em telas de `390px`.

---

## 6. Etapa 5 — Padronização dos Modais e Formulários

**Arquivos:** `src/app/component/modal/modal.component.html`, `src/app/component/modal/modal.component.css`, `src/app/dashboard/dashboard.html`, `src/app/component/task/task.component.html`

1. **Componente `ModalComponent`**:
   - Overlay: `background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(2px); padding: 16px;`.
   - Card (`.modal-content`): `width: 100%; max-width: 448px; border-radius: 16px; border: 1px solid var(--slate-200); box-shadow: var(--shadow-modal); padding: 0; overflow: hidden;`.
   - Adicionar `role="dialog"` e `aria-modal="true"` no `.modal-content`, e `aria-label="Fechar"` no botão de fechar.
   - Cabeçalho (`.modal-header`): `padding: 16px 24px; border-bottom: 1px solid var(--slate-100);` com título `16px` (`600`, `var(--slate-900)`) e botão fechar com hover `var(--slate-100)` e `border-radius: 8px`.
   - Corpo (`.modal-body`): `padding: 20px 24px;` (reduzindo para `20px` no mobile).
   - Atualizar animação `slideIn` para `modalIn` (`0.18s ease-out` com `translateY(10px) scale(0.98)` → `translateY(0) scale(1)`).
2. **Formulários dentro dos modais (`dashboard.html` e `task.component.html`)**:
   - Remover `style="color: gray;"` inline de todos os `<app-modal>`.
   - Aplicar espaçamento vertical consistente (`gap: 16px`), labels em `14px` (`500`, `var(--slate-700)`), inputs/selects/textareas com borda `var(--slate-300)`, `padding: 10px 14px`, `border-radius: 8px` e foco `var(--brand-500)` + `var(--focus-ring)`.
   - Rodapé dos botões (`.container-modal`):
     - Mobile: `display: flex; flex-direction: column-reverse; gap: 10px; padding: 8px 0 0;` com botões em `width: 100%`.
     - `>= 640px`: `flex-direction: row; justify-content: flex-end;` com botões em `width: auto` (`padding: 10px 20px` para Cancelar e `10px 24px` para ação principal).

---

## 7. Etapa 6 — Consistência da Tela de Categorias (Recomendado)

**Arquivos:** `src/app/component/category/category.html`, `src/app/component/category/category.css`

Para que a tela de Categorias não destoe do novo visual:
1. Aplicar os mesmos tokens de card (`border: 1px solid var(--slate-200)`, `border-radius: 12px`, `box-shadow: var(--shadow-sm)`), inputs e botão primário (`var(--brand-600)`).
2. Tornar `.card` responsivo em `< 768px`: trocar para `flex-direction: column; gap: 20px;` e remover `margin-left: 50px` de `.card-cor` no mobile, permitindo que `.row-colors` quebre linha com `flex-wrap: wrap`.

---

## 8. Etapa 7 — Checklist de Verificação e Testes

1. **Validação visual em viewports**:
   - [ ] Mobile (`390px`): menu inicia fechado, cards de Projetos em 1 coluna sem corte lateral, Kanban com scroll horizontal suave + dica de 3 colunas, modais sem overflow e botões empilhados.
   - [ ] Transição do menu (`749px` vs. `750px`): menu alterna corretamente entre `over` (fechado) e `side` (aberto).
   - [ ] Tablet (`768px`–`1023px`): Projetos em 2 colunas e Kanban em 3 colunas.
   - [ ] Desktop (`1280px`+): Projetos em 3 colunas, conteúdo centralizado em `max-width: 1280px`, espaçamentos equilibrados.
2. **Validação funcional e automatizada**:
   - [x] Criar e editar projeto (modal abre, valida campos, salva e fecha) — coberto por `dashboard.spec.ts` e `modal.component.spec.ts`.
   - [x] Criar tarefa e exibir colunas/contadores do Kanban — coberto por `task.component.spec.ts`.
   - [x] Navegação e menu lateral responsivo (`< 750px` / `>= 750px`, `Sair`) — coberto por `home.spec.ts` e `category.component.spec.ts`.
   - [x] Executar `ng build --configuration development` e `ng test --watch=false` garantindo zero erros de compilação ou regressão (**7 suítes, 34/34 testes passando**).
