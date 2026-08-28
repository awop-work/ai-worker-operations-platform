# AWOP-02-07-D0: Project Scope判定契約

- 状態：TODO
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/10-deployment-and-quality.md` 18.1
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-02-07
- 依存：AWOP-01-04、AWOP-02-03-D0

## 目的

Browser、Runner、Queue、Artifactで共有するProject Scope判定、有限Operation、対象Record Project一致、外部非開示拒否の最小契約を定義する。

## Write Scope

- `src/control-server/authorization/project-scope.ts`
- `tests/unit/project-scope.test.ts`

認証主体、Membership、Role／PermissionのDB Read、Runner Credential、Queue／Artifact業務処理、API、Audit Writerは実装しない。

## 受け入れ条件

- [ ] Server側で検証された主体、Project、有限Operation、対象Record Projectをすべて要求し、Client指定Project IDだけで認可しない
- [ ] 欠落／不一致Project、未知Operation、Record越境、古いRestore Generationを同じ安全側の外部拒否へ収束させる
- [ ] 内部Audit入力を対象と有限Reasonに限定し、Secret、Credential、Token、Payload、絶対Pathを受け付けない
- [ ] AWOP-01-04のProject Context／GenerationとAWOP-02-03-D0のOperationを再利用し、独自Policy言語を作らない

## 検証

- [ ] Project、Operation、Record、Generationの正常系・不一致Unit Test
- [ ] Client製造Context、未知入力、越境、非開示、副作用なしの否定Test
- [ ] `npm run lint`、`npm run typecheck`、`git diff --check`
