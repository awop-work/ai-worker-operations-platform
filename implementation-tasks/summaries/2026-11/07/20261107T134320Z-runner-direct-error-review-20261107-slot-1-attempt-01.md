# runner-direct-error-review-20261107 実行Summary

- Task: runner-direct-error-review-20261107
- Worker: slot-1
- Attempt: f39d6824-0044-4ee3-b125-e867c087dc18
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-07T13:43:20.955Z

## 実行結果

確認した差分には、入力・認可・Session／generation・Checkpoint・LaunchAgent rollback の条件や実行順を変える確定的な不具合は見つかりませんでした。候補は未適用で、実行検証は行っていません。既存テストと境界検証の網羅性は一部未確認です。

## 変更Path

- なし

## 検証

- shasum -a 256 candidate.patch: 指定された SHA-256 1da52223e2f14877413cbdc27ad2a32be6eda46e375d84866fe308f2e91fa8ed と一致。
- shasum -a 256 対象6ソースおよび候補 after の6ソース: 現在の6ソースは manifest の before、候補 after の6ソースは manifest の after とそれぞれ一致。
- テスト・実境界検証: 依頼どおり未実行。提出されたテストソースと報告のみ確認。

## Findings

- 報告（未検証）: 確定的な挙動変更の指摘なし: src/initial-analysis/command.ts:118 と src/execution/runner-task-ingress-parsing.ts:596 の分割された guard は、差分上、元の OR 条件の順序・短絡・エラーメッセージを維持する。後者の workflow 識別子検査は同ファイル:734-741 にあり、tests/unit/awop-04-13-runner-workflow.test.ts:136-146 は各識別子の不一致を検査する。
- 報告（未検証）: 確定的な挙動変更の指摘なし: src/execution/runner-task-ingress.ts:314-323 の checkpoint 復元前の Session／generation 検査と安全な例外への変換、src/recovery/checkpoint.ts:226-228、:324-326、:601-618 の診断、src/installation/launch-agent.ts:968-975 の bootstrap 失敗後の復元優先順、src/transport/transport-session-authority.ts:106-135 の入力拒否は、候補差分上維持される。直接 throw により Error のスタック位置は変わるため、スタック文字列を契約として扱う外部利用者の有無は未確認。
- 報告（未検証）: 既存テストの根拠: tests/unit/awop-05-05-transport-session/message-authorization.test.ts:49-138 は失効、権限喪失、stale generation、scope 不一致を扱う。tests/unit/awop-05-09-checkpoint-state.test.ts:150-190 は安全なフィールド診断を、同:213-280 は保存失敗・破損を扱う。tests/unit/awop-05-04-launchagent.test.ts:377-443 は旧 plist の復元、初回失敗時の削除、例外メッセージの秘匿を検査する。
- 報告（未検証）: 検出力の限界: implementation-tasks/summaries/2026-11/07/20261107T134000Z-coordinator-runner-test-detection.md は repository ID 不一致の拒否削除、Checkpoint のフィールド名削除、LaunchAgent エラー文言変更の3 mutation が検出されたと報告する。これは他の識別子、複数同時不正時の優先順位、rollback 自体の失敗、全エラー経路の検出を証明しない。47ケースの前後比較と170件の成功も同じく提出報告であり、今回再実行していない。
- 報告（未検証）: 追加検証の提案: src/execution/runner-task-ingress-parsing.ts:332-341、:660-666、:734-741 と src/initial-analysis/command.ts:121-168 について、複数条件が同時に不正な入力および副作用を観測する Proxy を使い、最初の拒否と後続読み取りがないことを継続的な unit test で固定する。報告済み47ケースの具体的なケース定義と永続テストへの収録状況は確認できていないため、既存ケースとの重複を確認してから追加する。
- 報告（未検証）: 追加検証の提案: src/installation/launch-agent.ts:971-975 で bootstrap と plist 復元の両方が失敗した場合、復元失敗の安全な分類と残存状態を検査する。確認した rollback テストは一時ディレクトリの実ファイルを使う一方、tests/unit/awop-05-04-launchagent.test.ts:25-33 の launchctl は模擬であり、実 launchd の状態を保証しない。
- 報告（未検証）: 境界検証の未完了: 要件 requirements/05-local-runner.md の 8.2、8.4、8.6 に照らし、候補適用後に実 Git／Journal の再送・通知喪失、実 TCP/TLS の認証・stale Session、macOS の LaunchAgent／停止・復元、および依頼されたブラウザを含む一連の経路を別途確認する必要がある。coordinator の報告は既存 HTTPS テストをプロセス内呼び出しと明記しており、模擬アダプターや開発 fixture の成功を実ネットワーク・OS・正式配布の証拠とは扱えない。
- 報告（未検証）: 現在の before SHA-256: src/initial-analysis/command.ts abaa9a65e45af16fdde15bc0abc7b462bd82e27c32567395b1515545c4dec62d; src/execution/runner-task-ingress-parsing.ts f1d97936572481881a353a6f1ab58a880fa32a76ea05ea5b75e909e05f003cb8; src/execution/runner-task-ingress.ts 7c3de2e2815f524dee449cf9ad1cde3a24bd1c519b0abcf2380eb559cff637ae; src/recovery/checkpoint.ts 26d4ecec0c42f4538b6ef25a79bf1f801344117cda4659c5eec7d1b71725683a; src/installation/launch-agent.ts 03a5465ea72579012ffcabb168f03bfe71e1deed34840c1c655a0fb397b91811; src/transport/transport-session-authority.ts 0b84d64b00b554621362530c703ebe5192bc5e807538adf10660172e90354b86。
- 報告（未検証）: 候補 after SHA-256: command.ts 5350b6e8793163e76fa46712102f7498d49382db0f36a9ad68e1aa5a8ab66705; runner-task-ingress-parsing.ts ee85b4cd3ce799bc4745384b54ecaba1cc1874122d7b55e30a744575b432c5e4; runner-task-ingress.ts d02387172ad710295282f0d1dfec6d29c4b5f2d5a9cadffa2c949b143d8ceaca; checkpoint.ts 33da1bb630d2d90073bc4b09547062e5f627c4aaf574f361f750bbb367592625; launch-agent.ts 09dadb7383e6a2bbf0d1731220822c9426d97a76b9f478b2e33ec7635da7b8d1; transport-session-authority.ts ffeaeb77571ad3008eef792afe27aacdec872edcb87e2354aa478ffb6ba025f1。

## Follow-up

- 47ケースの定義と対象テスト一覧、および rollback 失敗時の既存テストの有無を確認し、必要な不足ケースだけを追加する。
- 候補適用後、別途許可された環境で実 Git、実 TCP/TLS、macOS、ブラウザを含む最終検証を実施する。
