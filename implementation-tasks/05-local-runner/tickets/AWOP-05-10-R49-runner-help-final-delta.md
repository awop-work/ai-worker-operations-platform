# AWOP-05-10-R49: 最終監査で見つかったRunner CLI差分の統合

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 対応要件：requirements/05-local-runner.md、利用者の全差分PR反映依頼
- 依存：AWOP-05-10-R46（DONE）
- 見積もり：0.5人日

## 目的

R48最終照合で通常Checkoutに見つかったCLI helpのSQLite警告抑止とVersion0.1.23を統合する。R46既受入差分とIntegration収集globを保つ。新機能は追加しない。

## 入力

Git対象外の固定入力 `implementation-tasks/acceptance-artifacts/pr-all-deltas-20261004/runner/final-followup/manifest.tsv` と `working/`。通常Checkoutと保存入力は編集しない。

## Write Scope

- `src/runtime/cli-task-coordinator-lock.ts`
- `tests/unit/runner-help-output.test.ts`
- `package.json`
- `package-lock.json`

## 受け入れ条件

- [x] 4Pathを統合し、package/lock Version0.1.23と既受入機能・CI収集を維持
- [x] helpを新規プロセスで実行しstderrが空であること、既存Coordinator lock競合・解放の対象Test、型検査、Test compile、diff checkが成功
- [x] Source境界・秘密情報・生成物を確認し、通常Checkoutを保全

## 制約

製品変更は固定Runner Worktree内に限定。実ユーザーApp、署名、公証、配布、実AI、DB、Commit、PushはWorker対象外。最終CIはCoordinatorがPR上で確認する。

## READY判定

全差分のPR反映は利用者の明示依頼内。R46 DONE、Worker-2 IDLE。Worker-1のR48はSpec監査文書のみで非重複。4Pathの現在内容を固定保存した後dispatchする。

## Coordinator受入

attempt-01回収済み。4Pathの差分を確認し、SQLite importをlock取得時へ移動してhelpのstderrを空にする意味が固定入力と同等であることを確認。Version0.1.23とIntegration glob保持、型検査・compile・help1件・lock競合と解放5件・diff check成功。実Appと配布は未変更。
