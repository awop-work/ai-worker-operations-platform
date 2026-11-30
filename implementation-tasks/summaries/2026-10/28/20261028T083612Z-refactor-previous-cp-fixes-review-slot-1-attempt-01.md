# refactor-previous-cp-fixes-review 実行Summary

- Task: refactor-previous-cp-fixes-review
- Worker: slot-1
- Attempt: 3a3cba7c-eac1-436c-9ae4-efbd2cf985be
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-28T08:36:12.731Z

## 実行結果

旧M3・M6・M5はいずれも、指定された元の重複に限れば解消済みです。現在のソース、関連する呼び出し元、テストを読み取り専用で確認しました。テストは実行していません。

## 変更Path

- なし

## 検証

- shasum -a 256 対象3ファイル: 3ファイルともタスク契約に記載されたSHA-256と一致。
- テスト実行: 契約上実行禁止のため未実行。DB統合テストの成功やskip状態は確認していない。

## Findings

- 報告（未検証）: 旧M3: 解消。src/control-server/task-assignment/cancel-offline-race-recovery.ts のSHA-256は50f88c9e795ee5261ef5baf275a6ff9a461baf32cc5f264df3b61fc75835da2e。794–802行で terminalApplication と terminalEffect を同一判断から対で返し、既適用をNO_DIFFより優先する。未適用・NO_DIFFは APPLY_ONCE/APPLY_CANCELED_ONCE、未適用・それ以外は NOT_APPLICABLE/NONE。846–860行の既適用CANCEL経路は同じ固定値を明示しているが、元の指摘対象だった2つの独立した条件マッピングは存在しない。1096–1099行は純粋な判断であり、実際のClaim/LeaseとTask versionの適用は呼び出し側のtransactionに委ねる。tests/unit/awop-07-11-c2-cancel-auth-offline-races.test.ts:187–221は3組の値、既適用優先、再解放抑止、stale/reopen拒否を検証する。これは実DBの同時実行を証明するテストではない。
- 報告（未検証）: 旧M6: 解消。src/control-server/workflow/explore-worker-result/explore-worker-result-contract.ts のSHA-256は761b1817b49a73cb7dda5925fff9761d99ab00eb6331a60d8aae9c27a2b72e8c。526–559行のparseTextListはcatch内で無条件に呼び出し元指定のinvalidCodeとfieldへ変換し、隣接する冗長なcatch guardはない。既知のparser errorも外来例外も同じフィールド固有エラーにする振る舞いを維持し、外側の1089–1092行は変換済みエラーを再送出する。expectedEvidenceとfacts等の呼び出し元は同ファイル621–625、1020–1058行、受理入口はsrc/control-server/workflow/explore-result-acceptance/explore-result-acceptance-input.ts:523,877。tests/unit/awop-04-04-d0-explore-execution-result.test.ts:412–430は空文字と例外を投げるProxyについてfactsの正確なcode、field、messageを検証する。他の全リストについて同等の例外ケースを網羅しているとは確認していない。
- 報告（未検証）: 旧M5: 解消。src/control-server/persistence/human-gate-decision-repository.ts のSHA-256は2c2a459757399150d5b06176e4d37f3de2dc2d61b704ff3cdbe99b8e1094951e。959–974行のserializeReturnRequirementsが4つのoptional fieldの省略規則と配列コピーを一元化し、1001–1013行のhistory entryと現在のrequirementsがそれを使用する。関数の呼び出しは2回あるが、元の指摘であるフィールドごとのserialization定義の重複はない。RETURN時は空のrequirementsも{}として記録し、ESCALATE時は既存値を維持する。APIの呼び出し元はsrc/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:249、production構成はsrc/auth/server-bootstrap.ts:1364。repositoryは1114–1121、1152–1269、1278–1305、1339–1396行でSerializable transaction内の認可再確認、generation確認、version条件付き更新、decision作成、audit追加を行う。tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts:440–490,563–613は全項目ありのRETURN、空のRETURN、RESUBMIT後のnullと履歴を検証するが、history entry内の各requirements値そのものはこの確認箇所では直接比較していない。DBテストは有効化条件付きである。
- 報告（未検証）: 確認した主な範囲: 上記3ソースの対象関数と周辺分岐、指定した呼び出し元とテスト、requirements/07-conflict-and-gates.md:43–75,297–307、requirements/05-local-runner.md:96–106、および共通Workflowのdecision-state、readability、testスキル。対象3ファイル以外の不要コードや全体的なファイル構成の監査、過去版との実行時比較、productionの全経路・DB原子性の実測は今回の判定範囲外。

## Follow-up

- なし
