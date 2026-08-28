# AWOP-02-07-D2: Runner Project Scope入口

- 状態：TODO
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/05-local-runner.md` 8.1、8.6、8.7
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-02-07
- 依存：AWOP-02-07-D0、AWOP-02-07-D1、AWOP-02-03-D1、Runner Principal／Binding契約

## 目的

05側が検証済みとして渡すRunner PrincipalからOwner、Runner、Project／Repository Binding、Membership、対象Record ProjectをD0へ接続する。

## Write Scope

- `src/control-server/authorization/project-scope-runner.ts`
- `tests/unit/project-scope-runner.test.ts`

Credential Store、Keychain、Pairing、Transport、Runner process、Binding CRUDは変更しない。

## 受け入れ条件

- [ ] Credentialの値を受け取らず、検証済みOwner／Runner／Binding／Sessionの現在性をServer側Readで確認する
- [ ] Owner Membership、有限Operation、対象Record Projectを同じ判定で検査する
- [ ] 失効Credential／Session、Binding不一致、別Owner偽装、別Project権限混入、Record越境を副作用なく拒否する
- [ ] Browser入口と同じ外部非開示結果を使う

## 検証

- [ ] 合成PrincipalによるOwner／Runner／Binding／Membership／Operation／Record差替えのUnit Test
- [ ] 失効、旧Session、Restore Generation、別Project混入、Credential非記録の否定Test
- [ ] `npm run lint`、`npm run typecheck`、`git diff --check`

## 実装停止条件

AWOP-05-03／05-05／05-07が提供する検証済みRunner Principal、Credential失効、Session、Binding Read契約が確定するまで開始しない。
