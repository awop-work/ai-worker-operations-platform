# refactor-old-group3-fixes-review 実行Summary

- Task: refactor-old-group3-fixes-review
- Worker: slot-1
- Attempt: 93c341c4-0a5b-4b6d-80f9-b8b8941d86f4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-28T08:42:26.212Z

## 実行結果

指定された旧 F1・F2・F3 の構造上の原因は、現在の対象コードでは解消済みと判断した。対象4ファイルの SHA-256 は契約記載値と一致する。ただし、変更前の実装との比較および認可・generation・transaction の入口から永続化までの全経路は確認していないため、挙動の完全な維持は未検証。

## 変更Path

- なし

## 検証

- shasum -a 256 対象4ファイル: 4件とも契約に記載されたハッシュと一致。
- 対象ソース、呼出元、要件、関連テストの限定的な読み取り: 実施。契約に従いテスト、DB、ネットワーク、編集は実行していない。

## Findings

- 報告（未検証）: F1: 解消済み。remote-cancel-close-delete-sequencer.ts の SHA-256 は 3437fc7d3af2fe55f5c7ba980e68d4a4e855df5464b9bdb5fc3e0565b558fdce。src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts:435 で Close 側を優先して blocker を選び、:442 の単一 switch が classification と reasonCode の組を返す。:479 では REMOTE_CLOSE_CONFIRMED 後に Delete を計画し、:492 では Close を先に計画する。:384 以降は offline、認証失効、reconciliation 待ちの retry を制限する。
- 報告（未検証）: F1: blocker-recovery.ts の SHA-256 は 1fef6a2c8b5b02e99dd294ca0a278d7442d89fbf8ae9fcfed09fa281f5e9b7f2。src/control-server/workflow/blocker-recovery.ts:672 の単一 switch が recovery kind ごとに observation と failure code を対応付け、:691 で未充足時の waiting を返す。:667 の最新条件照合が先行し、:486 の Queue 計画は既存投入日時の保持と条件付き末尾投入を区別する。requirements/07-conflict-and-gates.md:268 と :274 に機械的回復と FIFO の要件がある。
- 報告（未検証）: F1 の関連テスト: tests/unit/awop-07-12-r3-close-delete-ordering.test.ts:338 は各 blocker の分類と理由の組、Close 優先を検査し、:160 と tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:157 は Close 確認後の Delete を扱う。tests/unit/awop-07-08-c0-blocker-contract.test.ts:86 は3種類の回復失敗理由と stale 優先を検査し、tests/integration/awop-07-08-c1-automatic-recovery.test.ts:144 は FIFO 計画を検査する。いずれも実行結果ではなくテスト内容の確認。
- 報告（未検証）: F2: 解消済み。implementation-worker-command-contract.ts の SHA-256 は bfbcc99098096c4a04dfea1ae6c42c4f76dd56aa7e26903350e8dfd7ac12bb1e。src/control-server/workflow/implementation-worker-command/implementation-worker-command-contract.ts:116 の残る field 不在分岐は異なる文字列を生成する必要な分岐であり、不在時は ERROR_MESSAGES[code]、存在時は Field suffix を付ける。tests/unit/awop-04-05-d0-implementation-command-contract.test.ts:187 は2種類の code と field の有無についてメッセージを検査する。変更前の全 code のメッセージとの比較やテスト実行はしていない。
- 報告（未検証）: F3: 指定された relay は解消済み。sequencer の export 一覧 src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts:542 には dispatch 関数の再 export がなく、dispatch 関数の所有者は src/control-server/workflow/finalizer/remote-cancel-close-delete-dispatch.ts:43 と :84。tests/integration/awop-07-12-r3-close-delete-ordering.test.ts:13 は直接そこから import する。requester-runner-supervisor-contract.ts の SHA-256 は 5b562117935794651f068dc0856612a559137633c98284826e5db0bed6e97ded。src/control-server/request/supervisor/requester-runner-supervisor-contract.ts:22 は proposal parser を所有元から import して使用するが再 export せず、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:23 や tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:14 は所有元を直接 import する。Requester 固有の proposal payload 型は同 contract に残る。

## Follow-up

- 必要なら別の許可されたレビューで、Cancel 認可と失効、generation、transaction・production wiring を入口から DB mutation まで追い、変更前後を比較する。今回の静的な局所確認だけではそれらの保証維持を断定できない。
