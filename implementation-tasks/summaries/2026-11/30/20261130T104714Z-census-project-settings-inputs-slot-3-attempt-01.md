# census-project-settings-inputs 実行Summary

- Task: census-project-settings-inputs
- Worker: slot-3
- Attempt: fe8ea225-d9b1-4a06-97bf-3d72ddac2160
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:47:14.845Z

## 実行結果

81a55d6 の静的調査では、対象の TypeScript mutation は設定キー3種、リポジトリ登録1種、Runner Binding アクション2種です。Rust に各操作の成功経路があり、いずれもアクション自体を一律に拒否する実装ではありません。以下の参照行はすべて 81a55d6 時点です。

## 変更Path

- なし

## 検証

- git show 81a55d6:<対象ファイル> による静的照合: 完了。実行時の検証やプローブは行っていません。

## Findings

- 報告（未検証）: PATCH settings: `setting: automaticCommit` は TS のキー列挙と更新処理（src/control-server/persistence/project-settings-update-repository.ts:36、:267）、Rust の許可列挙と該当列更新（crates/awop-control-plane/src/browser_project_settings.rs:174、:194）に成功経路があります。
- 報告（未検証）: PATCH settings: `setting: automaticPush` は TS のキー列挙と更新処理（src/control-server/persistence/project-settings-update-repository.ts:36、:267）、Rust の許可列挙と該当列更新（crates/awop-control-plane/src/browser_project_settings.rs:174、:194）に成功経路があります。
- 報告（未検証）: PATCH settings: `setting: automaticDraftPr` は TS のキー列挙と更新処理（src/control-server/persistence/project-settings-update-repository.ts:36、:267）、Rust の許可列挙と該当列更新（crates/awop-control-plane/src/browser_project_settings.rs:174、:194）に成功経路があります。両実装とも不明な設定キーは入力エラーです（src/app/api/projects/[projectId]/settings/route-input.ts:80、crates/awop-control-plane/src/browser_project_settings.rs:170）。
- 報告（未検証）: POST settings: action discriminator はなく、`repositoryUrl` によるリポジトリ登録です。TS は検証後に登録し 201 を返し（src/app/api/projects/[projectId]/settings/route-implementation.ts:335、:413、:449）、Rust も委譲先で検証・登録して 201 を返します（crates/awop-control-plane/src/browser_runner_settings.rs:64、crates/awop-control-plane/src/browser_repository_register.rs:25、:61、:90）。
- 報告（未検証）: POST repository-runner-bindings: `AUTHORIZE` は TS が authorize に委譲し（src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:370、:510）、Rust は新規 ALLOWED 作成または既存 Binding の ALLOWED 更新を行います（crates/awop-control-plane/src/browser_runner_bindings.rs:302、:348、:371）。両者とも新規時は expectedVersion 省略または 0 を受け付け、既存時の省略は競合です（src/control-server/persistence/repository-runner-binding.ts:701、:731、crates/awop-control-plane/src/browser_runner_bindings.rs:348、:366）。
- 報告（未検証）: POST repository-runner-bindings: `REVOKE` は TS が revoke に委譲し（src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:370、:520）、Rust も既存 ALLOWED Binding を REVOKED に更新します（crates/awop-control-plane/src/browser_runner_bindings.rs:302、:331、:371）。両者とも expectedVersion 必須で、不明な action は入力エラーです（src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:377、crates/awop-control-plane/src/browser_runner_bindings.rs:302、:316）。

## Follow-up

- なし
