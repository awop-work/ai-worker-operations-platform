# CASE-CP-CONTRACT 実行Summary

- Task: CASE-CP-CONTRACT
- Worker: slot-3
- Attempt: acecdd5d-239e-4611-a4e2-44bce3beae29
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-21T03:29:33.237Z

## 実行結果

不正なscopeと無関係フィールドの検証を既存unitへ集約し、実Repositoryのtransaction関数が呼ばれないことを確認した。Project越境参照の実DBテストは保持した。旧Executionのparserテストは既存unitと入力形状が厳密に同一でないため保持した。

## 変更Path

- tests/integration/awop-03-04-task-contract-scope-evidence.test.ts
- tests/unit/awop-03-05-d0-contract-version-store.test.ts

## 検証

- git diff --check: 成功。
- 一時tsconfigによる対象3ファイルのTypeScriptコンパイル: 成功。
- 一時コンパイル出力から対象unitを実行: 23件成功、skipなし。
- npm run typecheck:control-plane-tests / npm run build:control-plane-tests: 長時間完了しなかったため中断。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-03-05-d0-contract-version-store.test.ts tests/unit/awop-03-08-reapproval.test.ts: ソース直接実行ではalias importを解決できず失敗。その後、一時コンパイル出力で両unitは成功。
- DB Gate登録確認: 03-08はfoundation DB Gateに登録済み。03-04はtsconfig.repository-remaining.jsonに登録されているが、確認したDB Gate actionには登録が見当たらない。
- 専用実DB Gate: 未実行。専用DB接続設定がWorkerに提供されていない。

## Findings

- 報告（未検証）: 03-08の既存unitは正規化済みイベントを使用し、統合テストは省略可能なeventKindとoutcomeを省いた入力を使用するため、同一入力の代替とは断定できない。
- 報告（未検証）: 先の進捗報告を訂正する。03-04はcontrol-plane-tests用tsconfigにはないが、tsconfig.repository-remaining.jsonには登録されている。

## Follow-up

- Coordinatorによる専用ローカルDBの準備後、03-04のProject越境参照テストと既存03-08 DB Gateを実行し、03-04のGate登録要否を確認する。
- g061を集約する場合は、既存の03-08 unitへの書込範囲追加を検討する。
