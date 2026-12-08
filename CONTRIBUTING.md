# Guía de contribución

Este documento recoge cómo se trabaja en el repositorio: cómo se organiza el trabajo, cómo se nombran las ramas y los commits, y qué tiene que cumplir un cambio para llegar a `main`.

## Organización del trabajo

- El trabajo se planifica en el [tablero Kanban](https://github.com/users/misiahh/projects/1) con las columnas **Backlog → To Do → In Progress → Review → Done**.
- Cada tarea es un issue: las funcionalidades se escriben como historias de usuario ("Como… quiero… para…") con criterios de aceptación.
- Los issues se agrupan en sprints cortos, que se gestionan como milestones.
- Un issue pasa a **In Progress** al crear su rama, a **Review** al abrir la pull request y a **Done** al fusionarla.

## Ramas

`main` siempre contiene código que funciona y está protegida: no se puede hacer push directo, solo se cambia mediante pull request.

Cada cambio se desarrolla en una rama de vida corta creada desde `main`:

| Prefijo | Uso | Ejemplo |
| --- | --- | --- |
| `feature/` | Nueva funcionalidad | `feature/tests-jest` |
| `fix/` | Corrección de un error | `fix/validacion-notas` |
| `chore/` | Configuración, dependencias, herramientas | `chore/flujo-git` |
| `ci/` | Pipelines de Jenkins o GitHub Actions | `ci/jenkinsfile` |
| `docs/` | Documentación | `docs/readme-docker` |

## Commits

Los mensajes siguen [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):

```
<tipo>(<ámbito opcional>): <descripción en imperativo y minúsculas>

<cuerpo opcional: qué cambia y por qué>

Refs #<issue>
```

Tipos permitidos: `feat`, `fix`, `test`, `docs`, `chore`, `ci`, `build`, `refactor`, `perf` y `style`.

Ejemplos:

```
feat(api): validar que las notas estén entre 0 y 10
test(server): añadir tests de integración de las rutas HTTP
ci(jenkins): publicar la imagen en DockerHub desde main
```

Cada commit debe ser un cambio coherente y pequeño. Se usa `Refs #n` en los commits intermedios y `Closes #n` en la descripción de la pull request para cerrar el issue al fusionar.

## Pull requests

1. Actualiza tu rama con `main` antes de abrir la PR.
2. Rellena la plantilla: qué cambia, por qué, cómo se ha probado y qué issue cierra.
3. La PR debe pasar las comprobaciones automáticas del pipeline.
4. Se revisa el cambio antes de fusionarlo y se resuelven todos los comentarios.
5. Se fusiona con **squash merge** y se borra la rama.

## Definición de terminado

Un cambio está terminado cuando:

- Cumple los criterios de aceptación del issue.
- `npm test` pasa en local y en el pipeline.
- La documentación afectada (README, comentarios) está actualizada.
- La PR está revisada y fusionada en `main`.
