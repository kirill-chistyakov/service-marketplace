# Software development life cycle

Each role starts when the one before it is done.

| # | Role | Output |
| --- | --- | --- |
| 1 | Founder | [product/](product/) |
| 2 | Analyst | [requirements/](requirements/) |
| 3 | Architect | [architecture/design-doc.md](architecture/design-doc.md) |
| 4 | Team Lead | [planning/tasks.md](planning/tasks.md) |
| 5 | Developer | [backend/](../backend/), [frontend/](../frontend/), tests |
| 6 | QA | Checks against the FR and NFR |
| 7 | DevOps | [infra/](../infra/) |
| 8 | Founder (demo) | [README.md](../README.md) |

## Founder

1. [Problem](product/problem.md)
2. [Scenarios](product/scenarios.md)
3. [Glossary](product/glossary.md): ubiquitous language (DDD)

## Analyst

1. [Functional requirements](requirements/functional.md): EARS
2. [Non-functional requirements](requirements/non-functional.md): Core Web Vitals for page speed

The FR and NFR are also the acceptance criteria.

## Architect

1. [System context](architecture/c4/1-system-context.md): C4 level 1
2. [Container](architecture/c4/2-container.md): C4 level 2
3. [Component](architecture/c4/3-component.md): C4 level 3
4. [Data model](architecture/data-model.md): ER diagram, crow's foot
5. [Sequence diagrams](architecture/sequence-diagrams.md): UML
6. [API](architecture/openapi.yaml): OpenAPI, errors as RFC 9457
7. [Deployment](architecture/c4/deployment.md): C4 supplementary diagram
8. [Design doc](architecture/design-doc.md): Google template, scale cube, OWASP Top 10

All diagrams are written in Mermaid.
