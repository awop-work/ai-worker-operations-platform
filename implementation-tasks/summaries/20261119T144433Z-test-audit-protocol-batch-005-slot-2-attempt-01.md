# test-audit-protocol-batch-005 実行Summary

- Task: test-audit-protocol-batch-005
- Worker: slot-2
- Attempt: f121f958-927b-4c96-8c53-1e983fd2d0c0
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:44:33.066Z

## 実行結果

静的監査: テスト宣言15件、登録される実行時ケース15件。主分類は A=14、U=1、B=C=D=E=F=0。各ケースの複数アサーションを一括して分類し、部分的な低価値・未検証箇所は別記した。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的確認: tests/remote-cancel-transport.test.ts、package.json、.github/workflows/ci.yml、関連要件および参照検索: 15宣言・15登録ケースを確認。動的 test 登録なし。実行・CI 履歴・全作業ツリー差分は未検証。
- テスト実行: 依頼の read-only・実行禁止に従い未実施。

## Findings

- 報告（未検証）: 基準: .git/refs/heads/main は指定された 81074ac10f0502472cc7f7ffb7597814b71e4a0d と一致。作業ツリーの実際の差分は確認できておらず、対象ファイルが厳密にそのコミットの内容であるとは断定しない。
- 報告（未検証）: CI: .github/workflows/ci.yml:3-7,16-39 は PR と main push で self-hosted macOS ARM64 上の npm test を呼ぶ。package.json:60-65 は build、型テスト後 node --test --experimental-strip-types tests/*.test.ts を実行し、このファイルは glob に一致する。条件付き skip や test.todo は対象ファイルにない。ただし runner の可用性や先行ステップの成否、実際の CI 実行履歴は静的には確認できない。実行状態と価値は独立して重なり得るため、CI の対象であること自体は A の根拠ではなく、失敗した先行ステップ等により実行されない可能性もある。
- 報告（未検証）: 展開: 全15 test() はトップレベルの静的宣言で、ループによるテスト登録はない。tests/remote-cancel-transport.test.ts:62 のループは1ケース内で version=2、sessionId に slash、snapshotId に slash、integrationConfirmation=null、未知フィールドを順に検査。:86 は descriptorFailure と getFailure、:344 は SQUASH と CHERRY_PICK を1ケース内で検査する。アサーション失敗時には後続反復は実行されない。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:41 A — post-Revert confirmation keeps the versioned Runner identity and domain payload: version、runner/session、generation、operation、snapshot、integrationConfirmation の値とトップ・ネストの freeze を検証。公開 DTO の正常経路を検出するが、freeze は独立した回帰価値の評価を含まない。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:61 A — post-Revert confirmation rejects unknown fields and invalid identities: 上記5入力の拒否と固定エラーメッセージを検証。無効 version、識別子、null payload、追加フィールドの公開入力境界。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:76 A — post-Revert confirmation sanitizes errors from hostile input: descriptor と version getter の例外を固定メッセージに変換し、詳細を漏らさない。:429 は別 parser のため同一境界の代替とは扱わない。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:151 A — registration credential is accepted only in the one-time envelope: 正常 credential 保持、短い credential、余分な token、HTTP origin の拒否。タイトルと異なり他の全 DTO が credential を拒否することまでは証明しない。requirements/05-local-runner.md:46-50 は認証情報の binding と保護を要求。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:179 A — existing session connect and claim validate current identity fields: connect の sessionId と claim の generation の保持、claim に追加した projectId および HTTP origin の拒否。古い session がサービス側で実際に拒否されるかは検証しない。requirements/05-local-runner.md:121 は再接続時の新 session を要求。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:206 A — credential authority accepts only its five existing operations: inspect の受理、inspect input 中の credential と prepareRenewal の拒否を検証。名前と異なり5操作すべての受理は検証しない。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:228 A — session and credential responses expose only their operation-specific fields: connect response の完全一致、inspect response の operation、finalizeCredentialRevocation response 中の credential の拒否。全操作・全禁止フィールドを網羅するものではない。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:260 A — remote cancel command binds the action to its target: close action と PR 番号の保持、delete action に close 用 target を指定した場合と secret 風 branch の拒否。action と target の組合せおよび入力秘匿境界を検出。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:292 A — integrated cancel carries a Revert Request target and terminal observation: CREATE_REVERT_REQUEST の target 保持、method 欠落拒否、REVERT_INTEGRATED の受理、SQUASH/CHERRY_PICK 受理、OTHER と CLOSED の拒否。Proxy の reads=[] は内部アクセス順に結び付く部分的な低価値候補だが、独立した登録ケースではない。requirements/04-workflow.md:226-230 は統合と Revert に関する確認を要求。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:376 A — remote cancel transport rejects extra and secret-bearing result fields: CLOSED の受理と evidenceId、rawOutput、repositoryUrl、localPath の追加拒否。固定フィールド禁止の公開入力境界であり、requirements/05-local-runner.md:50 の local path 非送信とも関連。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:385 A — remote cancel results require success observations and reject them on failures: 成功で observation 欠落を拒否、失敗で observation 付きを拒否し、失敗で欠落した場合は受理する状態間の関係。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:405 A — remote cancel validators reject unknown versions, accessors, and symbol keys: command version=2、command の accessor、result の symbol-keyed field を拒否。3つの異なる不正入力境界。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:422 U — remote cancel contract exposes no path, URL, credential, token, or evidence field: 正常な固定 command のシリアライズ結果に該当文字列がないことだけを検証。禁止入力を注入せず、result や他の入力一般を検査しないため、表題全体の保証はできない。他方、parser が固定フィールドを出力に追加する回帰は検出可能で、無意味な assertion とまでは断定できない。:376 は result の異なる境界であり B の代替ではない。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:429 A — remote cancel command does not execute proxy getters or leak descriptor errors: descriptor 例外と revoked proxy を安全な固定エラーに変換し、通常の getter trap を実行せず正常値を得る。hostile input に対する漏洩・副作用の公開境界。reads=0 は振る舞いの一部だが、特定の内部実装を強く制約する点は併記する。
- 報告（未検証）: tests/remote-cancel-transport.test.ts:449 A — remote cancel claim uses one coherent snapshot of changing input: ownKeys で内容が変化する Proxy に対して、初回 EMPTY+command の拒否、初回 PAUSED の値保持、初回 CLAIMED の handoffId 保持、およびそれぞれ ownKeys 1回を検証。一貫性検証と読み取り回数の実装詳細が混在する。DB 操作の atomicity や実際の stale session rejection のテストではない。
- 報告（未検証）: B/E と判定できる、同一の入力境界・観測結果・故障を検出する具体的代替は確認できなかった。tests/boundary-entrypoints.test.ts:217-224 の関連 assertion は別入力での固定エラーであり、対象ケースの代替と断定しない。F は互換性・動的参照の十分な証拠がないため使用しない。A は対象の公開契約と検索した関連テストに基づく評価であり、別表記や間接呼び出しによる他テストとの完全な非重複証明ではない。

## Follow-up

- なし
