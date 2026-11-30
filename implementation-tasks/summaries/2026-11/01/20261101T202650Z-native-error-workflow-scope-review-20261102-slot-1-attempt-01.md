# native-error-workflow-scope-review-20261102 実行Summary

- Task: native-error-workflow-scope-review-20261102
- Worker: slot-1
- Attempt: c5b53a92-99a8-4718-88be-ea97e92fffc0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:26:50.382Z

## 実行結果

4対象のハッシュは指定値と一致した。WorkerLaunchGateErrorは対象リポジトリ内に生成呼び出しがなく、未使用のError familyとして削除候補。残る3 familyは直接の本番consumerが限定的だが、汎用エラー処理の全経路を追跡し切れていないため、メタデータを除去したbuilt-in Errorへの置換を確定できない。

## 変更Path

- なし

## 検証

- 対象4ファイルのSHA-256確認とsrc・testsの読み取り検索: 指定ハッシュと一致。契約に従いテストや実装は実行していない。

## Findings

- 報告（未検証）: 観測: src/control-server/workflow/worker-launch-gate.ts:72のWorkerLaunchGateErrorはcreateとisをexportするが、srcとtestsでcreateWorkerLaunchGateErrorの呼び出しやguardの利用は見つからなかった。実際のgateはエラーを投げず、同ファイル:850以降で拒否結果を返し、lease取得・process開始の例外も捕捉して拒否する。提案: 未使用family自体は削除候補。ただしWORKER_LAUNCH_GATE_*のreason codeは返却結果と本番proposal処理で使われるため維持する。
- 報告（未検証）: 観測: src/control-server/workflow/scope-expansion-proposal.ts:51では3種類のcodeから固定messageを選び、fieldと発行identityを付けてthrowする。isScopeExpansionProposalは同ファイル:452で例外の内容を読まずfalseを返す。tests/unit/awop-07-09-c0-scope-expansion-proposal.test.ts:90はidentity、overlap code、fieldを直接検査しており、これらは現在のテスト上のメタデータ契約である。
- 報告（未検証）: 観測: Proposalの本番経路はtask-workflow-production-input.ts:116からtask-workflow-production-continuation.ts:210、:374を経て、task-workflow-production.ts:274のtransaction内で実行される。task-transport.ts:2781のcatchは汎用codeと条件付きcauseを調べ、診断の許可リストにないcodeにはstage別fallbackを使う。再開ポーリングはtask-workflow-production-continuation.ts:597で例外を捨て、結果をpendingに保つ。提案: 現在確認した経路ではproposalのcode・field・name・identityを分岐に使う箇所は見つからず、固定messageを保った直接Errorの候補となるが、汎用persistence判定を含む全経路の確認前に安全とは断定しない。
- 報告（未検証）: 観測: src/control-server/workflow/scope-expansion-resume.ts:60、:249の入力エラーはcode・field・name・identityを持つ。src内ではresume evaluatorの本番呼び出しが見つからず、tests/integration/awop-07-09-c1-scope-expansion-resume.test.tsが直接利用する。提案: 現在確認できた範囲では固定messageの直接Errorが候補。ただしexportされたAPIと全汎用consumerの追跡は未完了。
- 報告（未検証）: 観測: src/control-server/workflow/timeout-retry-policy.ts:24、:195以降では設定または入力の異常にcode・field・name・identity付きErrorを生成する。src内にpolicyの利用箇所は見つからず、tests/unit/awop-04-02-D1-timeout-retry-policy.test.ts:64、:118はguardとcodeを検査する。入力fieldはmessage生成にも使われる。提案: メッセージを保つ直接Errorが候補だが、既存テストの変更と全汎用consumerの確認が必要。
- 報告（未検証）: 観測: src/shared/error-family.ts:2はWeakSetで発行identityを管理し、nameを設定する。対象3 familyがcauseを設定する実装は確認されていない。一方、task-transport.ts:323は汎用codeとError.causeのcodeを診断に使用するため、名前検索だけでは置換の安全性を証明できない。
- 報告（未検証）: 保持すべき振る舞い: requirements/07-conflict-and-gates.md:190では範囲追加のHuman Gate、承認後の競合再判定と取得成功時のみの再開を要求する。Error表現の変更は検証条件、認可、transaction rollback、pending保持、gateのreason codeを変更してはならない。

## Follow-up

- task-transportのisWorkflowPersistenceUnavailableおよび周辺の汎用code・name・cause・identity消費を最後まで追跡し、proposalの各codeが診断や永続化エラー分類を変えないことを確認する。
- resumeとtimeoutについて、export経由の実利用と汎用consumerの残りを確認し、対象テストを振る舞い中心に変更できるか判断する。
